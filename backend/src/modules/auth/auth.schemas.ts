import { z } from "zod";

const scalar = z.union([z.string().max(512), z.number()]);

/** Telegram widget ma'lumotlari. Imzo tekshiruvi uchun barcha maydonlar o'zgarishsiz saqlanadi. */
export const telegramAuthSchema = z
  .object({
    id: z.union([z.number().int().positive(), z.string().regex(/^\d{1,20}$/)]),
    first_name: z.string().max(256).optional(),
    last_name: z.string().max(256).optional(),
    username: z.string().max(64).optional(),
    photo_url: z.string().max(512).optional(),
    auth_date: z.union([z.number().int().positive(), z.string().regex(/^\d{1,12}$/)]),
    hash: z.string().regex(/^[a-fA-F0-9]{64}$/),
  })
  .catchall(scalar);

export const devLoginSchema = z.object({
  telegramId: z.union([z.number().int().positive(), z.string().regex(/^\d{1,20}$/)]),
  username: z.string().max(64).optional(),
  firstName: z.string().max(128).optional(),
});
