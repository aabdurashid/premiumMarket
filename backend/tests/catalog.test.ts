import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, prisma, resetDatabase } from "./helpers.js";
import { seedCatalog } from "./fixtures.js";

let catalog: Awaited<ReturnType<typeof seedCatalog>>;
beforeEach(async () => {
  await resetDatabase();
  catalog = await seedCatalog();
});
afterAll(() => prisma.$disconnect());

describe("GET /api/v1/categories", () => {
  it("faqat faol kategoriyalarni tartib bilan qaytaradi", async () => {
    const res = await request(app).get("/api/v1/categories");
    expect(res.status).toBe(200);
    expect(res.body.data.map((c: { slug: string }) => c.slug)).toEqual(["telegram-premium", "telegram-stars"]);
    expect(res.body.data[0].productsCount).toBe(1);
  });
});

describe("GET /api/v1/products", () => {
  it("faol mahsulotlarni 'dan boshlab' narx bilan qaytaradi", async () => {
    const res = await request(app).get("/api/v1/products");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    const premium = res.body.data.find((p: { slug: string }) => p.slug === "telegram-premium");
    // Faol bo'lmagan "Eski" (1000) varianti hisobga olinmaydi
    expect(premium.fromPrice).toBe("59000.00");
    const stars = res.body.data.find((p: { slug: string }) => p.slug === "telegram-stars");
    // min(100 Stars = 25000, 50 * 260 = 13000)
    expect(stars.fromPrice).toBe("13000.00");
    expect(res.body.meta).toMatchObject({ page: 1, total: 2 });
  });

  it("kategoriya bo'yicha filtrlaydi", async () => {
    const res = await request(app).get("/api/v1/products").query({ category: "telegram-stars" });
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(["telegram-stars"]);
  });

  it("nomi bo'yicha qidiradi (katta-kichik harf farqsiz)", async () => {
    const res = await request(app).get("/api/v1/products").query({ search: "premium" });
    expect(res.body.data).toHaveLength(1);
  });

  it("narx oralig'i bo'yicha filtrlaydi", async () => {
    const res = await request(app).get("/api/v1/products").query({ minPrice: 20000, maxPrice: 100000 });
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(["telegram-premium"]);
  });

  it("narx bo'yicha saralaydi va sahifalaydi", async () => {
    const res = await request(app).get("/api/v1/products").query({ sort: "price_asc", limit: 1, page: 2 });
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(["telegram-premium"]);
    expect(res.body.meta).toMatchObject({ page: 2, limit: 1, total: 2, pages: 2 });
  });

  it("featured=true faqat mashhurlarni qaytaradi", async () => {
    const res = await request(app).get("/api/v1/products").query({ featured: "true" });
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(["telegram-premium"]);
  });

  it("noto'g'ri narx oralig'ini rad etadi", async () => {
    const res = await request(app).get("/api/v1/products").query({ minPrice: 500, maxPrice: 100 });
    expect(res.status).toBe(400);
  });
});

describe("GET /api/v1/products/:id", () => {
  it("ID yoki slug bo'yicha tafsilotlarni qaytaradi", async () => {
    const byId = await request(app).get(`/api/v1/products/${catalog.premium.id}`).query({ lang: "uz" });
    expect(byId.status).toBe(200);
    expect(byId.body.data.variants.map((v: { name: string }) => v.name)).toEqual(["1 oy", "3 oy"]);
    expect(byId.body.data.requiredFields[0]).toMatchObject({ key: "recipient_username" });

    const bySlug = await request(app).get("/api/v1/products/telegram-stars");
    expect(bySlug.body.data.customQuantity).toEqual({ unitPrice: "260.00", min: 50, max: 10000 });
  });

  it("faol bo'lmagan yoki yashirin kategoriyadagi mahsulot uchun 404", async () => {
    expect((await request(app).get(`/api/v1/products/${catalog.inactive.id}`)).status).toBe(404);
    expect((await request(app).get("/api/v1/products/hidden-product")).status).toBe(404);
    expect((await request(app).get("/api/v1/products/yoq-narsa")).status).toBe(404);
  });
});

describe("Tillar (Accept-Language)", () => {
  it("standart til — ingliz, tarjima bo'lmasa asosiy matn qaytadi", async () => {
    const res = await request(app).get("/api/v1/products/telegram-premium");
    expect(res.headers["content-language"]).toBe("en");
    expect(res.body.data.name).toBe("Telegram Premium");
    expect(res.body.data.shortDescription).toBe("Gift subscription");
    expect(res.body.data.variants.map((v: { name: string }) => v.name)).toEqual(["1 month", "3 oy"]);
    expect(res.body.data.requiredFields[0].label).toBe("Recipient's Telegram username");
  });

  it("ruscha va o'zbekcha so'rovlar", async () => {
    const ru = await request(app).get("/api/v1/products/telegram-premium").set("Accept-Language", "ru-RU,ru;q=0.9,en;q=0.5");
    expect(ru.body.data.name).toBe("Телеграм Премиум");
    expect(ru.body.data.requiredFields[0].label).toBe("Telegram username получателя");

    const uz = await request(app).get("/api/v1/products/telegram-premium").query({ lang: "uz" });
    expect(uz.body.data.variants[0].name).toBe("1 oy");
    expect(uz.body.data.requiredFields[0].label).toBe("Qabul qiluvchining Telegram username'i");
  });

  it("qidiruv tarjima qilingan nom bo'yicha ham ishlaydi", async () => {
    const res = await request(app).get("/api/v1/products").query({ search: "Премиум" }).set("Accept-Language", "ru");
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(["telegram-premium"]);
  });
});
