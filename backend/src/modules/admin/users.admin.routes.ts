import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../utils/AppError.js";
import { ok } from "../../utils/response.js";
import { valid, validate } from "../../middleware/validate.js";
import { toAdminUser } from "../users/users.service.js";
import { revokeAllUserSessions } from "../auth/session.service.js";
import { writeAuditLog } from "./audit.service.js";
import type { Prisma } from "../../generated/prisma/client.js";

export const adminUsersRouter = Router();

const listQuery = z.object({
  search: z.string().trim().max(64).optional(),
  role: z.enum(["CUSTOMER", "ADMIN"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const idParam = z.object({ id: z.uuid() });

/** GET /api/v1/admin/users — mijozlar ro'yxati (qidiruv: username, ism yoki Telegram ID) */
adminUsersRouter.get("/", validate(listQuery, "query"), async (_req, res) => {
  const { search, role, page, limit } = valid<z.infer<typeof listQuery>>(res, "query");

  const where: Prisma.UserWhereInput = {};
  if (role) where.role = role;
  if (search) {
    const term = search.replace(/^@/, "");
    where.OR = [
      { username: { contains: term, mode: "insensitive" } },
      { firstName: { contains: term, mode: "insensitive" } },
      { lastName: { contains: term, mode: "insensitive" } },
      ...(/^\d{1,20}$/.test(term) ? [{ telegramId: BigInt(term) }] : []),
    ];
  }

  const [total, users] = await prisma.$transaction([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  ok(res, users.map(toAdminUser), 200, { page, limit, total, pages: Math.ceil(total / limit) });
});

/** GET /api/v1/admin/users/:id — mijoz profili */
adminUsersRouter.get("/:id", validate(idParam, "params"), async (_req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  const user = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!user) throw AppError.notFound("Foydalanuvchi topilmadi");

  ok(res, { ...toAdminUser(user), ordersCount: user._count.orders });
});

const roleBody = z.object({ role: z.enum(["CUSTOMER", "ADMIN"]) });

/** PATCH /api/v1/admin/users/:id/role — rolni o'zgartirish (faqat admin) */
adminUsersRouter.patch("/:id/role", validate(idParam, "params"), validate(roleBody), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  const { role } = valid<z.infer<typeof roleBody>>(res);

  if (id === req.user!.id) throw AppError.badRequest("O'z rolingizni o'zgartira olmaysiz");

  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) throw AppError.notFound("Foydalanuvchi topilmadi");

  const user = await prisma.user.update({ where: { id }, data: { role } });
  // Huquq kamaytirilsa, eski sessiyalar bekor qilinadi
  if (target.role === "ADMIN" && role !== "ADMIN") await revokeAllUserSessions(id);

  await writeAuditLog(req, "USER_ROLE_CHANGED", "user", id, { from: target.role, to: role });
  ok(res, toAdminUser(user));
});

const blockBody = z.object({ isBlocked: z.boolean() });

/** PATCH /api/v1/admin/users/:id/block — bloklash yoki blokdan chiqarish */
adminUsersRouter.patch("/:id/block", validate(idParam, "params"), validate(blockBody), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  const { isBlocked } = valid<z.infer<typeof blockBody>>(res);

  if (id === req.user!.id) throw AppError.badRequest("O'zingizni bloklay olmaysiz");

  const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound("Foydalanuvchi topilmadi");

  const user = await prisma.user.update({ where: { id }, data: { isBlocked } });
  if (isBlocked) await revokeAllUserSessions(id);

  await writeAuditLog(req, isBlocked ? "USER_BLOCKED" : "USER_UNBLOCKED", "user", id);
  ok(res, toAdminUser(user));
});
