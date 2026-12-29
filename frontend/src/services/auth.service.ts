import { api, isUnauthorized } from './api'
import type { ApiSuccess } from '../types/api'
import type { User } from '../types/user'

export interface LoginResult {
  user: User
  isNewUser: boolean
}

export async function getMe(): Promise<User | null> {
  try {
    const { data } = await api.get<ApiSuccess<{ user: User }>>('/auth/me')
    return data.data.user
  } catch (err) {
    if (isUnauthorized(err)) return null
    throw err
  }
}

// ── Telegram bot orqali kirish ──

export interface BotLoginConfig {
  enabled: boolean
  botUsername: string | null
}

export async function getBotLoginConfig(): Promise<BotLoginConfig> {
  const { data } = await api.get<ApiSuccess<BotLoginConfig>>('/auth/bot-login/config')
  return data.data
}

export interface BotLoginStart {
  requestId: string
  telegramUrl: string
  expiresAt: string
}

export async function startBotLogin(): Promise<BotLoginStart> {
  const { data } = await api.post<ApiSuccess<BotLoginStart>>('/auth/bot-login')
  return data.data
}

export type BotLoginStatus =
  | { status: 'PENDING' | 'REJECTED' | 'EXPIRED' }
  | { status: 'CONFIRMED'; user: User }

export async function pollBotLogin(requestId: string): Promise<BotLoginStatus> {
  const { data } = await api.get<ApiSuccess<BotLoginStatus>>(`/auth/bot-login/${requestId}`)
  return data.data
}

// ── Faqat lokal ishlab chiqish uchun ──

export interface DevLoginInput {
  telegramId: string
  username?: string
  firstName?: string
}

export async function devLogin(input: DevLoginInput): Promise<LoginResult> {
  // Bo'sh maydonlar yuborilmaydi
  const body = Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined && v.trim() !== ''))
  const { data } = await api.post<ApiSuccess<LoginResult>>('/auth/dev-login', body)
  return data.data
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout')
}
