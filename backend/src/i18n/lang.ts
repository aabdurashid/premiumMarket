/** Sayt tillari. Asosiy (standart) til — ingliz tili. */
export const LANGS = ["en", "uz", "ru"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";

export function isLang(v: unknown): v is Lang {
  return typeof v === "string" && (LANGS as readonly string[]).includes(v);
}

/**
 * So'rov tilini aniqlash: avval ?lang=, keyin Accept-Language (masalan "ru-RU,ru;q=0.9,en;q=0.8").
 * Mos til topilmasa — standart til.
 */
export function resolveLang(query: unknown, acceptLanguage: string | undefined): Lang {
  if (isLang(query)) return query;
  if (acceptLanguage) {
    const ranked = acceptLanguage
      .split(",")
      .map((part) => {
        const [tag, ...params] = part.trim().split(";");
        const q = params.find((p) => p.trim().startsWith("q="));
        return { code: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.trim().slice(2)) || 0 : 1 };
      })
      .sort((a, b) => b.q - a.q);
    const hit = ranked.find((r) => isLang(r.code));
    if (hit) return hit.code as Lang;
  }
  return DEFAULT_LANG;
}

/** Bazadagi tarjimalar: { "ru": { "name": "..." }, "en": { ... } }. Asosiy (o'zbekcha) matn ustunning o'zida. */
export type Translations = Partial<Record<Lang, Record<string, string>>>;

export function translated<T extends string | null>(translations: unknown, lang: Lang, field: string, base: T): T | string {
  if (lang === "uz" || !translations || typeof translations !== "object") return base;
  const value = (translations as Translations)[lang]?.[field];
  return typeof value === "string" && value.trim() !== "" ? value : base;
}
