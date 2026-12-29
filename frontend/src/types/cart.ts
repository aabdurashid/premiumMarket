/** Savatchadagi bitta qator. Narx faqat ko'rsatish uchun — yakuniy narxni server hisoblaydi. */
export interface CartItem {
  /** Bir xil mahsulot+variant+ma'lumotlar bitta qatorga birlashadi */
  key: string
  productId: string
  productSlug: string
  productName: string
  categorySlug: string
  imageUrl: string | null
  variantId?: string
  variantName: string
  /** Stars kabi maxsus miqdor (variant o'rniga) */
  customAmount?: number
  /** Variant uchun dona soni (1–10) */
  quantity: number
  unitPrice: string
  currency: string
  details: Record<string, string>
  detailLabels: Record<string, string>
}
