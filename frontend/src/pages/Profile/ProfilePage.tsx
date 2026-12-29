import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getProfile, type Profile } from '../../services/user.service'
import { useLogout } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import UserAvatar from '../../components/common/UserAvatar'
import Spinner from '../../components/common/Spinner'
import ErrorState from '../../components/common/ErrorState'
import ThemePicker from '../../components/profile/ThemePicker'
import LanguagePicker from '../../components/profile/LanguagePicker'
import { useI18n } from '../../hooks/useI18n'
import { displayName } from '../../types/user'
import { formatDate } from '../../utils/format'
import TelegramIcon from '../../components/common/TelegramIcon'

export default function ProfilePage() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: getProfile })

  if (profile.isLoading) return <Spinner />
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
  return <ProfileView user={profile.data!} />
}

function ProfileView({ user }: { user: Profile }) {
  const { t, lang, setLang } = useI18n()
  const navigate = useNavigate()
  const logout = useLogout()
  const { preference, resolved } = useTheme()
  const themeNow = `${t.theme[preference]}${preference === 'system' ? ` (${t.theme[resolved].toLowerCase()})` : ''}`
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ')

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Profil kartasi */}
      <section className="card overflow-hidden">
        <div className="ink-scope relative h-32 overflow-hidden bg-brand-gradient sm:h-40">
          <span className="grid-pattern absolute inset-0 opacity-60" />
          <span className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/20 blur-3xl" />
          <span className="absolute -bottom-24 left-1/4 h-56 w-56 rounded-full bg-pink-500/30 blur-3xl" />
          <span className="absolute right-6 top-6 text-6xl opacity-30 sm:text-7xl" aria-hidden>
            ⭐
          </span>
        </div>
        <div className="relative px-5 pb-6 sm:px-8">
          {/* Avatar banner chetida, ism va rol esa butunlay banner ostida */}
          <div className="flex items-end justify-between gap-3">
            <span className="-mt-12 rounded-full bg-surface p-1.5 shadow-xl sm:-mt-14">
              <UserAvatar user={user} size={96} />
            </span>
            <button
              onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/') })}
              disabled={logout.isPending}
              className="btn-secondary mt-4 px-3.5 py-2 hover:border-red-200 hover:text-red-600 sm:px-5 sm:py-2.5"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3" />
              </svg>
              {t.profile.logout}
            </button>
          </div>

          <div className="mt-4 min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="min-w-0 break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{displayName(user)}</h1>
              <RoleBadge admin={user.role === 'ADMIN'} />
            </div>
            {user.username ? (
              <a
                href={`https://t.me/${user.username}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#229ED9] hover:underline"
              >
                <TelegramIcon className="h-4 w-4" />@{user.username}
              </a>
            ) : (
              <p className="mt-1 text-sm text-slate-500">{t.profile.noUsername}</p>
            )}
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Link
              to="/my-orders"
              className="group rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{t.profile.orders}</p>
              <p className="mt-1 flex items-center justify-between text-2xl font-extrabold">
                {user.ordersCount}
                <span className="text-base text-brand-600 transition group-hover:translate-x-1">→</span>
              </p>
            </Link>
            <CopyStat label={t.profile.telegramId} value={user.telegramId} />
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{t.profile.lastLogin}</p>
              <p className="mt-1 text-lg font-extrabold">{formatDate(user.lastLoginAt)}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sozlamalar */}
      <section className="card divide-y divide-slate-200/70">
        <div className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">{t.profile.settings}</h2>
            <p className="text-sm text-slate-500">{t.profile.settingsText}</p>
          </div>
        </div>

        <SettingRow
          icon={resolved === 'dark' ? '🌙' : '☀️'}
          title={t.profile.appearance}
          text={t.profile.appearanceNow(themeNow)}
        >
          <ThemePicker />
        </SettingRow>

        <SettingRow icon="🌐" title={t.profile.language} text={t.profile.languageText}>
          <LanguagePicker value={lang} onChange={setLang} />
        </SettingRow>
      </section>

      {/* Ma'lumotlar */}
      <section className="card relative overflow-hidden px-5 py-6 sm:px-8">
        <span className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-[#2AABEE]/10 blur-3xl" />
        <div className="relative mb-5 flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2AABEE] to-[#1d8fd1] text-white shadow-lg shadow-[#2AABEE]/30">
            <TelegramIcon className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold">{t.profile.telegramData}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{t.profile.telegramDataText}</p>
          </div>
        </div>
        <dl className="relative grid gap-3 sm:grid-cols-2">
          <InfoTile icon={ICONS.user} label={t.profile.name} value={fullName || '—'} />
          <InfoTile
            icon={ICONS.at}
            label={t.profile.username}
            value={
              user.username ? (
                <a href={`https://t.me/${user.username}`} target="_blank" rel="noreferrer" className="text-[#229ED9] hover:underline">
                  @{user.username}
                </a>
              ) : (
                '—'
              )
            }
          />
          <InfoTile icon={ICONS.calendar} label={t.profile.registered} value={formatDate(user.createdAt)} />
          <InfoTile icon={ICONS.shield} label={t.profile.role} value={<RoleBadge admin={user.role === 'ADMIN'} />} />
        </dl>
      </section>
    </div>
  )
}

const svg = (d: string) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
)

const ICONS = {
  user: svg('M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z'),
  at: svg('M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0v1.5a2.5 2.5 0 0 0 5 0V12a9 9 0 1 0-3.5 7.1'),
  calendar: svg('M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z'),
  shield: svg('M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4'),
}

function InfoTile({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition hover:border-brand-200">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-brand-600 shadow-sm ring-1 ring-slate-200/70">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</dt>
        <dd className="truncate font-bold">{value}</dd>
      </div>
    </div>
  )
}

function RoleBadge({ admin }: { admin: boolean }) {
  const { t } = useI18n()
  return admin ? (
    <span className="inline-flex rounded-full bg-gradient-to-r from-amber-400 to-orange-500 px-2.5 py-0.5 text-xs font-extrabold text-white shadow">
      {t.profile.admin}
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 ring-1 ring-brand-200">
      {t.profile.customer}
    </span>
  )
}

function SettingRow({ icon, title, text, children }: { icon: string; title: string; text: string; children: ReactNode }) {
  return (
    <div className="space-y-4 px-5 py-6 sm:px-8">
      <div className="flex gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-50 to-violet-100 text-lg" aria-hidden>
          {icon}
        </span>
        <div>
          <h3 className="font-extrabold">{title}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{text}</p>
        </div>
      </div>
      <div>{children}</div>
    </div>
  )
}

function CopyStat({ label, value }: { label: string; value: string }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1500)
        })
      }}
      className="group rounded-2xl border border-slate-200 p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
      title={t.common.copy}
    >
      <p className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
        {label}
        <span className={`normal-case tracking-normal transition ${copied ? 'text-emerald-600' : 'opacity-0 group-hover:opacity-100'}`}>
          {copied ? `✓ ${t.common.copied}` : t.common.copy}
        </span>
      </p>
      <p className="mt-1 font-mono text-lg font-bold">{value}</p>
    </button>
  )
}
