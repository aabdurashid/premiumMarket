import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CartItem } from '../types/cart'
import { lineTotal, MAX_VARIANT_QTY } from '../utils/cart'
import { CartContext, type CartContextValue, type NewCartItem } from './cart-context'

const STORAGE_KEY = 'pm_cart_v1'
const MAX_LINES = 20

function load(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? (parsed as CartItem[]).filter((i) => i && typeof i.key === 'string') : []
  } catch {
    return []
  }
}

/** Bir xil mahsulot, variant/miqdor va bir xil qabul qiluvchi -> bitta qator */
function makeKey(i: NewCartItem): string {
  const details = Object.entries(i.details)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v.toLowerCase()}`)
    .join('&')
  return [i.productId, i.variantId ?? `custom:${i.customAmount}`, details].join('|')
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load)

  // Sahifa yangilanganda yo'qolmasligi uchun saqlaymiz
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items])

  // Boshqa tabda o'zgarsa — sinxronlash
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setItems(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addItem = useCallback((item: NewCartItem) => {
    const key = makeKey(item)
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key)
      if (existing) {
        // Maxsus miqdorli (Stars) qator takrorlansa ham bitta qolaveradi
        if (existing.customAmount !== undefined) return prev
        return prev.map((i) =>
          i.key === key ? { ...i, quantity: Math.min(MAX_VARIANT_QTY, i.quantity + item.quantity) } : i,
        )
      }
      if (prev.length >= MAX_LINES) return prev
      return [...prev, { ...item, key }]
    })
  }, [])

  const updateQuantity = useCallback((key: string, quantity: number) => {
    const q = Math.max(1, Math.min(MAX_VARIANT_QTY, Math.round(quantity)))
    setItems((prev) => prev.map((i) => (i.key === key && i.customAmount === undefined ? { ...i, quantity: q } : i)))
  }, [])

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((n, i) => n + (i.customAmount !== undefined ? 1 : i.quantity), 0),
      total: items.reduce((sum, i) => sum + lineTotal(i), 0),
      addItem,
      updateQuantity,
      removeItem,
      clear,
    }),
    [items, addItem, updateQuantity, removeItem, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
