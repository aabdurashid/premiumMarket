import type { Request, Response } from "express";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { hmacSha256Hex, randomToken } from "../../utils/crypto.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Bazaga faqat tokenning HMAC xeshi yoziladi — baza sizib chiqsa ham sessiyani o'g'irlab bo'lmaydi */
function hashToken(token: string): string {
  return hmacSha256Hex(env.JWT_SECRET, token);
}

export async function createSession(userId: string, req: Request) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * DAY_MS);

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
      userAgent: req.get("user-agent")?.slice(0, 512),
      ipAddress: req.ip?.slice(0, 64),
    },
  });

  return { token, expiresAt };
}

export async function findActiveSession(token: string) {
  if (token.length > 128) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null;

  // lastUsedAt ni ko'pi bilan har 5 daqiqada yangilaymiz (ortiqcha yozuvlarsiz)
  if (Date.now() - session.lastUsedAt.getTime() > 5 * 60 * 1000) {
    await prisma.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } });
  }
  return session;
}

export async function revokeSession(sessionId: string) {
  await prisma.session.updateMany({
    where: { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
  });
}
