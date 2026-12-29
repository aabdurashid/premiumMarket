import type { CartItem } from '../types/cart'

/** Variant uchun bitta qatordagi eng ko'p dona */
export const MAX_VARIANT_QTY = 10

export function lineTotal(i: CartItem): number {
  return Number(i.unitPrice) * (i.customAmount ?? i.quantity)
}
