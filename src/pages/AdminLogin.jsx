import { useState } from 'react'
import { Navigate, Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import './AdminPages.css'

export default function AdminLogin() {
  const { isConfigured, user, profile, profileError, loading, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (!loading && user && profile) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      const { error } = await signIn(email.trim(), password)
      if (error) {
        setErrorMessage(error.message || 'Unable to sign in.')
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="admin-shell">
      <div className="admin-card">
        <p className="admin-card__eyebrow">Sky Events &amp; SFX</p>
        <h1 className="admin-card__title">Admin Sign In</h1>
        <p className="admin-card__text">
          Sign in with your authorized staff account to access the media dashboard.
        </p>

        {!isConfigured && (
          <div className="admin-alert" role="status">
            Supabase environment variables are not configured. Add{' '}
            <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
            <code>.env</code> (see <code>SETUP.md</code>).
          </div>
        )}

        {user && !profile && !loading && (
          <div className="admin-alert" role="alert">
            {profileError
              ? `Unable to load your admin profile: ${profileError}`
              : 'Your account does not have an active admin profile yet. Contact the Owner.'}
          </div>
        )}

        {errorMessage && (
          <div className="admin-alert admin-alert--error" role="alert">
            {errorMessage}
          </div>
        )}

        <form className="admin-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span className="admin-field__label">Email</span>
            <input
              type="email"
              className="admin-field__input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
              disabled={!isConfigured || submitting}
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">Password</span>
            <input
              type="password"
              className="admin-field__input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              disabled={!isConfigured || submitting}
            />
          </label>

          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={!isConfigured || submitting}
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <Link to="/" className="admin-back-link">
          &larr; Back to Public Website
        </Link>
      </div>
    </div>
  )
}
