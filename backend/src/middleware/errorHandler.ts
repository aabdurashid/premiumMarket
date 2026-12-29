import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

function send(res: Response, status: number, code: string, message: string, details?: unknown) {
  res.status(status).json({
    success: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    send(res, err.statusCode, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    send(
      res,
      400,
      "VALIDATION_ERROR",
      "Kiritilgan ma'lumotlar noto'g'ri",
      err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    );
    return;
  }

  // Noto'g'ri JSON yuborilganda (body-parser xatosi)
  if (err instanceof SyntaxError && "body" in err) {
    send(res, 400, "BAD_REQUEST", "Noto'g'ri JSON formati");
    return;
  }

  // Maxfiy ma'lumotlar jurnalga tushmasligi uchun faqat xabar va stack yoziladi
  console.error("[error]", err instanceof Error ? (err.stack ?? err.message) : err);
  send(
    res,
    500,
    "INTERNAL_ERROR",
    "Serverda ichki xatolik yuz berdi",
    !env.isProduction && err instanceof Error ? err.message : undefined,
  );
}
