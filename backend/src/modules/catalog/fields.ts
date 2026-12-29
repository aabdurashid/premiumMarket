import type { Lang } from "../../i18n/lang.js";

/**
 * Mahsulot uchun mijozdan so'raladigan ma'lumotlar.
 * products.required_fields ustunida shu kalitlar ro'yxati saqlanadi: ["recipient_username"].
 * Tekshiruv faqat serverda: frontend bu ta'riflarni ko'rsatish uchungina oladi.
 */
interface FieldRule {
  key: string;
  pattern: RegExp;
  placeholder: string;
  normalize: (value: string) => string;
}

interface FieldText {
  label: string;
  hint: string;
  error: string;
  /** "{label} kiritilishi shart" */
  required: string;
  placeholder?: string;
}

const TG_USERNAME = /^@?[A-Za-z][A-Za-z0-9_]{4,31}$/;

const RULES: Record<string, FieldRule> = {
  recipient_username: {
    key: "recipient_username",
    pattern: TG_USERNAME,
    placeholder: "@username",
    normalize: (v) => `@${v.trim().replace(/^@/, "")}`,
  },
  channel_link: {
    key: "channel_link",
    pattern: /^(?:@|(?:https?:\/\/)?t\.me\/)[A-Za-z][A-Za-z0-9_]{4,31}\/?$/,
    placeholder: "https://t.me/channel_name",
    normalize: (v) => `@${v.trim().replace(/\/$/, "").replace(/^(?:https?:\/\/)?t\.me\//, "").replace(/^@/, "")}`,
  },
};

/** Mahsulotga biriktirish mumkin bo'lgan maydonlar */
export const FIELD_KEYS = ["recipient_username", "channel_link"] as const;

const TEXTS: Record<Lang, Record<string, FieldText>> = {
  en: {
    recipient_username: {
      label: "Recipient's Telegram username",
      hint: "The service will be delivered to this Telegram account. If it's for you, enter your own username.",
      error: "Username must be 5–32 characters (letters, digits, _)",
      required: "Recipient's Telegram username is required",
    },
    channel_link: {
      label: "Channel or group link",
      hint: "A public channel or group to boost.",
      error: "Use the format https://t.me/name or @name",
      required: "Channel or group link is required",
      placeholder: "https://t.me/channel_name or @channel_name",
    },
  },
  uz: {
    recipient_username: {
      label: "Qabul qiluvchining Telegram username'i",
      hint: "Xizmat shu Telegram hisobga yetkaziladi. O'zingiz uchun bo'lsa, o'z username'ingizni yozing.",
      error: "Username 5–32 belgidan iborat bo'lishi kerak (harf, raqam, _)",
      required: "Qabul qiluvchining Telegram username'i kiritilishi shart",
    },
    channel_link: {
      label: "Kanal yoki guruh havolasi",
      hint: "Boost qilinadigan ochiq kanal yoki guruh.",
      error: "Havola https://t.me/nomi yoki @nomi ko'rinishida bo'lishi kerak",
      required: "Kanal yoki guruh havolasi kiritilishi shart",
      placeholder: "https://t.me/kanal_nomi yoki @kanal_nomi",
    },
  },
  ru: {
    recipient_username: {
      label: "Telegram username получателя",
      hint: "Услуга будет зачислена на этот аккаунт. Если для себя — укажите свой username.",
      error: "Username — от 5 до 32 символов (буквы, цифры, _)",
      required: "Укажите Telegram username получателя",
    },
    channel_link: {
      label: "Ссылка на канал или группу",
      hint: "Публичный канал или группа для буста.",
      error: "Формат ссылки: https://t.me/name или @name",
      required: "Укажите ссылку на канал или группу",
      placeholder: "https://t.me/channel_name или @channel_name",
    },
  },
};

function keys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((k): k is string => typeof k === "string" && k in RULES);
}

/** API javobi uchun (RegExp va funksiyalarsiz), so'ralgan tilda */
export function publicFields(value: unknown, lang: Lang) {
  return keys(value).map((k) => {
    const rule = RULES[k];
    const text = TEXTS[lang][k];
    return {
      key: k,
      label: text.label,
      placeholder: text.placeholder ?? rule.placeholder,
      hint: text.hint,
      pattern: rule.pattern.source,
      error: text.error,
      required: text.required,
    };
  });
}

/**
 * Mijoz kiritgan ma'lumotlarni tekshiradi va normallashtiradi.
 * Faqat mahsulot talab qilgan kalitlar saqlanadi, ortiqchalari tashlab yuboriladi.
 */
export function validateDetails(
  required: unknown,
  details: Record<string, unknown> | undefined,
  lang: Lang,
): { ok: true; value: Record<string, string> } | { ok: false; errors: { field: string; message: string }[] } {
  const value: Record<string, string> = {};
  const errors: { field: string; message: string }[] = [];

  for (const k of keys(required)) {
    const rule = RULES[k];
    const text = TEXTS[lang][k];
    const raw = details?.[k];
    if (typeof raw !== "string" || raw.trim() === "") {
      errors.push({ field: k, message: text.required });
    } else if (!rule.pattern.test(raw.trim())) {
      errors.push({ field: k, message: text.error });
    } else {
      value[k] = rule.normalize(raw);
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true, value };
}
