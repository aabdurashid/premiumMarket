import { Link, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { getOrder } from '../../services/order.service'
import StatusBadge from '../../components/common/StatusBadge'
import Spinner from '../../components/common/Spinner'
import ErrorState from '../../components/common/ErrorState'
import EmptyState from '../../components/common/EmptyState'
import Alert from '../../components/common/Alert'
import { formatDate, formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

export default function OrderDetailPage() {
  const { t } = useI18n()
  const { id = '' } = useParams()
  const location = useLocation()
  const justCreated = (location.state as { justCreated?: boolean } | null)?.justCreated
  const order = useQuery({ queryKey: ['orders', id], queryFn: () => getOrder(id), retry: 1 })

  if (order.isLoading) return <Spinner />
  if (order.isError) {
    if (isAxiosError(order.error) && [400, 404].includes(order.error.response?.status ?? 0)) {
      return (
        <EmptyState
          icon="📦"
          title={t.orders.notFound}
          action={
            <Link to="/my-orders" className="btn-primary">
              {t.orders.backToOrders}
            </Link>
          }
        />
      )
    }
    return <ErrorState error={order.error} onRetry={() => order.refetch()} />
  }
  const o = order.data!

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/my-orders" className="text-sm text-slate-500 hover:text-slate-900">
        {t.orders.back}
      </Link>

      {justCreated && (
        <Alert type="success">
          {t.orders.created(o.orderNumber)}
        </Alert>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{t.orders.order(o.orderNumber)}</h1>
          <p className="text-sm text-slate-500">{formatDate(o.createdAt)}</p>
        </div>
        <StatusBadge status={o.status} />
      </div>

      <section className="divide-y divide-slate-100 card">
        {o.items.map((i) => (
          <div key={i.id} className="flex flex-wrap justify-between gap-3 p-5">
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">{i.productName}</p>
              <p className="text-sm text-slate-500">
                {i.variantName}
                {i.variantId !== null && i.quantity > 1 ? ` × ${i.quantity}` : ''}
              </p>
              {Object.entries(i.details).map(([k, v]) => (
                <p key={k} className="text-xs text-slate-500">
                  {t.orders.fields[k] ?? k}: <span className="font-medium text-slate-700">{v}</span>
                </p>
              ))}
            </div>
            <p className="font-semibold">{formatMoney(i.totalPrice, o.currency)}</p>
          </div>
        ))}
        <div className="flex justify-between p-5 text-xl font-extrabold">
          <span>{t.orders.total}</span>
          <span>{formatMoney(o.totalAmount, o.currency)}</span>
        </div>
      </section>

      <section className="grid gap-3 card p-5 text-sm sm:grid-cols-2">
        <div className="flex justify-between gap-3 sm:block">
          <span className="text-slate-500">{t.orders.paymentStatus}</span>
          <p className="font-medium">{t.payment[o.paymentStatus]}</p>
        </div>
        <div className="flex justify-between gap-3 sm:block">
          <span className="text-slate-500">{t.orders.updated}</span>
          <p className="font-medium">{formatDate(o.updatedAt)}</p>
        </div>
      </section>
    </div>
  )
}
