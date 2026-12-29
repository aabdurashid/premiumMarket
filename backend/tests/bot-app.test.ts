import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env.js";
import { seedCatalog } from "./fixtures.js";
import { app, loginAs, prisma, resetDatabase } from "./helpers.js";
import { TEST_ADMIN_TELEGRAM_ID, TEST_BOT_SECRET } from "./test-env.js";

const BASE = "/api/v1/internal/bot";
const CUSTOMER = 700000001;
const OTHER = 700000002;
const ADMIN = Number(TEST_ADMIN_TELEGRAM_ID);

type Method = "get" | "post" | "patch";
function call(method: Method, path: string, as?: number, body?: object) {
  const r = request(app)[method](BASE + path).set("X-Bot-Secret", TEST_BOT_SECRET);
  if (as) r.set("X-Telegram-Id", String(as));
  return body ? r.send(body) : r;
}
const sync = (id: number, language_code = "uz", first_name = "Ali") =>
  call("post", "/users/sync", undefined, { id, username: `user_${id}`, first_name, language_code });

let catalog: Awaited<ReturnType<typeof seedCatalog>>;

beforeEach(async () => {
  await resetDatabase();
  catalog = await seedCatalog();
  await sync(CUSTOMER);
  await sync(ADMIN, "uz", "Admin");
});
afterEach(() => {
  env.OPENAI_API_KEY = "";
  vi.unstubAllGlobals();
});
afterAll(() => prisma.$disconnect());

async function placeOrder(as = CUSTOMER) {
  const res = await call("post", "/orders", as, {
    productId: catalog.premium.id,
    variantId: catalog.premium.variants.find((v) => v.name === "1 oy")!.id,
    details: { recipient_username: "durov" },
  });
  expect(res.status).toBe(201);
  return res.body.data as { id: string; orderNumber: string; totalAmount: string; status: string };
}
const pending = async () => (await call("get", "/notifications/pending")).body.data as {
  id: string; telegramId: string; type: string; title: string; message: string; data: Record<string, string>;
}[];

describe("Bot API: kirish huquqi", () => {
  it("bot kalitisiz hech narsa ishlamaydi", async () => {
    for (const path of ["/categories", "/orders", "/admin/orders", "/notifications/pending"]) {
      const res = await request(app).get(BASE + path).set("X-Telegram-Id", String(ADMIN));
      expect(res.status, path).toBe(401);
    }
  });

  it("noma'lum foydalanuvchi 401, bloklangan 403", async () => {
    expect((await call("get", "/categories", 123456789)).status).toBe(401);
    expect((await call("get", "/categories")).status).toBe(401);
    await prisma.user.update({ where: { telegramId: CUSTOMER }, data: { isBlocked: true } });
    expect((await call("get", "/categories", CUSTOMER)).status).toBe(403);
    expect((await sync(CUSTOMER)).body.data.isBlocked).toBe(true);
  });

  it("oddiy mijoz admin amallariga kira olmaydi", async () => {
    const order = await placeOrder();
    expect((await call("get", "/admin/orders", CUSTOMER)).status).toBe(403);
    expect((await call("get", "/admin/stats", CUSTOMER)).status).toBe(403);
    expect((await call("patch", `/admin/orders/${order.id}/status`, CUSTOMER, { status: "COMPLETED" })).status).toBe(403);
  });
});

describe("Bot API: foydalanuvchi", () => {
  it("yaratadi, tanlangan tilni va rasmini saqlab qoladi", async () => {
    const created = await sync(OTHER, "ru-RU");
    expect(created.body.data).toEqual({ role: "CUSTOMER", isBlocked: false, lang: "ru" });
    await prisma.user.update({ where: { telegramId: OTHER }, data: { photoUrl: "https://t.me/p.jpg" } });
    await call("patch", "/users/language", OTHER, { languageCode: "en" });
    expect((await sync(OTHER, "ru", "Yangi")).body.data.lang).toBe("en");
    const user = await prisma.user.findUniqueOrThrow({ where: { telegramId: OTHER } });
    expect(user).toMatchObject({ firstName: "Yangi", photoUrl: "https://t.me/p.jpg" });
  });

  it("ADMIN_TELEGRAM_IDS dagi foydalanuvchi admin bo'ladi", async () => {
    expect((await sync(ADMIN)).body.data.role).toBe("ADMIN");
  });
});

describe("Bot API: katalog va buyurtma", () => {
  it("katalog foydalanuvchi tilida, faqat faol mahsulotlar", async () => {
    await sync(OTHER, "ru");
    const cats = (await call("get", "/categories", OTHER)).body.data;
    expect(cats.map((c: { slug: string }) => c.slug)).toEqual(["telegram-premium", "telegram-stars"]);
    const products = (await call("get", `/products?category=${cats[0].id}`, OTHER)).body.data;
    expect(products.map((p: { name: string }) => p.name)).toEqual(["Телеграм Премиум"]);
    expect((await call("get", `/products/${catalog.inactive.id}`, OTHER)).status).toBe(404);
  });

  it("buyurtma saytda ham, botda ham ko'rinadi", async () => {
    const order = await placeOrder();
    expect(order.totalAmount).toBe("59000.00");
    const { agent } = await loginAs({ id: CUSTOMER });
    const site = await agent.get("/api/v1/orders/me");
    expect(site.body.data[0]).toMatchObject({ id: order.id, source: "TELEGRAM_BOT" });

    const web = await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [{ productId: catalog.stars.id, customAmount: 100, details: { recipient_username: "durov" } }],
    });
    const bot = await call("get", "/orders", CUSTOMER);
    expect(bot.body.meta.total).toBe(2);
    expect(bot.body.data[0].id).toBe(web.body.data.id);
  });

  it("noto'g'ri miqdor va ma'lumotni rad etadi", async () => {
    const bad = (body: object) => call("post", "/orders", CUSTOMER, { productId: catalog.stars.id, ...body });
    expect((await bad({ customAmount: 49, details: { recipient_username: "durov" } })).status).toBe(400);
    expect((await bad({ customAmount: 100, details: { recipient_username: "!" } })).status).toBe(400);
    expect((await bad({ details: { recipient_username: "durov" } })).status).toBe(400);
    expect(await prisma.order.count()).toBe(0);
  });

  it("boshqa mijoz buyurtmasini ko'ra olmaydi va bekor qila olmaydi", async () => {
    const order = await placeOrder();
    await sync(OTHER);
    expect((await call("get", `/orders/${order.id}`, OTHER)).status).toBe(404);
    expect((await call("post", `/orders/${order.id}/cancel`, OTHER)).status).toBe(404);
  });

  it("mijoz faqat ish boshlanmagan buyurtmani bekor qiladi", async () => {
    const a = await placeOrder();
    expect((await call("post", `/orders/${a.id}/cancel`, CUSTOMER)).body.data.status).toBe("CANCELLED");
    expect((await call("post", `/orders/${a.id}/cancel`, CUSTOMER)).status).toBe(409);
    const b = await placeOrder();
    await call("patch", `/admin/orders/${b.id}/status`, ADMIN, { status: "PROCESSING" });
    expect((await call("post", `/orders/${b.id}/cancel`, CUSTOMER)).status).toBe(409);
  });
});

describe("Bot API: admin", () => {
  it("holatni tartib bilan o'zgartiradi, tarix va audit yoziladi", async () => {
    const order = await placeOrder();
    const set = (status: string, comment?: string) =>
      call("patch", `/admin/orders/${order.id}/status`, ADMIN, { status, ...(comment ? { comment } : {}) });
    expect((await set("COMPLETED")).status).toBe(409);
    expect((await set("PROCESSING")).body.data.allowedStatuses).toEqual(["COMPLETED", "REJECTED"]);
    const done = await set("COMPLETED");
    expect(done.body.data).toMatchObject({ status: "COMPLETED", paymentStatus: "PENDING", allowedStatuses: [] });
    expect((await set("REJECTED")).status).toBe(409);
    expect(await prisma.orderStatusHistory.count({ where: { orderId: order.id } })).toBe(3);
    expect(await prisma.adminAuditLog.count({ where: { action: "ORDER_STATUS_CHANGED" } })).toBe(2);
  });

  it("bir vaqtda ikki marta bosilsa faqat bittasi o'tadi", async () => {
    const order = await placeOrder();
    const results = await Promise.all(
      [1, 2].map(() => call("patch", `/admin/orders/${order.id}/status`, ADMIN, { status: "PROCESSING" })),
    );
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it("statistika va holat bo'yicha ro'yxat", async () => {
    await placeOrder();
    const stats = (await call("get", "/admin/stats", ADMIN)).body.data;
    expect(stats).toMatchObject({ customers: 1, orders: 1, ordersLast24h: 1, byStatus: { NEW: 1 }, openSupport: 0 });
    expect((await call("get", "/admin/orders?status=NEW", ADMIN)).body.data).toHaveLength(1);
    expect((await call("get", "/admin/orders?status=COMPLETED", ADMIN)).body.data).toHaveLength(0);
  });
});

describe("Bot API: bildirishnomalar", () => {
  it("botdagi buyurtma: adminga boradi, mijozga takror yuborilmaydi", async () => {
    const order = await placeOrder();
    const queue = await pending();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ telegramId: String(ADMIN), type: "ADMIN_NEW_ORDER", data: { orderId: order.id } });
    await call("post", `/notifications/${queue[0].id}/result`, undefined, { status: "SENT" });
    expect(await pending()).toHaveLength(0);
  });

  it("saytdagi buyurtma: mijozga ham Telegram'da boradi", async () => {
    const { agent } = await loginAs({ id: CUSTOMER });
    await agent.post("/api/v1/orders").send({
      acceptTerms: true,
      items: [{ productId: catalog.stars.id, customAmount: 100, details: { recipient_username: "durov" } }],
    });
    expect((await pending()).map((n) => n.type).sort()).toEqual(["ADMIN_NEW_ORDER", "ORDER_CREATED"]);
  });

  it("rad etish sababi mijozga o'z tilida boradi", async () => {
    await call("patch", "/users/language", CUSTOMER, { languageCode: "ru" });
    const order = await placeOrder();
    await call("patch", `/admin/orders/${order.id}/status`, ADMIN, { status: "REJECTED", comment: "username topilmadi" });
    const n = (await pending()).find((x) => x.type === "ORDER_REJECTED");
    expect(n).toMatchObject({ telegramId: String(CUSTOMER), message: "Причина: username topilmadi" });
  });

  it("xatoda qayta uriniladi (5 marta), bloklagan foydalanuvchiga urinilmaydi", async () => {
    await placeOrder();
    const [n] = await pending();
    for (let i = 0; i < 4; i++) await call("post", `/notifications/${n.id}/result`, undefined, { status: "FAILED" });
    expect(await pending()).toHaveLength(1);
    await call("post", `/notifications/${n.id}/result`, undefined, { status: "FAILED" });
    expect(await pending()).toHaveLength(0);

    await placeOrder();
    const [m] = await pending();
    await call("post", `/notifications/${m.id}/result`, undefined, { status: "UNREACHABLE" });
    expect(await pending()).toHaveLength(0);
  });
});

describe("Bot API: yordam", () => {
  it("savol → admin javobi → yopish → yangi murojaat", async () => {
    expect((await call("get", "/support", CUSTOMER)).body.data).toBeNull();
    const first = await call("post", "/support", CUSTOMER, { message: "Salom" });
    const second = await call("post", "/support", CUSTOMER, { message: "Yana savol" });
    const id = first.body.data.conversationId;
    expect(second.body.data).toEqual({ conversationId: id, isNew: false });

    const reply = await call("post", `/admin/support/${id}/reply`, ADMIN, { message: "Javob" });
    expect(reply.body.data.messages.map((m: { text: string; fromCustomer: boolean }) => [m.text, m.fromCustomer])).toEqual([
      ["Salom", true],
      ["Yana savol", true],
      ["Javob", false],
    ]);
    const n = (await pending()).find((x) => x.type === "SUPPORT_REPLY");
    expect(n).toMatchObject({ telegramId: String(CUSTOMER), message: "Javob", data: { conversationId: id } });

    await call("post", `/admin/support/${id}/close`, ADMIN);
    expect((await call("get", "/admin/support", ADMIN)).body.data).toHaveLength(0);
    expect((await call("post", "/support", CUSTOMER, { message: "Boshqa" })).body.data.isNew).toBe(true);
  });

  it("mijoz boshqa murojaatni ko'ra olmaydi, javob yoza olmaydi", async () => {
    const { body } = await call("post", "/support", CUSTOMER, { message: "Salom" });
    await sync(OTHER);
    expect((await call("get", "/support", OTHER)).body.data).toBeNull();
    expect((await call("post", `/admin/support/${body.data.conversationId}/reply`, OTHER, { message: "x" })).status).toBe(403);
  });
});

describe("Bot API: AI yordamchi", () => {
  it("kalit bo'lmasa 503", async () => {
    expect((await call("post", "/ai", CUSTOMER, { message: "Salom" })).status).toBe(503);
  });

  it("joriy narxlarni bazadan oladi, mijoz ma'lumotini yubormaydi", async () => {
    env.OPENAI_API_KEY = "test-key";
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ choices: [{ message: { content: " 59 000 so'm " } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const res = await call("post", "/ai", CUSTOMER, { message: "Premium narxi?" });
    expect(res.body.data.answer).toBe("59 000 so'm");
    const sent = String(fetchMock.mock.calls[0][1].body);
    expect(sent).toContain("1 oy: 59000 UZS");
    expect(sent).not.toContain("Eski: 1000");
    expect(sent).not.toContain(String(CUSTOMER));
    expect(sent).not.toContain(`user_${CUSTOMER}`);
  });

  it("OpenAI xatosi 503 bo'lib qaytadi", async () => {
    env.OPENAI_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429 })));
    expect((await call("post", "/ai", CUSTOMER, { message: "Salom" })).status).toBe(503);
  });
});
