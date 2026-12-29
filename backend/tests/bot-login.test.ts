import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app, prisma, resetDatabase } from "./helpers.js";
import { TEST_BOT_SECRET } from "./test-env.js";

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const tgUser = { id: 444000111, username: "botuser", first_name: "Bot", last_name: null, language_code: "uz" };

/** Saytda kirishni boshlaydi: cookie bilan ishlaydigan agent, so'rov ID va havoladagi token */
async function startLogin() {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/bot-login");
  expect(res.status).toBe(201);
  const url: string = res.body.data.telegramUrl;
  const token = url.split("?start=login_")[1];
  const loginCookie = String(res.headers["set-cookie"]).match(/pm_login=[^;]+/)![0];
  return { agent, requestId: res.body.data.requestId as string, url, token, loginCookie };
}

function botConfirm(token: string, approve = true, secret = TEST_BOT_SECRET, user = tgUser) {
  return request(app)
    .post("/api/v1/internal/bot/login/confirm")
    .set("X-Bot-Secret", secret)
    .send({ token, approve, user });
}

describe("Telegram bot orqali kirish", () => {
  it("config yoqilganini ko'rsatadi", async () => {
    const res = await request(app).get("/api/v1/auth/bot-login/config");
    expect(res.body.data).toEqual({ enabled: true, botUsername: "PremiumMarketTestBot" });
  });

  it("havola to'g'ri formatda va bazada token ochiq saqlanmaydi", async () => {
    const { url, token } = await startLogin();
    expect(url).toMatch(/^https:\/\/t\.me\/PremiumMarketTestBot\?start=login_[A-Za-z0-9_-]{32}$/);
    // Telegram start parametri 64 belgidan oshmasligi kerak
    expect(`login_${token}`.length).toBeLessThanOrEqual(64);

    const row = await prisma.loginRequest.findFirstOrThrow();
    expect(row.tokenHash).not.toContain(token);
  });

  it("to'liq oqim: kutish -> botda tasdiqlash -> saytda sessiya", async () => {
    const { agent, requestId, token } = await startLogin();

    const pending = await agent.get(`/api/v1/auth/bot-login/${requestId}`);
    expect(pending.body.data).toEqual({ status: "PENDING" });

    const confirm = await botConfirm(token);
    expect(confirm.status).toBe(200);
    expect(confirm.body.data.result).toBe("CONFIRMED");

    const done = await agent.get(`/api/v1/auth/bot-login/${requestId}`);
    expect(done.body.data.status).toBe("CONFIRMED");
    expect(done.body.data.user).toMatchObject({ telegramId: "444000111", username: "botuser", role: "CUSTOMER" });

    const me = await agent.get("/api/v1/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.user.telegramId).toBe("444000111");
  });

  it("tasdiqlangan so'rovdan faqat bir marta sessiya olinadi", async () => {
    const { agent, requestId, token, loginCookie } = await startLogin();
    await botConfirm(token);
    const first = await agent.get(`/api/v1/auth/bot-login/${requestId}`);
    expect(first.body.data.status).toBe("CONFIRMED");
    // Muvaffaqiyatdan keyin pm_login cookie o'chiriladi
    expect(String(first.headers["set-cookie"])).toMatch(/pm_login=;/);

    // Eski cookie qo'lda qayta yuborilsa ham ikkinchi sessiya ochilmaydi
    const replay = await request(app).get(`/api/v1/auth/bot-login/${requestId}`).set("Cookie", loginCookie);
    expect(replay.body.data.status).toBe("EXPIRED");
    expect(await prisma.session.count()).toBe(1);
  });

  it("boshqa brauzer (cookie'siz) so'rov holatini ko'ra olmaydi va kira olmaydi", async () => {
    const { requestId, token } = await startLogin();
    await botConfirm(token);

    const stranger = await request(app).get(`/api/v1/auth/bot-login/${requestId}`);
    expect(stranger.status).toBe(404);
    expect(await prisma.session.count()).toBe(0);
  });

  it("botda ikki marta tasdiqlash ikkinchisida EXPIRED qaytaradi", async () => {
    const { token } = await startLogin();
    expect((await botConfirm(token)).body.data.result).toBe("CONFIRMED");
    expect((await botConfirm(token)).body.data.result).toBe("EXPIRED");
  });

  it("botda bekor qilinsa sayt REJECTED oladi", async () => {
    const { agent, requestId, token } = await startLogin();
    expect((await botConfirm(token, false)).body.data.result).toBe("REJECTED");

    const res = await agent.get(`/api/v1/auth/bot-login/${requestId}`);
    expect(res.body.data).toEqual({ status: "REJECTED" });
    expect(await prisma.user.count()).toBe(0);
  });

  it("muddati o'tgan so'rov tasdiqlanmaydi", async () => {
    const { agent, requestId, token } = await startLogin();
    await prisma.loginRequest.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });

    expect((await botConfirm(token)).body.data.result).toBe("EXPIRED");
    expect((await agent.get(`/api/v1/auth/bot-login/${requestId}`)).body.data.status).toBe("EXPIRED");
  });

  it("noto'g'ri token uchun NOT_FOUND", async () => {
    const res = await botConfirm("x".repeat(32));
    expect(res.body.data.result).toBe("NOT_FOUND");
  });

  it("bot kaliti noto'g'ri yoki yo'q bo'lsa ichki API rad etadi", async () => {
    const { token } = await startLogin();
    expect((await botConfirm(token, true, "wrong-secret")).status).toBe(401);
    const noHeader = await request(app).post("/api/v1/internal/bot/login/confirm").send({ token, approve: true, user: tgUser });
    expect(noHeader.status).toBe(401);
    expect(await prisma.user.count()).toBe(0);
  });

  it("bloklangan foydalanuvchi bot orqali ham kira olmaydi", async () => {
    await prisma.user.create({ data: { telegramId: BigInt(tgUser.id), isBlocked: true } });
    const { agent, requestId, token } = await startLogin();

    expect((await botConfirm(token)).body.data.result).toBe("BLOCKED");
    expect((await agent.get(`/api/v1/auth/bot-login/${requestId}`)).body.data.status).toBe("REJECTED");
    expect(await prisma.session.count()).toBe(0);
  });
});
