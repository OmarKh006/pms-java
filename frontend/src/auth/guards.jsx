import { Navigate, useLocation } from 'react-router'
import { useAuth } from './AuthContext'
import { PageLoader } from '../components/ui'

export function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

export function PublicOnly({ children }) {
  const { user, ready } = useAuth()
  if (!ready) return <PageLoader />
  if (user) return <Navigate to="/" replace />
  return children
}

export function RequireAdmin({ children }) {
  const { isAdmin } = useAuth()
  if (!isAdmin) return <Navigate to="/" replace />
  return children
}
