import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { findActiveSession } from "../modules/auth/session.service.js";
import type { User } from "../generated/prisma/client.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: User;
    sessionId?: string;
  }
}

/** Cookie'dagi sessiyani tekshirib, req.user ni to'ldiradi (majburiy emas). */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token: string | undefined = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (token) {
    const session = await findActiveSession(token);
    if (session && !session.user.isBlocked) {
      req.user = session.user;
      req.sessionId = session.id;
    }
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(AppError.unauthorized());
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(AppError.unauthorized());
  if (req.user.role !== "ADMIN") return next(AppError.forbidden());
  next();
}
