import { timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

/** Faqat bizning Telegram botimiz chaqira oladigan ichki endpointlar uchun (X-Bot-Secret sarlavhasi) */
export function requireBotSecret(req: Request, _res: Response, next: NextFunction) {
  if (!env.BOT_API_SECRET) {
    return next(new AppError(503, "SERVICE_UNAVAILABLE", "BOT_API_SECRET sozlanmagan"));
  }
  const given = Buffer.from(req.get("x-bot-secret") ?? "");
  const expected = Buffer.from(env.BOT_API_SECRET);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return next(AppError.unauthorized("Bot kaliti noto'g'ri"));
  }
  next();
}
