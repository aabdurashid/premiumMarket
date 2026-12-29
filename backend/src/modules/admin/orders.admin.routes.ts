import { Router } from "express";
import { z } from "zod";
import { valid, validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import {
  getOrderWithHistory,
  listOrdersForAdmin,
  setOrderNote,
  setOrderStatus,
} from "../orders/orders.manage.service.js";

export const adminOrdersRouter = Router();

const idParam = z.object({ id: z.uuid() });
const statuses = ["NEW", "AWAITING_PAYMENT", "PAID", "PROCESSING", "COMPLETED", "REJECTED", "CANCELLED"] as const;

const listQuery = z.object({
  status: z.enum(statuses).optional(),
  search: z.string().trim().max(64).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/** GET /api/v1/admin/orders?status=&search=&page=&limit= */
adminOrdersRouter.get("/", validate(listQuery, "query"), async (_req, res) => {
  const { items, meta } = await listOrdersForAdmin(valid<z.infer<typeof listQuery>>(res, "query"));
  ok(res, items, 200, meta);
});

/** GET /api/v1/admin/orders/:id — tafsilot, mijoz va holatlar tarixi */
adminOrdersRouter.get("/:id", validate(idParam, "params"), async (_req, res) => {
  ok(res, await getOrderWithHistory(valid<{ id: string }>(res, "params").id));
});

const statusBody = z.object({
  status: z.enum(["PROCESSING", "COMPLETED", "REJECTED"]),
  comment: z.string().trim().min(1).max(500).optional(),
});

/** PATCH /api/v1/admin/orders/:id/status — mijozga Telegram orqali xabar boradi */
adminOrdersRouter.patch("/:id/status", validate(idParam, "params"), validate(statusBody), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  const { status, comment } = valid<z.infer<typeof statusBody>>(res);
  await setOrderStatus(req, id, status, comment);
  ok(res, await getOrderWithHistory(id));
});

const noteBody = z.object({ note: z.string().trim().max(1000) });

/** PATCH /api/v1/admin/orders/:id/note — ichki izoh (mijozga ko'rinmaydi) */
adminOrdersRouter.patch("/:id/note", validate(idParam, "params"), validate(noteBody), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  await setOrderNote(req, id, valid<z.infer<typeof noteBody>>(res).note || null);
  ok(res, await getOrderWithHistory(id));
});
