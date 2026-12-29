/** Sayt tillari. Asosiy (standart) til — ingliz tili. */
export const LANGS = ['en', 'uz', 'ru'] as const
export type Lang = (typeof LANGS)[number]
export const DEFAULT_LANG: Lang = 'en'
export const STORAGE_KEY = 'pm_lang'

export const LOCALES: Record<Lang, string> = { en: 'en-GB', uz: 'uz-UZ', ru: 'ru-RU' }

/** Raqam va sana formati: o'zbekchada 59 000 va 22.12.2026 (brauzerning uz-UZ formati boshqacha chiqadi) */
export const FORMAT_LOCALES: Record<Lang, string> = { en: 'en-GB', uz: 'ru-RU', ru: 'ru-RU' }

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && (LANGS as readonly string[]).includes(v)
}

export function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return isLang(v) ? v : DEFAULT_LANG
  } catch {
    return DEFAULT_LANG
  }
}

/**
 * Joriy til — React'dan tashqaridagi kod uchun (API sarlavhasi, sana/pul formatlash).
 * LanguageProvider uni doim yangilab turadi.
 */
let current: Lang = readStoredLang()
export const getLang = () => current
export const setCurrentLang = (l: Lang) => {
  current = l
}
