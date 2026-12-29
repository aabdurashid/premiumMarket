import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { env } from "../../config/env.js";
import { requireAuth } from "../../middleware/auth.js";
import { valid, validate } from "../../middleware/validate.js";
import { AppError } from "../../utils/AppError.js";
import { ok } from "../../utils/response.js";
import { createOrder, getMyOrder, listMyOrders } from "./orders.service.js";

export const ordersRouter = Router();
ordersRouter.use(requireAuth);

const createLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isTest ? 1000 : 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? "anon",
  handler: (_req, _res, next) =>
    next(new AppError(429, "TOO_MANY_REQUESTS", "Juda ko'p buyurtma. Birozdan keyin urinib ko'ring.")),
});

const itemSchema = z
  .object({
    productId: z.uuid(),
    variantId: z.uuid().optional(),
    quantity: z.number().int().min(1).max(10).optional(),
    customAmount: z.number().int().positive().optional(),
    details: z.record(z.string().max(64), z.string().max(256)).optional(),
  })
  .refine((i) => !!i.variantId !== (i.customAmount !== undefined), {
    message: "Har bir mahsulot uchun yoki variant, yoki maxsus miqdor tanlanishi kerak",
  });

const createSchema = z.object({
  items: z.array(itemSchema).min(1, "Savatcha bo'sh").max(20, "Bitta buyurtmada ko'pi bilan 20 ta mahsulot"),
  acceptTerms: z.literal(true, { error: "Foydalanish shartlariga rozilik bildiring" }),
});

/** POST /api/v1/orders — yangi buyurtma */
ordersRouter.post("/", createLimiter, validate(createSchema), async (req, res) => {
  const { items } = valid<z.infer<typeof createSchema>>(res);
  const order = await createOrder(req.user!.id, { items, source: "WEBSITE" }, req.lang);
  ok(res, order, 201);
});

const statuses = ["NEW", "AWAITING_PAYMENT", "PAID", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"] as const;
const listQuery = z.object({
  status: z.enum(statuses).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

/** GET /api/v1/orders/me — mening buyurtmalarim */
ordersRouter.get("/me", validate(listQuery, "query"), async (req, res) => {
  const q = valid<z.infer<typeof listQuery>>(res, "query");
  const { items, meta } = await listMyOrders(req.user!.id, q);
  ok(res, items, 200, meta);
});

/** GET /api/v1/orders/:id — buyurtma tafsilotlari (faqat o'ziniki) */
ordersRouter.get("/:id", validate(z.object({ id: z.uuid() }), "params"), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  ok(res, await getMyOrder(req.user!.id, id));
});
