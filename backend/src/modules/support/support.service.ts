import type { Request } from "express";
import { prisma } from "../../lib/prisma.js";
import type { OrderSource, Prisma, SupportStatus, User } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";
import { writeAuditLog } from "../admin/audit.service.js";
import { notifyAdmins, notifyUser, userLang } from "../notifications/notifications.service.js";

const LAST_MESSAGES = 10;

const include = {
  user: true,
  messages: { orderBy: { createdAt: "desc" as const }, take: LAST_MESSAGES },
} satisfies Prisma.SupportConversationInclude;
type Conversation = Prisma.SupportConversationGetPayload<{ include: typeof include }>;

function personName(u: User) {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || `ID ${u.telegramId}`;
  return u.username ? `${name} (@${u.username})` : name;
}

function toDto(c: Conversation) {
  return {
    id: c.id,
    status: c.status,
    customer: { name: personName(c.user), telegramId: c.user.telegramId.toString() },
    updatedAt: c.updatedAt,
    // Eskidan yangiga
    messages: [...c.messages].reverse().map((m) => ({
      fromCustomer: m.senderId === c.userId,
      text: m.message,
      createdAt: m.createdAt,
    })),
  };
}

/** Mijoz xabari: ochiq murojaat bo'lsa o'shanga qo'shiladi, bo'lmasa yangisi ochiladi */
export async function sendCustomerMessage(user: User, text: string, source: OrderSource) {
  return prisma.$transaction(async (tx) => {
    const open = await tx.supportConversation.findFirst({
      where: { userId: user.id, status: "OPEN" },
      orderBy: { updatedAt: "desc" },
    });
    const conversation = open
      ? await tx.supportConversation.update({ where: { id: open.id }, data: { updatedAt: new Date() } })
      : await tx.supportConversation.create({ data: { userId: user.id, subject: text.slice(0, 100) } });

    await tx.supportMessage.create({
      data: { conversationId: conversation.id, senderId: user.id, message: text, source },
    });
    await notifyAdmins(tx, { type: "ADMIN_SUPPORT_MESSAGE", conversationId: conversation.id, from: personName(user), text });
    return { conversationId: conversation.id, isNew: !open };
  });
}

/** Mijozning ochiq murojaati (oxirgi xabarlari bilan) */
export async function getMyConversation(userId: string) {
  const c = await prisma.supportConversation.findFirst({
    where: { userId, status: "OPEN" },
    orderBy: { updatedAt: "desc" },
    include,
  });
  return c ? toDto(c) : null;
}

export async function listConversations(opts: { status: SupportStatus; page: number; limit: number }) {
  const where = { status: opts.status };
  const [total, rows] = await prisma.$transaction([
    prisma.supportConversation.count({ where }),
    prisma.supportConversation.findMany({
      where,
      include: { ...include, messages: { ...include.messages, take: 1 } },
      orderBy: { updatedAt: "desc" },
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    }),
  ]);
  return {
    items: rows.map(toDto),
    meta: { page: opts.page, limit: opts.limit, total, pages: Math.max(1, Math.ceil(total / opts.limit)) },
  };
}

export async function getConversation(id: string) {
  const c = await prisma.supportConversation.findUnique({ where: { id }, include });
  if (!c) throw AppError.notFound("Murojaat topilmadi");
  return toDto(c);
}

/** Admin javobi. Yopilgan murojaatga javob yozilsa, u qayta ochiladi. */
export async function replyAsAdmin(req: Request, id: string, text: string, source: OrderSource) {
  const admin = req.user!;
  await prisma.$transaction(async (tx) => {
    const c = await tx.supportConversation.findUnique({ where: { id }, include: { user: true } });
    if (!c) throw AppError.notFound("Murojaat topilmadi");
    await tx.supportMessage.create({ data: { conversationId: id, senderId: admin.id, message: text, source } });
    await tx.supportConversation.update({
      where: { id },
      data: { status: "OPEN", closedAt: null, assignedToId: c.assignedToId ?? admin.id, updatedAt: new Date() },
    });
    await notifyUser(tx, { id: c.userId, lang: userLang(c.user.languageCode) }, { type: "SUPPORT_REPLY", conversationId: id, text });
  });
  await writeAuditLog(req, "SUPPORT_REPLIED", "support_conversation", id);
  return getConversation(id);
}

export async function closeConversation(req: Request, id: string) {
  const { count } = await prisma.supportConversation.updateMany({
    where: { id, status: "OPEN" },
    data: { status: "CLOSED", closedAt: new Date() },
  });
  if (count === 1) await writeAuditLog(req, "SUPPORT_CLOSED", "support_conversation", id);
  return getConversation(id); // yo'q bo'lsa 404
}
