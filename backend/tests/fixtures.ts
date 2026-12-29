import { prisma } from "../src/lib/prisma.js";

/** Testlar uchun kichik katalog */
export async function seedCatalog() {
  const premiumCat = await prisma.category.create({ data: { name: "Telegram Premium", slug: "telegram-premium", sortOrder: 0 } });
  const starsCat = await prisma.category.create({ data: { name: "Telegram Stars", slug: "telegram-stars", sortOrder: 1 } });
  const hiddenCat = await prisma.category.create({ data: { name: "Yashirin", slug: "hidden", isActive: false } });

  const premium = await prisma.product.create({
    data: {
      categoryId: premiumCat.id,
      name: "Telegram Premium",
      slug: "telegram-premium",
      isFeatured: true,
      requiredFields: ["recipient_username"],
      translations: { ru: { name: "Телеграм Премиум" }, en: { shortDescription: "Gift subscription" } },
      variants: {
        create: [
          { name: "1 oy", durationMonths: 1, price: 59000, sortOrder: 0, translations: { en: { name: "1 month" } } },
          { name: "3 oy", durationMonths: 3, price: 169000, sortOrder: 1 },
          { name: "Eski", price: 1000, isActive: false },
        ],
      },
    },
    include: { variants: { orderBy: { sortOrder: "asc" } } },
  });

  const stars = await prisma.product.create({
    data: {
      categoryId: starsCat.id,
      name: "Telegram Stars",
      slug: "telegram-stars",
      requiredFields: ["recipient_username"],
      allowCustomQuantity: true,
      unitPrice: 260,
      minQuantity: 50,
      maxQuantity: 10000,
      variants: { create: [{ name: "100 Stars", quantity: 100, price: 25000 }] },
    },
    include: { variants: true },
  });

  const inactive = await prisma.product.create({
    data: {
      categoryId: premiumCat.id,
      name: "O'chirilgan mahsulot",
      slug: "disabled",
      isActive: false,
      variants: { create: [{ name: "x", price: 5000 }] },
    },
    include: { variants: true },
  });

  const inHiddenCategory = await prisma.product.create({
    data: { categoryId: hiddenCat.id, name: "Yashirin", slug: "hidden-product", variants: { create: [{ name: "x", price: 7000 }] } },
    include: { variants: true },
  });

  return { premium, stars, inactive, inHiddenCategory };
}
