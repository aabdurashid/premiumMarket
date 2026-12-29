import { errorMessage } from '../../services/api'
import { useI18n } from '../../hooks/useI18n'

export default function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-red-200 bg-red-50/70 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-2xl shadow-card" aria-hidden>
        ⚠️
      </span>
      <p className="font-semibold text-red-700">{errorMessage(error)}</p>
      {onRetry && (
        <button onClick={onRetry} className="btn border border-red-200 bg-surface px-4 py-2 text-red-700 hover:bg-red-100">
          {t.common.retry}
        </button>
      )}
    </div>
  )
}
