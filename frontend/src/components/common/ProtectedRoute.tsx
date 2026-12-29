import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import Spinner from './Spinner'

/** Faqat tizimga kirgan foydalanuvchilar uchun */
export function ProtectedRoute() {
  const { isLoading, isAuthenticated } = useAuth()
  const location = useLocation()

  if (isLoading) return <Spinner />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Faqat administratorlar uchun. Server ham har bir so'rovni alohida tekshiradi. */
export function AdminRoute() {
  const { isLoading, isAuthenticated, isAdmin } = useAuth()
  const location = useLocation()

  if (isLoading) return <Spinner />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
