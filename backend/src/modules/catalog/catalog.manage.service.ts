import type { Request } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { Category, Product, ProductVariant } from "../../generated/prisma/client.js";
import type { Translations } from "../../i18n/lang.js";
import { AppError } from "../../utils/AppError.js";
import { writeAuditLog } from "../admin/audit.service.js";
import { FIELD_KEYS } from "./fields.js";

// ───────────── Kiruvchi ma'lumotlar ─────────────

/** O'zbekcha matn majburiy (asosiy), qolganlari bo'sh bo'lsa saytda o'zbekchasi ko'rinadi */
const localized = (max: number) =>
  z.object({
    uz: z.string().trim().min(1).max(max),
    ru: z.string().trim().max(max).default(""),
    en: z.string().trim().max(max).default(""),
  });
const optionalLocalized = (max: number) => localized(max).extend({ uz: z.string().trim().max(max).default("") });

/** Narxlar butun so'mda */
const price = z.number().int().positive().max(1_000_000_000);
const count = z.number().int().positive().max(100_000_000);

const variantInput = z.object({
  /** Bor bo'lsa — mavjud variant yangilanadi, bo'lmasa — yangisi qo'shiladi */
  id: z.uuid().optional(),
  name: localized(128),
  price,
  durationMonths: z.number().int().positive().max(120).nullable(),
  quantity: count.nullable(),
  isActive: z.boolean(),
});

export const productInput = z
  .object({
    categoryId: z.uuid(),
    name: localized(200),
    shortDescription: optionalLocalized(300),
    description: optionalLocalized(5000),
    imageUrl: z.url({ protocol: /^https$/ }).max(1000).nullable(),
    isFeatured: z.boolean(),
    isActive: z.boolean(),
    requiredFields: z.array(z.enum(FIELD_KEYS)).max(FIELD_KEYS.length),
    custom: z
      .object({ unitPrice: price, min: count, max: count })
      .refine((c) => c.min <= c.max, { path: ["max"], message: "Eng ko'p miqdor eng kamidan kichik bo'lmasligi kerak" })
      .nullable(),
    variants: z.array(variantInput).max(100),
  })
  .refine((p) => !p.isActive || p.custom !== null || p.variants.some((v) => v.isActive), {
    path: ["variants"],
    message: "Sotuvdagi mahsulotda kamida bitta faol variant yoki maxsus miqdor bo'lishi kerak",
  });
export type ProductInput = z.infer<typeof productInput>;
type LocalizedText = { uz: string; ru: string; en: string };

// ───────────── Tarjimalar ─────────────

/** { name: {uz,ru,en}, ... } -> translations ustuni: { ru: { name }, en: { name } } */
function toTranslations(fields: Record<string, LocalizedText>): Prisma.InputJsonObject {
  const pick = (lang: "ru" | "en") =>
    Object.fromEntries(Object.entries(fields).filter(([, v]) => v[lang]).map(([k, v]) => [k, v[lang]]));
  return { ru: pick("ru"), en: pick("en") };
}

function fromTranslations(base: string | null, translations: unknown, field: string): LocalizedText {
  const tr = (translations ?? {}) as Translations;
  return { uz: base ?? "", ru: tr.ru?.[field] ?? "", en: tr.en?.[field] ?? "" };
}

// ───────────── O'qish ─────────────

const include = {
  category: true,
  variants: { orderBy: [{ sortOrder: "asc" as const }, { createdAt: "asc" as const }] },
} satisfies Prisma.ProductInclude;

function toDto(p: Product & { category: Category; variants: ProductVariant[] }) {
  return {
    id: p.id,
    slug: p.slug,
    category: { id: p.category.id, slug: p.category.slug, name: fromTranslations(p.category.name, p.category.translations, "name") },
    name: fromTranslations(p.name, p.translations, "name"),
    shortDescription: fromTranslations(p.shortDescription, p.translations, "shortDescription"),
    description: fromTranslations(p.description, p.translations, "description"),
    imageUrl: p.imageUrl,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    requiredFields: p.requiredFields,
    custom:
      p.allowCustomQuantity && p.unitPrice
        ? { unitPrice: p.unitPrice.toNumber(), min: p.minQuantity ?? 1, max: p.maxQuantity ?? 1_000_000 }
        : null,
    variants: p.variants.map((v) => ({
      id: v.id,
      name: fromTranslations(v.name, v.translations, "name"),
      price: v.price.toNumber(),
      currency: v.currency,
      durationMonths: v.durationMonths,
      quantity: v.quantity,
      isActive: v.isActive,
    })),
    updatedAt: p.updatedAt,
  };
}

export async function listCategoriesForAdmin() {
  const rows = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return rows.map((c) => ({ id: c.id, slug: c.slug, isActive: c.isActive, name: fromTranslations(c.name, c.translations, "name") }));
}

/** Sotuvda bo'lmaganlari ham (katalog kichik — sahifalanmaydi) */
export async function listProductsForAdmin() {
  const rows = await prisma.product.findMany({
    include,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
  });
  return rows.map(toDto);
}

export async function getProductForAdmin(id: string) {
  const p = await prisma.product.findUnique({ where: { id }, include });
  if (!p) throw AppError.notFound("Mahsulot topilmadi");
  return toDto(p);
}

// ───────────── Yozish ─────────────

function productData(input: ProductInput) {
  return {
    categoryId: input.categoryId,
    name: input.name.uz,
    shortDescription: input.shortDescription.uz || null,
    description: input.description.uz || null,
    translations: toTranslations({
      name: input.name,
      shortDescription: input.shortDescription,
      description: input.description,
    }),
    imageUrl: input.imageUrl,
    isFeatured: input.isFeatured,
    isActive: input.isActive,
    requiredFields: input.requiredFields,
    allowCustomQuantity: input.custom !== null,
    unitPrice: input.custom?.unitPrice ?? null,
    minQuantity: input.custom?.min ?? null,
    maxQuantity: input.custom?.max ?? null,
  };
}

function variantData(v: ProductInput["variants"][number], sortOrder: number) {
  return {
    name: v.name.uz,
    translations: toTranslations({ name: v.name }),
    price: v.price,
    durationMonths: v.durationMonths,
    quantity: v.quantity,
    isActive: v.isActive,
    sortOrder,
  };
}

async function assertCategory(id: string) {
  if (!(await prisma.category.findUnique({ where: { id }, select: { id: true } }))) {
    throw AppError.badRequest("Kategoriya topilmadi");
  }
}

function slugify(name: string) {
  const slug = name
    .toLowerCase()
    .replace(/['‘’ʻʼ`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "product";
}

async function uniqueSlug(name: string) {
  const base = slugify(name);
  for (let i = 1; ; i++) {
    const slug = i === 1 ? base : `${base}-${i}`;
    if (!(await prisma.product.findUnique({ where: { slug }, select: { id: true } }))) return slug;
  }
}

export async function createProduct(req: Request, input: ProductInput) {
  await assertCategory(input.categoryId);
  if (input.variants.some((v) => v.id)) throw AppError.badRequest("Yangi mahsulotda mavjud variant bo'lishi mumkin emas");
  const last = await prisma.product.aggregate({ where: { categoryId: input.categoryId }, _max: { sortOrder: true } });
  const product = await prisma.product.create({
    data: {
      ...productData(input),
      slug: await uniqueSlug(input.name.uz),
      sortOrder: (last._max.sortOrder ?? -1) + 1,
      variants: { create: input.variants.map(variantData) },
    },
  });
  await writeAuditLog(req, "PRODUCT_CREATED", "product", product.id, { name: product.name });
  return getProductForAdmin(product.id);
}

/**
 * Mahsulot va uning variantlarini bitta tranzaksiyada saqlaydi.
 * So'rovda yo'q variantlar o'chirilmaydi: eski buyurtmalar ularga bog'langan bo'lishi mumkin.
 */
export async function updateProduct(req: Request, id: string, input: ProductInput) {
  const before = await getProductForAdmin(id);
  await assertCategory(input.categoryId);
  const known = new Map(before.variants.map((v) => [v.id, v]));
  if (input.variants.some((v) => v.id && !known.has(v.id))) throw AppError.badRequest("Variant bu mahsulotga tegishli emas");

  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: productData(input) });
    for (const [i, v] of input.variants.entries()) {
      if (v.id) await tx.productVariant.update({ where: { id: v.id }, data: variantData(v, i) });
      else await tx.productVariant.create({ data: { productId: id, ...variantData(v, i) } });
    }
  });

  // Narx o'zgarishlari audit jurnalida qoladi
  const prices = input.variants.flatMap((v) => {
    const old = v.id ? known.get(v.id) : undefined;
    return old && old.price !== v.price ? [{ variant: v.name.uz, from: old.price, to: v.price }] : [];
  });
  if (before.custom && input.custom && before.custom.unitPrice !== input.custom.unitPrice) {
    prices.push({ variant: "custom", from: before.custom.unitPrice, to: input.custom.unitPrice });
  }
  await writeAuditLog(req, "PRODUCT_UPDATED", "product", id, { name: input.name.uz, isActive: input.isActive, prices });
  return getProductForAdmin(id);
}

/** Ro'yxatdagi tezkor tugma: sotuvga chiqarish yoki sotuvdan olish */
export async function setProductActive(req: Request, id: string, isActive: boolean) {
  const p = await getProductForAdmin(id);
  if (isActive && !p.custom && !p.variants.some((v) => v.isActive)) {
    throw AppError.conflict("Sotuvga chiqarish uchun kamida bitta faol variant kerak");
  }
  await prisma.product.update({ where: { id }, data: { isActive } });
  await writeAuditLog(req, isActive ? "PRODUCT_ACTIVATED" : "PRODUCT_DEACTIVATED", "product", id, { name: p.name.uz });
  return getProductForAdmin(id);
}
