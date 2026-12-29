import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCart } from '../../hooks/useCart'
import { useAuth } from '../../hooks/useAuth'
import { createOrder } from '../../services/order.service'
import { errorDetails, errorMessage } from '../../services/api'
import CartLine from '../../components/cart/CartLine'
import Alert from '../../components/common/Alert'
import UserAvatar from '../../components/common/UserAvatar'
import { displayName } from '../../types/user'
import { formatMoney } from '../../utils/format'
import { useI18n } from '../../hooks/useI18n'

export default function CheckoutPage() {
  const { t } = useI18n()
  const { items, total, clear } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [accepted, setAccepted] = useState(false)

  const mutation = useMutation({
    mutationFn: () =>
      createOrder(
        items.map((i) =>
          i.customAmount !== undefined
            ? { productId: i.productId, customAmount: i.customAmount, details: i.details }
            : { productId: i.productId, variantId: i.variantId, quantity: i.quantity, details: i.details },
        ),
      ),
    onSuccess: (order) => {
      clear()
      qc.invalidateQueries({ queryKey: ['orders'] })
      qc.invalidateQueries({ queryKey: ['profile'] })
      navigate(`/my-orders/${order.id}`, { replace: true, state: { justCreated: true } })
    },
  })

  if (items.length === 0 && !mutation.isSuccess) return <Navigate to="/cart" replace />

  // Server qaytargan xatolarni savatcha qatorlariga bog'laymiz
  const lineErrors = new Map<number, string[]>()
  for (const d of errorDetails(mutation.error)) {
    if (typeof d.item === 'number') lineErrors.set(d.item, [...(lineErrors.get(d.item) ?? []), d.message])
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link to="/cart" className="text-sm text-slate-500 hover:text-slate-900">
          {t.checkout.back}
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{t.checkout.title}</h1>
      </div>

      {mutation.isError && (
        <Alert type="error">
          {errorMessage(mutation.error)}
          {lineErrors.size > 0 && t.checkout.lineErrorsHint}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="card px-5">
            <h2 className="border-b border-slate-100 py-4 font-extrabold">{t.checkout.selected}</h2>
            <div className="divide-y divide-slate-100">
              {items.map((item, index) => (
                <div key={item.key}>
                  <CartLine item={item} compact />
                  {lineErrors.get(index)?.map((m) => (
                    <p key={m} className="-mt-2 pb-3 text-sm text-red-600">
                      ⚠️ {m}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          </section>

          {user && (
            <section className="space-y-3 card p-5">
              <h2 className="font-extrabold">{t.checkout.customer}</h2>
              <div className="flex items-center gap-3">
                <UserAvatar user={user} size={44} />
                <div className="text-sm">
                  <p className="font-medium">{displayName(user)}</p>
                  <p className="text-slate-500">
                    {user.username ? `@${user.username} · ` : ''}Telegram ID: {user.telegramId}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500">{t.checkout.customerHint}</p>
            </section>
          )}
        </div>

        <aside className="card relative h-fit space-y-4 overflow-hidden p-6 lg:sticky lg:top-24">
          <span className="absolute inset-x-0 top-0 h-1.5 bg-brand-gradient" />
          <h2 className="font-extrabold">{t.checkout.payment}</h2>
          <div className="flex justify-between text-lg font-extrabold">
            <span>{t.checkout.total}</span>
            <span>{formatMoney(total)}</span>
          </div>
          <p className="text-xs text-slate-500">
            {t.checkout.note}
          </p>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-md accent-brand-500"
            />
            <span>{t.checkout.terms}</span>
          </label>

          <button
            onClick={() => mutation.mutate()}
            disabled={!accepted || mutation.isPending}
            className="btn-primary w-full py-3.5 text-base"
          >
            {mutation.isPending ? t.checkout.sending : t.checkout.confirm}
          </button>
        </aside>
      </div>
    </div>
  )
}
