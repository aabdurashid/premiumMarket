import axios, { AxiosError } from 'axios'
import type { ApiErrorBody } from '../types/api'
import { getLang, tNow } from '../i18n'

// Backend manzili .env faylidagi VITE_API_URL orqali boshqariladi.
const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

/** Asosiy REST API: /api/v1. Sessiya cookie bilan ishlaydi. */
export const api = axios.create({
  baseURL: `${baseURL}/api/v1`,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Server katalog va xabarlarni shu tilda qaytaradi
api.interceptors.request.use((config) => {
  config.headers.set('Accept-Language', getLang())
  return config
})

/**
 * Xatoni foydalanuvchiga tushunarli matnga aylantiradi (tanlangan tilda).
 * Maydon xatolari (details) server tomonidan allaqachon tarjima qilingan bo'ladi.
 */
export function errorMessage(err: unknown): string {
  const e = tNow().common.errors
  if (err instanceof AxiosError) {
    if (!err.response) return e.network
    const code = (err.response.data as ApiErrorBody | undefined)?.error?.code
    switch (code) {
      case 'UNAUTHORIZED':
        return e.unauthorized
      case 'FORBIDDEN':
        return e.forbidden
      case 'NOT_FOUND':
        return e.notFound
      case 'TOO_MANY_REQUESTS':
        return e.tooMany
      case 'VALIDATION_ERROR':
      case 'BAD_REQUEST':
        return e.validation
      default:
        if (err.response.status >= 500) return e.server
    }
  }
  return e.unexpected
}

/** Server qaytargan maydon xatolari: [{ item, field, message }] */
export function errorDetails(err: unknown): { item?: number; field?: string; path?: string; message: string }[] {
  if (err instanceof AxiosError) {
    const details = (err.response?.data as ApiErrorBody | undefined)?.error?.details
    if (Array.isArray(details)) return details
  }
  return []
}

export function isUnauthorized(err: unknown): boolean {
  return err instanceof AxiosError && err.response?.status === 401
}
