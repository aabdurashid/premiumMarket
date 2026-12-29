import { FORMAT_LOCALES, getLang, tNow } from '../i18n'

/** 169000 -> "169 000 so‘m" / "169,000 UZS" / "169 000 сум" */
export function formatMoney(value: string | number | null | undefined, currency = 'UZS'): string {
  if (value === null || value === undefined || value === '') return '—'
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return '—'
  const lang = getLang()
  const amount = new Intl.NumberFormat(FORMAT_LOCALES[lang], { maximumFractionDigits: 0 })
    .format(Math.round(n))
    .replace(/[\u202f\u00a0]/g, ' ')
  const unit = tNow().money[currency] ?? currency
  return `${amount} ${unit}`
}

/** Sonni tanlangan til bo'yicha (1500 -> "1 500" yoki "1,500") */
export function formatNumber(n: number): string {
  return new Intl.NumberFormat(FORMAT_LOCALES[getLang()]).format(n).replace(/[\u202f\u00a0]/g, ' ')
}

export function formatDate(value: string | null | undefined, withTime = true): string {
  if (!value) return '—'
  const d = new Date(value)
  const locale = FORMAT_LOCALES[getLang()]
  const date = d.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })
  if (!withTime) return date
  return `${date} ${d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })}`
}
