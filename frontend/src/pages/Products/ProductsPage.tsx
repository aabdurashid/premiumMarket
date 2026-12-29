import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getCategories, getProducts } from '../../services/product.service'
import ProductCard from '../../components/products/ProductCard'
import ProductGridSkeleton from '../../components/products/ProductGridSkeleton'
import Pagination from '../../components/common/Pagination'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import type { ProductSort } from '../../types/product'
import { categoryVisual } from '../../utils/categoryVisual'
import { useI18n } from '../../hooks/useI18n'

const LIMIT = 9

function num(v: string | null): number | undefined {
  if (!v) return undefined
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

export default function ProductsPage() {
  const { t } = useI18n()
  // Filtrlar URL'da saqlanadi — havolani ulashish va "orqaga" tugmasi ishlaydi
  const [params, setParams] = useSearchParams()
  const category = params.get('category') ?? ''
  const search = params.get('search') ?? ''
  const minPrice = num(params.get('minPrice'))
  const maxPrice = num(params.get('maxPrice'))
  const sort = (params.get('sort') as ProductSort) || 'default'
  const page = Math.max(1, Number(params.get('page')) || 1)

  const [searchInput, setSearchInput] = useState(search)
  const [minInput, setMinInput] = useState(minPrice?.toString() ?? '')
  const [maxInput, setMaxInput] = useState(maxPrice?.toString() ?? '')

  const update = (patch: Record<string, string | undefined>, resetPage = true) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    if (resetPage) next.delete('page')
    setParams(next)
  }

  const categories = useQuery({ queryKey: ['categories'], queryFn: getCategories })
  const filters = { category: category || undefined, search: search || undefined, minPrice, maxPrice, sort, page, limit: LIMIT }
  const products = useQuery({
    queryKey: ['products', filters],
    queryFn: () => getProducts(filters),
    placeholderData: keepPreviousData,
  })

  const hasFilters = !!(category || search || minPrice !== undefined || maxPrice !== undefined)
  const activeCategory = categories.data?.find((c) => c.slug === category)

  const applyPrice = () => {
    const min = num(minInput)
    const max = num(maxInput)
    if (min !== undefined && max !== undefined && min > max) {
      update({ minPrice: String(max), maxPrice: String(min) })
      setMinInput(String(max))
      setMaxInput(String(min))
      return
    }
    update({ minPrice: min?.toString(), maxPrice: max?.toString() })
  }

  const resetAll = () => {
    setSearchInput('')
    setMinInput('')
    setMaxInput('')
    setParams(new URLSearchParams())
  }

  return (
    <div className="space-y-6">
      <div className="ink-scope relative overflow-hidden rounded-[2rem] bg-ink-900 dark:ring-1 dark:ring-white/10 px-6 py-10 text-white sm:px-10">
        <span className="grid-pattern pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_right,black,transparent)]" />
        <span className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent-600/40 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-24 left-10 h-56 w-56 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="relative space-y-2">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-300">{t.products.eyebrow}</p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{activeCategory?.name ?? t.products.allTitle}</h1>
          <p className="max-w-xl text-slate-300">{activeCategory?.description ?? t.products.allSubtitle}</p>
        </div>
      </div>

      {/* Kategoriyalar */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[{ slug: '', name: t.products.all }, ...(categories.data ?? [])].map((c) => (
          <button
            key={c.slug || 'all'}
            onClick={() => update({ category: c.slug || undefined })}
            className={`chip ${
              category === c.slug
                ? 'border-transparent bg-slate-900 text-slate-50 shadow-lg'
                : 'border-slate-200 bg-surface text-slate-600 hover:border-brand-300 hover:text-brand-700'
            }`}
          >
            {c.slug && <span aria-hidden>{categoryVisual(c.slug).emoji}</span>}
            {c.name}
          </button>
        ))}
      </div>

      {/* Qidiruv, narx, saralash */}
      <div className="card grid gap-3 p-3 md:grid-cols-[1fr_auto_auto]">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            update({ search: searchInput.trim() || undefined })
          }}
          className="relative flex gap-2"
        >
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t.products.searchPlaceholder}
            aria-label={t.products.searchLabel}
            className="input min-w-0 flex-1 pl-10"
          />
          <button className="btn-primary px-5">
            {t.common.search}
          </button>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            applyPrice()
          }}
          className="flex items-center gap-2"
        >
          <input
            type="number"
            min={0}
            step={1000}
            value={minInput}
            onChange={(e) => setMinInput(e.target.value)}
            placeholder={t.products.priceFrom}
            aria-label={t.products.minLabel}
            className="input w-28 sm:w-32"
          />
          <span className="text-slate-400">—</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={maxInput}
            onChange={(e) => setMaxInput(e.target.value)}
            placeholder={t.products.priceTo}
            aria-label={t.products.maxLabel}
            className="input w-28 sm:w-32"
          />
          <button className="btn-secondary px-4">{t.products.apply}</button>
        </form>

        <select
          value={sort}
          onChange={(e) => update({ sort: e.target.value === 'default' ? undefined : e.target.value })}
          aria-label={t.products.sortLabel}
          className="input cursor-pointer md:w-48"
        >
          {(['default', 'price_asc', 'price_desc', 'name'] as const).map((s) => (
            <option key={s} value={s}>
              {t.products.sort[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>{products.data?.meta ? t.products.found(products.data.meta.total) : '\u00a0'}</span>
        {hasFilters && (
          <button onClick={resetAll} className="font-bold text-brand-600 hover:underline">
            {t.products.reset}
          </button>
        )}
      </div>

      {products.isLoading ? (
        <ProductGridSkeleton />
      ) : products.isError ? (
        <ErrorState error={products.error} onRetry={() => products.refetch()} />
      ) : products.data && products.data.data.length === 0 ? (
        <EmptyState
          icon="🔍"
          title={t.products.emptyTitle}
          text={t.products.emptyText}
          action={
            hasFilters && (
              <button onClick={resetAll} className="btn-primary">
                {t.products.reset}
              </button>
            )
          }
        />
      ) : (
        <div className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 transition ${products.isFetching ? 'opacity-60' : ''}`}>
          {products.data?.data.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
        </div>
      )}

      {products.data?.meta && (
        <Pagination
          page={products.data.meta.page}
          pages={products.data.meta.pages}
          onChange={(p) => update({ page: p > 1 ? String(p) : undefined }, false)}
        />
      )}
    </div>
  )
}
