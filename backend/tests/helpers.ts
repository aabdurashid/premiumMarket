import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { signTelegramAuth } from "../src/modules/auth/telegram.js";
import { TEST_BOT_TOKEN } from "./test-env.js";

export async function resetDatabase() {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length === 0) return;
  const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

export function telegramPayload(
  overrides: Partial<{ id: number; username: string; first_name: string; auth_date: number }> = {},
  botToken = TEST_BOT_TOKEN,
) {
  const fields: Record<string, string | number> = {
    id: 555000111,
    first_name: "Test",
    username: "test_user",
    auth_date: Math.floor(Date.now() / 1000),
    ...overrides,
  };
  return { ...fields, hash: signTelegramAuth(fields, botToken) };
}

/** Telegram orqali kirib, cookie bilan ishlaydigan agent qaytaradi */
export async function loginAs(overrides: Parameters<typeof telegramPayload>[0] = {}) {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/telegram").send(telegramPayload(overrides));
  if (res.status >= 300) throw new Error(`Login failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.data.user as { id: string; role: string; telegramId: string } };
}

export { app, prisma };
