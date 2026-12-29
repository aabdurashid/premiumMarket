import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seedCatalog } from "./fixtures.js";
import { loginAs, prisma, resetDatabase } from "./helpers.js";
import { TEST_ADMIN_TELEGRAM_ID } from "./test-env.js";

type Agent = Awaited<ReturnType<typeof loginAs>>["agent"];
let catalog: Awaited<ReturnType<typeof seedCatalog>>;
let admin: Agent;
let customer: Agent;

beforeEach(async () => {
  await resetDatabase();
  catalog = await seedCatalog();
  admin = (await loginAs({ id: Number(TEST_ADMIN_TELEGRAM_ID), username: "boss" })).agent;
  customer = (await loginAs({ id: 700000001, username: "mijoz_ali" })).agent;
});
afterAll(() => prisma.$disconnect());

async function placeOrder() {
  const res = await customer.post("/api/v1/orders").send({
    acceptTerms: true,
    items: [{ productId: catalog.stars.id, customAmount: 100, details: { recipient_username: "durov" } }],
  });
  return res.body.data as { id: string; orderNumber: string };
}
const text = (uz: string, ru = "", en = "") => ({ uz, ru, en });
const input = (over: object = {}) => ({
  categoryId: catalog.premium.categoryId,
  name: text("Yangi xizmat", "Новая услуга"),
  shortDescription: text(""),
  description: text("Tavsif"),
  imageUrl: null,
  isFeatured: false,
  isActive: true,
  requiredFields: ["recipient_username"],
  custom: null,
  variants: [{ name: text("Oddiy", "", "Basic"), price: 15000, durationMonths: null, quantity: null, isActive: true }],
  ...over,
});

describe("Admin panel: huquqlar", () => {
  it("mijoz hech bir admin manziliga kira olmaydi", async () => {
    const order = await placeOrder();
    for (const path of ["/dashboard", "/orders", `/orders/${order.id}`, "/products", `/products/${catalog.premium.id}`, "/categories"]) {
      expect((await customer.get(`/api/v1/admin${path}`)).status, path).toBe(403);
    }
    expect((await customer.patch(`/api/v1/admin/orders/${order.id}/status`).send({ status: "PROCESSING" })).status).toBe(403);
    expect((await customer.post("/api/v1/admin/products").send(input())).status).toBe(403);
    expect((await customer.put(`/api/v1/admin/products/${catalog.premium.id}`).send(input())).status).toBe(403);
  });
});

describe("Admin panel: buyurtmalar", () => {
  it("raqam, username va Telegram ID bo'yicha qidiradi", async () => {
    const order = await placeOrder();
    const find = async (search: string) => (await admin.get("/api/v1/admin/orders").query({ search })).body.data.length;
    expect(await find(order.orderNumber)).toBe(1);
    expect(await find(String(Number(order.orderNumber.slice(3))))).toBe(1);
    expect(await find("@MIJOZ")).toBe(1);
    expect(await find("700000001")).toBe(1);
    expect(await find("boshqa")).toBe(0);
  });

  it("holat, tarix va ichki izoh", async () => {
    const { id } = await placeOrder();
    await admin.patch(`/api/v1/admin/orders/${id}/note`).send({ note: "Telefon qildim" });
    const res = await admin.patch(`/api/v1/admin/orders/${id}/status`).send({ status: "REJECTED", comment: "Username xato" });
    expect(res.body.data).toMatchObject({ status: "REJECTED", adminNote: "Telefon qildim", allowedStatuses: [] });
    expect(res.body.data.history.map((h: { toStatus: string; comment: string }) => [h.toStatus, h.comment])).toEqual([
      ["NEW", "Buyurtma yaratildi"],
      ["REJECTED", "Username xato"],
    ]);
    const own = await customer.get(`/api/v1/orders/${id}`);
    expect(JSON.stringify(own.body)).not.toContain("Telefon qildim");
    expect((await admin.patch(`/api/v1/admin/orders/${id}/status`).send({ status: "PROCESSING" })).status).toBe(409);
  });
});

describe("Admin panel: mahsulotlar", () => {
  it("yaratadi: saytda tarjimasi bilan ko'rinadi, slug takrorlanmaydi", async () => {
    const a = await admin.post("/api/v1/admin/products").send(input());
    const b = await admin.post("/api/v1/admin/products").send(input());
    expect([a.status, a.body.data.slug, b.body.data.slug]).toEqual([201, "yangi-xizmat", "yangi-xizmat-2"]);
    const ru = await customer.get("/api/v1/products/yangi-xizmat?lang=ru");
    expect(ru.body.data).toMatchObject({ name: "Новая услуга", description: "Tavsif", fromPrice: "15000.00" });
    expect((await customer.get("/api/v1/products/yangi-xizmat?lang=en")).body.data.variants[0].name).toBe("Basic");
  });

  it("narxni o'zgartiradi, eski buyurtma narxi va so'rovda yo'q variantlar saqlanadi", async () => {
    const current = (await admin.get(`/api/v1/admin/products/${catalog.stars.id}`)).body.data;
    const order = await placeOrder();
    const res = await admin.put(`/api/v1/admin/products/${catalog.stars.id}`).send(
      input({
        categoryId: current.category.id,
        name: current.name,
        custom: { unitPrice: 300, min: 50, max: 5000 },
        variants: [{ name: text("500 Stars"), price: 120000, durationMonths: null, quantity: 500, isActive: true }],
      }),
    );
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe("telegram-stars");
    expect(res.body.data.variants).toHaveLength(2);
    const pub = (await customer.get("/api/v1/products/telegram-stars")).body.data;
    expect(pub.customQuantity).toEqual({ unitPrice: "300.00", min: 50, max: 5000 });
    expect((await customer.get(`/api/v1/orders/${order.id}`)).body.data.totalAmount).toBe("26000.00");
    const log = await prisma.adminAuditLog.findFirstOrThrow({ where: { action: "PRODUCT_UPDATED" } });
    expect(log.details).toMatchObject({ prices: [{ variant: "custom", from: 260, to: 300 }] });
  });

  it("mavjud tarjimalarni yo'qotmaydi", async () => {
    const p = (await admin.get(`/api/v1/admin/products/${catalog.premium.id}`)).body.data;
    expect(p.name.ru).toBe("Телеграм Премиум");
    expect(p.variants.map((v: { name: { uz: string } }) => v.name.uz)).toContain("Eski"); // faolsizi ham ko'rinadi
    const { category, ...rest } = p;
    await admin.put(`/api/v1/admin/products/${p.id}`).send({ ...rest, categoryId: category.id });
    const { updatedAt: _a, ...after } = (await admin.get(`/api/v1/admin/products/${p.id}`)).body.data;
    const { updatedAt: _b, ...before } = p;
    expect(after).toEqual(before);
  });

  it("sotuvdan olinganini mijoz ko'rmaydi", async () => {
    await admin.patch(`/api/v1/admin/products/${catalog.premium.id}/active`).send({ isActive: false });
    expect((await customer.get("/api/v1/products/telegram-premium")).status).toBe(404);
  });

  it("noto'g'ri ma'lumotni rad etadi", async () => {
    const post = async (over: object) => (await admin.post("/api/v1/admin/products").send(input(over))).status;
    expect(await post({ variants: [] })).toBe(400);
    expect(await post({ name: text("") })).toBe(400);
    expect(await post({ imageUrl: "javascript:alert(1)" })).toBe(400);
    expect(await post({ requiredFields: ["password"] })).toBe(400);
    expect(await post({ custom: { unitPrice: 10, min: 100, max: 5 } })).toBe(400);
    expect(await post({ variants: [{ ...input().variants[0], price: 0 }] })).toBe(400);
    expect(await post({ categoryId: catalog.premium.id })).toBe(400);
    // Boshqa mahsulotning varianti
    const foreign = { ...input().variants[0], id: catalog.stars.variants[0].id };
    expect((await admin.put(`/api/v1/admin/products/${catalog.premium.id}`).send(input({ variants: [foreign] }))).status).toBe(400);
  });
});
