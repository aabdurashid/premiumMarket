import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { userLang } from "../modules/notifications/notifications.service.js";

/**
 * Bot nomidan kelgan so'rovda foydalanuvchini X-Telegram-Id bo'yicha aniqlaydi.
 * FAQAT requireBotSecret dan keyin ishlatiladi: sarlavhaga bot kaliti tufayli ishoniladi.
 */
export async function requireBotUser(req: Request, _res: Response, next: NextFunction) {
  const id = req.get("x-telegram-id") ?? "";
  if (!/^\d{1,19}$/.test(id)) throw AppError.unauthorized();
  const user = await prisma.user.findUnique({ where: { telegramId: BigInt(id) } });
  if (!user) throw AppError.unauthorized();
  if (user.isBlocked) throw AppError.forbidden("Hisobingiz bloklangan");
  req.user = user;
  req.lang = userLang(user.languageCode);
  next();
}
