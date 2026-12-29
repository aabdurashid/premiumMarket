import Flag from '../common/Flag'
import { LANGS, type Lang } from '../../i18n'
import { useI18n } from '../../hooks/useI18n'

export type Language = Lang

interface Props {
  value: Language
  onChange: (lang: Language) => void
  pending?: Language | null
}

/** Profil sozlamalaridagi bayroqli til tanlash kartalari */
export default function LanguagePicker({ value, onChange, pending }: Props) {
  const { t } = useI18n()
  return (
    <div role="radiogroup" aria-label={t.profile.language} className="grid gap-3 sm:grid-cols-3">
      {LANGS.map((l) => {
        const active = value === l
        const loading = pending === l
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={!!pending}
            onClick={() => !active && onChange(l)}
            className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition duration-200 disabled:cursor-wait ${
              active
                ? 'border-brand-500 bg-brand-50/60 shadow-glow'
                : 'border-slate-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card'
            }`}
          >
            <Flag lang={l} className="h-11 w-11" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-extrabold">{t.languages[l].label}</span>
              <span className="block truncate text-xs text-slate-500">{t.languages[l].native}</span>
            </span>
            {loading ? (
              <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-500" aria-hidden />
            ) : (
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                  active ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300'
                }`}
                aria-hidden
              >
                {active && (
                  <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 5 5 9-10" />
                  </svg>
                )}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
