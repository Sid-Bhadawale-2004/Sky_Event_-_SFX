import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Pencil, Trash2, Play, Upload, X, Film } from 'lucide-react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '../context/useAuth'
import { supabase } from '../lib/supabase'
import { VIDEO_BUCKET } from '../lib/videoUpload'
import './AdminManager.css'

function extractStoragePath(publicUrl) {
  if (!publicUrl) return null
  const marker = `/storage/v1/object/public/${VIDEO_BUCKET}/`
  const idx = publicUrl.indexOf(marker)
  if (idx === -1) return null
  return decodeURIComponent(publicUrl.slice(idx + marker.length))
}

export default function AdminVideos() {
  const { user, role } = useAuth()
  const [videos, setVideos] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [editingVideo, setEditingVideo] = useState(null)
  const [editForm, setEditForm] = useState({
    title: '',
    category_id: '',
    orientation: 'portrait',
    is_published: false,
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [previewVideo, setPreviewVideo] = useState(null)

  const isOwnerOrAdmin = role === 'owner' || role === 'admin'

  const loadLibrary = useCallback(async () => {
    if (!supabase) return

    const [videosRes, categoriesRes] = await Promise.all([
      supabase
        .from('videos')
        .select(
          'id, title, category_id, video_url, thumbnail_url, orientation, is_published, uploaded_by, created_at, categories(id, name, slug)'
        )
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('id, name, slug').order('name', { ascending: true }),
    ])

    if (videosRes.error) {
      setError(videosRes.error.message || 'Failed to load videos.')
    } else {
      setVideos(videosRes.data ?? [])
    }

    if (!categoriesRes.error) {
      setCategories(categoriesRes.data ?? [])
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    if (!supabase) return undefined
    let isMounted = true

    Promise.all([
      supabase
        .from('videos')
        .select(
          'id, title, category_id, video_url, thumbnail_url, orientation, is_published, uploaded_by, created_at, categories(id, name, slug)'
        )
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('id, name, slug').order('name', { ascending: true }),
    ]).then(([videosRes, categoriesRes]) => {
      if (!isMounted) return

      if (videosRes.error) {
        setError(videosRes.error.message || 'Failed to load videos.')
      } else {
        setVideos(videosRes.data ?? [])
      }

      if (!categoriesRes.error) {
        setCategories(categoriesRes.data ?? [])
      }

      setLoading(false)
    })

    return () => {
      isMounted = false
    }
  }, [])

  const filteredVideos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return videos.filter((video) => {
      if (query && !video.title.toLowerCase().includes(query)) {
        return false
      }
      if (categoryFilter !== 'all') {
        if (categoryFilter === 'uncategorized' && video.category_id !== null) {
          return false
        }
        if (categoryFilter !== 'uncategorized' && video.category_id !== categoryFilter) {
          return false
        }
      }
      if (statusFilter === 'published' && !video.is_published) return false
      if (statusFilter === 'draft' && video.is_published) return false
      return true
    })
  }, [videos, searchQuery, categoryFilter, statusFilter])

  const canEditVideo = (video) => {
    if (isOwnerOrAdmin) return true
    if (role === 'editor') {
      return video.uploaded_by === user?.id && !video.is_published
    }
    return false
  }

  const canDeleteVideo = (video) => {
    if (isOwnerOrAdmin) return true
    if (role === 'editor') {
      return video.uploaded_by === user?.id && !video.is_published
    }
    return false
  }

  const openEditModal = (video) => {
    setFeedback('')
    setError('')
    setEditingVideo(video)
    setEditForm({
      title: video.title,
      category_id: video.category_id || '',
      orientation: video.orientation || 'portrait',
      is_published: Boolean(video.is_published),
    })
  }

  const handleSaveEdit = async (event) => {
    event.preventDefault()
    if (!supabase || !editingVideo) return

    const trimmedTitle = editForm.title.trim()
    if (!trimmedTitle) {
      setError('Title cannot be empty.')
      return
    }

    setSavingEdit(true)
    setError('')
    setFeedback('')

    const { error: updateError } = await supabase
      .from('videos')
      .update({
        title: trimmedTitle,
        category_id: editForm.category_id || null,
        orientation: editForm.orientation,
        is_published: Boolean(editForm.is_published),
      })
      .eq('id', editingVideo.id)

    setSavingEdit(false)

    if (updateError) {
      setError(updateError.message || 'Failed to update video.')
      return
    }

    setEditingVideo(null)
    setFeedback('Video updated successfully.')
    await loadLibrary()
  }

  const handleDelete = async (video) => {
    if (!supabase || !canDeleteVideo(video)) return

    const confirmed = window.confirm(
      `Delete "${video.title}"? This action cannot be undone.`
    )
    if (!confirmed) return

    setError('')
    setFeedback('')

    const pathsToDelete = [
      extractStoragePath(video.video_url),
      extractStoragePath(video.thumbnail_url),
    ].filter(Boolean)

    if (pathsToDelete.length > 0 && isOwnerOrAdmin) {
      await supabase.storage.from(VIDEO_BUCKET).remove(pathsToDelete)
    }

    const { error: deleteError } = await supabase
      .from('videos')
      .delete()
      .eq('id', video.id)

    if (deleteError) {
      setError(deleteError.message || 'Failed to delete video.')
      return
    }

    setVideos((prev) => prev.filter((item) => item.id !== video.id))
    setFeedback(`Deleted "${video.title}".`)
  }

  return (
    <AdminLayout
      title="Video Library"
      subtitle="Search, filter, preview, edit, and publish uploaded event videos."
      actions={
        <Link to="/admin/videos/upload" className="admin-btn admin-btn--primary">
          <Upload size={15} strokeWidth={1.75} aria-hidden="true" />
          <span style={{ marginLeft: '0.45rem' }}>Upload Video</span>
        </Link>
      }
    >
      {feedback && (
        <div className="admin-alert admin-alert--success" role="status">
          {feedback}
        </div>
      )}
      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}

      <div className="admin-filters">
        <div className="admin-search">
          <Search size={16} className="admin-search__icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search videos by title"
            placeholder="Search videos by title..."
            className="admin-field__input admin-search__input"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        <select
          aria-label="Filter by category"
          className="admin-select"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="uncategorized">Uncategorized</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by publish status"
          className="admin-select"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {loading ? (
        <div className="admin-panel">
          <p className="admin-panel__desc">Loading video library...</p>
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="admin-panel">
          <h2 className="admin-panel__title">No Videos Found</h2>
          <p className="admin-panel__desc" style={{ marginTop: '0.45rem', marginBottom: '1.25rem' }}>
            {videos.length === 0
              ? 'No videos have been uploaded yet.'
              : 'No videos match your current search or filter criteria.'}
          </p>
          {videos.length === 0 && (
            <Link to="/admin/videos/upload" className="admin-btn admin-btn--primary">
              Upload Your First Video
            </Link>
          )}
        </div>
      ) : (
        <div className="video-grid">
          {filteredVideos.map((video) => {
            const editable = canEditVideo(video)
            const deletable = canDeleteVideo(video)

            return (
              <article key={video.id} className="video-card">
                <div className="video-card__media">
                  {video.thumbnail_url ? (
                    <img
                      src={video.thumbnail_url}
                      alt={video.title}
                      className="video-card__thumb"
                      loading="lazy"
                    />
                  ) : (
                    <div className="video-card__placeholder">
                      <Film size={24} strokeWidth={1.5} aria-hidden="true" />
                      <span>{video.orientation}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    className="video-card__preview-btn"
                    onClick={() => setPreviewVideo(video)}
                    aria-label={`Preview ${video.title}`}
                  >
                    <Play size={12} fill="currentColor" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                </div>

                <div className="video-card__body">
                  <div className="video-card__badges">
                    <span
                      className={`admin-badge ${
                        video.is_published ? 'admin-badge--published' : 'admin-badge--draft'
                      }`}
                    >
                      {video.is_published ? 'Published' : 'Draft'}
                    </span>
                    <span className="admin-badge">{video.orientation}</span>
                    <span className="admin-badge">
                      {video.categories?.name || 'Uncategorized'}
                    </span>
                  </div>

                  <h2 className="video-card__title">{video.title}</h2>

                  <div className="video-card__actions">
                    <button
                      type="button"
                      className="video-card__action-btn"
                      disabled={!editable}
                      onClick={() => openEditModal(video)}
                      title={
                        editable
                          ? 'Edit video details'
                          : 'Editors can only edit their own unpublished drafts'
                      }
                    >
                      <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      className="video-card__action-btn video-card__action-btn--danger"
                      disabled={!deletable}
                      onClick={() => handleDelete(video)}
                      title={
                        deletable
                          ? 'Delete video'
                          : 'Only Owner and Admin can delete published videos'
                      }
                    >
                      <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {editingVideo && (
        <div
          className="admin-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-video-title"
          onClick={() => setEditingVideo(null)}
        >
          <div className="admin-modal__panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__header">
              <h2 id="edit-video-title" className="admin-panel__title">
                Edit Video
              </h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setEditingVideo(null)}
                aria-label="Close edit modal"
              >
                <X size={18} />
              </button>
            </div>

            <form className="admin-form" onSubmit={handleSaveEdit}>
              <label className="admin-field">
                <span className="admin-field__label">Title</span>
                <input
                  type="text"
                  className="admin-field__input"
                  value={editForm.title}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  required
                />
              </label>

              <label className="admin-field">
                <span className="admin-field__label">Category</span>
                <select
                  className="admin-select"
                  value={editForm.category_id}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, category_id: e.target.value }))
                  }
                >
                  <option value="">Uncategorized</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="admin-field">
                <span className="admin-field__label">Orientation</span>
                <div className="upload-segmented">
                  {['portrait', 'landscape'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`upload-segment-btn ${
                        editForm.orientation === option ? 'upload-segment-btn--active' : ''
                      }`}
                      onClick={() =>
                        setEditForm((prev) => ({ ...prev, orientation: option }))
                      }
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-field">
                <span className="admin-field__label">Publish Status</span>
                <div className="upload-segmented">
                  <button
                    type="button"
                    className={`upload-segment-btn ${
                      !editForm.is_published ? 'upload-segment-btn--active' : ''
                    }`}
                    onClick={() =>
                      setEditForm((prev) => ({ ...prev, is_published: false }))
                    }
                  >
                    Draft
                  </button>
                  <button
                    type="button"
                    className={`upload-segment-btn ${
                      editForm.is_published ? 'upload-segment-btn--active' : ''
                    }`}
                    onClick={() =>
                      setEditForm((prev) => ({ ...prev, is_published: true }))
                    }
                  >
                    Published
                  </button>
                </div>
              </div>

              <div className="admin-dashboard__actions">
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary"
                  onClick={() => setEditingVideo(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={savingEdit}
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewVideo && (
        <div
          className="admin-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-video-title"
          onClick={() => setPreviewVideo(null)}
        >
          <div className="admin-modal__panel" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal__header">
              <h2 id="preview-video-title" className="admin-panel__title">
                {previewVideo.title}
              </h2>
              <button
                type="button"
                className="admin-modal__close"
                onClick={() => setPreviewVideo(null)}
                aria-label="Close video preview"
              >
                <X size={18} />
              </button>
            </div>

            <div
              className={`upload-preview-frame ${
                previewVideo.orientation === 'landscape'
                  ? 'upload-preview-frame--landscape'
                  : 'upload-preview-frame--portrait'
              }`}
            >
              <video
                className="upload-preview-video"
                src={previewVideo.video_url}
                poster={previewVideo.thumbnail_url || undefined}
                controls
                autoPlay
                playsInline
              />
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
