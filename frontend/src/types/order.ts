export type OrderStatus = 'NEW' | 'AWAITING_PAYMENT' | 'PAID' | 'PROCESSING' | 'COMPLETED' | 'REJECTED' | 'CANCELLED'
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED' | 'REFUNDED'

export interface OrderItem {
  id: string
  productId: string
  variantId: string | null
  productName: string
  variantName: string | null
  quantity: number
  unitPrice: string
  totalPrice: string
  details: Record<string, string>
}

export interface Order {
  id: string
  orderNumber: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  source: 'WEBSITE' | 'TELEGRAM_BOT'
  totalAmount: string
  currency: string
  createdAt: string
  updatedAt: string
  items: OrderItem[]
}

export interface CreateOrderItem {
  productId: string
  variantId?: string
  quantity?: number
  customAmount?: number
  details?: Record<string, string>
}
