import { useI18n } from '../../hooks/useI18n'

interface Props {
  page: number
  pages: number
  onChange: (page: number) => void
}

export default function Pagination({ page, pages, onChange }: Props) {
  const { t } = useI18n()
  if (pages <= 1) return null
  const btn =
    'flex h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 bg-surface px-3 text-sm font-semibold transition hover:border-brand-300 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40'
  const numbers = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1,
  )

  return (
    <nav className="flex flex-wrap items-center justify-center gap-2 pt-2" aria-label={t.common.pages}>
      <button className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t.common.prevPage}>
        ←
      </button>
      {numbers.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - numbers[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
          <button
            className={`${btn} ${n === page ? 'border-transparent bg-brand-gradient text-white shadow-glow hover:text-white' : ''}`}
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
          >
            {n}
          </button>
        </span>
      ))}
      <button className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label={t.common.nextPage}>
        →
      </button>
    </nav>
  )
}
