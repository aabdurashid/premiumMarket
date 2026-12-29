import type { Request } from "express";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { hmacSha256Hex, randomToken, safeEqualHex } from "../../utils/crypto.js";
import { upsertTelegramUser, type TelegramProfile } from "../users/users.service.js";

/**
 * Telegram bot orqali kirish oqimi:
 *  1. Sayt: startLoginRequest() -> t.me/<bot>?start=login_<token> havolasi + brauzerga maxfiy cookie
 *  2. Foydalanuvchi botda "Tasdiqlash" ni bosadi -> bot confirmLoginRequest() ni chaqiradi
 *  3. Sayt har 2 soniyada pollLoginRequest() ni so'raydi -> tasdiqlangan bo'lsa sessiya ochiladi
 */

export const LOGIN_START_PREFIX = "login_";
export const LOGIN_COOKIE_NAME = "pm_login";

const hash = (value: string) => hmacSha256Hex(env.JWT_SECRET, value);

export function botLoginConfigured(): boolean {
  return Boolean(env.TELEGRAM_BOT_USERNAME && env.BOT_API_SECRET);
}

export async function startLoginRequest(req: Request) {
  if (!botLoginConfigured()) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Telegram orqali kirish hali sozlanmagan");
  }

  // Telegram start parametri: faqat A-Z a-z 0-9 _ -, ko'pi bilan 64 belgi
  const token = randomToken(24); // 32 belgi
  const pollSecret = randomToken(32);
  const expiresAt = new Date(Date.now() + env.LOGIN_REQUEST_TTL * 1000);

  const request = await prisma.loginRequest.create({
    data: {
      tokenHash: hash(token),
      pollSecretHash: hash(pollSecret),
      expiresAt,
      ipAddress: req.ip?.slice(0, 64),
      userAgent: req.get("user-agent")?.slice(0, 512),
    },
  });

  return {
    requestId: request.id,
    pollSecret,
    expiresAt,
    telegramUrl: `https://t.me/${env.TELEGRAM_BOT_USERNAME}?start=${LOGIN_START_PREFIX}${token}`,
  };
}

export type ConfirmResult = "CONFIRMED" | "REJECTED" | "EXPIRED" | "NOT_FOUND" | "BLOCKED";

/** Bot chaqiradi: foydalanuvchi botda tasdiqladi yoki rad etdi */
export async function confirmLoginRequest(
  token: string,
  profile: TelegramProfile,
  approve: boolean,
): Promise<ConfirmResult> {
  const request = await prisma.loginRequest.findUnique({ where: { tokenHash: hash(token) } });
  if (!request) return "NOT_FOUND";
  if (request.status !== "PENDING" || request.expiresAt <= new Date()) return "EXPIRED";

  if (!approve) {
    await prisma.loginRequest.updateMany({
      where: { id: request.id, status: "PENDING" },
      data: { status: "REJECTED" },
    });
    return "REJECTED";
  }

  const { user } = await upsertTelegramUser(profile);
  if (user.isBlocked) {
    await prisma.loginRequest.updateMany({
      where: { id: request.id, status: "PENDING" },
      data: { status: "REJECTED" },
    });
    return "BLOCKED";
  }

  // Faqat PENDING holatdagisini o'zgartiramiz (ikki marta bosilsa ham bir marta ishlaydi)
  const { count } = await prisma.loginRequest.updateMany({
    where: { id: request.id, status: "PENDING", expiresAt: { gt: new Date() } },
    data: { status: "CONFIRMED", userId: user.id, confirmedAt: new Date() },
  });
  return count === 1 ? "CONFIRMED" : "EXPIRED";
}

export type PollResult =
  | { status: "PENDING" | "REJECTED" | "EXPIRED" }
  | { status: "CONFIRMED"; userId: string };

/** Sayt chaqiradi: so'rov holatini tekshiradi; tasdiqlangan bo'lsa uni bir martalik "ishlatadi" */
export async function pollLoginRequest(requestId: string, pollSecret: string | undefined): Promise<PollResult> {
  const request = await prisma.loginRequest.findUnique({ where: { id: requestId } });

  // So'rov faqat uni boshlagan brauzer tomonidan tekshirilishi mumkin
  if (!request || !pollSecret || !safeEqualHex(hash(pollSecret), request.pollSecretHash)) {
    throw AppError.notFound("Kirish so'rovi topilmadi");
  }

  if (request.status === "REJECTED") return { status: "REJECTED" };
  if (request.status === "CONSUMED") return { status: "EXPIRED" };
  if (request.status === "PENDING") {
    return request.expiresAt <= new Date() ? { status: "EXPIRED" } : { status: "PENDING" };
  }

  // CONFIRMED -> CONSUMED (bir martalik)
  const { count } = await prisma.loginRequest.updateMany({
    where: { id: request.id, status: "CONFIRMED" },
    data: { status: "CONSUMED" },
  });
  if (count !== 1 || !request.userId) return { status: "EXPIRED" };
  return { status: "CONFIRMED", userId: request.userId };
}
