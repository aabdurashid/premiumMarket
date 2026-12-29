import { Router } from "express";
import { z } from "zod";
import { requireBotSecret } from "../../middleware/botAuth.js";
import { valid, validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import { confirmLoginRequest } from "../auth/bot-login.service.js";
import { botAppRouter } from "./bot.app.routes.js";

/** Faqat Telegram bot chaqiradigan ichki API: /api/v1/internal/bot */
export const botInternalRouter = Router();
botInternalRouter.use(requireBotSecret);

const confirmSchema = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
  approve: z.boolean(),
  user: z.object({
    id: z.union([z.number().int().positive(), z.string().regex(/^\d{1,20}$/)]),
    username: z.string().max(64).nullish(),
    first_name: z.string().max(256).nullish(),
    last_name: z.string().max(256).nullish(),
    language_code: z.string().max(8).nullish(),
  }),
});

/** POST /api/v1/internal/bot/login/confirm — foydalanuvchi botda kirishni tasdiqladi yoki rad etdi */
botInternalRouter.post("/login/confirm", validate(confirmSchema), async (_req, res) => {
  const { token, approve, user } = valid<z.infer<typeof confirmSchema>>(res);
  const result = await confirmLoginRequest(
    token,
    {
      telegramId: BigInt(user.id),
      username: user.username ?? undefined,
      firstName: user.first_name ?? undefined,
      lastName: user.last_name ?? undefined,
    },
    approve,
  );
  ok(res, { result });
});

// Katalog, buyurtma, yordam, AI, bildirishnomalar va admin amallari
botInternalRouter.use(botAppRouter);
