import { createContext } from 'react'
import type { CartItem } from '../types/cart'

export type NewCartItem = Omit<CartItem, 'key'>

export interface CartContextValue {
  items: CartItem[]
  /** Savatchadagi jami dona (header belgisi uchun) */
  count: number
  /** Ko'rsatish uchun taxminiy jami summa (yakuniy summani server hisoblaydi) */
  total: number
  addItem: (item: NewCartItem) => void
  updateQuantity: (key: string, quantity: number) => void
  removeItem: (key: string) => void
  clear: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)
