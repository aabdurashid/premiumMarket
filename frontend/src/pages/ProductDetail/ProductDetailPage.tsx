import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { getProduct } from '../../services/product.service'
import { useCart } from '../../hooks/useCart'
import { MAX_VARIANT_QTY } from '../../utils/cart'
import ProductImage from '../../components/products/ProductImage'
import Spinner from '../../components/common/Spinner'
import ErrorState from '../../components/common/ErrorState'
import EmptyState from '../../components/common/EmptyState'
import QuantityStepper from '../../components/cart/QuantityStepper'
import { formatMoney, formatNumber } from '../../utils/format'
import type { ProductDetail } from '../../types/product'
import { categoryVisual } from '../../utils/categoryVisual'
import { variantValues } from '../../utils/variantValue'
import { useI18n } from '../../hooks/useI18n'

export default function ProductDetailPage() {
  const { t } = useI18n()
  const { id = '' } = useParams()
  const product = useQuery({ queryKey: ['product', id], queryFn: () => getProduct(id), retry: 1 })

  if (product.isLoading) return <Spinner />
  if (product.isError) {
    if (isAxiosError(product.error) && product.error.response?.status === 404) {
      return (
        <EmptyState
          icon="📦"
          title={t.product.notFoundTitle}
          text={t.product.notFoundText}
          action={
            <Link to="/products" className="btn-primary">
              {t.product.backToProducts}
            </Link>
          }
        />
      )
    }
    return <ErrorState error={product.error} onRetry={() => product.refetch()} />
  }
  if (!product.data) return null

  // key: boshqa mahsulotga o'tilganda tanlovlar tozalanadi
  return <ProductView key={product.data.id} product={product.data} />
}

type Mode = { kind: 'variant'; variantId: string } | { kind: 'custom' }

function ProductView({ product }: { product: ProductDetail }) {
  const { t } = useI18n()
  const { addItem } = useCart()
  const navigate = useNavigate()

  const [mode, setMode] = useState<Mode | null>(() =>
    product.variants[0] ? { kind: 'variant', variantId: product.variants[0].id } : product.customQuantity ? { kind: 'custom' } : null,
  )
  const [quantity, setQuantity] = useState(1)
  const [customAmount, setCustomAmount] = useState('')
  const [details, setDetails] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [added, setAdded] = useState(false)

  const { values: vValues, bestId } = useMemo(() => variantValues(product.variants), [product.variants])
  const visual = categoryVisual(product.category.slug)
  const variant = mode?.kind === 'variant' ? product.variants.find((v) => v.id === mode.variantId) : undefined
  const custom = product.customQuantity
  const customNum = Number(customAmount)

  const price = useMemo(() => {
    if (variant) return Number(variant.price) * quantity
    if (mode?.kind === 'custom' && custom?.unitPrice && customNum > 0) return Number(custom.unitPrice) * customNum
    return null
  }, [variant, quantity, mode, custom, customNum])

  const validate = (): boolean => {
    const next: Record<string, string> = {}
    if (!mode) next._mode = t.product.selectOption
    if (mode?.kind === 'custom' && custom) {
      const min = custom.min ?? 1
      const max = custom.max ?? Number.MAX_SAFE_INTEGER
      if (!Number.isInteger(customNum) || customNum < min || customNum > max) {
        next._custom = t.product.amountError(min, max)
      }
    }
    for (const f of product.requiredFields) {
      const v = (details[f.key] ?? '').trim()
      if (!v) next[f.key] = f.required ?? t.product.fieldRequired(f.label)
      else if (!new RegExp(f.pattern).test(v)) next[f.key] = f.error
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const add = (goToCart: boolean) => {
    if (!validate() || !mode) return
    const detailLabels = Object.fromEntries(product.requiredFields.map((f) => [f.key, f.label]))
    const clean = Object.fromEntries(product.requiredFields.map((f) => [f.key, (details[f.key] ?? '').trim()]))
    const base = {
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      categorySlug: product.category.slug,
      imageUrl: product.imageUrl,
      currency: product.currency,
      details: clean,
      detailLabels,
    }
    if (variant) {
      addItem({ ...base, variantId: variant.id, variantName: variant.name, quantity, unitPrice: variant.price })
    } else if (custom?.unitPrice) {
      addItem({
        ...base,
        customAmount: customNum,
        variantName: t.product.customName(formatNumber(customNum)),
        quantity: 1,
        unitPrice: custom.unitPrice,
      })
    }
    if (goToCart) navigate('/cart')
    else setAdded(true)
  }

  return (
    <div className="space-y-8">
      <nav className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-500" aria-label={t.common.breadcrumb}>
        <Link to="/products" className="hover:text-brand-700">
          {t.product.products}
        </Link>
        <span className="text-slate-300">/</span>
        <Link to={`/products?category=${product.category.slug}`} className="hover:text-brand-700">
          {product.category.name}
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-900">{product.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
        {/* Chap: rasm va tavsif */}
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="group relative">
            <span className={`pointer-events-none absolute inset-6 -z-10 rounded-[2rem] bg-gradient-to-br opacity-50 blur-3xl ${visual.gradient}`} />
            <ProductImage
              imageUrl={product.imageUrl}
              categorySlug={product.category.slug}
              name={product.name}
              size="lg"
              className="aspect-[4/3] w-full rounded-[2rem] shadow-2xl"
            />
          </div>
          <ul className="grid grid-cols-3 gap-3 text-center text-xs font-semibold text-slate-600">
            {t.product.perks.map((label, i) => [['⚡', '🔐', '💬'][i], label]).map(([icon, label]) => (
              <li key={label} className="card flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3">
                <span className="text-xl" aria-hidden>
                  {icon}
                </span>
                {label}
              </li>
            ))}
          </ul>
          {product.description && (
            <div className="card hidden space-y-2 p-6 lg:block">
              <h2 className="font-extrabold">{t.product.description}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description}</p>
            </div>
          )}
        </div>

        {/* O'ng: tanlov */}
        <div className="space-y-7">
          <div className="space-y-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${visual.soft}`}>
              <span aria-hidden>{visual.emoji}</span> {product.category.name}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{product.name}</h1>
            {product.shortDescription && <p className="text-lg text-slate-600">{product.shortDescription}</p>}
          </div>

          {/* Variantlar */}
          {(product.variants.length > 0 || custom) && (
            <fieldset className="space-y-3">
              <legend className="mb-3 flex items-center gap-2 font-extrabold">
                <StepNo n={1} /> {t.product.chooseOption}
              </legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {product.variants.map((v) => {
                  const active = mode?.kind === 'variant' && mode.variantId === v.id
                  const val = vValues.get(v.id)
                  const best = v.id === bestId
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setMode({ kind: 'variant', variantId: v.id })
                        setAdded(false)
                      }}
                      aria-pressed={active}
                      className={`relative rounded-2xl border-2 px-4 pb-3.5 pt-4 text-left transition duration-200 ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 shadow-glow'
                          : 'border-slate-200 bg-surface hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card'
                      }`}
                    >
                      {best && (
                        <span className="absolute -top-2.5 right-3 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow">
                          {t.product.bestValue}
                        </span>
                      )}
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-extrabold">{v.name}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                            active ? 'border-brand-500 bg-brand-500' : 'border-slate-300'
                          }`}
                          aria-hidden
                        >
                          {active && <span className="h-2 w-2 rounded-full bg-surface" />}
                        </span>
                      </span>
                      <span className="mt-1 block text-base font-bold text-slate-800">{formatMoney(v.price, v.currency)}</span>
                      {val && (
                        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          {val.unitLabel && t.product[val.unitLabel](formatMoney(val.unitPrice, v.currency))}
                          {val.savingPercent >= 5 && (
                            <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 font-bold text-emerald-700">−{val.savingPercent}%</span>
                          )}
                        </span>
                      )}
                    </button>
                  )
                })}
                {custom && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode({ kind: 'custom' })
                      setAdded(false)
                    }}
                    aria-pressed={mode?.kind === 'custom'}
                    className={`rounded-2xl border-2 border-dashed px-4 py-4 text-left transition ${
                      mode?.kind === 'custom'
                        ? 'border-brand-500 bg-brand-50/70 shadow-glow'
                        : 'border-slate-300 bg-surface hover:-translate-y-0.5 hover:border-brand-300'
                    }`}
                  >
                    <span className="block font-extrabold">{t.product.customOption}</span>
                    <span className="mt-1 block text-xs text-slate-500">
                      {t.product.customRange(formatNumber(custom.min ?? 1), custom.max ? formatNumber(custom.max) : '∞', formatMoney(custom.unitPrice))}
                    </span>
                  </button>
                )}
              </div>
              {errors._mode && <p className="text-sm text-red-600">{errors._mode}</p>}
            </fieldset>
          )}

          {mode?.kind === 'custom' && custom && (
            <label className="block animate-fade-up space-y-2">
              <span className="text-sm font-bold">{t.product.amount}</span>
              <input
                type="number"
                inputMode="numeric"
                min={custom.min ?? 1}
                max={custom.max ?? undefined}
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder={t.product.amountExample(custom.min && custom.min > 350 ? custom.min : 350)}
                className="input text-base"
              />
              {errors._custom && <span className="block text-sm text-red-600">{errors._custom}</span>}
            </label>
          )}

          {variant && (
            <div className="flex items-center gap-4">
              <span className="text-sm font-bold">{t.product.quantity}</span>
              <QuantityStepper value={quantity} min={1} max={MAX_VARIANT_QTY} onChange={setQuantity} />
            </div>
          )}

          {/* Mijoz ma'lumotlari */}
          {product.requiredFields.length > 0 && (
            <div className="space-y-4">
              <p className="flex items-center gap-2 font-extrabold">
                <StepNo n={2} /> {t.product.recipient}
              </p>
              <div className="card space-y-4 p-5">
                {product.requiredFields.map((f) => (
                  <label key={f.key} className="block space-y-1.5">
                    <span className="text-sm font-bold">{f.label} *</span>
                    <input
                      value={details[f.key] ?? ''}
                      onChange={(e) => {
                        setDetails((d) => ({ ...d, [f.key]: e.target.value }))
                        setAdded(false)
                      }}
                      placeholder={f.placeholder}
                      autoComplete="off"
                      aria-invalid={!!errors[f.key]}
                      className={`input text-base ${errors[f.key] ? 'border-red-400 focus:border-red-400 focus:ring-red-100' : ''}`}
                    />
                    {errors[f.key] ? (
                      <span className="block text-sm font-medium text-red-600">{errors[f.key]}</span>
                    ) : (
                      <span className="block text-xs text-slate-500">{f.hint}</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="ink-scope relative overflow-hidden rounded-3xl bg-ink-900 dark:ring-1 dark:ring-white/10 p-6 text-white shadow-2xl">
            <span className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-600/40 blur-3xl" />
            <span className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-brand-500/30 blur-3xl" />
            <div className="relative flex items-baseline justify-between gap-3">
              <span className="text-slate-300">{t.product.total}</span>
              <span className="text-3xl font-extrabold tracking-tight">{price !== null ? formatMoney(price, product.currency) : '—'}</span>
            </div>
            <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
              <button onClick={() => add(false)} className="btn glass py-3.5 text-white hover:bg-white/20">
                {t.product.addToCart}
              </button>
              <button onClick={() => add(true)} className="btn-primary py-3.5">
                {t.product.buyNow}
              </button>
            </div>
            {added && (
              <p className="relative mt-4 animate-fade-up rounded-2xl bg-emerald-400/15 px-4 py-3 text-sm text-emerald-200" role="status">
                {t.product.added}{' '}
                <Link to="/cart" className="font-bold text-white underline">
                  {t.product.goToCart}
                </Link>
              </p>
            )}
          </div>

          {product.description && (
            <div className="card space-y-2 p-6 lg:hidden">
              <h2 className="font-extrabold">{t.product.description}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{product.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StepNo({ n }: { n: number }) {
  return (
    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-gradient text-xs font-extrabold text-white">{n}</span>
  )
}
