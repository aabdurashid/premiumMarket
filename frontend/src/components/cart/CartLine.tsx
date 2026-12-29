import { Link } from 'react-router-dom'
import type { CartItem } from '../../types/cart'
import { formatMoney, formatNumber } from '../../utils/format'
import { lineTotal, MAX_VARIANT_QTY } from '../../utils/cart'
import ProductImage from '../products/ProductImage'
import QuantityStepper from './QuantityStepper'
import { useI18n } from '../../hooks/useI18n'

interface Props {
  item: CartItem
  onQuantity?: (q: number) => void
  onRemove?: () => void
  compact?: boolean
}

export default function CartLine({ item, onQuantity, onRemove, compact }: Props) {
  const { t } = useI18n()
  return (
    <div className="flex gap-4 py-4">
      <ProductImage
        imageUrl={item.imageUrl}
        categorySlug={item.categorySlug}
        name={item.productName}
        size="sm"
        className={`${compact ? 'h-14 w-14' : 'h-20 w-20'} shrink-0 rounded-xl`}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/products/${item.productSlug}`} className="font-extrabold hover:text-brand-700">
              {item.productName}
            </Link>
            <p className="text-sm text-slate-500">{item.variantName}</p>
          </div>
          <p className="whitespace-nowrap font-extrabold">{formatMoney(lineTotal(item), item.currency)}</p>
        </div>
        {Object.entries(item.details).map(([k, v]) => (
          <p key={k} className="truncate text-xs text-slate-500">
            {item.detailLabels[k] ?? k}: <span className="font-medium text-slate-700">{v}</span>
          </p>
        ))}
        {!compact && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            {item.customAmount === undefined && onQuantity ? (
              <div className="flex items-center gap-2">
                <QuantityStepper value={item.quantity} min={1} max={MAX_VARIANT_QTY} onChange={onQuantity} />
                <span className="text-xs text-slate-400">× {formatMoney(item.unitPrice, item.currency)}</span>
              </div>
            ) : (
              <span className="text-xs text-slate-400">
                {formatNumber(item.customAmount ?? 0)} × {formatMoney(item.unitPrice, item.currency)}
              </span>
            )}
            {onRemove && (
              <button onClick={onRemove} className="text-sm font-medium text-red-600 hover:underline">
                {t.cart.remove}
              </button>
            )}
          </div>
        )}
        {compact && item.customAmount === undefined && item.quantity > 1 && (
          <p className="text-xs text-slate-400">{t.cart.qty(item.quantity)}</p>
        )}
      </div>
    </div>
  )
}
