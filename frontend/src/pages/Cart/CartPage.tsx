import { Link } from 'react-router-dom'
import { useCart } from '../../hooks/useCart'
import CartLine from '../../components/cart/CartLine'
import EmptyState from '../../components/common/EmptyState'
import { formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

export default function CartPage() {
  const { t } = useI18n()
  const { items, total, count, updateQuantity, removeItem, clear } = useCart()

  if (items.length === 0) {
    return (
      <EmptyState
        icon="🛒"
        title={t.cart.emptyTitle}
        text={t.cart.emptyText}
        action={
          <Link to="/products" className="btn-primary">
            {t.cart.browse}
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.cart.title}</h1>
        <button
          onClick={() => window.confirm(t.cart.clearConfirm) && clear()}
          className="text-sm text-slate-500 hover:text-red-600"
        >
          {t.cart.clear}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="divide-y divide-slate-100 card px-5">
          {items.map((item) => (
            <CartLine
              key={item.key}
              item={item}
              onQuantity={(q) => updateQuantity(item.key, q)}
              onRemove={() => removeItem(item.key)}
            />
          ))}
        </div>

        <aside className="card relative h-fit space-y-4 overflow-hidden p-6 lg:sticky lg:top-24">
          <span className="absolute inset-x-0 top-0 h-1.5 bg-brand-gradient" />
          <h2 className="font-extrabold">{t.cart.summary}</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>{t.cart.items}</span>
              <span>{t.cart.itemsCount(count)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2 text-lg font-extrabold">
              <span>{t.cart.total}</span>
              <span>{formatMoney(total)}</span>
            </div>
          </div>
          <Link
            to="/checkout"
            className="btn-primary w-full py-3.5 text-base"
          >
            {t.cart.checkout}
          </Link>
          <Link to="/products" className="block text-center text-sm text-brand-600 hover:underline">
            {t.cart.continue}
          </Link>
        </aside>
      </div>
    </div>
  )
}
