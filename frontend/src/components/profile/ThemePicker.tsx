import type { ReactNode } from 'react'
import { useTheme } from '../../hooks/useTheme'
import type { ThemePreference } from '../../contexts/theme-context'
import { useI18n } from '../../hooks/useI18n'

const icon = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {children}
  </svg>
)

const OPTIONS: { value: ThemePreference; hint: 'systemHint' | 'lightHint' | 'darkHint'; icon: ReactNode }[] = [
  {
    value: 'system',
    hint: 'systemHint',
    icon: icon(
      <>
        <rect x="2" y="4" width="20" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>,
    ),
  },
  {
    value: 'light',
    hint: 'lightHint',
    icon: icon(
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>,
    ),
  },
  { value: 'dark', hint: 'darkHint', icon: icon(<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />) },
]

/** Ko'rinish tanlash: siljuvchi ko'rsatkichli segmentli boshqaruv */
export default function ThemePicker() {
  const { preference, setPreference } = useTheme()
  const { t } = useI18n()
  const index = OPTIONS.findIndex((o) => o.value === preference)

  return (
    <div
      role="radiogroup"
      aria-label={t.profile.appearance}
      className="relative grid grid-cols-3 rounded-2xl bg-slate-100 p-1.5 ring-1 ring-inset ring-slate-200/80"
    >
      {/* Tanlangan variant orqasidagi "plitka" — tanlov o'zgarganda silliq suriladi */}
      <span
        aria-hidden
        className="absolute bottom-1.5 left-1.5 top-1.5 rounded-xl bg-surface shadow-[0_4px_14px_-4px_rgba(15,23,42,0.25)] ring-1 ring-slate-200/70 transition-transform duration-300 ease-out"
        style={{ width: 'calc((100% - 0.75rem) / 3)', transform: `translateX(${index * 100}%)` }}
      />
      {OPTIONS.map((o) => {
        const active = preference === o.value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPreference(o.value)}
            className="relative z-10 flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-center sm:flex-row sm:justify-center sm:gap-3 sm:py-3.5 sm:text-left"
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition duration-300 ${
                active ? 'bg-brand-gradient text-white shadow-glow' : 'text-slate-500'
              }`}
            >
              {o.icon}
            </span>
            <span className="min-w-0">
              <span className={`block text-sm font-extrabold transition ${active ? 'text-slate-900' : 'text-slate-500'}`}>
                {t.theme[o.value]}
              </span>
              <span className="hidden truncate text-xs text-slate-400 md:block">{t.theme[o.hint]}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
