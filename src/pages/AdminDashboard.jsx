import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Upload, Film, Shield } from 'lucide-react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'
import './AdminManager.css'

const ROLES = ['owner', 'admin', 'editor']

export default function AdminDashboard() {
  const { user, role } = useAuth()
  const [stats, setStats] = useState({
    totalVideos: 0,
    publishedVideos: 0,
    draftVideos: 0,
    totalCategories: 0,
  })
  const [profiles, setProfiles] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)
  const [roleMessage, setRoleMessage] = useState('')
  const [roleError, setRoleError] = useState('')

  useEffect(() => {
    if (!supabase) return undefined
    let isMounted = true

    const loadDashboard = async () => {
      setLoadingStats(true)
      const [videosRes, categoriesRes] = await Promise.all([
        supabase.from('videos').select('id, is_published'),
        supabase.from('categories').select('id', { count: 'exact', head: true }),
      ])

      if (!isMounted) return

      const videos = videosRes.data ?? []
      const publishedVideos = videos.filter((v) => v.is_published).length

      setStats({
        totalVideos: videos.length,
        publishedVideos,
        draftVideos: videos.length - publishedVideos,
        totalCategories: categoriesRes.count ?? 0,
      })

      if (role === 'owner') {
        const profilesRes = await supabase
          .from('profiles')
          .select('id, full_name, role, created_at')
          .order('created_at', { ascending: true })

        if (isMounted && !profilesRes.error) {
          setProfiles(profilesRes.data ?? [])
        }
      }

      if (isMounted) setLoadingStats(false)
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [role])

  const handleRoleChange = async (profileId, nextRole) => {
    if (!supabase || role !== 'owner' || profileId === user?.id) return

    setRoleMessage('')
    setRoleError('')

    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', profileId)

    if (error) {
      setRoleError(error.message || 'Failed to update role.')
      return
    }

    setProfiles((prev) =>
      prev.map((item) => (item.id === profileId ? { ...item, role: nextRole } : item))
    )
    setRoleMessage('Staff role updated.')
  }

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Manage Sky Events & SFX video productions and publishing."
      actions={
        <>
          <Link to="/admin/videos" className="admin-btn admin-btn--secondary">
            <Film size={15} strokeWidth={1.75} aria-hidden="true" />
            <span style={{ marginLeft: '0.45rem' }}>Video Library</span>
          </Link>
          <Link to="/admin/videos/upload" className="admin-btn admin-btn--primary">
            <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
            <span style={{ marginLeft: '0.45rem' }}>Upload Video</span>
          </Link>
        </>
      }
    >
      <section className="admin-stats" aria-label="Video statistics">
        <div className="admin-stat-card">
          <p className="admin-stat-card__label">Total Videos</p>
          <p className="admin-stat-card__value">
            {loadingStats ? '—' : stats.totalVideos}
          </p>
        </div>
        <div className="admin-stat-card">
          <p className="admin-stat-card__label">Published</p>
          <p className="admin-stat-card__value admin-stat-card__value--gold">
            {loadingStats ? '—' : stats.publishedVideos}
          </p>
        </div>
        <div className="admin-stat-card">
          <p className="admin-stat-card__label">Drafts</p>
          <p className="admin-stat-card__value">
            {loadingStats ? '—' : stats.draftVideos}
          </p>
        </div>
        <div className="admin-stat-card">
          <p className="admin-stat-card__label">Categories</p>
          <p className="admin-stat-card__value">
            {loadingStats ? '—' : stats.totalCategories}
          </p>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2 className="admin-panel__title">Quick Actions</h2>
            <p className="admin-panel__desc">
              Upload new MP4 productions or manage existing video metadata and visibility.
            </p>
          </div>
        </div>

        <div className="admin-dashboard__actions">
          <Link to="/admin/videos/upload" className="admin-btn admin-btn--primary">
            Upload New Video
          </Link>
          <Link to="/admin/videos" className="admin-btn admin-btn--secondary">
            Browse Video Library
          </Link>
        </div>
      </section>

      {role === 'owner' && (
        <section className="admin-panel" aria-labelledby="admin-access-heading">
          <div className="admin-panel__header">
            <div>
              <h2 id="admin-access-heading" className="admin-panel__title">
                <Shield
                  size={18}
                  strokeWidth={1.75}
                  style={{ verticalAlign: 'middle', marginRight: '0.5rem' }}
                  aria-hidden="true"
                />
                Admin Access
              </h2>
              <p className="admin-panel__desc">
                Owner-only role management for authorized staff accounts.
              </p>
            </div>
          </div>

          {roleMessage && (
            <div className="admin-alert admin-alert--success" role="status">
              {roleMessage}
            </div>
          )}
          {roleError && (
            <div className="admin-alert admin-alert--error" role="alert">
              {roleError}
            </div>
          )}

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>User ID</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {profiles.map((item) => {
                  const isSelf = item.id === user?.id
                  return (
                    <tr key={item.id}>
                      <td>{item.full_name || 'Unnamed Staff'}</td>
                      <td>
                        <code>{item.id}</code>
                      </td>
                      <td>
                        <select
                          aria-label={`Role for ${item.full_name || item.id}`}
                          className="admin-select"
                          value={item.role}
                          disabled={isSelf}
                          onChange={(event) => handleRoleChange(item.id, event.target.value)}
                        >
                          {ROLES.map((roleOption) => (
                            <option key={roleOption} value={roleOption}>
                              {roleOption.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  )
                })}
                {profiles.length === 0 && (
                  <tr>
                    <td colSpan={3}>No staff profiles found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </AdminLayout>
  )
}
