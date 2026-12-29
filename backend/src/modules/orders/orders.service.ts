import { prisma } from "../../lib/prisma.js";
import { Prisma } from "../../generated/prisma/client.js";
import type { OrderSource, OrderStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../utils/AppError.js";
import { validateDetails } from "../catalog/fields.js";
import { translated, type Lang } from "../../i18n/lang.js";
import { notifyAdmins, notifyUser } from "../notifications/notifications.service.js";

/** Buyurtma tekshiruvi xabarlari (mijozga qaytadi) */
const MSG: Record<Lang, {
  notFound: string;
  badVariant: (p: string) => string;
  qty: (min: number, max: number) => string;
  noCustom: (p: string) => string;
  noChoice: string;
  currency: string;
  invalid: string;
  custom: (n: string) => string;
}> = {
  en: {
    notFound: "Product not found or currently unavailable",
    badVariant: (p) => `The selected option for "${p}" is not available`,
    qty: (min, max) => `Quantity must be between ${min} and ${max}`,
    noCustom: (p) => `Custom amount is not available for "${p}"`,
    noChoice: "No option or amount selected",
    currency: "Products in different currencies can't be in one order",
    invalid: "The order has errors",
    custom: (n) => `${n} pcs (custom amount)`,
  },
  uz: {
    notFound: "Mahsulot topilmadi yoki hozir sotuvda yo'q",
    badVariant: (p) => `"${p}" uchun tanlangan variant mavjud emas`,
    qty: (min, max) => `Miqdor ${min} dan ${max} gacha bo'lishi kerak`,
    noCustom: (p) => `"${p}" uchun maxsus miqdor tanlab bo'lmaydi`,
    noChoice: "Variant yoki miqdor tanlanmagan",
    currency: "Bitta buyurtmada turli valyutadagi mahsulotlar bo'lishi mumkin emas",
    invalid: "Buyurtmada xatolar bor",
    custom: (n) => `${n} ta (maxsus miqdor)`,
  },
  ru: {
    notFound: "Товар не найден или сейчас недоступен",
    badVariant: (p) => `Выбранный вариант для «${p}» недоступен`,
    qty: (min, max) => `Количество должно быть от ${min} до ${max}`,
    noCustom: (p) => `Для «${p}» нельзя выбрать своё количество`,
    noChoice: "Не выбран вариант или количество",
    currency: "В одном заказе не может быть товаров в разных валютах",
    invalid: "В заказе есть ошибки",
    custom: (n) => `${n} шт. (своё количество)`,
  },
};

export interface OrderItemInput {
  productId: string;
  variantId?: string;
  quantity?: number;
  customAmount?: number;
  details?: Record<string, string>;
}

export interface CreateOrderInput {
  items: OrderItemInput[];
  source: OrderSource;
}

const MAX_VARIANT_QTY = 10;

/**
 * Buyurtma yaratish. Narxlar FAQAT bazadan olinadi — klient yuborgan narxga ishonilmaydi.
 * Har bir qator uchun nom va narx "snapshot" sifatida saqlanadi.
 */
export async function createOrder(userId: string, input: CreateOrderInput, lang: Lang) {
  const m = MSG[lang];
  const productIds = [...new Set(input.items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { category: true, variants: true },
  });
  const byId = new Map(products.map((p) => [p.id, p]));

  const errors: { item: number; field?: string; message: string }[] = [];
  const lines: Prisma.OrderItemCreateWithoutOrderInput[] = [];
  let total = new Prisma.Decimal(0);
  let currency: string | null = null;

  input.items.forEach((item, index) => {
    const product = byId.get(item.productId);
    if (!product || !product.isActive || !product.category.isActive) {
      errors.push({ item: index, message: m.notFound });
      return;
    }
    // Snapshot mijoz tanlagan tilda saqlanadi
    const productName = translated(product.translations, lang, "name", product.name);

    let unitPrice: Prisma.Decimal;
    let quantity: number;
    let variantName: string | null;
    let lineCurrency: string;
    let variantConnect: Prisma.OrderItemCreateWithoutOrderInput["variant"];

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant || !variant.isActive) {
        errors.push({ item: index, message: m.badVariant(productName) });
        return;
      }
      quantity = item.quantity ?? 1;
      if (quantity < 1 || quantity > MAX_VARIANT_QTY) {
        errors.push({ item: index, message: m.qty(1, MAX_VARIANT_QTY) });
        return;
      }
      unitPrice = variant.price;
      variantName = translated(variant.translations, lang, "name", variant.name);
      lineCurrency = variant.currency;
      variantConnect = { connect: { id: variant.id } };
    } else if (item.customAmount !== undefined) {
      if (!product.allowCustomQuantity || !product.unitPrice) {
        errors.push({ item: index, message: m.noCustom(productName) });
        return;
      }
      const min = product.minQuantity ?? 1;
      const max = product.maxQuantity ?? Number.MAX_SAFE_INTEGER;
      if (!Number.isInteger(item.customAmount) || item.customAmount < min || item.customAmount > max) {
        errors.push({ item: index, message: m.qty(min, max) });
        return;
      }
      quantity = item.customAmount;
      unitPrice = product.unitPrice;
      variantName = m.custom(item.customAmount.toLocaleString("en-US").replace(/,/g, " "));
      lineCurrency = "UZS";
    } else {
      errors.push({ item: index, message: m.noChoice });
      return;
    }

    const details = validateDetails(product.requiredFields, item.details, lang);
    if (!details.ok) {
      details.errors.forEach((e) => errors.push({ item: index, field: e.field, message: e.message }));
      return;
    }

    if (currency && currency !== lineCurrency) {
      errors.push({ item: index, message: m.currency });
      return;
    }
    currency = lineCurrency;

    const lineTotal = unitPrice.mul(quantity);
    total = total.add(lineTotal);
    lines.push({
      product: { connect: { id: product.id } },
      variant: variantConnect,
      productNameSnapshot: productName,
      variantNameSnapshot: variantName,
      position: index,
      quantity,
      unitPrice,
      totalPrice: lineTotal,
      details: details.value,
    });
  });

  if (errors.length) {
    throw new AppError(400, "VALIDATION_ERROR", m.invalid, errors);
  }

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        userId,
        status: "NEW",
        paymentStatus: "PENDING",
        source: input.source,
        totalAmount: total,
        currency: currency ?? "UZS",
        items: { create: lines },
        statusHistory: { create: { toStatus: "NEW", changedById: userId, comment: "Buyurtma yaratildi" } },
      },
      include: orderInclude,
    });
    const number = formatOrderNumber(created.orderNumber);
    const amount = `${created.totalAmount.toFixed(0).replace(/\B(?=(\d{3})+$)/g, " ")} ${created.currency}`;
    // Botda berilgan buyurtma natijasini mijoz darhol ko'radi — Telegram'ga ikkinchi marta yuborilmaydi
    await notifyUser(tx, { id: userId, lang }, { type: "ORDER_CREATED", number, amount, orderId: created.id }, {
      skipTelegram: input.source === "TELEGRAM_BOT",
    });
    await notifyAdmins(tx, { type: "ADMIN_NEW_ORDER", number, amount, orderId: created.id, source: input.source });
    return created;
  });

  return toOrderDto(order);
}

const orderInclude = {
  items: { orderBy: { position: "asc" as const } },
} satisfies Prisma.OrderInclude;

type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

export function formatOrderNumber(n: number) {
  return `PM-${String(n).padStart(6, "0")}`;
}

export function toOrderDto(o: OrderWithItems) {
  return {
    id: o.id,
    orderNumber: formatOrderNumber(o.orderNumber),
    status: o.status,
    paymentStatus: o.paymentStatus,
    source: o.source,
    totalAmount: o.totalAmount.toFixed(2),
    currency: o.currency,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      variantId: i.variantId,
      productName: i.productNameSnapshot,
      variantName: i.variantNameSnapshot,
      quantity: i.quantity,
      unitPrice: i.unitPrice.toFixed(2),
      totalPrice: i.totalPrice.toFixed(2),
      details: i.details,
    })),
  };
}

export async function listMyOrders(userId: string, opts: { status?: OrderStatus; page: number; limit: number }) {
  const where: Prisma.OrderWhereInput = { userId, ...(opts.status ? { status: opts.status } : {}) };
  const [total, orders] = await prisma.$transaction([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * opts.limit,
      take: opts.limit,
    }),
  ]);
  return {
    items: orders.map(toOrderDto),
    meta: { page: opts.page, limit: opts.limit, total, pages: Math.max(1, Math.ceil(total / opts.limit)) },
  };
}

/** Mijoz faqat o'z buyurtmasini ko'ra oladi — boshqasiniki uchun 404 (mavjudligini ham oshkor qilmaymiz) */
export async function getMyOrder(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({ where: { id: orderId, userId }, include: orderInclude });
  if (!order) throw AppError.notFound("Buyurtma topilmadi");
  return toOrderDto(order);
}
