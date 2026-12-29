import { prisma } from "../../lib/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import { publicFields } from "./fields.js";
import { translated, type Lang } from "../../i18n/lang.js";

const productInclude = {
  category: { select: { id: true, name: true, slug: true, isActive: true, translations: true } },
  variants: { where: { isActive: true }, orderBy: [{ sortOrder: "asc" as const }, { price: "asc" as const }] },
} satisfies Prisma.ProductInclude;

type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productInclude }>;

/** Mahsulotning "...dan boshlab" narxi: eng arzon variant yoki maxsus miqdorning eng kichigi */
export function fromPrice(p: ProductWithRelations): Prisma.Decimal | null {
  const candidates: Prisma.Decimal[] = p.variants.map((v) => v.price);
  if (p.allowCustomQuantity && p.unitPrice && p.minQuantity) {
    candidates.push(p.unitPrice.mul(p.minQuantity));
  }
  if (candidates.length === 0) return null;
  return candidates.reduce((min, c) => (c.lessThan(min) ? c : min));
}

function toListItem(p: ProductWithRelations, lang: Lang) {
  return {
    id: p.id,
    slug: p.slug,
    name: translated(p.translations, lang, "name", p.name),
    shortDescription: translated(p.translations, lang, "shortDescription", p.shortDescription),
    imageUrl: p.imageUrl,
    isFeatured: p.isFeatured,
    category: { id: p.category.id, name: translated(p.category.translations, lang, "name", p.category.name), slug: p.category.slug },
    fromPrice: fromPrice(p)?.toFixed(2) ?? null,
    currency: p.variants[0]?.currency ?? "UZS",
    variantsCount: p.variants.length,
    allowCustomQuantity: p.allowCustomQuantity,
  };
}

function toDetail(p: ProductWithRelations, lang: Lang) {
  return {
    ...toListItem(p, lang),
    description: translated(p.translations, lang, "description", p.description),
    requiredFields: publicFields(p.requiredFields, lang),
    customQuantity: p.allowCustomQuantity
      ? { unitPrice: p.unitPrice?.toFixed(2) ?? null, min: p.minQuantity, max: p.maxQuantity }
      : null,
    variants: p.variants.map((v) => ({
      id: v.id,
      name: translated(v.translations, lang, "name", v.name),
      durationMonths: v.durationMonths,
      quantity: v.quantity,
      price: v.price.toFixed(2),
      currency: v.currency,
    })),
  };
}

export async function listCategories(lang: Lang) {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  return categories.map((c) => ({
    id: c.id,
    name: translated(c.translations, lang, "name", c.name),
    slug: c.slug,
    description: translated(c.translations, lang, "description", c.description),
    productsCount: c._count.products,
  }));
}

export interface ProductFilters {
  category?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  sort: "default" | "price_asc" | "price_desc" | "name";
  page: number;
  limit: number;
}

export async function listProducts(f: ProductFilters, lang: Lang) {
  const where: Prisma.ProductWhereInput = { isActive: true, category: { isActive: true } };
  if (f.category) {
    where.category = { isActive: true, OR: [{ slug: f.category }, ...(isUuid(f.category) ? [{ id: f.category }] : [])] };
  }
  if (f.featured) where.isFeatured = true;

  const rows = await prisma.product.findMany({
    where,
    include: productInclude,
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }],
  });

  // Narx variantlardan hisoblanadi — katalog kichik bo'lgani uchun filtr va sahifalash xotirada.
  let items = rows.map((p) => ({ p, dto: toListItem(p, lang), price: fromPrice(p) })).filter(({ price }) => price !== null);

  // Qidiruv: tanlangan tildagi va asosiy (o'zbekcha) nom/tavsif bo'yicha
  if (f.search) {
    const q = f.search.toLocaleLowerCase();
    items = items.filter(({ p, dto }) =>
      [dto.name, dto.shortDescription, p.name, p.shortDescription].some((t) => t?.toLocaleLowerCase().includes(q)),
    );
  }
  if (f.minPrice !== undefined) items = items.filter(({ price }) => price!.gte(f.minPrice!));
  if (f.maxPrice !== undefined) items = items.filter(({ price }) => price!.lte(f.maxPrice!));

  if (f.sort === "price_asc") items.sort((a, b) => a.price!.comparedTo(b.price!));
  if (f.sort === "price_desc") items.sort((a, b) => b.price!.comparedTo(a.price!));
  if (f.sort === "name") items.sort((a, b) => a.dto.name.localeCompare(b.dto.name, lang));

  const total = items.length;
  const pageItems = items.slice((f.page - 1) * f.limit, f.page * f.limit).map(({ dto }) => dto);
  return { items: pageItems, meta: { page: f.page, limit: f.limit, total, pages: Math.max(1, Math.ceil(total / f.limit)) } };
}

export async function getProduct(idOrSlug: string, lang: Lang) {
  const product = await prisma.product.findFirst({
    where: {
      isActive: true,
      category: { isActive: true },
      OR: [{ slug: idOrSlug }, ...(isUuid(idOrSlug) ? [{ id: idOrSlug }] : [])],
    },
    include: productInclude,
  });
  return product ? toDetail(product, lang) : null;
}

export function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
