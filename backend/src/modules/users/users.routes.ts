import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { valid, validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import { toPublicUser } from "./users.service.js";

export const usersRouter = Router();
usersRouter.use(requireAuth);

async function profile(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { _count: { select: { orders: true } } },
  });
  return { ...toPublicUser(user), languageCode: user.languageCode, ordersCount: user._count.orders };
}

/** GET /api/v1/users/me — profil ma'lumotlari */
usersRouter.get("/me", async (req, res) => {
  ok(res, await profile(req.user!.id));
});

/**
 * PATCH /api/v1/users/me — profilni yangilash.
 * Ism, username va rasm Telegram'dan olinadi (har kirishda yangilanadi), shuning uchun
 * bu yerda faqat sayt sozlamalari o'zgartiriladi. Rol va Telegram ID o'zgartirilmaydi.
 */
const updateSchema = z.strictObject({
  languageCode: z.enum(["uz", "ru", "en"]),
});

usersRouter.patch("/me", validate(updateSchema), async (req, res) => {
  const data = valid<z.infer<typeof updateSchema>>(res);
  await prisma.user.update({ where: { id: req.user!.id }, data });
  ok(res, await profile(req.user!.id));
});
