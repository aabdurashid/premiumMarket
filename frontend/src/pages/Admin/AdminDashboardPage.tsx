import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getDashboard, listAdminOrders } from '../../services/admin.service'
import OrdersTable from '../../components/admin/OrdersTable'
import ErrorState from '../../components/common/ErrorState'
import Spinner from '../../components/common/Spinner'
import { formatNumber } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

const REFRESH = 30_000

function Tile({ label, value, to, hint, strong }: { label: string; value: number; to?: string; hint?: string; strong?: boolean }) {
  const body = (
    <>
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold tabular-nums ${strong ? 'text-brand-600' : ''}`}>{formatNumber(value)}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="card block p-5 transition hover:border-brand-300">
      {body}
    </Link>
  ) : (
    <div className="card p-5">{body}</div>
  )
}

export default function AdminDashboardPage() {
  const { t } = useI18n()
  const c = t.panel.overview
  const stats = useQuery({ queryKey: ['admin', 'dashboard'], queryFn: getDashboard, refetchInterval: REFRESH })
  const recent = useQuery({
    queryKey: ['admin', 'orders', 'recent'],
    queryFn: () => listAdminOrders({ limit: 5 }),
    refetchInterval: REFRESH,
  })

  if (stats.isLoading) return <Spinner />
  if (stats.isError) return <ErrorState error={stats.error} onRetry={() => stats.refetch()} />
  const s = stats.data!

  return (
    <section className="space-y-8">
      <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Tile label={c.new} value={s.byStatus.NEW ?? 0} to="/admin/orders?status=NEW" strong={!!s.byStatus.NEW} />
        <Tile label={c.processing} value={s.byStatus.PROCESSING ?? 0} to="/admin/orders?status=PROCESSING" />
        <Tile label={c.completed} value={s.byStatus.COMPLETED ?? 0} to="/admin/orders?status=COMPLETED" />
        <Tile label={c.last24h} value={s.ordersLast24h} to="/admin/orders" />
        <Tile label={c.customers} value={s.customers} to="/admin/users" />
        <Tile label={c.support} value={s.openSupport} hint={s.openSupport > 0 ? c.supportHint : undefined} />
      </div>

      <div className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-lg font-extrabold">{c.recent}</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-brand-700 hover:underline">
            {c.seeAll}
          </Link>
        </div>
        {recent.isError ? (
          <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
        ) : recent.data?.data.length === 0 ? (
          <p className="card p-6 text-center text-sm text-slate-500">{t.panel.orders.empty}</p>
        ) : (
          recent.data && <OrdersTable orders={recent.data.data} />
        )}
      </div>
    </section>
  )
}
