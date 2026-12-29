/**
 * Namuna katalog: kategoriyalar, mahsulotlar va variantlar.
 * DIQQAT: narxlar NAMUNA uchun. Haqiqiy narxlar admin panel orqali belgilanadi.
 * Qayta ishga tushirish xavfsiz: mavjud yozuvlar slug bo'yicha yangilanadi.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type Tr = { en: Record<string, string>; ru: Record<string, string> };

interface SeedVariant {
  name: string;
  tr?: Tr;
  price: number;
  durationMonths?: number;
  quantity?: number;
}

interface SeedProduct {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  requiredFields: string[];
  isFeatured?: boolean;
  tr: Tr;
  custom?: { unitPrice: number; min: number; max: number };
  variants: SeedVariant[];
}

interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  tr: Tr;
  products: SeedProduct[];
}

const catalog: SeedCategory[] = [
  {
    slug: "telegram-premium",
    name: "Telegram Premium",
    description: "Telegram'ning barcha qo'shimcha imkoniyatlari: 4 GB fayl, tezkor yuklash, maxsus stikerlar va boshqalar.",
    tr: {
      en: { name: "Telegram Premium", description: "All of Telegram's extra features: 4 GB uploads, faster downloads, exclusive stickers and more." },
      ru: { name: "Telegram Premium", description: "Все дополнительные возможности Telegram: файлы до 4 ГБ, быстрая загрузка, эксклюзивные стикеры и многое другое." },
    },
    products: [
      {
        slug: "telegram-premium",
        name: "Telegram Premium",
        shortDescription: "1, 3, 6 yoki 12 oylik obuna — o'zingizga yoki sovg'a sifatida.",
        description:
          "Telegram Premium obunasi bilan 4 GB gacha fayl yuborish, tezroq yuklab olish, ovozli xabarlarni matnga aylantirish, " +
          "maxsus stiker va reaksiyalar, reklamasiz kanallar va boshqa imkoniyatlarga ega bo'lasiz.\n\n" +
          "Obuna ko'rsatilgan Telegram hisobga sovg'a (gift) sifatida faollashtiriladi.",
        requiredFields: ["recipient_username"],
        isFeatured: true,
        tr: {
          en: {
            name: "Telegram Premium",
            shortDescription: "1, 3, 6 or 12-month subscription — for yourself or as a gift.",
            description:
              "With Telegram Premium you can send files up to 4 GB, download faster, convert voice messages to text, " +
              "use exclusive stickers and reactions, enjoy ad-free channels and much more.\n\n" +
              "The subscription is activated as a gift on the Telegram account you specify.",
          },
          ru: {
            name: "Telegram Premium",
            shortDescription: "Подписка на 1, 3, 6 или 12 месяцев — для себя или в подарок.",
            description:
              "С Telegram Premium вы сможете отправлять файлы до 4 ГБ, быстрее загружать, расшифровывать голосовые сообщения, " +
              "использовать эксклюзивные стикеры и реакции, читать каналы без рекламы и многое другое.\n\n" +
              "Подписка активируется в виде подарка на указанный аккаунт Telegram.",
          },
        },
        variants: [
          { name: "1 oy", durationMonths: 1, price: 59000, tr: { en: { name: "1 month" }, ru: { name: "1 месяц" } } },
          { name: "3 oy", durationMonths: 3, price: 169000, tr: { en: { name: "3 months" }, ru: { name: "3 месяца" } } },
          { name: "6 oy", durationMonths: 6, price: 299000, tr: { en: { name: "6 months" }, ru: { name: "6 месяцев" } } },
          { name: "12 oy", durationMonths: 12, price: 549000, tr: { en: { name: "12 months" }, ru: { name: "12 месяцев" } } },
        ],
      },
    ],
  },
  {
    slug: "telegram-stars",
    name: "Telegram Stars",
    description: "Kanallar, botlar va mini-ilovalarda to'lov qilish uchun Telegram yulduzlari.",
    tr: {
      en: { name: "Telegram Stars", description: "Telegram Stars for paying in channels, bots and mini apps." },
      ru: { name: "Telegram Stars", description: "Звёзды Telegram для оплаты в каналах, ботах и мини-приложениях." },
    },
    products: [
      {
        slug: "telegram-stars",
        name: "Telegram Stars",
        shortDescription: "Tayyor paketlar yoki o'zingiz xohlagan miqdor.",
        description:
          "Telegram Stars — Telegram ichidagi raqamli valyuta. Ular bilan yopiq kontentga, mini-ilovalarga to'lash " +
          "va sevimli kanallaringizni qo'llab-quvvatlash mumkin.\n\nYulduzlar ko'rsatilgan hisobga yuboriladi.",
        requiredFields: ["recipient_username"],
        isFeatured: true,
        custom: { unitPrice: 260, min: 50, max: 10000 },
        tr: {
          en: {
            name: "Telegram Stars",
            shortDescription: "Ready-made packs or any amount you want.",
            description:
              "Telegram Stars are Telegram's in-app digital currency. Use them to pay for exclusive content and mini apps " +
              "and to support your favourite channels.\n\nStars are sent to the account you specify.",
          },
          ru: {
            name: "Telegram Stars",
            shortDescription: "Готовые пакеты или любое нужное количество.",
            description:
              "Telegram Stars — внутренняя цифровая валюта Telegram. Ими можно оплачивать закрытый контент и мини-приложения " +
              "и поддерживать любимые каналы.\n\nЗвёзды отправляются на указанный аккаунт.",
          },
        },
        variants: [
          { name: "10 Stars", tr: { en: { name: "10 Stars" }, ru: { name: "10 звёзд" } }, quantity: 10, price: 2900 },
          { name: "20 Stars", tr: { en: { name: "20 Stars" }, ru: { name: "20 звёзд" } }, quantity: 20, price: 5500 },
          { name: "30 Stars", tr: { en: { name: "30 Stars" }, ru: { name: "30 звёзд" } }, quantity: 30, price: 8000 },
          { name: "50 Stars", tr: { en: { name: "50 Stars" }, ru: { name: "50 звёзд" } }, quantity: 50, price: 13000 },
          { name: "100 Stars", tr: { en: { name: "100 Stars" }, ru: { name: "100 звёзд" } }, quantity: 100, price: 25000 },
          { name: "200 Stars", tr: { en: { name: "200 Stars" }, ru: { name: "200 звёзд" } }, quantity: 200, price: 49000 },
          { name: "250 Stars", tr: { en: { name: "250 Stars" }, ru: { name: "250 звёзд" } }, quantity: 250, price: 60000 },
        ],
      },
    ],
  },
  {
    slug: "telegram-boost",
    name: "Telegram Boost",
    description: "Kanal va guruhlar uchun Boost — hikoyalar, rangli nom va boshqa imkoniyatlarni ochadi.",
    tr: {
      en: { name: "Telegram Boost", description: "Boosts for channels and groups — unlock stories, custom colours and more." },
      ru: { name: "Telegram Boost", description: "Бусты для каналов и групп — открывают истории, цвет названия и другие возможности." },
    },
    products: [
      {
        slug: "channel-boost",
        name: "Kanal / guruh Boost",
        shortDescription: "Kanalingiz darajasini oshiring va yangi imkoniyatlarni oching.",
        description:
          "Boost'lar kanal yoki guruh darajasini oshiradi: hikoyalar joylash, maxsus rang va fon, emoji-statuslar va boshqalar.\n\n" +
          "Boost'lar ko'rsatilgan muddatga faollashtiriladi.",
        requiredFields: ["channel_link"],
        isFeatured: true,
        tr: {
          en: {
            name: "Channel / group Boost",
            shortDescription: "Level up your channel and unlock new features.",
            description:
              "Boosts raise the level of a channel or group: post stories, custom colours and backgrounds, emoji statuses and more.\n\n" +
              "Boosts are activated for the selected period.",
          },
          ru: {
            name: "Буст канала / группы",
            shortDescription: "Повысьте уровень канала и откройте новые возможности.",
            description:
              "Бусты повышают уровень канала или группы: публикация историй, свой цвет и фон, эмодзи-статусы и другое.\n\n" +
              "Бусты активируются на выбранный срок.",
          },
        },
        variants: [
          { name: "10 Boost — 30 kun", tr: { en: { name: "10 Boosts — 30 days" }, ru: { name: "10 бустов — 30 дней" } }, quantity: 10, durationMonths: 1, price: 120000 },
          { name: "25 Boost — 30 kun", tr: { en: { name: "25 Boosts — 30 days" }, ru: { name: "25 бустов — 30 дней" } }, quantity: 25, durationMonths: 1, price: 280000 },
          { name: "50 Boost — 30 kun", tr: { en: { name: "50 Boosts — 30 days" }, ru: { name: "50 бустов — 30 дней" } }, quantity: 50, durationMonths: 1, price: 520000 },
        ],
      },
    ],
  },
  {
    slug: "telegram-nft",
    name: "Telegram NFT",
    description: "Telegram kolleksiya sovg'alari (NFT gifts).",
    tr: {
      en: { name: "Telegram NFT", description: "Telegram collectible gifts (NFT gifts)." },
      ru: { name: "Telegram NFT", description: "Коллекционные подарки Telegram (NFT)." },
    },
    products: [
      {
        slug: "nft-gift-collectible",
        name: "Kolleksiya sovg'asi (NFT)",
        shortDescription: "Noyob Telegram sovg'asi — profilingizda ko'rinadi.",
        description:
          "Telegram'ning noyob kolleksiya sovg'alari. Sovg'a ko'rsatilgan hisobga yuboriladi va profil sahifasida ko'rinadi.\n\n" +
          "Mavjud sovg'alar ro'yxati administrator tomonidan yangilanib boriladi.",
        requiredFields: ["recipient_username"],
        tr: {
          en: {
            name: "Collectible gift (NFT)",
            shortDescription: "A unique Telegram gift — shown on your profile.",
            description:
              "Telegram's unique collectible gifts. The gift is sent to the account you specify and shown on its profile page.\n\n" +
              "The list of available gifts is updated by the administrator.",
          },
          ru: {
            name: "Коллекционный подарок (NFT)",
            shortDescription: "Уникальный подарок Telegram — виден в профиле.",
            description:
              "Уникальные коллекционные подарки Telegram. Подарок отправляется на указанный аккаунт и отображается в профиле.\n\n" +
              "Список доступных подарков обновляется администратором.",
          },
        },
        variants: [
          { name: "Oddiy sovg'a", price: 45000, tr: { en: { name: "Common gift" }, ru: { name: "Обычный подарок" } } },
          { name: "Noyob sovg'a", price: 150000, tr: { en: { name: "Rare gift" }, ru: { name: "Редкий подарок" } } },
        ],
      },
    ],
  },
  {
    slug: "telegram-gif",
    name: "Telegram GIF",
    description: "Animatsion GIF va stiker paketlari.",
    tr: {
      en: { name: "Telegram GIF", description: "Animated GIF and sticker packs." },
      ru: { name: "Telegram GIF", description: "Анимированные GIF и стикерпаки." },
    },
    products: [
      {
        slug: "gif-pack",
        name: "GIF va stiker paketi",
        shortDescription: "Animatsion stikerlar to'plami.",
        description: "Chatlaringiz uchun animatsion GIF va stiker paketlari. Paket ko'rsatilgan hisobga yuboriladi.",
        requiredFields: ["recipient_username"],
        tr: {
          en: {
            name: "GIF & sticker pack",
            shortDescription: "A collection of animated stickers.",
            description: "Animated GIF and sticker packs for your chats. The pack is sent to the account you specify.",
          },
          ru: {
            name: "Пак GIF и стикеров",
            shortDescription: "Набор анимированных стикеров.",
            description: "Анимированные GIF и стикерпаки для ваших чатов. Пак отправляется на указанный аккаунт.",
          },
        },
        variants: [
          { name: "Standart paket", price: 15000, tr: { en: { name: "Standard pack" }, ru: { name: "Стандартный пак" } } },
          { name: "Premium paket", price: 35000, tr: { en: { name: "Premium pack" }, ru: { name: "Премиум пак" } } },
        ],
      },
    ],
  },
];

async function main() {
  for (const [ci, cat] of catalog.entries()) {
    const category = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, translations: cat.tr, sortOrder: ci },
      create: { slug: cat.slug, name: cat.name, description: cat.description, translations: cat.tr, sortOrder: ci },
    });

    for (const [pi, p] of cat.products.entries()) {
      const data = {
        name: p.name,
        shortDescription: p.shortDescription,
        description: p.description,
        translations: p.tr,
        requiredFields: p.requiredFields,
        isFeatured: p.isFeatured ?? false,
        allowCustomQuantity: !!p.custom,
        unitPrice: p.custom?.unitPrice ?? null,
        minQuantity: p.custom?.min ?? null,
        maxQuantity: p.custom?.max ?? null,
        sortOrder: pi,
        categoryId: category.id,
      };
      const product = await prisma.product.upsert({
        where: { slug: p.slug },
        update: data,
        create: { slug: p.slug, ...data },
      });

      // Variantlar nomi bo'yicha yangilanadi (buyurtmalarga bog'langanlari o'chirilmaydi)
      for (const [vi, v] of p.variants.entries()) {
        const existing = await prisma.productVariant.findFirst({ where: { productId: product.id, name: v.name } });
        const vdata = {
          price: v.price,
          durationMonths: v.durationMonths ?? null,
          quantity: v.quantity ?? null,
          translations: v.tr ?? {},
          sortOrder: vi,
          isActive: true,
        };
        if (existing) await prisma.productVariant.update({ where: { id: existing.id }, data: vdata });
        else await prisma.productVariant.create({ data: { productId: product.id, name: v.name, ...vdata } });
      }
    }
  }

  const [c, p, v] = await Promise.all([prisma.category.count(), prisma.product.count(), prisma.productVariant.count()]);
  console.log(`✅ Seed tayyor: ${c} kategoriya, ${p} mahsulot, ${v} variant (narxlar — namuna)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
