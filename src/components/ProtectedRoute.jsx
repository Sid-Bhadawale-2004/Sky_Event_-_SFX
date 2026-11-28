import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import '../pages/AdminPages.css'

export default function ProtectedRoute({ children }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="admin-shell">
        <div className="admin-card">
          <p className="admin-card__eyebrow">Verifying Access</p>
          <p className="admin-card__text">Checking your session...</p>
        </div>
      </div>
    )
  }

  if (!user || !profile) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return children
}
