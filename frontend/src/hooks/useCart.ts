import { useContext } from 'react'
import { CartContext } from '../contexts/cart-context'

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart CartProvider ichida ishlatilishi kerak')
  return ctx
}
