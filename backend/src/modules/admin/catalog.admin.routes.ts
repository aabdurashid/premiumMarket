import { Router } from "express";
import { z } from "zod";
import { valid, validate } from "../../middleware/validate.js";
import { ok } from "../../utils/response.js";
import {
  createProduct,
  getProductForAdmin,
  listCategoriesForAdmin,
  listProductsForAdmin,
  productInput,
  setProductActive,
  updateProduct,
  type ProductInput,
} from "../catalog/catalog.manage.service.js";

export const adminProductsRouter = Router();
export const adminCategoriesRouter = Router();

const idParam = z.object({ id: z.uuid() });

/** GET /api/v1/admin/categories */
adminCategoriesRouter.get("/", async (_req, res) => {
  ok(res, await listCategoriesForAdmin());
});

/** GET /api/v1/admin/products — sotuvda bo'lmaganlari ham */
adminProductsRouter.get("/", async (_req, res) => {
  ok(res, await listProductsForAdmin());
});

adminProductsRouter.get("/:id", validate(idParam, "params"), async (_req, res) => {
  ok(res, await getProductForAdmin(valid<{ id: string }>(res, "params").id));
});

/** POST /api/v1/admin/products — yangi mahsulot (variantlari bilan) */
adminProductsRouter.post("/", validate(productInput), async (req, res) => {
  ok(res, await createProduct(req, valid<ProductInput>(res)), 201);
});

/** PUT /api/v1/admin/products/:id — mahsulot, variantlar va narxlarni saqlash */
adminProductsRouter.put("/:id", validate(idParam, "params"), validate(productInput), async (req, res) => {
  ok(res, await updateProduct(req, valid<{ id: string }>(res, "params").id, valid<ProductInput>(res)));
});

const activeBody = z.object({ isActive: z.boolean() });

/** PATCH /api/v1/admin/products/:id/active — sotuvga chiqarish yoki sotuvdan olish */
adminProductsRouter.patch("/:id/active", validate(idParam, "params"), validate(activeBody), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  ok(res, await setProductActive(req, id, valid<z.infer<typeof activeBody>>(res).isActive));
});
