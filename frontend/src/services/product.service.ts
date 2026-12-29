import { api } from './api'
import type { ApiSuccess } from '../types/api'
import type { Category, ProductDetail, ProductFilters, ProductListItem } from '../types/product'

export async function getCategories(): Promise<Category[]> {
  const { data } = await api.get<ApiSuccess<Category[]>>('/categories')
  return data.data
}

export async function getProducts(filters: ProductFilters = {}) {
  const params = Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== '' && v !== false),
  )
  const { data } = await api.get<ApiSuccess<ProductListItem[]>>('/products', { params })
  return data
}

/** ID yoki slug bo'yicha */
export async function getProduct(idOrSlug: string): Promise<ProductDetail> {
  const { data } = await api.get<ApiSuccess<ProductDetail>>(`/products/${encodeURIComponent(idOrSlug)}`)
  return data.data
}
