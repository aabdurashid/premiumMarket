import { useTheme } from '../../hooks/useTheme'
import { useI18n } from '../../hooks/useI18n'

/** Header'dagi tezkor yorug'/qorong'i almashtirgich */
export default function ThemeToggle() {
  const { resolved, setPreference } = useTheme()
  const { t } = useI18n()
  const dark = resolved === 'dark'
  return (
    <button
      type="button"
      onClick={() => setPreference(dark ? 'light' : 'dark')}
      className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
      aria-label={dark ? t.nav.toLight : t.nav.toDark}
      title={dark ? t.nav.toLight : t.nav.toDark}
    >
      {/* Quyosh */}
      <svg
        viewBox="0 0 24 24"
        className={`absolute h-5 w-5 transition duration-500 ${dark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        aria-hidden
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      {/* Oy */}
      <svg
        viewBox="0 0 24 24"
        className={`absolute h-5 w-5 transition duration-500 ${dark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z" />
      </svg>
    </button>
  )
}
