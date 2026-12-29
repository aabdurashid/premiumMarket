import { TEST_ADMIN_TELEGRAM_ID, TEST_BOT_SECRET, TEST_BOT_TOKEN, testDatabaseUrl } from "./test-env.js";

// Ilova modullari yuklanishidan oldin test muhitini o'rnatamiz
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = testDatabaseUrl();
process.env.TELEGRAM_BOT_TOKEN = TEST_BOT_TOKEN;
process.env.ADMIN_TELEGRAM_IDS = TEST_ADMIN_TELEGRAM_ID;
process.env.ALLOW_DEV_LOGIN = "false";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.TELEGRAM_BOT_USERNAME = "PremiumMarketTestBot";
process.env.BOT_API_SECRET = TEST_BOT_SECRET;
process.env.LOGIN_REQUEST_TTL = "300";
process.env.OPENAI_API_KEY = "";
