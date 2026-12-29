import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminError, getAdminOrder, setAdminOrderNote, setAdminOrderStatus } from '../../services/admin.service'
import Alert from '../../components/common/Alert'
import ErrorState from '../../components/common/ErrorState'
import Spinner from '../../components/common/Spinner'
import StatusBadge from '../../components/common/StatusBadge'
import type { AdminOrderDetail, AdminTargetStatus } from '../../types/admin'
import { displayName } from '../../types/user'
import { formatDate, formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

export default function AdminOrderPage() {
  const { t } = useI18n()
  const { id = '' } = useParams()
  const order = useQuery({ queryKey: ['admin', 'orders', id], queryFn: () => getAdminOrder(id), retry: 1 })

  return (
    <section className="space-y-6">
      <Link to="/admin/orders" className="text-sm text-slate-500 hover:text-slate-900">
        {t.panel.orders.back}
      </Link>
      {order.isLoading ? (
        <Spinner />
      ) : order.isError ? (
        <ErrorState error={order.error} onRetry={() => order.refetch()} />
      ) : (
        <Details order={order.data!} />
      )}
    </section>
  )
}

function Details({ order: o }: { order: AdminOrderDetail }) {
  const { t } = useI18n()
  const c = t.panel.orders
  const telegram = o.customer.username ? `https://t.me/${o.customer.username}` : `tg://user?id=${o.customer.telegramId}`

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-extrabold tracking-tight">{t.orders.order(o.orderNumber)}</h1>
        <StatusBadge status={o.status} />
        <p className="text-sm text-slate-500">{formatDate(o.createdAt)}</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <div className="card divide-y divide-slate-100">
            {o.items.map((i) => (
              <div key={i.id} className="flex flex-wrap justify-between gap-3 p-5">
                <div className="min-w-0 space-y-1.5">
                  <p className="font-bold">{i.productName}</p>
                  <p className="text-sm text-slate-500">
                    {i.variantName}
                    {i.variantId !== null && i.quantity > 1 ? ` × ${i.quantity}` : ''}
                  </p>
                  {Object.entries(i.details).map(([k, v]) => (
                    <p key={k} className="text-sm">
                      <span className="text-slate-500">{t.orders.fields[k] ?? k}: </span>
                      <span className="font-semibold select-all">{v}</span>
                    </p>
                  ))}
                </div>
                <p className="font-bold tabular-nums">{formatMoney(i.totalPrice, o.currency)}</p>
              </div>
            ))}
            <div className="flex justify-between p-5 text-lg font-extrabold">
              <span>{t.orders.total}</span>
              <span className="tabular-nums">{formatMoney(o.totalAmount, o.currency)}</span>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-extrabold">{c.history}</h2>
            <ol className="mt-4 space-y-4">
              {o.history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <StatusBadge status={h.toStatus} />
                  <span className="text-slate-500">
                    {formatDate(h.createdAt)}
                    {h.changedBy && ` · ${displayName(h.changedBy)}`}
                  </span>
                  {h.comment && h.fromStatus && <p className="w-full text-slate-700">{h.comment}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-6">
          <Actions order={o} />

          <div className="card space-y-3 p-5 text-sm">
            <h2 className="text-base font-extrabold">{c.customer}</h2>
            <div>
              <p className="font-semibold">{displayName(o.customer)}</p>
              <p className="text-slate-500">
                {o.customer.username && `@${o.customer.username} · `}ID {o.customer.telegramId}
              </p>
            </div>
            <a href={telegram} target="_blank" rel="noreferrer" className="btn-secondary w-full py-2.5">
              {c.openTelegram}
            </a>
            <dl className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{c.source}</dt>
                <dd className="font-medium">{c.sources[o.source]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">{c.payment}</dt>
                <dd className="font-medium">{t.payment[o.paymentStatus]}</dd>
              </div>
            </dl>
          </div>

          <Note order={o} />
        </aside>
      </div>
    </>
  )
}

/** Saqlangach buyurtma va ro'yxatlarni yangilaydi; xatoda ham (boshqa admin o'zgartirgan bo'lishi mumkin) */
function useSaveOrder<V>(id: string, save: (value: V) => Promise<AdminOrderDetail>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: (order) => qc.setQueryData(['admin', 'orders', id], order),
    onSettled: () => qc.invalidateQueries({ queryKey: ['admin'] }),
  })
}

function Actions({ order: o }: { order: AdminOrderDetail }) {
  const { t } = useI18n()
  const c = t.panel.orders
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const status = useSaveOrder(o.id, (v: { to: AdminTargetStatus; comment?: string }) => setAdminOrderStatus(o.id, v.to, v.comment))
  const can = (s: AdminTargetStatus) => o.allowedStatuses.includes(s)
  const rejecting = asking && can('REJECTED')

  return (
    <div className="card space-y-3 p-5">
      <h2 className="font-extrabold">{c.actions}</h2>
      {status.isError && <Alert type="error">{adminError(status.error)}</Alert>}
      {status.isSuccess && <Alert type="success">{c.notified}</Alert>}
      {o.allowedStatuses.length === 0 && <p className="text-sm text-slate-500">{c.closed}</p>}

      {!rejecting && can('PROCESSING') && (
        <button className="btn-primary w-full" disabled={status.isPending} onClick={() => status.mutate({ to: 'PROCESSING' })}>
          {c.start}
        </button>
      )}
      {!rejecting && can('COMPLETED') && (
        <button
          className="btn-primary w-full"
          disabled={status.isPending}
          onClick={() => {
            if (window.confirm(c.completeConfirm(o.orderNumber, t.payment[o.paymentStatus]))) status.mutate({ to: 'COMPLETED' })
          }}
        >
          {c.complete}
        </button>
      )}
      {!rejecting && can('REJECTED') && (
        <button className="btn w-full border border-red-200 text-red-700 hover:bg-red-50" disabled={status.isPending} onClick={() => setAsking(true)}>
          {c.reject}
        </button>
      )}

      {rejecting && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            status.mutate({ to: 'REJECTED', comment: reason.trim() || undefined })
          }}
        >
          <label className="block space-y-1.5 text-sm">
            <span className="font-semibold">{c.rejectReason}</span>
            <textarea className="input" rows={3} maxLength={500} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
            <span className="block text-xs text-slate-500">{c.rejectHint}</span>
          </label>
          <button className="btn w-full bg-red-600 text-white hover:bg-red-500" disabled={status.isPending}>
            {c.rejectSubmit}
          </button>
          <button type="button" className="btn-ghost w-full" onClick={() => setAsking(false)}>
            {t.common.cancel}
          </button>
        </form>
      )}
    </div>
  )
}

function Note({ order: o }: { order: AdminOrderDetail }) {
  const { t } = useI18n()
  const c = t.panel.orders
  const [note, setNote] = useState(o.adminNote ?? '')
  const save = useSaveOrder(o.id, (v: string) => setAdminOrderNote(o.id, v))
  const changed = note.trim() !== (o.adminNote ?? '')

  return (
    <form
      className="card space-y-3 p-5"
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate(note.trim())
      }}
    >
      <label className="block space-y-2">
        <span className="font-extrabold">{c.note}</span>
        <textarea className="input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        <span className="block text-xs text-slate-500">{c.noteHint}</span>
      </label>
      {save.isError && <Alert type="error">{adminError(save.error)}</Alert>}
      <button className="btn-secondary w-full py-2.5" disabled={!changed || save.isPending}>
        {save.isSuccess && !changed ? t.common.saved : c.save}
      </button>
    </form>
  )
}
