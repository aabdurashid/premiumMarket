import { tNow } from '../i18n'

export type UserRole = 'CUSTOMER' | 'ADMIN'

export interface User {
  id: string
  telegramId: string
  username: string | null
  firstName: string | null
  lastName: string | null
  photoUrl: string | null
  role: UserRole
  createdAt: string
  lastLoginAt: string | null
}

export interface AdminUser extends User {
  isBlocked: boolean
  updatedAt: string
  ordersCount?: number
}

/** Telegram Login Widget qaytaradigan ma'lumot */
export interface TelegramAuthPayload {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  photo_url?: string
  auth_date: number
  hash: string
}

export function displayName(user: Pick<User, 'firstName' | 'lastName' | 'username'>): string {
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return full || (user.username ? `@${user.username}` : tNow().common.user)
}
