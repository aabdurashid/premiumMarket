import { Link, useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getMyOrders } from '../../services/order.service'
import StatusBadge from '../../components/common/StatusBadge'
import Pagination from '../../components/common/Pagination'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import Spinner from '../../components/common/Spinner'
import type { OrderStatus } from '../../types/order'
import { ORDER_STATUS_LIST } from '../../utils/orderStatus'
import { formatDate, formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

export default function MyOrdersPage() {
  const { t } = useI18n()
  const [params, setParams] = useSearchParams()
  const status = (params.get('status') as OrderStatus | null) ?? undefined
  const page = Math.max(1, Number(params.get('page')) || 1)

  const orders = useQuery({
    queryKey: ['orders', 'me', { status, page }],
    queryFn: () => getMyOrders({ status, page, limit: 10 }),
    placeholderData: keepPreviousData,
  })

  const setFilter = (s?: OrderStatus) => setParams(s ? { status: s } : {})

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.orders.title}</h1>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[undefined, ...ORDER_STATUS_LIST].map((s) => (
          <button
            key={s ?? 'all'}
            onClick={() => setFilter(s)}
            className={`chip ${
              status === s
                ? 'border-transparent bg-slate-900 text-slate-50 shadow-lg'
                : 'border-slate-200 bg-surface text-slate-600 hover:border-brand-300 hover:text-brand-700'
            }`}
          >
            {s ? t.status[s] : t.orders.all}
          </button>
        ))}
      </div>

      {orders.isLoading ? (
        <Spinner />
      ) : orders.isError ? (
        <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
      ) : orders.data?.data.length === 0 ? (
        <EmptyState
          icon="📦"
          title={status ? t.orders.emptyFiltered : t.orders.emptyTitle}
          text={status ? undefined : t.orders.emptyText}
          action={
            !status && (
              <Link to="/products" className="btn-primary">
                {t.orders.browse}
              </Link>
            )
          }
        />
      ) : (
        <div className={`space-y-3 ${orders.isFetching ? 'opacity-60' : ''}`}>
          {orders.data?.data.map((o) => (
            <Link
              key={o.id}
              to={`/my-orders/${o.id}`}
              className="block card p-5 transition duration-300 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card-hover"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-lg font-extrabold tracking-tight">{o.orderNumber}</p>
                  <p className="text-xs text-slate-500">{formatDate(o.createdAt)}</p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-slate-600">
                {o.items.map((i) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ''}`).join(', ')}
              </p>
              <p className="mt-3 border-t border-slate-100 pt-3 text-right text-lg font-extrabold">{formatMoney(o.totalAmount, o.currency)}</p>
            </Link>
          ))}
        </div>
      )}

      {orders.data?.meta && (
        <Pagination
          page={orders.data.meta.page}
          pages={orders.data.meta.pages}
          onChange={(p) => {
            const next = new URLSearchParams(params)
            if (p > 1) next.set('page', String(p))
            else next.delete('page')
            setParams(next)
          }}
        />
      )}
    </div>
  )
}
