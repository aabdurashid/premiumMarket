import { AxiosError } from 'axios'
import { api, errorMessage } from './api'
import { tNow, type Lang } from '../i18n'
import type { ApiSuccess } from '../types/api'
import type { OrderStatus } from '../types/order'
import type {
  AdminCategory,
  AdminOrder,
  AdminOrderDetail,
  AdminProduct,
  AdminTargetStatus,
  DashboardStats,
  LocalizedText,
  ProductInput,
} from '../types/admin'

const unwrap = <T>(p: Promise<{ data: ApiSuccess<T> }>) => p.then((r) => r.data.data)

export const getDashboard = () => unwrap(api.get<ApiSuccess<DashboardStats>>('/admin/dashboard'))

// Buyurtmalar
export async function listAdminOrders(params: { status?: OrderStatus; search?: string; page?: number; limit?: number }) {
  const { data } = await api.get<ApiSuccess<AdminOrder[]>>('/admin/orders', { params })
  return data
}
export const getAdminOrder = (id: string) => unwrap(api.get<ApiSuccess<AdminOrderDetail>>(`/admin/orders/${id}`))
export const setAdminOrderStatus = (id: string, status: AdminTargetStatus, comment?: string) =>
  unwrap(api.patch<ApiSuccess<AdminOrderDetail>>(`/admin/orders/${id}/status`, { status, comment }))
export const setAdminOrderNote = (id: string, note: string) =>
  unwrap(api.patch<ApiSuccess<AdminOrderDetail>>(`/admin/orders/${id}/note`, { note }))

// Mahsulotlar
export const listAdminCategories = () => unwrap(api.get<ApiSuccess<AdminCategory[]>>('/admin/categories'))
export const listAdminProducts = () => unwrap(api.get<ApiSuccess<AdminProduct[]>>('/admin/products'))
export const getAdminProduct = (id: string) => unwrap(api.get<ApiSuccess<AdminProduct>>(`/admin/products/${id}`))
export const saveAdminProduct = (id: string | undefined, input: ProductInput) =>
  unwrap(
    id
      ? api.put<ApiSuccess<AdminProduct>>(`/admin/products/${id}`, input)
      : api.post<ApiSuccess<AdminProduct>>('/admin/products', input),
  )
export const setAdminProductActive = (id: string, isActive: boolean) =>
  unwrap(api.patch<ApiSuccess<AdminProduct>>(`/admin/products/${id}/active`, { isActive }))

export const isConflict = (err: unknown) => err instanceof AxiosError && err.response?.status === 409

/** 409: boshqa admin (yoki mijoz) ma'lumotni allaqachon o'zgartirgan */
export const adminError = (err: unknown) => (isConflict(err) ? tNow().panel.conflict : errorMessage(err))

/** Tanlangan tildagi matn; bo'sh bo'lsa o'zbekchasi */
export const localText = (text: LocalizedText, lang: Lang) => text[lang] || text.uz
