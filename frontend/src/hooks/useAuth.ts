import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMe, logout } from '../services/auth.service'
import type { User } from '../types/user'

export const AUTH_QUERY_KEY = ['auth', 'me'] as const

/** Joriy foydalanuvchi (kirmagan bo'lsa null) */
export function useAuth() {
  const query = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: getMe,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const user = query.data ?? null
  return {
    user,
    isLoading: query.isLoading,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
  }
}

/** Kirgandan keyin foydalanuvchini keshga yozish */
export function useSetAuthUser() {
  const qc = useQueryClient()
  return (user: User | null) => qc.setQueryData(AUTH_QUERY_KEY, user)
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      qc.setQueryData(AUTH_QUERY_KEY, null)
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
    },
  })
}
