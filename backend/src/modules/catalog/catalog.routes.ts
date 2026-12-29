import { Router } from "express";
import { z } from "zod";
import { AppError } from "../../utils/AppError.js";
import { ok } from "../../utils/response.js";
import { valid, validate } from "../../middleware/validate.js";
import { getProduct, listCategories, listProducts, type ProductFilters } from "./catalog.service.js";

export const categoriesRouter = Router();
export const productsRouter = Router();

/** GET /api/v1/categories */
categoriesRouter.get("/", async (req, res) => {
  ok(res, await listCategories(req.lang));
});

const money = z.coerce.number().min(0).max(1e12);
const listQuery = z
  .object({
    category: z.string().trim().max(128).optional(),
    search: z.string().trim().max(100).optional(),
    minPrice: money.optional(),
    maxPrice: money.optional(),
    featured: z
      .enum(["true", "false"])
      .optional()
      .transform((v) => v === "true"),
    sort: z.enum(["default", "price_asc", "price_desc", "name"]).default("default"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: "Eng kam narx eng ko'p narxdan katta bo'lmasligi kerak",
    path: ["minPrice"],
  });

/** GET /api/v1/products?category=&search=&minPrice=&maxPrice=&featured=&sort=&page=&limit= */
productsRouter.get("/", validate(listQuery, "query"), async (req, res) => {
  const filters = valid<ProductFilters>(res, "query");
  const { items, meta } = await listProducts({ ...filters, search: filters.search || undefined, category: filters.category || undefined }, req.lang);
  ok(res, items, 200, meta);
});

/** GET /api/v1/products/:id — ID (UUID) yoki slug bo'yicha */
productsRouter.get("/:id", validate(z.object({ id: z.string().min(1).max(200) }), "params"), async (req, res) => {
  const { id } = valid<{ id: string }>(res, "params");
  const product = await getProduct(id, req.lang);
  if (!product) throw AppError.notFound("Mahsulot topilmadi");
  ok(res, product);
});
