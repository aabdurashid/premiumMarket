import type { ProductVariant } from '../types/product'

export interface VariantValue {
  /** Oyiga yoki donasiga narx */
  unitPrice: number | null
  /** t.product[unitLabel] */
  unitLabel: 'perMonth' | 'perUnit' | null
  /** Eng kichik variantga nisbatan tejash foizi */
  savingPercent: number
}

/**
 * Variantlarni solishtirish: muddatli bo'lsa oyiga, miqdorli bo'lsa donasiga narx.
 * Hammasi haqiqiy narxlardan hisoblanadi, hech qanday "eski narx" o'ylab topilmaydi.
 */
export function variantValues(variants: ProductVariant[]): { values: Map<string, VariantValue>; bestId: string | null } {
  const values = new Map<string, VariantValue>()
  const byMonth = variants.filter((v) => v.durationMonths && v.durationMonths > 0)
  const byQty = variants.filter((v) => !v.durationMonths && v.quantity && v.quantity > 0)

  const compute = (list: ProductVariant[], units: (v: ProductVariant) => number, label: 'perMonth' | 'perUnit') => {
    if (list.length < 2) return
    const base = [...list].sort((a, b) => units(a) - units(b))[0]
    const baseUnit = Number(base.price) / units(base)
    for (const v of list) {
      const unit = Number(v.price) / units(v)
      values.set(v.id, {
        unitPrice: unit,
        unitLabel: label,
        savingPercent: Math.max(0, Math.round((1 - unit / baseUnit) * 100)),
      })
    }
  }
  compute(byMonth, (v) => v.durationMonths!, 'perMonth')
  compute(byQty, (v) => v.quantity!, 'perUnit')

  let bestId: string | null = null
  let best = 4 // 5% dan kam tejashni "eng foydali" demaymiz
  for (const [id, v] of values) {
    if (v.savingPercent > best) {
      best = v.savingPercent
      bestId = id
    }
  }
  return { values, bestId }
}
