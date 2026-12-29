import { api } from './api'
import type { ApiSuccess } from '../types/api'
import type { User } from '../types/user'

export interface Profile extends User {
  languageCode: string | null
  ordersCount: number
}

export async function getProfile(): Promise<Profile> {
  const { data } = await api.get<ApiSuccess<Profile>>('/users/me')
  return data.data
}

export async function updateProfile(input: { languageCode: 'uz' | 'ru' | 'en' }): Promise<Profile> {
  const { data } = await api.patch<ApiSuccess<Profile>>('/users/me', input)
  return data.data
}
