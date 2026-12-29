import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth, useLogout } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import UserAvatar from '../common/UserAvatar'
import CartIcon from '../common/CartIcon'
import Logo from '../common/Logo'
import ThemeToggle from '../common/ThemeToggle'
import LanguageSwitcher from '../common/LanguageSwitcher'
import { displayName } from '../../types/user'
import { useI18n } from '../../hooks/useI18n'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative block rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
  }`

export default function Header() {
  const { user, isAdmin, isLoading } = useAuth()
  const { count } = useCart()
  const { t } = useI18n()
  const logout = useLogout()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const close = () => setOpen(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = (
    <>
      <NavLink to="/" end className={navClass} onClick={close}>
        {t.nav.home}
      </NavLink>
      <NavLink to="/products" className={navClass} onClick={close}>
        {t.nav.products}
      </NavLink>
      {user && (
        <NavLink to="/my-orders" className={navClass} onClick={close}>
          {t.nav.myOrders}
        </NavLink>
      )}
      {isAdmin && (
        <NavLink to="/admin/users" className={navClass} onClick={close}>
          {t.nav.admin}
        </NavLink>
      )}
    </>
  )

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled || open
          ? 'border-b border-slate-200/70 bg-surface/80 shadow-[0_8px_30px_-20px_rgb(15_23_42/0.25)] backdrop-blur-xl'
          : 'border-b border-transparent bg-surface/40 backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-[68px] max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <button
          className="-ml-1 rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
          aria-expanded={open}
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h10M4 17h16" />}
          </svg>
        </button>

        <Logo onClick={close} />

        <nav className="ml-8 hidden items-center gap-1 md:flex">{links}</nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <div className="hidden items-center gap-1 sm:flex">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <Link
            to="/cart"
            className="relative rounded-xl p-2.5 text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
            aria-label={t.nav.cartLabel(count)}
            onClick={close}
          >
            <CartIcon />
            {count > 0 && (
              <span
                key={count}
                className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 animate-pop items-center justify-center rounded-full bg-brand-gradient px-1 text-[11px] font-bold text-white ring-2 ring-surface"
              >
                {count > 99 ? '99+' : count}
              </span>
            )}
          </Link>

          {isLoading ? (
            <span className="skeleton h-9 w-9 rounded-full" />
          ) : user ? (
            <Link
              to="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 bg-surface p-1 pr-1 text-sm font-semibold transition hover:border-brand-300 hover:shadow-card lg:pr-3.5"
              onClick={close}
            >
              <UserAvatar user={user} size={30} />
              <span className="hidden max-w-32 truncate lg:inline">{displayName(user)}</span>
            </Link>
          ) : (
            <Link to="/login" className="btn-primary px-3.5 py-2 sm:px-4 sm:py-2.5" onClick={close}>
              {t.nav.login}
            </Link>
          )}
        </div>
      </div>

      {open && (
        <nav className="animate-fade-up border-t border-slate-200/70 px-4 pb-4 pt-3 md:hidden">
          <div className="flex flex-col gap-1">{links}</div>
          <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-100/70 p-1.5 sm:hidden">
            <LanguageSwitcher align="left" />
            <ThemeToggle />
          </div>
          {user && (
            <button
              onClick={() => {
                close()
                logout.mutate(undefined, { onSettled: () => navigate('/') })
              }}
              className="btn-secondary mt-3 w-full"
            >
              {t.nav.logout}
            </button>
          )}
        </nav>
      )}
    </header>
  )
}
