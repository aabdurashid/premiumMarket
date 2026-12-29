import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Alert from '../../components/common/Alert'
import Spinner from '../../components/common/Spinner'
import TelegramIcon from '../../components/common/TelegramIcon'
import { useAuth, useSetAuthUser } from '../../hooks/useAuth'
import {
  devLogin,
  getBotLoginConfig,
  pollBotLogin,
  startBotLogin,
  type BotLoginStart,
  type LoginResult,
} from '../../services/auth.service'
import { errorMessage } from '../../services/api'
import { useI18n } from '../../hooks/useI18n'

export default function LoginPage() {
  const { t } = useI18n()
  const { isAuthenticated, isLoading } = useAuth()
  const setUser = useSetAuthUser()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/profile'

  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<BotLoginStart | null>(null)

  const config = useQuery({ queryKey: ['auth', 'bot-login-config'], queryFn: getBotLoginConfig, staleTime: Infinity })

  const start = useMutation({
    mutationFn: startBotLogin,
    onMutate: () => setError(null),
    onError: (err) => setError(errorMessage(err)),
  })

  // Telegram'da tasdiqlanguncha har 2 soniyada holatni tekshiramiz
  const poll = useQuery({
    queryKey: ['auth', 'bot-login', pending?.requestId],
    queryFn: async () => {
      const result = await pollBotLogin(pending!.requestId)
      if (result.status === 'CONFIRMED') {
        setUser(result.user)
        navigate(from, { replace: true })
      } else if (result.status === 'EXPIRED' || result.status === 'REJECTED') {
        setPending(null)
        setError(
          result.status === 'REJECTED' ? t.login.rejected : t.login.expired,
        )
      }
      return result
    },
    enabled: !!pending,
    refetchInterval: 2000,
    refetchIntervalInBackground: true,
    retry: 2,
    gcTime: 0,
  })
  const pollFailed = poll.isError && !!pending

  const handleLogin = () => {
    // Popup bloklanmasligi uchun oynani darhol (bosish paytida) ochamiz, havolani keyin beramiz
    const tab = window.open('', '_blank')
    start.mutate(undefined, {
      onSuccess: (data) => {
        setPending(data)
        // Popup bloklangan bo'lsa sahifadan chiqib ketmaymiz — aks holda kutish to'xtab qoladi.
        // Bunday holda foydalanuvchi "Telegram'ni ochish" havolasini o'zi bosadi.
        if (tab) tab.location.href = data.telegramUrl
      },
      onError: () => tab?.close(),
    })
  }

  if (isLoading) return <Spinner />
  if (isAuthenticated) return <Navigate to={from} replace />

  return (
    <section className="mx-auto max-w-md space-y-7 py-6">
      <div className="space-y-3 text-center">
        <span className="relative mx-auto flex h-20 w-20 animate-float items-center justify-center rounded-3xl bg-gradient-to-br from-[#2AABEE] to-accent-600 text-white shadow-glow">
          <TelegramIcon className="h-10 w-10" />
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight">{t.login.title}</h1>
        <p className="text-slate-600">{t.login.subtitle}</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {pollFailed && <Alert type="error">{errorMessage(poll.error)}</Alert>}

      <div className="card relative space-y-5 overflow-hidden p-7">
        <span className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-brand-200/50 blur-3xl" />
        {pending && !pollFailed ? (
          <WaitingForTelegram
            telegramUrl={pending.telegramUrl}
            expiresAt={pending.expiresAt}
            onCancel={() => setPending(null)}
          />
        ) : config.isLoading ? (
          <Spinner />
        ) : config.data?.enabled ? (
          <>
            <button
              onClick={handleLogin}
              disabled={start.isPending}
              className="btn relative w-full bg-[#2AABEE] py-4 text-base text-white shadow-glow hover:-translate-y-0.5 hover:bg-[#229ED9]"
            >
              <TelegramIcon className="h-6 w-6" />
              {start.isPending ? t.login.opening : t.login.button}
            </button>
            <ol className="relative space-y-1.5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
              {t.login.steps.map((s, i) => (
                <li key={i}>
                  {i + 1}. {s}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <Alert type="info">
            {t.login.notConfigured}
          </Alert>
        )}
      </div>

      {import.meta.env.DEV && <DevLoginForm onSuccess={({ user }) => (setUser(user), navigate(from, { replace: true }))} />}
    </section>
  )
}

function WaitingForTelegram({
  telegramUrl,
  expiresAt,
  onCancel,
}: {
  telegramUrl: string
  expiresAt: string
  onCancel: () => void
}) {
  const { t } = useI18n()
  const secondsLeft = useCountdown(expiresAt)
  const mm = Math.floor(secondsLeft / 60)
  const ss = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div className="space-y-4 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2AABEE]/10 text-[#2AABEE]">
        <TelegramIcon className="h-7 w-7" />
      </div>
      <div className="space-y-1">
        <p className="font-semibold">{t.login.confirmTitle}</p>
        <p className="text-sm text-slate-500">{t.login.confirmText}</p>
      </div>
      <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-[#2AABEE]" />
        {t.login.waiting} {mm}:{ss}
      </div>
      <div className="flex flex-col gap-2">
        <a
          href={telegramUrl}
          target="_blank"
          rel="noreferrer"
          className="btn border border-[#2AABEE] bg-surface text-[#229ED9] hover:bg-[#2AABEE]/5"
        >
          {t.login.openTelegram}
        </a>
        <button onClick={onCancel} className="text-sm text-slate-500 hover:text-slate-700">
          {t.login.cancel}
        </button>
      </div>
    </div>
  )
}

function useCountdown(until: string) {
  const calc = () => Math.max(0, Math.round((new Date(until).getTime() - Date.now()) / 1000))
  const [left, setLeft] = useState(calc)
  useEffect(() => {
    const id = window.setInterval(() => setLeft(calc), 1000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until])
  return left
}

// ── Faqat lokal ishlab chiqish uchun (production build'da umuman yo'q) ──

const makeDevSchema = (digitsOnly: string) =>
  z.object({
    telegramId: z.string().regex(/^\d{1,20}$/, digitsOnly),
    username: z.string().max(64).optional(),
    firstName: z.string().max(128).optional(),
  })
type DevForm = z.infer<ReturnType<typeof makeDevSchema>>

function DevLoginForm({ onSuccess }: { onSuccess: (r: LoginResult) => void }) {
  const { t } = useI18n()
  const form = useForm<DevForm>({ resolver: zodResolver(makeDevSchema(t.login.devDigits)) })
  const mutation = useMutation({ mutationFn: devLogin, onSuccess })

  return (
    <details className="rounded-2xl border border-dashed border-slate-300 bg-surface/60 p-4 text-sm">
      <summary className="cursor-pointer text-slate-500">{t.login.devTitle}</summary>
      <form onSubmit={form.handleSubmit((v) => mutation.mutate(v))} className="mt-3 space-y-3">
        {mutation.isError && <Alert type="error">{errorMessage(mutation.error)}</Alert>}
        <input
          {...form.register('telegramId')}
          inputMode="numeric"
          placeholder="Telegram ID"
          className="input"
        />
        {form.formState.errors.telegramId && (
          <span className="text-xs text-red-600">{form.formState.errors.telegramId.message}</span>
        )}
        <div className="grid grid-cols-2 gap-2">
          <input
            {...form.register('username')}
            placeholder="Username"
            className="input"
          />
          <input
            {...form.register('firstName')}
            placeholder={t.login.devName}
            className="input"
          />
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="btn w-full bg-slate-800 text-slate-50 hover:bg-slate-900"
        >
          {t.login.devSubmit}
        </button>
      </form>
    </details>
  )
}
