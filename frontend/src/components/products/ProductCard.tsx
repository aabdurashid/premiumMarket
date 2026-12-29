import { Link } from 'react-router-dom'
import type { ProductListItem } from '../../types/product'
import { formatMoney } from '../../utils/format'
import ProductImage from './ProductImage'
import { useI18n } from '../../hooks/useI18n'

export default function ProductCard({ product, index = 0 }: { product: ProductListItem; index?: number }) {
  const { t } = useI18n()
  const from = product.variantsCount > 1 || product.allowCustomQuantity
  return (
    <article
      className="group card relative flex animate-fade-up flex-col overflow-hidden transition duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-card-hover"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <Link to={`/products/${product.slug}`} className="relative block" tabIndex={-1} aria-hidden>
        <ProductImage
          imageUrl={product.imageUrl}
          categorySlug={product.category.slug}
          name={product.name}
          className="aspect-[16/10] w-full"
        />
        {product.isFeatured && (
          <span className="absolute left-3 top-3 rounded-full bg-surface/90 px-3 py-1 text-xs font-bold text-slate-800 shadow-sm backdrop-blur">
            {t.card.popular}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-xs font-bold uppercase tracking-wider text-brand-600">{product.category.name}</span>
        <h3 className="text-lg font-extrabold leading-snug">
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0 hover:text-brand-700">
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && <p className="line-clamp-2 text-sm text-slate-500">{product.shortDescription}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-xs font-medium text-slate-400">{from ? t.card.priceFrom : t.card.price}</p>
            <p className="text-xl font-extrabold tracking-tight">{formatMoney(product.fromPrice, product.currency)}</p>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-slate-50 transition duration-300 group-hover:bg-brand-gradient group-hover:text-white group-hover:shadow-glow">
            <svg viewBox="0 0 24 24" className="h-5 w-5 transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
            <span className="sr-only">{t.card.details}</span>
          </span>
        </div>
      </div>
    </article>
  )
}
