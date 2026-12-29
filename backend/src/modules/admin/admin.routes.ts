import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.js";
import { ok } from "../../utils/response.js";
import { orderStats } from "../orders/orders.manage.service.js";
import { adminCategoriesRouter, adminProductsRouter } from "./catalog.admin.routes.js";
import { adminOrdersRouter } from "./orders.admin.routes.js";
import { adminUsersRouter } from "./users.admin.routes.js";

export const adminRouter = Router();

// Barcha /admin yo'llari faqat ADMIN roli uchun
adminRouter.use(requireAdmin);
adminRouter.use("/users", adminUsersRouter);
adminRouter.use("/orders", adminOrdersRouter);
adminRouter.use("/products", adminProductsRouter);
adminRouter.use("/categories", adminCategoriesRouter);

/** GET /api/v1/admin/dashboard — umumiy ko'rsatkichlar */
adminRouter.get("/dashboard", async (_req, res) => {
  ok(res, await orderStats());
});
