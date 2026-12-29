import { prisma } from "../../lib/prisma.js";
import type { NotificationType, OrderSource, Prisma } from "../../generated/prisma/client.js";
import { isLang, type Lang } from "../../i18n/lang.js";

/**
 * Bildirishnomalar bazaga yoziladi va shu jadvalning o'zi Telegram uchun navbat vazifasini bajaradi:
 * bot yuborilmaganlarini olib, foydalanuvchiga jo'natadi va natijani qaytaradi.
 * Shu sabab bot vaqtincha o'chib qolsa ham xabar yo'qolmaydi.
 */
export type NotificationEvent =
  | {
      type: "ORDER_CREATED" | "ORDER_PROCESSING" | "ORDER_COMPLETED" | "ORDER_REJECTED" | "ORDER_CANCELLED";
      number: string;
      orderId: string;
      amount?: string;
      comment?: string;
    }
  | { type: "SUPPORT_REPLY"; conversationId: string; text: string }
  | { type: "ADMIN_NEW_ORDER"; number: string; amount: string; orderId: string; source: OrderSource }
  | { type: "ADMIN_ORDER_CANCELLED"; number: string; orderId: string }
  | { type: "ADMIN_SUPPORT_MESSAGE"; conversationId: string; from: string; text: string };

type Db = Prisma.TransactionClient;

/** Tarjima: [en, uz, ru] */
const pick = (lang: Lang, en: string, uz: string, ru: string) => (lang === "uz" ? uz : lang === "ru" ? ru : en);

function render(e: NotificationEvent, lang: Lang): { title: string; message: string } {
  const p = (en: string, uz: string, ru: string) => pick(lang, en, uz, ru);
  switch (e.type) {
    case "ORDER_CREATED":
      return {
        title: p(`Order ${e.number} received`, `Buyurtma ${e.number} qabul qilindi`, `Заказ ${e.number} принят`),
        message: p(
          `Total: ${e.amount}. The administrator will contact you soon.`,
          `Summa: ${e.amount}. Administrator tez orada siz bilan bog'lanadi.`,
          `Сумма: ${e.amount}. Администратор скоро свяжется с вами.`,
        ),
      };
    case "ORDER_PROCESSING":
      return {
        title: p(`Order ${e.number} is in progress`, `Buyurtma ${e.number} bajarilmoqda`, `Заказ ${e.number} выполняется`),
        message: p("We have started working on your order.", "Buyurtmangiz ustida ish boshlandi.", "Мы начали выполнять ваш заказ."),
      };
    case "ORDER_COMPLETED":
      return {
        title: p(`Order ${e.number} completed`, `Buyurtma ${e.number} bajarildi`, `Заказ ${e.number} выполнен`),
        message: p("Thank you for your order!", "Xaridingiz uchun rahmat!", "Спасибо за покупку!"),
      };
    case "ORDER_REJECTED":
      return {
        title: p(`Order ${e.number} was rejected`, `Buyurtma ${e.number} rad etildi`, `Заказ ${e.number} отклонён`),
        message: e.comment
          ? p(`Reason: ${e.comment}`, `Sababi: ${e.comment}`, `Причина: ${e.comment}`)
          : p("Contact support for details.", "Batafsil ma'lumot uchun yordam bo'limiga yozing.", "Подробности — в поддержке."),
      };
    case "ORDER_CANCELLED":
      return {
        title: p(`Order ${e.number} cancelled`, `Buyurtma ${e.number} bekor qilindi`, `Заказ ${e.number} отменён`),
        message: p("The order was cancelled at your request.", "Buyurtma sizning so'rovingiz bilan bekor qilindi.", "Заказ отменён по вашему запросу."),
      };
    case "SUPPORT_REPLY":
      return { title: p("Support reply", "Yordam xizmati javobi", "Ответ поддержки"), message: e.text };
    case "ADMIN_NEW_ORDER": {
      const from = e.source === "TELEGRAM_BOT" ? p("Telegram bot", "Telegram bot", "Telegram-бот") : p("website", "sayt", "сайт");
      return {
        title: p(`New order ${e.number}`, `Yangi buyurtma ${e.number}`, `Новый заказ ${e.number}`),
        message: p(`Total: ${e.amount} (${from})`, `Summa: ${e.amount} (${from})`, `Сумма: ${e.amount} (${from})`),
      };
    }
    case "ADMIN_ORDER_CANCELLED":
      return {
        title: p(`Order ${e.number} cancelled`, `Buyurtma ${e.number} bekor qilindi`, `Заказ ${e.number} отменён`),
        message: p("Cancelled by the customer.", "Mijoz bekor qildi.", "Отменён клиентом."),
      };
    case "ADMIN_SUPPORT_MESSAGE":
      return {
        title: p(`Support message from ${e.from}`, `Yangi murojaat: ${e.from}`, `Обращение от ${e.from}`),
        message: e.text,
      };
  }
}

function eventData(e: NotificationEvent): Prisma.InputJsonValue {
  return "orderId" in e ? { orderId: e.orderId } : { conversationId: e.conversationId };
}

function row(userId: string, lang: Lang, e: NotificationEvent, skipTelegram: boolean) {
  const { title, message } = render(e, lang);
  return {
    userId,
    type: e.type as NotificationType,
    title: title.slice(0, 200),
    message,
    data: eventData(e),
    telegramSentAt: skipTelegram ? new Date() : null,
  };
}

export async function notifyUser(
  db: Db,
  user: { id: string; lang: Lang },
  event: NotificationEvent,
  opts: { skipTelegram?: boolean } = {},
) {
  await db.notification.create({ data: row(user.id, user.lang, event, opts.skipTelegram ?? false) });
}

/** Barcha faol administratorlarga. Har biriga o'z tilida. */
export async function notifyAdmins(db: Db, event: NotificationEvent) {
  const admins = await db.user.findMany({
    where: { role: "ADMIN", isBlocked: false },
    select: { id: true, languageCode: true },
  });
  if (admins.length === 0) return;
  await db.notification.createMany({ data: admins.map((a) => row(a.id, userLang(a.languageCode), event, false)) });
}

/** Foydalanuvchi tili: tanlanmagan bo'lsa o'zbekcha (bot va Telegram xabarlari uchun) */
export function userLang(code: string | null | undefined): Lang {
  return isLang(code) ? code : "uz";
}

const MAX_ATTEMPTS = 5;
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Bot navbati: hali Telegram'ga yuborilmagan xabarlar */
export async function pendingTelegram(limit = 30) {
  const rows = await prisma.notification.findMany({
    where: {
      telegramSentAt: null,
      telegramAttempts: { lt: MAX_ATTEMPTS },
      createdAt: { gt: new Date(Date.now() - MAX_AGE_MS) },
      user: { isBlocked: false },
    },
    orderBy: [{ telegramAttempts: "asc" }, { createdAt: "asc" }],
    take: limit,
    include: { user: { select: { telegramId: true, languageCode: true } } },
  });
  return rows.map((n) => ({
    id: n.id,
    telegramId: n.user.telegramId.toString(),
    lang: userLang(n.user.languageCode),
    type: n.type,
    title: n.title,
    message: n.message,
    data: n.data,
  }));
}

export type DeliveryStatus = "SENT" | "FAILED" | "UNREACHABLE";

/** UNREACHABLE — foydalanuvchi botni bloklagan yoki hali ochmagan: qayta urinilmaydi */
export async function reportTelegram(id: string, status: DeliveryStatus) {
  await prisma.notification.updateMany({
    where: { id, telegramSentAt: null },
    data:
      status === "SENT"
        ? { telegramSentAt: new Date() }
        : { telegramAttempts: status === "UNREACHABLE" ? MAX_ATTEMPTS : { increment: 1 } },
  });
}
