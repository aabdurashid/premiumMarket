import { Link, useNavigate } from 'react-router-dom'
import StatusBadge from '../common/StatusBadge'
import type { AdminOrder } from '../../types/admin'
import { displayName } from '../../types/user'
import { formatDate, formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

const itemsText = (o: AdminOrder) =>
  o.items.map((i) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ''}`).join(', ')

/** Kompyuterda jadval, telefonda kartalar */
export default function OrdersTable({ orders }: { orders: AdminOrder[] }) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const c = t.panel.orders
  const th = 'px-4 py-3 font-medium'

  return (
    <>
      <div className="card hidden overflow-hidden md:block">
        <table className="w-full table-fixed text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <tr>
              <th className={`${th} w-44`}>{c.order}</th>
              <th className={`${th} w-44`}>{c.customer}</th>
              <th className={th}>{c.items}</th>
              <th className={`${th} w-36 text-right`}>{c.total}</th>
              <th className={`${th} w-48`}>{c.status}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o.id} className="cursor-pointer transition hover:bg-slate-50" onClick={() => navigate(`/admin/orders/${o.id}`)}>
                <td className="px-4 py-3">
                  <Link to={`/admin/orders/${o.id}`} className="font-bold hover:text-brand-700" onClick={(e) => e.stopPropagation()}>
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-slate-500">{formatDate(o.createdAt)}</p>
                </td>
                <td className="px-4 py-3">
                  <p className="truncate font-medium">{displayName(o.customer)}</p>
                  {o.customer.username && <p className="truncate text-xs text-slate-500">@{o.customer.username}</p>}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  <p className="line-clamp-2">{itemsText(o)}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums">{formatMoney(o.totalAmount, o.currency)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {orders.map((o) => (
          <Link key={o.id} to={`/admin/orders/${o.id}`} className="card block space-y-2 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-extrabold">{o.orderNumber}</p>
                <p className="text-xs text-slate-500">{formatDate(o.createdAt)}</p>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <p className="line-clamp-2 text-sm text-slate-600">{itemsText(o)}</p>
            <div className="flex justify-between gap-3 text-sm">
              <span className="truncate text-slate-500">{displayName(o.customer)}</span>
              <span className="whitespace-nowrap font-bold">{formatMoney(o.totalAmount, o.currency)}</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  )
}
