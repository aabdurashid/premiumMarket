import { api } from './api'
import type { ApiSuccess } from '../types/api'
import type { AdminUser, UserRole } from '../types/user'

export interface UserListParams {
  search?: string
  role?: UserRole
  page?: number
  limit?: number
}

export async function listUsers(params: UserListParams) {
  const { data } = await api.get<ApiSuccess<AdminUser[]>>('/admin/users', { params })
  return data
}

export async function setUserRole(id: string, role: UserRole) {
  const { data } = await api.patch<ApiSuccess<AdminUser>>(`/admin/users/${id}/role`, { role })
  return data.data
}

export async function setUserBlocked(id: string, isBlocked: boolean) {
  const { data } = await api.patch<ApiSuccess<AdminUser>>(`/admin/users/${id}/block`, { isBlocked })
  return data.data
}
