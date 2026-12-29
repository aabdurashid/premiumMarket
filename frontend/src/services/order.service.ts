import { api } from './api'
import type { ApiSuccess } from '../types/api'
import type { CreateOrderItem, Order, OrderStatus } from '../types/order'

export async function createOrder(items: CreateOrderItem[]): Promise<Order> {
  const { data } = await api.post<ApiSuccess<Order>>('/orders', { items, acceptTerms: true })
  return data.data
}

export async function getMyOrders(params: { status?: OrderStatus; page?: number; limit?: number }) {
  const { data } = await api.get<ApiSuccess<Order[]>>('/orders/me', { params })
  return data
}

export async function getOrder(id: string): Promise<Order> {
  const { data } = await api.get<ApiSuccess<Order>>(`/orders/${id}`)
  return data.data
}
