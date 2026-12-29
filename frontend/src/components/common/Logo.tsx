import { Link } from 'react-router-dom'
import { useI18n } from '../../hooks/useI18n'

export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span className={`relative inline-flex items-center justify-center rounded-xl bg-brand-gradient shadow-glow ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] text-white" fill="currentColor" aria-hidden>
        <path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z" />
      </svg>
    </span>
  )
}

export default function Logo({ dark = false, onClick }: { dark?: boolean; onClick?: () => void }) {
  const { t } = useI18n()
  return (
    <Link to="/" onClick={onClick} className="group flex items-center gap-2 sm:gap-2.5" aria-label={t.nav.homeLabel}>
      <LogoMark className="h-8 w-8 transition group-hover:rotate-6 sm:h-9 sm:w-9" />
      <span className={`text-base font-extrabold tracking-tight sm:text-lg ${dark ? 'text-white' : 'text-slate-900'}`}>
        Premium<span className="text-gradient">Market</span>
      </span>
    </Link>
  )
}
