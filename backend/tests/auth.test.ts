import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, loginAs, prisma, resetDatabase, telegramPayload } from "./helpers.js";
import { TEST_ADMIN_TELEGRAM_ID } from "./test-env.js";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe("POST /api/v1/auth/telegram", () => {
  it("yangi foydalanuvchini yaratadi va sessiya cookie qaytaradi", async () => {
    const res = await request(app).post("/api/v1/auth/telegram").send(telegramPayload());

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isNewUser).toBe(true);
    expect(res.body.data.user).toMatchObject({ telegramId: "555000111", username: "test_user", role: "CUSTOMER" });

    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain("pm_session=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");

    // Bazada token emas, faqat uning xeshi saqlanadi
    const session = await prisma.session.findFirstOrThrow();
    expect(cookie).not.toContain(session.tokenHash);
  });

  it("mavjud foydalanuvchini aniqlaydi va profilini yangilaydi", async () => {
    await request(app).post("/api/v1/auth/telegram").send(telegramPayload());
    const res = await request(app).post("/api/v1/auth/telegram").send(telegramPayload({ username: "new_name" }));

    expect(res.status).toBe(200);
    expect(res.body.data.isNewUser).toBe(false);
    expect(res.body.data.user.username).toBe("new_name");
    expect(await prisma.user.count()).toBe(1);
  });

  it("bo'sh profil maydonlarini null sifatida saqlaydi", async () => {
    const res = await request(app).post("/api/v1/auth/telegram").send(telegramPayload({ first_name: "", username: "@nick" }));
    expect(res.status).toBe(201);
    const user = await prisma.user.findFirstOrThrow();
    expect(user.firstName).toBeNull();
    expect(user.username).toBe("nick");
    expect(user.lastLoginAt?.getTime()).toBe(user.createdAt.getTime());
  });

  it("noto'g'ri imzoni rad etadi", async () => {
    const payload = { ...telegramPayload(), first_name: "Changed" };
    const res = await request(app).post("/api/v1/auth/telegram").send(payload);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
    expect(await prisma.user.count()).toBe(0);
  });

  it("muddati tugagan ma'lumotni rad etadi", async () => {
    const payload = telegramPayload({ auth_date: Math.floor(Date.now() / 1000) - 2 * 86400 });
    const res = await request(app).post("/api/v1/auth/telegram").send(payload);
    expect(res.status).toBe(401);
  });

  it("noto'g'ri formatdagi so'rovni rad etadi", async () => {
    const res = await request(app).post("/api/v1/auth/telegram").send({ id: "abc" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("klient rolni o'zi belgilay olmaydi", async () => {
    // role maydoni imzoga kiritilgan bo'lsa ham, server uni e'tiborsiz qoldiradi
    const fields = { id: 555000222, first_name: "X", auth_date: Math.floor(Date.now() / 1000), role: "ADMIN" };
    const { signTelegramAuth } = await import("../src/modules/auth/telegram.js");
    const { TEST_BOT_TOKEN } = await import("./test-env.js");
    const res = await request(app)
      .post("/api/v1/auth/telegram")
      .send({ ...fields, hash: signTelegramAuth(fields, TEST_BOT_TOKEN) });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("CUSTOMER");
  });

  it("ADMIN_TELEGRAM_IDS dagi foydalanuvchi ADMIN bo'ladi", async () => {
    const res = await request(app)
      .post("/api/v1/auth/telegram")
      .send(telegramPayload({ id: Number(TEST_ADMIN_TELEGRAM_ID) }));
    expect(res.body.data.user.role).toBe("ADMIN");
  });

  it("bloklangan foydalanuvchi kira olmaydi", async () => {
    await request(app).post("/api/v1/auth/telegram").send(telegramPayload());
    await prisma.user.updateMany({ data: { isBlocked: true } });

    const res = await request(app).post("/api/v1/auth/telegram").send(telegramPayload());
    expect(res.status).toBe(403);
  });

  it("dev-login test muhitida yoqilmagan", async () => {
    const res = await request(app).post("/api/v1/auth/dev-login").send({ telegramId: 1 });
    expect(res.status).toBe(404);
  });
});

describe("GET /api/v1/auth/me va logout", () => {
  it("kirmagan foydalanuvchiga 401 qaytaradi", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("kirgan foydalanuvchi ma'lumotlarini qaytaradi", async () => {
    const { agent } = await loginAs();
    const res = await agent.get("/api/v1/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.data.user.telegramId).toBe("555000111");
  });

  it("logout sessiyani bekor qiladi", async () => {
    const { agent } = await loginAs();
    const out = await agent.post("/api/v1/auth/logout");
    expect(out.status).toBe(200);

    const session = await prisma.session.findFirstOrThrow();
    expect(session.revokedAt).not.toBeNull();

    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("muddati o'tgan sessiya qabul qilinmaydi", async () => {
    const { agent } = await loginAs();
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("soxta cookie qabul qilinmaydi", async () => {
    const res = await request(app).get("/api/v1/auth/me").set("Cookie", "pm_session=fake-token");
    expect(res.status).toBe(401);
  });

  it("begona manbadan kelgan POST so'rov rad etiladi (CSRF)", async () => {
    const { agent } = await loginAs();
    const res = await agent.post("/api/v1/auth/logout").set("Origin", "https://evil.example");
    expect(res.status).toBe(403);
  });
});
