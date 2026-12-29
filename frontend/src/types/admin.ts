import type { Order, OrderStatus } from './order'

export interface AdminOrder extends Order {
  /** Admin hozir o'tkaza oladigan holatlar (server belgilaydi) */
  allowedStatuses: OrderStatus[]
  adminNote: string | null
  customer: {
    id: string
    telegramId: string
    username: string | null
    firstName: string | null
    lastName: string | null
  }
}

export interface OrderHistoryEntry {
  id: string
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  comment: string | null
  createdAt: string
  changedBy: { firstName: string | null; lastName: string | null; username: string | null } | null
}

export interface AdminOrderDetail extends AdminOrder {
  history: OrderHistoryEntry[]
}

export type AdminTargetStatus = 'PROCESSING' | 'COMPLETED' | 'REJECTED'

export interface DashboardStats {
  customers: number
  orders: number
  ordersLast24h: number
  byStatus: Partial<Record<OrderStatus, number>>
  openSupport: number
}

export type LocalizedText = { uz: string; ru: string; en: string }
export type FieldKey = 'recipient_username' | 'channel_link'

export interface AdminCategory {
  id: string
  slug: string
  isActive: boolean
  name: LocalizedText
}

interface VariantBase {
  name: LocalizedText
  price: number
  durationMonths: number | null
  quantity: number | null
  isActive: boolean
}

interface ProductBase {
  name: LocalizedText
  shortDescription: LocalizedText
  description: LocalizedText
  imageUrl: string | null
  isFeatured: boolean
  isActive: boolean
  requiredFields: FieldKey[]
  custom: { unitPrice: number; min: number; max: number } | null
}

export interface AdminProduct extends ProductBase {
  id: string
  slug: string
  category: { id: string; slug: string; name: LocalizedText }
  variants: (VariantBase & { id: string; currency: string })[]
  updatedAt: string
}

export interface ProductInput extends ProductBase {
  categoryId: string
  variants: (VariantBase & { id?: string })[]
}
