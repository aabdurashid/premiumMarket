import { createHash } from "node:crypto";
import { hmacSha256Hex, safeEqualHex } from "../../utils/crypto.js";

/** Telegram Login Widget yuboradigan ma'lumotlar */
export interface TelegramAuthData {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number | string;
  hash: string;
}

export type TelegramVerifyResult =
  | { ok: true; user: { telegramId: bigint; firstName?: string; lastName?: string; username?: string; photoUrl?: string } }
  | { ok: false; reason: "INVALID_HASH" | "EXPIRED" | "FUTURE_DATE" | "MALFORMED" | "NO_BOT_TOKEN" };

/**
 * Telegram Login Widget ma'lumotlarining haqiqiyligini tekshiradi.
 * https://core.telegram.org/widgets/login#checking-authorization
 *
 *   data_check_string = "key=value" juftliklari (hash'dan tashqari), alifbo tartibida, "\n" bilan
 *   secret_key        = SHA256(bot_token)
 *   hash              = HEX(HMAC_SHA256(secret_key, data_check_string))
 */
export function verifyTelegramAuth(
  data: Record<string, unknown>,
  botToken: string,
  maxAgeSeconds: number,
  nowSeconds = Math.floor(Date.now() / 1000),
): TelegramVerifyResult {
  if (!botToken) return { ok: false, reason: "NO_BOT_TOKEN" };

  const { hash, ...fields } = data;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/i.test(hash)) {
    return { ok: false, reason: "MALFORMED" };
  }

  const entries = Object.entries(fields).filter(([, v]) => v !== undefined && v !== null);
  if (entries.some(([, v]) => typeof v !== "string" && typeof v !== "number")) {
    return { ok: false, reason: "MALFORMED" };
  }

  const dataCheckString = entries
    .map(([k, v]) => `${k}=${String(v)}`)
    .sort()
    .join("\n");

  const secretKey = createHash("sha256").update(botToken).digest();
  const expected = hmacSha256Hex(secretKey, dataCheckString);
  if (!safeEqualHex(expected, hash.toLowerCase())) {
    return { ok: false, reason: "INVALID_HASH" };
  }

  const authDate = Number(fields.auth_date);
  const id = String(fields.id ?? "");
  if (!Number.isInteger(authDate) || !/^\d{1,20}$/.test(id)) {
    return { ok: false, reason: "MALFORMED" };
  }
  if (authDate > nowSeconds + 60) return { ok: false, reason: "FUTURE_DATE" };
  if (nowSeconds - authDate > maxAgeSeconds) return { ok: false, reason: "EXPIRED" };

  const str = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : undefined);
  return {
    ok: true,
    user: {
      telegramId: BigInt(id),
      firstName: str(fields.first_name),
      lastName: str(fields.last_name),
      username: str(fields.username),
      photoUrl: str(fields.photo_url),
    },
  };
}

/** Testlar va lokal tekshiruv uchun: berilgan maydonlarga to'g'ri hash hisoblaydi */
export function signTelegramAuth(fields: Record<string, string | number>, botToken: string): string {
  const dataCheckString = Object.entries(fields)
    .map(([k, v]) => `${k}=${String(v)}`)
    .sort()
    .join("\n");
  const secretKey = createHash("sha256").update(botToken).digest();
  return hmacSha256Hex(secretKey, dataCheckString);
}
