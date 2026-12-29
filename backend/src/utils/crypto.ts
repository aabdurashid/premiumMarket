import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function hmacSha256Hex(key: string | Buffer, data: string): string {
  return createHmac("sha256", key).update(data).digest("hex");
}

/** Ikki hex satrni vaqtga bog'liq bo'lmagan usulda solishtirish */
export function safeEqualHex(a: string, b: string): boolean {
  const ab = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ab.length === bb.length && ab.length > 0 && timingSafeEqual(ab, bb);
}
