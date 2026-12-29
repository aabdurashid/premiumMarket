import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, loginAs, prisma, resetDatabase } from "./helpers.js";
import { seedCatalog } from "./fixtures.js";

let catalog: Awaited<ReturnType<typeof seedCatalog>>;
beforeEach(async () => {
  await resetDatabase();
  catalog = await seedCatalog();
});
afterAll(() => prisma.$disconnect());

const recipient = { recipient_username: "friend_user" };

const threeMonths = () => catalog.premium.variants.find((v) => v.name === "3 oy")!;

function premiumItem(over: Record<string, unknown> = {}) {
  return { productId: catalog.premium.id, variantId: threeMonths().id, details: recipient, ...over };
}

describe("POST /api/v1/orders", () => {
  it("kirmagan foydalanuvchi buyurtma bera olmaydi", async () => {
    const res = await request(app).post("/api/v1/orders").send({ items: [premiumItem()], acceptTerms: true });
    expect(res.status).toBe(401);
  });

  it("buyurtma yaratadi: narx serverda hisoblanadi, snapshot va tarix saqlanadi", async () => {
    const { agent, user } = await loginAs();
    const res = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [
        premiumItem({ quantity: 2, unitPrice: 1, totalPrice: 1 }), // klient narxi e'tiborsiz qoldiriladi
        { productId: catalog.stars.id, customAmount: 500, details: { recipient_username: "@Star_Fan" } },
      ],
    });

    expect(res.status).toBe(201);
    const order = res.body.data;
    expect(order.orderNumber).toMatch(/^PM-\d{6}$/);
    expect(order.status).toBe("NEW");
    expect(order.paymentStatus).toBe("PENDING");
    // 2 * 169000 + 500 * 260 = 338000 + 130000
    expect(order.totalAmount).toBe("468000.00");
    expect(order.items[0]).toMatchObject({
      productName: "Telegram Premium",
      variantName: "3 oy",
      quantity: 2,
      unitPrice: "169000.00",
      totalPrice: "338000.00",
      details: { recipient_username: "@friend_user" },
    });
    expect(order.items[1]).toMatchObject({ quantity: 500, unitPrice: "260.00", details: { recipient_username: "@Star_Fan" } });

    const history = await prisma.orderStatusHistory.findMany({ where: { orderId: order.id } });
    expect(history).toHaveLength(1);
    const notif = await prisma.notification.findFirstOrThrow({ where: { userId: user.id } });
    expect(notif.type).toBe("ORDER_CREATED");
  });

  it("keyin mahsulot narxi o'zgarsa ham buyurtmadagi narx o'zgarmaydi", async () => {
    const { agent } = await loginAs();
    const res = await agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem()] });
    await prisma.productVariant.update({ where: { id: threeMonths().id }, data: { price: 999999 } });

    const again = await agent.get(`/api/v1/orders/${res.body.data.id}`);
    expect(again.body.data.items[0].unitPrice).toBe("169000.00");
  });

  it("faol bo'lmagan mahsulot va variantni rad etadi", async () => {
    const { agent } = await loginAs();
    const inactive = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [{ productId: catalog.inactive.id, variantId: catalog.inactive.variants[0].id }],
    });
    expect(inactive.status).toBe(400);

    const oldVariant = catalog.premium.variants.find((v) => v.name === "Eski")!;
    const res = await agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem({ variantId: oldVariant.id })] });
    expect(res.status).toBe(400);
    expect(await prisma.order.count()).toBe(0);
  });

  it("boshqa mahsulotning variantini rad etadi", async () => {
    const { agent } = await loginAs();
    const res = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [{ productId: catalog.premium.id, variantId: catalog.stars.variants[0].id, details: recipient }],
    });
    expect(res.status).toBe(400);
  });

  it("maxsus miqdor chegaralarini tekshiradi", async () => {
    const { agent } = await loginAs();
    for (const amount of [49, 10001]) {
      const res = await agent.post("/api/v1/orders").send({
        acceptTerms: true,
        items: [{ productId: catalog.stars.id, customAmount: amount, details: recipient }],
      });
      expect(res.status).toBe(400);
    }
    // Premium uchun maxsus miqdor mumkin emas
    const res = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [{ productId: catalog.premium.id, customAmount: 100, details: recipient }],
    });
    expect(res.status).toBe(400);
  });

  it("majburiy ma'lumotlarni tekshiradi", async () => {
    const { agent } = await loginAs();
    const missing = await agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem({ details: {} })] });
    expect(missing.status).toBe(400);
    expect(missing.body.error.details[0]).toMatchObject({ field: "recipient_username" });

    const bad = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [premiumItem({ details: { recipient_username: "a b" } })],
    });
    expect(bad.status).toBe(400);
  });

  it("xatolar va snapshot so'ralgan tilda", async () => {
    const { agent } = await loginAs();
    const bad = await agent.post("/api/v1/orders").set("Accept-Language", "ru").send({ acceptTerms: true, items: [premiumItem({ details: {} })] });
    expect(bad.body.error.details[0].message).toBe("Укажите Telegram username получателя");

    const ok = await agent.post("/api/v1/orders").set("Accept-Language", "ru").send({
      acceptTerms: true,
      items: [{ productId: catalog.stars.id, customAmount: 1500, details: recipient }],
    });
    expect(ok.body.data.items[0].variantName).toBe("1 500 шт. (своё количество)");
  });

  it("shartlarga rozilik va bo'sh savatchani tekshiradi", async () => {
    const { agent } = await loginAs();
    expect((await agent.post("/api/v1/orders").send({ items: [premiumItem()] })).status).toBe(400);
    expect((await agent.post("/api/v1/orders").send({ acceptTerms: true, items: [] })).status).toBe(400);
  });
});

describe("GET /api/v1/orders/me va /orders/:id", () => {
  it("mijoz faqat o'z buyurtmalarini ko'radi", async () => {
    const alice = await loginAs({ id: 111111111, username: "alice_user" });
    const bob = await loginAs({ id: 222222222, username: "bob_user" });

    const aliceOrder = await alice.agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem()] });
    await bob.agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem()] });
    await bob.agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem()] });

    const aliceList = await alice.agent.get("/api/v1/orders/me");
    expect(aliceList.status).toBe(200);
    expect(aliceList.body.data).toHaveLength(1);
    expect(aliceList.body.meta.total).toBe(1);

    const bobList = await bob.agent.get("/api/v1/orders/me");
    expect(bobList.body.data).toHaveLength(2);

    // Bob Alice'ning buyurtmasini ocha olmaydi
    expect((await bob.agent.get(`/api/v1/orders/${aliceOrder.body.data.id}`)).status).toBe(404);
    expect((await alice.agent.get(`/api/v1/orders/${aliceOrder.body.data.id}`)).status).toBe(200);
  });

  it("status bo'yicha filtrlaydi", async () => {
    const { agent } = await loginAs();
    await agent.post("/api/v1/orders").send({ acceptTerms: true, items: [premiumItem()] });
    expect((await agent.get("/api/v1/orders/me").query({ status: "NEW" })).body.data).toHaveLength(1);
    expect((await agent.get("/api/v1/orders/me").query({ status: "PAID" })).body.data).toHaveLength(0);
  });
});

describe("/api/v1/users/me", () => {
  it("profilni qaytaradi va faqat ruxsat etilgan maydonni yangilaydi", async () => {
    const { agent } = await loginAs();
    const me = await agent.get("/api/v1/users/me");
    expect(me.status).toBe(200);
    expect(me.body.data).toMatchObject({ telegramId: "555000111", ordersCount: 0 });

    const upd = await agent.patch("/api/v1/users/me").send({ languageCode: "ru" });
    expect(upd.status).toBe(200);
    expect(upd.body.data.languageCode).toBe("ru");

    // Rolni o'zgartirishga urinish rad etiladi
    const hack = await agent.patch("/api/v1/users/me").send({ languageCode: "uz", role: "ADMIN" });
    expect(hack.status).toBe(400);
    expect((await agent.get("/api/v1/users/me")).body.data.role).toBe("CUSTOMER");
  });

  it("kirmagan foydalanuvchi uchun 401", async () => {
    expect((await request(app).get("/api/v1/users/me")).status).toBe(401);
  });
});
