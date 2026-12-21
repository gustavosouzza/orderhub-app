import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../auth/AuthContext'

export function ProtectedRoute({ admin = false }: { admin?: boolean }) {
  const { user, isAdmin } = useAuth()
  const location = useLocation()

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  if (admin && !isAdmin) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}
