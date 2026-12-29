import { config } from "dotenv";

/** Asosiy DATABASE_URL dan test bazasi manzilini yasaydi: premium_market -> premium_market_test */
export function testDatabaseUrl(): string {
  config({ quiet: true });
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("backend/.env da DATABASE_URL yo'q");
  const url = new URL(base);
  const db = url.pathname.replace(/^\//, "");
  url.pathname = `/${db.endsWith("_test") ? db : `${db}_test`}`;
  return url.toString();
}

export const TEST_BOT_TOKEN = "123456:TEST_TOKEN_FOR_AUTOMATED_TESTS_ONLY";
export const TEST_ADMIN_TELEGRAM_ID = "900000001";
export const TEST_BOT_SECRET = "test_bot_secret_0123456789abcdef0123456789abcdef";
