import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Muhit o'zgaruvchisi topilmadi: ${name}. backend/.env faylini tekshiring.`);
  }
  return value;
}

function bool(name: string, fallback = false): boolean {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  return value.toLowerCase() === "true";
}

function int(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function idList(name: string): bigint[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^\d+$/.test(s))
    .map((s) => BigInt(s));
}

const NODE_ENV = process.env.NODE_ENV ?? "development";
const isProduction = NODE_ENV === "production";

export const env = {
  NODE_ENV,
  isProduction,
  isTest: NODE_ENV === "test",
  PORT: int("PORT", 5000),
  DATABASE_URL: required("DATABASE_URL"),
  // Sessiya tokenlarini xeshlash uchun maxfiy kalit (HMAC)
  JWT_SECRET: required("JWT_SECRET"),
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN ?? "",
  // Bot username (@ belgisiz) — t.me havolasini yasash uchun
  TELEGRAM_BOT_USERNAME: (process.env.TELEGRAM_BOT_USERNAME ?? "").replace(/^@/, "").trim(),
  // Bot va backend o'rtasidagi maxfiy kalit (ikkala .env da bir xil)
  BOT_API_SECRET: process.env.BOT_API_SECRET ?? "",
  // Bot orqali kirish so'rovining amal qilish muddati (soniya)
  LOGIN_REQUEST_TTL: int("LOGIN_REQUEST_TTL", 300),
  // AI yordamchi (ixtiyoriy). Kalit bo'lmasa AI o'chiq turadi, qolgan hammasi ishlayveradi
  OPENAI_API_KEY: (process.env.OPENAI_API_KEY ?? "").trim(),
  OPENAI_MODEL: (process.env.OPENAI_MODEL ?? "").trim() || "gpt-6-luna",
  CORS_ORIGINS: (process.env.CORS_ORIGIN ?? "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),

  // Shu Telegram ID'lar tizimga kirganda avtomatik ADMIN bo'ladi
  ADMIN_TELEGRAM_IDS: idList("ADMIN_TELEGRAM_IDS"),

  SESSION_COOKIE_NAME: "pm_session",
  SESSION_TTL_DAYS: int("SESSION_TTL_DAYS", 30),
  COOKIE_SECURE: bool("COOKIE_SECURE", isProduction),
  // Telegram login ma'lumotlarining amal qilish muddati (soniya)
  TELEGRAM_AUTH_MAX_AGE: int("TELEGRAM_AUTH_MAX_AGE", 86400),

  // Faqat lokal ishlab chiqish uchun: Telegram widget'siz kirish
  ALLOW_DEV_LOGIN: !isProduction && bool("ALLOW_DEV_LOGIN", false),
};

if (env.BOT_API_SECRET && env.BOT_API_SECRET.length < 32) {
  throw new Error("BOT_API_SECRET kamida 32 belgidan iborat bo'lishi kerak.");
}

if (env.isProduction && env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET kamida 32 belgidan iborat bo'lishi kerak.");
}
