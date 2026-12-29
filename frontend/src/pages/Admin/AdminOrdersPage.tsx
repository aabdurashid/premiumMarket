import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { listAdminOrders } from '../../services/admin.service'
import OrdersTable from '../../components/admin/OrdersTable'
import EmptyState from '../../components/common/EmptyState'
import ErrorState from '../../components/common/ErrorState'
import Pagination from '../../components/common/Pagination'
import Spinner from '../../components/common/Spinner'
import type { OrderStatus } from '../../types/order'
import { ORDER_STATUS_LIST } from '../../utils/orderStatus'
import { useI18n } from '../../hooks/useI18n'

export default function AdminOrdersPage() {
  const { t } = useI18n()
  const c = t.panel.orders
  const [params, setParams] = useSearchParams()
  const raw = params.get('status') as OrderStatus | null
  const status = raw && ORDER_STATUS_LIST.includes(raw) ? raw : undefined
  const search = params.get('q') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const [term, setTerm] = useState(search)

  const orders = useQuery({
    queryKey: ['admin', 'orders', { status, search, page }],
    queryFn: () => listAdminOrders({ status, search: search || undefined, page }),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  })

  /** Filtr o'zgarsa birinchi sahifaga qaytadi */
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    setParams(next)
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
        <form
          className="flex w-full gap-2 sm:w-auto"
          onSubmit={(e) => {
            e.preventDefault()
            update({ q: term.trim() })
          }}
        >
          <input
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={c.search}
            aria-label={c.search}
            maxLength={64}
            className="input min-w-0 flex-1 py-2.5 sm:w-96"
          />
          <button className="btn-secondary py-2.5">{t.common.search}</button>
        </form>
      </div>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {[undefined, ...ORDER_STATUS_LIST].map((s) => (
          <button
            key={s ?? 'all'}
            onClick={() => update({ status: s })}
            aria-pressed={status === s}
            className={`chip ${
              status === s
                ? 'border-transparent bg-slate-900 text-slate-50'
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
      ) : orders.data!.data.length === 0 ? (
        <EmptyState
          icon="📦"
          title={c.empty}
          action={
            (status || search) && (
              <button
                className="btn-secondary"
                onClick={() => {
                  setTerm('')
                  setParams({})
                }}
              >
                {c.clear}
              </button>
            )
          }
        />
      ) : (
        <div className={orders.isPlaceholderData ? 'opacity-60' : ''}>
          <OrdersTable orders={orders.data!.data} />
        </div>
      )}

      {orders.data?.meta && (
        <Pagination page={orders.data.meta.page} pages={orders.data.meta.pages} onChange={(p) => update({ page: p > 1 ? String(p) : undefined })} />
      )}
    </section>
  )
}
