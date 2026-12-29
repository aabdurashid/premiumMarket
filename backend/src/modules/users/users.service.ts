import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import type { User, UserRole } from "../../generated/prisma/client.js";

export interface TelegramProfile {
  telegramId: bigint;
  firstName?: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
}

export function isBootstrapAdmin(telegramId: bigint): boolean {
  return env.ADMIN_TELEGRAM_IDS.includes(telegramId);
}

/**
 * Telegram ma'lumotlari asosida foydalanuvchini topadi yoki yaratadi.
 * Rol hech qachon klientdan olinmaydi: faqat ADMIN_TELEGRAM_IDS yoki admin tomonidan beriladi.
 */
export async function upsertTelegramUser(profile: TelegramProfile): Promise<{ user: User; created: boolean }> {
  const now = new Date();
  const existing = await prisma.user.findUnique({ where: { telegramId: profile.telegramId } });

  // Bo'sh satrlar null sifatida saqlanadi
  const clean = (v?: string) => v?.trim() || null;
  const profileData = {
    username: clean(profile.username)?.replace(/^@/, "") ?? null,
    firstName: clean(profile.firstName),
    lastName: clean(profile.lastName),
    photoUrl: clean(profile.photoUrl),
    lastLoginAt: now,
  };

  if (existing) {
    const promote = existing.role !== "ADMIN" && isBootstrapAdmin(profile.telegramId);
    const user = await prisma.user.update({
      where: { id: existing.id },
      data: { ...profileData, ...(promote ? { role: "ADMIN" as UserRole } : {}) },
    });
    return { user, created: false };
  }

  const user = await prisma.user.create({
    data: {
      telegramId: profile.telegramId,
      ...profileData,
      createdAt: now,
      role: isBootstrapAdmin(profile.telegramId) ? "ADMIN" : "CUSTOMER",
    },
  });
  return { user, created: true };
}

/** API javobi uchun foydalanuvchi ma'lumotlari (BigInt -> string) */
export function toPublicUser(user: User) {
  return {
    id: user.id,
    telegramId: user.telegramId.toString(),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    photoUrl: user.photoUrl,
    role: user.role,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export function toAdminUser(user: User) {
  return { ...toPublicUser(user), isBlocked: user.isBlocked, updatedAt: user.updatedAt };
}
