import { describe, expect, it } from "vitest";
import { signTelegramAuth, verifyTelegramAuth } from "../src/modules/auth/telegram.js";

const TOKEN = "123:abc";
const NOW = 1_800_000_000;

function signed(fields: Record<string, string | number>) {
  return { ...fields, hash: signTelegramAuth(fields, TOKEN) };
}

describe("verifyTelegramAuth", () => {
  const base = { id: 42, first_name: "Ali", username: "ali", auth_date: NOW - 10 };

  it("to'g'ri imzoni qabul qiladi", () => {
    const r = verifyTelegramAuth(signed(base), TOKEN, 86400, NOW);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.user.telegramId).toBe(42n);
      expect(r.user.username).toBe("ali");
    }
  });

  it("o'zgartirilgan ma'lumotni rad etadi", () => {
    const data = { ...signed(base), username: "hacker" };
    expect(verifyTelegramAuth(data, TOKEN, 86400, NOW)).toEqual({ ok: false, reason: "INVALID_HASH" });
  });

  it("boshqa bot tokeni bilan imzolanganini rad etadi", () => {
    expect(verifyTelegramAuth(signed(base), "999:other", 86400, NOW)).toMatchObject({ ok: false, reason: "INVALID_HASH" });
  });

  it("muddati o'tgan ma'lumotni rad etadi", () => {
    const old = signed({ ...base, auth_date: NOW - 86401 });
    expect(verifyTelegramAuth(old, TOKEN, 86400, NOW)).toEqual({ ok: false, reason: "EXPIRED" });
  });

  it("kelajakdagi sanani rad etadi", () => {
    const future = signed({ ...base, auth_date: NOW + 3600 });
    expect(verifyTelegramAuth(future, TOKEN, 86400, NOW)).toEqual({ ok: false, reason: "FUTURE_DATE" });
  });

  it("hash bo'lmasa yoki noto'g'ri formatda bo'lsa rad etadi", () => {
    expect(verifyTelegramAuth({ ...base }, TOKEN, 86400, NOW)).toMatchObject({ ok: false, reason: "MALFORMED" });
    expect(verifyTelegramAuth({ ...base, hash: "xyz" }, TOKEN, 86400, NOW)).toMatchObject({ ok: false, reason: "MALFORMED" });
  });

  it("bot tokeni sozlanmagan bo'lsa rad etadi", () => {
    expect(verifyTelegramAuth(signed(base), "", 86400, NOW)).toEqual({ ok: false, reason: "NO_BOT_TOKEN" });
  });
});
