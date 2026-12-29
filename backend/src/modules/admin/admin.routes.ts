import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.js";
import { adminUsersRouter } from "./users.admin.routes.js";

export const adminRouter = Router();

// Barcha /admin yo'llari faqat ADMIN roli uchun
adminRouter.use(requireAdmin);
adminRouter.use("/users", adminUsersRouter);
