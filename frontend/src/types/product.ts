export interface Category {
  id: string
  name: string
  slug: string
  description: string | null
  productsCount: number
}

export interface ProductListItem {
  id: string
  slug: string
  name: string
  shortDescription: string | null
  imageUrl: string | null
  isFeatured: boolean
  category: { id: string; name: string; slug: string }
  fromPrice: string | null
  currency: string
  variantsCount: number
  allowCustomQuantity: boolean
}

export interface ProductVariant {
  id: string
  name: string
  durationMonths: number | null
  quantity: number | null
  price: string
  currency: string
}

/** Mijozdan so'raladigan maydon (tekshiruv serverda ham qayta bajariladi) */
export interface RequiredField {
  key: string
  label: string
  placeholder: string
  hint: string
  pattern: string
  error: string
  /** "... kiritilishi shart" (server tilida) */
  required?: string
}

export interface ProductDetail extends ProductListItem {
  description: string | null
  requiredFields: RequiredField[]
  customQuantity: { unitPrice: string | null; min: number | null; max: number | null } | null
  variants: ProductVariant[]
}

export type ProductSort = 'default' | 'price_asc' | 'price_desc' | 'name'

export interface ProductFilters {
  category?: string
  search?: string
  minPrice?: number
  maxPrice?: number
  featured?: boolean
  sort?: ProductSort
  page?: number
  limit?: number
}
