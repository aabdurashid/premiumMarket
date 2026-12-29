import { Link } from 'react-router-dom'
import { useBotConfig } from '../../hooks/useBotConfig'
import TelegramIcon from '../common/TelegramIcon'
import { LogoMark } from '../common/Logo'
import { useI18n } from '../../hooks/useI18n'

const YEAR = new Date().getFullYear()

export default function Footer() {
  const { botUrl, botUsername } = useBotConfig()
  const { t } = useI18n()

  return (
    <footer className="ink-scope relative mt-16 overflow-hidden bg-ink-950 dark:border-t dark:border-white/5 text-slate-300">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[50rem] -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2.5">
            <LogoMark />
            <span className="text-lg font-extrabold text-white">PremiumMarket</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-400">
            {t.footer.about}
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-bold text-white">{t.footer.pages}</p>
          <ul className="space-y-2">
            {[
              ['/products', t.nav.products],
              ['/my-orders', t.nav.myOrders],
              ['/cart', t.footer.cart],
              ['/profile', t.footer.profile],
            ].map(([to, label]) => (
              <li key={to}>
                <Link to={to} className="text-slate-400 transition hover:text-white">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 text-sm">
          <p className="font-bold text-white">{t.footer.contact}</p>
          <p className="text-slate-400">{t.footer.contactText}</p>
          {botUrl && (
            <a
              href={botUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2AABEE] px-4 py-2.5 font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-[#229ED9]"
            >
              <TelegramIcon className="h-4 w-4" />@{botUsername}
            </a>
          )}
        </div>
      </div>
      <div className="relative border-t border-white/10 py-5 text-center text-xs text-slate-500">
        © {YEAR} PremiumMarket. {t.footer.rights}
      </div>
    </footer>
  )
}
