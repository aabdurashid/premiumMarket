import { useI18n } from '../../hooks/useI18n'

interface Props {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

export default function QuantityStepper({ value, min, max, onChange }: Props) {
  const { t } = useI18n()
  const btn =
    'flex h-9 w-9 items-center justify-center rounded-xl text-lg font-bold text-slate-600 transition hover:bg-surface hover:text-brand-700 hover:shadow-sm disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none'
  return (
    <div className="inline-flex items-center gap-1 rounded-2xl bg-slate-100 p-1">
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={t.product.decrease}>
        −
      </button>
      <span className="w-9 text-center text-sm font-extrabold" aria-live="polite">
        {value}
      </span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={t.product.increase}>
        +
      </button>
    </div>
  )
}
