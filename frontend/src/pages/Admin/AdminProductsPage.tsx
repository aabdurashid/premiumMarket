import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminError, isConflict, listAdminProducts, localText, setAdminProductActive } from '../../services/admin.service'
import Alert from '../../components/common/Alert'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import Spinner from '../../components/common/Spinner'
import ProductImage from '../../components/products/ProductImage'
import type { AdminProduct } from '../../types/admin'
import { formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

function fromPrice(p: AdminProduct): number | null {
  const prices = p.variants.filter((v) => v.isActive).map((v) => v.price)
  if (p.custom) prices.push(p.custom.unitPrice * p.custom.min)
  return prices.length ? Math.min(...prices) : null
}

export default function AdminProductsPage() {
  const { t, lang } = useI18n()
  const c = t.panel.products
  const qc = useQueryClient()
  const products = useQuery({ queryKey: ['admin', 'products'], queryFn: listAdminProducts })
  const toggle = useMutation({
    mutationFn: (p: AdminProduct) => setAdminProductActive(p.id, !p.isActive),
    onSettled: () => qc.invalidateQueries(), // ommaviy katalog ham yangilanadi
  })

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
        <Link to="/admin/products/create" className="btn-primary">
          {c.add}
        </Link>
      </div>

      {toggle.isError && <Alert type="error">{isConflict(toggle.error) ? c.needOption : adminError(toggle.error)}</Alert>}

      {products.isLoading ? (
        <Spinner />
      ) : products.isError ? (
        <ErrorState error={products.error} onRetry={() => products.refetch()} />
      ) : products.data!.length === 0 ? (
        <EmptyState icon="🛍️" title={c.empty} />
      ) : (
        <ul className="card divide-y divide-slate-100 overflow-hidden">
          {products.data!.map((p) => {
            const price = fromPrice(p)
            const name = localText(p.name, lang)
            const active = p.variants.filter((v) => v.isActive).length
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
                <ProductImage
                  imageUrl={p.imageUrl}
                  categorySlug={p.category.slug}
                  name={name}
                  size="sm"
                  className={`h-12 w-12 shrink-0 rounded-2xl ${p.isActive ? '' : 'opacity-40 grayscale'}`}
                />
                <div className="min-w-0 flex-1 basis-52">
                  <Link to={`/admin/products/${p.id}/edit`} className="font-bold hover:text-brand-700">
                    {name}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {[localText(p.category.name, lang), c.options(active), p.custom && c.custom, p.isFeatured && c.featured].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <p className="w-40 font-bold tabular-nums sm:text-right">{price === null ? c.noPrice : c.from(formatMoney(price))}</p>
                <span
                  className={`w-24 rounded-full px-3 py-1 text-center text-xs font-bold ring-1 ${
                    p.isActive ? 'bg-green-50 text-green-700 ring-green-200' : 'bg-slate-100 text-slate-600 ring-slate-200'
                  }`}
                >
                  {p.isActive ? c.onSale : c.hidden}
                </span>
                <div className="flex w-full gap-2 sm:w-auto">
                  <button
                    className="btn-ghost flex-1 whitespace-nowrap px-3 py-2 sm:w-44"
                    disabled={toggle.isPending}
                    onClick={() => toggle.mutate(p)}
                  >
                    {p.isActive ? c.hide : c.show}
                  </button>
                  <Link to={`/admin/products/${p.id}/edit`} className="btn-secondary flex-1 px-4 py-2">
                    {c.edit}
                  </Link>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
