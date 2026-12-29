import { Router, type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { isLang } from "../../i18n/lang.js";
import { requireAdmin } from "../../middleware/auth.js";
import { requireBotUser } from "../../middleware/botUser.js";
import { valid, validate } from "../../middleware/validate.js";
import { AppError } from "../../utils/AppError.js";
import { ok } from "../../utils/response.js";
import { askAi } from "../ai/ai.service.js";
import { getProduct, listCategories, listProducts } from "../catalog/catalog.service.js";
import { pendingTelegram, reportTelegram, userLang } from "../notifications/notifications.service.js";
import {
  cancelMyOrder,
  getOrderForAdmin,
  listOrdersForAdmin,
  orderStats,
  setOrderStatus,
} from "../orders/orders.manage.service.js";
import { createOrder, getMyOrder, listMyOrders } from "../orders/orders.service.js";
import {
  closeConversation,
  getConversation,
  getMyConversation,
  listConversations,
  replyAsAdmin,
  sendCustomerMessage,
} from "../support/support.service.js";
import { isBootstrapAdmin } from "../users/users.service.js";

/** Telegram bot uchun do'kon API'si. bot.routes.ts ichida, requireBotSecret dan keyin ulanadi. */
export const botAppRouter = Router();

const idParam = z.object({ id: z.uuid() });
const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(5),
};
const text = z.object({ message: z.string().trim().min(1).max(2000) });
const statuses = ["NEW", "AWAITING_PAYMENT", "PAID", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"] as const;

/** Barcha so'rovlar bitta IP'dan (botdan) keladi, shuning uchun cheklov foydalanuvchi bo'yicha */
const perUser = (limit: number, windowSec: number) =>
  rateLimit({
    windowMs: windowSec * 1000,
    limit: env.isTest ? 1000 : limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req: Request) => req.user!.id,
    handler: (_req, _res, next) => next(new AppError(429, "TOO_MANY_REQUESTS", "Juda ko'p so'rov. Birozdan keyin urinib ko'ring.")),
  });

// ───────────── Foydalanuvchi ─────────────

const syncSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().max(64).nullish(),
  first_name: z.string().max(256).nullish(),
  last_name: z.string().max(256).nullish(),
  language_code: z.string().max(16).nullish(),
});

/** POST /users/sync — botga yozgan foydalanuvchini yaratadi yoki ismini yangilaydi */
botAppRouter.post("/users/sync", validate(syncSchema), async (_req, res) => {
  const u = valid<z.infer<typeof syncSchema>>(res);
  const telegramId = BigInt(u.id);
  const profile = {
    username: u.username || null,
    firstName: u.first_name?.slice(0, 128) || null,
    lastName: u.last_name?.slice(0, 128) || null,
  };
  const code = u.language_code?.toLowerCase().split("-")[0];
  const lang = isLang(code) ? code : "uz";
  const admin = isBootstrapAdmin(telegramId);

  let user = await prisma.user.upsert({
    where: { telegramId },
    update: { ...profile, ...(admin ? { role: "ADMIN" as const } : {}) },
    create: { telegramId, ...profile, languageCode: lang, role: admin ? "ADMIN" : "CUSTOMER" },
  });
  // Til hali tanlanmagan bo'lsa, Telegram tili olinadi. Tanlangani o'zgartirilmaydi.
  if (!user.languageCode) user = await prisma.user.update({ where: { id: user.id }, data: { languageCode: lang } });
  ok(res, { role: user.role, isBlocked: user.isBlocked, lang: userLang(user.languageCode) });
});

// ───────────── Bildirishnomalar navbati ─────────────

botAppRouter.get("/notifications/pending", async (_req, res) => {
  ok(res, await pendingTelegram());
});

const reportSchema = z.object({ status: z.enum(["SENT", "FAILED", "UNREACHABLE"]) });
botAppRouter.post("/notifications/:id/result", validate(idParam, "params"), validate(reportSchema), async (_req, res) => {
  await reportTelegram(valid<{ id: string }>(res, "params").id, valid<z.infer<typeof reportSchema>>(res).status);
  ok(res, { saved: true });
});

// ───────────── Quyidagilar aniq foydalanuvchi nomidan ─────────────
botAppRouter.use(requireBotUser);

const langSchema = z.object({ languageCode: z.enum(["uz", "ru", "en"]) });
botAppRouter.patch("/users/language", validate(langSchema), async (req, res) => {
  const data = valid<z.infer<typeof langSchema>>(res);
  await prisma.user.update({ where: { id: req.user!.id }, data });
  ok(res, { lang: data.languageCode });
});

botAppRouter.get("/categories", async (req, res) => {
  ok(res, await listCategories(req.lang));
});

const productsQuery = z.object({ category: z.uuid() });
botAppRouter.get("/products", validate(productsQuery, "query"), async (req, res) => {
  const { category } = valid<z.infer<typeof productsQuery>>(res, "query");
  const { items } = await listProducts({ category, sort: "default", page: 1, limit: 50 }, req.lang);
  ok(res, items);
});

botAppRouter.get("/products/:id", validate(idParam, "params"), async (req, res) => {
  const product = await getProduct(valid<{ id: string }>(res, "params").id, req.lang);
  if (!product) throw AppError.notFound("Mahsulot topilmadi");
  ok(res, product);
});

const orderSchema = z
  .object({
    productId: z.uuid(),
    variantId: z.uuid().optional(),
    customAmount: z.number().int().positive().optional(),
    details: z.record(z.string().max(64), z.string().max(256)).optional(),
  })
  .refine((i) => !!i.variantId !== (i.customAmount !== undefined), { message: "Variant yoki maxsus miqdor tanlanishi kerak" });

/** POST /orders — mijoz botda shartlarga rozilik matni ostidagi "Tasdiqlash" ni bosganda */
botAppRouter.post("/orders", perUser(10, 60), validate(orderSchema), async (req, res) => {
  const item = valid<z.infer<typeof orderSchema>>(res);
  ok(res, await createOrder(req.user!.id, { items: [item], source: "TELEGRAM_BOT" }, req.lang), 201);
});

const pageQuery = z.object(paging);
botAppRouter.get("/orders", validate(pageQuery, "query"), async (req, res) => {
  const { items, meta } = await listMyOrders(req.user!.id, valid<z.infer<typeof pageQuery>>(res, "query"));
  ok(res, items, 200, meta);
});

botAppRouter.get("/orders/:id", validate(idParam, "params"), async (req, res) => {
  ok(res, await getMyOrder(req.user!.id, valid<{ id: string }>(res, "params").id));
});

botAppRouter.post("/orders/:id/cancel", validate(idParam, "params"), async (req, res) => {
  ok(res, await cancelMyOrder(req.user!, valid<{ id: string }>(res, "params").id));
});

botAppRouter.get("/support", async (req, res) => {
  ok(res, await getMyConversation(req.user!.id));
});

botAppRouter.post("/support", perUser(20, 60), validate(text), async (req, res) => {
  ok(res, await sendCustomerMessage(req.user!, valid<z.infer<typeof text>>(res).message, "TELEGRAM_BOT"), 201);
});

const aiSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(8).default([]),
});
botAppRouter.post("/ai", perUser(20, 600), validate(aiSchema), async (req, res) => {
  const { message, history } = valid<z.infer<typeof aiSchema>>(res);
  ok(res, { answer: await askAi(message, history, req.lang) });
});

// ───────────── Administrator ─────────────
const admin = Router();
admin.use(requireAdmin);
botAppRouter.use("/admin", admin);

admin.get("/stats", async (_req, res) => {
  ok(res, await orderStats());
});

const adminOrders = z.object({ ...paging, status: z.enum(statuses).optional() });
admin.get("/orders", validate(adminOrders, "query"), async (_req, res) => {
  const { items, meta } = await listOrdersForAdmin(valid<z.infer<typeof adminOrders>>(res, "query"));
  ok(res, items, 200, meta);
});

admin.get("/orders/:id", validate(idParam, "params"), async (_req, res) => {
  ok(res, await getOrderForAdmin(valid<{ id: string }>(res, "params").id));
});

const statusSchema = z.object({
  status: z.enum(["PROCESSING", "COMPLETED", "REJECTED"]),
  comment: z.string().trim().min(1).max(500).optional(),
});
admin.patch("/orders/:id/status", validate(idParam, "params"), validate(statusSchema), async (req, res) => {
  const { status, comment } = valid<z.infer<typeof statusSchema>>(res);
  ok(res, await setOrderStatus(req, valid<{ id: string }>(res, "params").id, status, comment));
});

const supportQuery = z.object({ ...paging, status: z.enum(["OPEN", "CLOSED"]).default("OPEN") });
admin.get("/support", validate(supportQuery, "query"), async (_req, res) => {
  const { items, meta } = await listConversations(valid<z.infer<typeof supportQuery>>(res, "query"));
  ok(res, items, 200, meta);
});

admin.get("/support/:id", validate(idParam, "params"), async (_req, res) => {
  ok(res, await getConversation(valid<{ id: string }>(res, "params").id));
});

admin.post("/support/:id/reply", validate(idParam, "params"), validate(text), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  ok(res, await replyAsAdmin(req, id, valid<z.infer<typeof text>>(res).message, "TELEGRAM_BOT"));
});

admin.post("/support/:id/close", validate(idParam, "params"), async (req, res) => {
  ok(res, await closeConversation(req, valid<{ id: string }>(res, "params").id));
});
