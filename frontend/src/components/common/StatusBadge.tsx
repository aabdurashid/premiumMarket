import type { OrderStatus } from '../../types/order'
import { ORDER_STATUS_STYLE } from '../../utils/orderStatus'
import { useI18n } from '../../hooks/useI18n'

export default function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n()
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${ORDER_STATUS_STYLE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {t.status[status]}
    </span>
  )
}
