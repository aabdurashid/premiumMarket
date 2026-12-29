import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/AppError.js";
import { ok } from "../../utils/response.js";
import { requireAuth } from "../../middleware/auth.js";
import { valid, validate } from "../../middleware/validate.js";
import { devLoginSchema, telegramAuthSchema } from "./auth.schemas.js";
import { verifyTelegramAuth } from "./telegram.js";
import {
  clearSessionCookie,
  createSession,
  revokeSession,
  setSessionCookie,
} from "./session.service.js";
import { toPublicUser, upsertTelegramUser } from "../users/users.service.js";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import {
  LOGIN_COOKIE_NAME,
  botLoginConfigured,
  pollLoginRequest,
  startLoginRequest,
} from "./bot-login.service.js";
import type { Request, Response } from "express";
import type { TelegramProfile } from "../users/users.service.js";

export const authRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isTest ? 1000 : 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, "TOO_MANY_REQUESTS", "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring.")),
});

const pollLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 1000 : 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) =>
    next(new AppError(429, "TOO_MANY_REQUESTS", "Juda ko'p so'rov. Birozdan keyin qayta urinib ko'ring.")),
});

async function loginWithProfile(req: Request, res: Response, profile: TelegramProfile) {
  const { user, created } = await upsertTelegramUser(profile);
  if (user.isBlocked) throw AppError.forbidden("Hisobingiz bloklangan. Administrator bilan bog'laning.");

  const { token, expiresAt } = await createSession(user.id, req);
  setSessionCookie(res, token, expiresAt);
  ok(res, { user: toPublicUser(user), isNewUser: created }, created ? 201 : 200);
}

/** POST /api/v1/auth/telegram — Telegram Login Widget orqali kirish */
authRouter.post("/telegram", authLimiter, validate(telegramAuthSchema), async (req, res) => {
  const data = valid<Record<string, unknown>>(res);
  const result = verifyTelegramAuth(data, env.TELEGRAM_BOT_TOKEN, env.TELEGRAM_AUTH_MAX_AGE);

  if (!result.ok) {
    if (result.reason === "NO_BOT_TOKEN") {
      throw new AppError(503, "SERVICE_UNAVAILABLE", "Telegram orqali kirish sozlanmagan");
    }
    const message =
      result.reason === "EXPIRED"
        ? "Kirish ma'lumotlarining muddati o'tgan. Qaytadan kiring."
        : "Telegram ma'lumotlari tasdiqlanmadi";
    throw AppError.unauthorized(message);
  }

  await loginWithProfile(req, res, result.user);
});

/** GET /api/v1/auth/bot-login/config — bot orqali kirish yoqilganmi */
authRouter.get("/bot-login/config", (_req, res) => {
  ok(res, { enabled: botLoginConfigured(), botUsername: env.TELEGRAM_BOT_USERNAME || null });
});

/** POST /api/v1/auth/bot-login — kirish so'rovini boshlash, Telegram havolasini qaytaradi */
authRouter.post("/bot-login", authLimiter, async (req, res) => {
  const { requestId, pollSecret, expiresAt, telegramUrl } = await startLoginRequest(req);

  res.cookie(LOGIN_COOKIE_NAME, pollSecret, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/api/v1/auth/bot-login",
    expires: expiresAt,
  });
  ok(res, { requestId, telegramUrl, expiresAt }, 201);
});

/** GET /api/v1/auth/bot-login/:id — holatni tekshirish; tasdiqlangan bo'lsa sessiya ochiladi */
authRouter.get(
  "/bot-login/:id",
  pollLimiter,
  validate(z.object({ id: z.uuid() }), "params"),
  async (req, res) => {
    const { id } = valid<{ id: string }>(res, "params");
    const result = await pollLoginRequest(id, req.cookies?.[LOGIN_COOKIE_NAME]);

    if (result.status !== "CONFIRMED") {
      ok(res, { status: result.status });
      return;
    }

    const user = await prisma.user.findUniqueOrThrow({ where: { id: result.userId } });
    if (user.isBlocked) throw AppError.forbidden("Hisobingiz bloklangan. Administrator bilan bog'laning.");

    const { token, expiresAt } = await createSession(user.id, req);
    setSessionCookie(res, token, expiresAt);
    res.clearCookie(LOGIN_COOKIE_NAME, { path: "/api/v1/auth/bot-login" });
    ok(res, { status: "CONFIRMED", user: toPublicUser(user) });
  },
);

/** POST /api/v1/auth/logout — sessiyani bekor qilish */
authRouter.post("/logout", async (req, res) => {
  if (req.sessionId) await revokeSession(req.sessionId);
  clearSessionCookie(res);
  ok(res, { loggedOut: true });
});

/** GET /api/v1/auth/me — joriy foydalanuvchi */
authRouter.get("/me", requireAuth, (req, res) => {
  ok(res, { user: toPublicUser(req.user!) });
});

/**
 * POST /api/v1/auth/dev-login — FAQAT lokal ishlab chiqish uchun.
 * Telegram Login Widget localhost'da ishlamaydi, shuning uchun bu yo'l bilan sinab ko'rish mumkin.
 * Production'da va ALLOW_DEV_LOGIN=true bo'lmasa umuman ro'yxatdan o'tkazilmaydi.
 */
if (env.ALLOW_DEV_LOGIN) {
  authRouter.post("/dev-login", authLimiter, validate(devLoginSchema), async (req, res) => {
    const body = valid<{ telegramId: number | string; username?: string; firstName?: string }>(res);
    await loginWithProfile(req, res, {
      telegramId: BigInt(body.telegramId),
      username: body.username,
      firstName: body.firstName,
    });
  });
}
