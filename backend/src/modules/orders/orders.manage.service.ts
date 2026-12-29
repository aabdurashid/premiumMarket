import type { Request } from "express";
import { prisma } from "../../lib/prisma.js";
import type { OrderStatus, Prisma, User } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";
import { writeAuditLog } from "../admin/audit.service.js";
import { notifyAdmins, notifyUser, userLang } from "../notifications/notifications.service.js";
import { formatOrderNumber, getMyOrder, toOrderDto } from "./orders.service.js";

/** Admin qaysi holatdan qaysisiga o'tkaza oladi. To'lov holati bu yerda o'zgarmaydi. */
const ADMIN_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["PROCESSING", "REJECTED"],
  AWAITING_PAYMENT: ["PROCESSING", "REJECTED"],
  PAID: ["PROCESSING", "REJECTED"],
  PROCESSING: ["COMPLETED", "REJECTED"],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

const EVENT = {
  PROCESSING: "ORDER_PROCESSING",
  COMPLETED: "ORDER_COMPLETED",
  REJECTED: "ORDER_REJECTED",
} as const;
export type AdminTargetStatus = keyof typeof EVENT;

const include = {
  items: { orderBy: { position: "asc" as const } },
  user: true,
} satisfies Prisma.OrderInclude;
type OrderWithUser = Prisma.OrderGetPayload<{ include: typeof include }>;

function toAdminOrder(o: OrderWithUser) {
  return {
    ...toOrderDto(o),
    allowedStatuses: ADMIN_TRANSITIONS[o.status],
    adminNote: o.adminNote,
    customer: {
      id: o.user.id,
      telegramId: o.user.telegramId.toString(),
      username: o.user.username,
      firstName: o.user.firstName,
      lastName: o.user.lastName,
    },
  };
}

/** Mijoz o'z buyurtmasini bekor qiladi: faqat ish boshlanmagan va to'lanmagan bo'lsa */
export async function cancelMyOrder(user: User, orderId: string) {
  await getMyOrder(user.id, orderId); // begona buyurtma uchun 404

  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId } });
    const { count } = await tx.order.updateMany({
      where: { id: orderId, status: { in: ["NEW", "AWAITING_PAYMENT"] }, paymentStatus: { not: "PAID" } },
      data: { status: "CANCELLED" },
    });
    if (count !== 1) throw AppError.conflict("Bu buyurtmani endi bekor qilib bo'lmaydi");

    await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: order.status, toStatus: "CANCELLED", changedById: user.id, comment: "Mijoz bekor qildi" },
    });
    const number = formatOrderNumber(order.orderNumber);
    await notifyUser(tx, { id: user.id, lang: userLang(user.languageCode) }, { type: "ORDER_CANCELLED", number, orderId }, {
      skipTelegram: true,
    });
    await notifyAdmins(tx, { type: "ADMIN_ORDER_CANCELLED", number, orderId });
  });
  return getMyOrder(user.id, orderId);
}

/** Qidiruv: buyurtma raqami (PM-000123 yoki 123), username, ism yoki Telegram ID */
function searchWhere(search: string): Prisma.OrderWhereInput {
  const term = search.replace(/^@/, "");
  const text = { contains: term, mode: "insensitive" as const };
  const or: Prisma.OrderWhereInput[] = [
    { user: { username: text } },
    { user: { firstName: text } },
    { user: { lastName: text } },
  ];
  const number = /^(?:PM-)?(\d{1,9})$/i.exec(term);
  if (number) or.push({ orderNumber: Number(number[1]) });
  if (/^\d{1,18}$/.test(term)) or.push({ user: { telegramId: BigInt(term) } });
  return { OR: or };
}

export async function listOrdersForAdmin(opts: { status?: OrderStatus; search?: string; page: number; limit: number }) {
  const where: Prisma.OrderWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.search ? searchWhere(opts.search) : {}),
  };
  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include,
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    }),
  ]);
  return {
    items: orders.map(toAdminOrder),
    meta: { page: opts.page, limit: opts.limit, total, pages: Math.max(1, Math.ceil(total / opts.limit)) },
  };
}

export async function getOrderForAdmin(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include });
  if (!order) throw AppError.notFound("Buyurtma topilmadi");
  return toAdminOrder(order);
}

/** Sayt admin paneli uchun: buyurtma va uning holatlar tarixi */
export async function getOrderWithHistory(orderId: string) {
  const [order, history] = await Promise.all([
    getOrderForAdmin(orderId),
    prisma.orderStatusHistory.findMany({
      where: { orderId },
      orderBy: { createdAt: "asc" },
      include: { changedBy: { select: { firstName: true, lastName: true, username: true } } },
    }),
  ]);
  return {
    ...order,
    history: history.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      comment: h.comment,
      createdAt: h.createdAt,
      changedBy: h.changedBy,
    })),
  };
}

/** Ichki izoh: faqat adminlar ko'radi */
export async function setOrderNote(req: Request, orderId: string, note: string | null) {
  const { count } = await prisma.order.updateMany({ where: { id: orderId }, data: { adminNote: note } });
  if (count !== 1) throw AppError.notFound("Buyurtma topilmadi");
  await writeAuditLog(req, "ORDER_NOTE_CHANGED", "order", orderId);
}

export async function setOrderStatus(req: Request, orderId: string, to: AdminTargetStatus, comment?: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { user: true } });
  if (!order) throw AppError.notFound("Buyurtma topilmadi");
  const from = order.status;
  if (!ADMIN_TRANSITIONS[from].includes(to)) {
    throw AppError.conflict(`Buyurtma holatini ${from} dan ${to} ga o'zgartirib bo'lmaydi`);
  }

  await prisma.$transaction(async (tx) => {
    // Ikki admin bir vaqtda bossa, faqat birinchisi o'tadi
    const { count } = await tx.order.updateMany({ where: { id: orderId, status: from }, data: { status: to } });
    if (count !== 1) throw AppError.conflict("Buyurtma holati allaqachon o'zgargan");

    await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: from, toStatus: to, changedById: req.user!.id, comment },
    });
    await notifyUser(
      tx,
      { id: order.userId, lang: userLang(order.user.languageCode) },
      { type: EVENT[to], number: formatOrderNumber(order.orderNumber), orderId, comment },
    );
  });
  await writeAuditLog(req, "ORDER_STATUS_CHANGED", "order", orderId, { from, to, ...(comment ? { comment } : {}) });
  return getOrderForAdmin(orderId);
}

export async function orderStats() {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [customers, total, last24h, groups, openSupport] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gt: dayAgo } } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.supportConversation.count({ where: { status: "OPEN" } }),
  ]);
  return {
    customers,
    orders: total,
    ordersLast24h: last24h,
    byStatus: Object.fromEntries(groups.map((g) => [g.status, g._count._all])),
    openSupport,
  };
}
