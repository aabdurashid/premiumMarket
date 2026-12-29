import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF himoyasi: cookie bilan ishlaydigan holat o'zgartiruvchi so'rovlar faqat
 * ruxsat etilgan manzillardan (frontend) kelishi mumkin.
 */
export function originCheck(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  if (origin && !env.CORS_ORIGINS.includes(origin)) {
    return next(AppError.forbidden("Ruxsat etilmagan manba"));
  }
  next();
}
