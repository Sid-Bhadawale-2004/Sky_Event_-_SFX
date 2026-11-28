import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Film, CheckCircle2 } from 'lucide-react'
import AdminLayout from '../components/AdminLayout'
import { supabase } from '../lib/supabase'
import {
  uploadEventVideo,
  validateVideoFile,
  validateThumbnailFile,
} from '../lib/videoUpload'
import './AdminManager.css'

const STAGE_LABELS = {
  validating: 'Validating files...',
  'uploading-video': 'Uploading MP4 video...',
  'uploading-thumbnail': 'Uploading thumbnail image...',
  'saving-metadata': 'Saving video metadata...',
  complete: 'Upload complete!',
}

export default function AdminVideoUpload() {
  const [categories, setCategories] = useState([])
  const [title, setTitle] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [orientation, setOrientation] = useState('portrait')
  const [isPublished, setIsPublished] = useState(false)

  const [videoFile, setVideoFile] = useState(null)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('')
  const [thumbnailFile, setThumbnailFile] = useState(null)
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState('')

  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ stage: '', percent: 0 })
  const [error, setError] = useState('')
  const [uploadedRecord, setUploadedRecord] = useState(null)

  useEffect(() => {
    if (!supabase) return undefined
    let isMounted = true

    supabase
      .from('categories')
      .select('id, name')
      .order('name', { ascending: true })
      .then(({ data }) => {
        if (isMounted && data) {
          setCategories(data)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    return () => {
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl)
    }
  }, [videoPreviewUrl])

  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl)
    }
  }, [thumbnailPreviewUrl])

  const handleVideoChange = (event) => {
    const file = event.target.files?.[0] || null
    setError('')
    setUploadedRecord(null)

    if (!file) {
      setVideoFile(null)
      setVideoPreviewUrl('')
      return
    }

    try {
      validateVideoFile(file)
      if (videoPreviewUrl) URL.revokeObjectURL(videoPreviewUrl)
      setVideoFile(file)
      setVideoPreviewUrl(URL.createObjectURL(file))
    } catch (validationError) {
      setVideoFile(null)
      setVideoPreviewUrl('')
      setError(validationError.message)
      event.target.value = ''
    }
  }

  const handleThumbnailChange = (event) => {
    const file = event.target.files?.[0] || null
    setError('')

    if (!file) {
      setThumbnailFile(null)
      setThumbnailPreviewUrl('')
      return
    }

    try {
      validateThumbnailFile(file)
      if (thumbnailPreviewUrl) URL.revokeObjectURL(thumbnailPreviewUrl)
      setThumbnailFile(file)
      setThumbnailPreviewUrl(URL.createObjectURL(file))
    } catch (validationError) {
      setThumbnailFile(null)
      setThumbnailPreviewUrl('')
      setError(validationError.message)
      event.target.value = ''
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setUploadedRecord(null)

    if (!title.trim()) {
      setError('Please enter a video title.')
      return
    }

    if (!videoFile) {
      setError('Please select an MP4 video file (max 50 MB).')
      return
    }

    setUploading(true)
    setProgress({ stage: 'validating', percent: 5 })

    try {
      const record = await uploadEventVideo({
        file: videoFile,
        thumbnailFile,
        title: title.trim(),
        categoryId: categoryId || null,
        orientation,
        isPublished,
        onProgress: setProgress,
      })

      setUploadedRecord(record)
      setTitle('')
      setCategoryId('')
      setVideoFile(null)
      setVideoPreviewUrl('')
      setThumbnailFile(null)
      setThumbnailPreviewUrl('')
    } catch (uploadError) {
      setError(uploadError.message || 'Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <AdminLayout
      title="Upload Video"
      subtitle="Upload MP4 productions (max 50 MB) to Supabase Storage."
      actions={
        <Link to="/admin/videos" className="admin-btn admin-btn--secondary">
          Back to Library
        </Link>
      }
    >
      {error && (
        <div className="admin-alert admin-alert--error" role="alert">
          {error}
        </div>
      )}

      {uploadedRecord && (
        <div className="admin-alert admin-alert--success" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>&ldquo;{uploadedRecord.title}&rdquo; uploaded successfully.</strong>
          </div>
          <Link to="/admin/videos" className="admin-btn admin-btn--primary">
            View in Video Library
          </Link>
        </div>
      )}

      <div className="upload-layout">
        <form className="admin-panel admin-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span className="admin-field__label">Video Title *</span>
            <input
              type="text"
              className="admin-field__input"
              placeholder="e.g. Grand Entrance Cold Sparks"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={uploading}
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">Category</span>
            <select
              className="admin-select"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              disabled={uploading}
            >
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            <span className="admin-field__label">Video File (MP4, max 50 MB) *</span>
            <input
              type="file"
              accept="video/mp4,.mp4"
              className="upload-file-input"
              onChange={handleVideoChange}
              disabled={uploading}
            />
          </label>

          <label className="admin-field">
            <span className="admin-field__label">Optional Thumbnail (JPEG, PNG, WebP)</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="upload-file-input"
              onChange={handleThumbnailChange}
              disabled={uploading}
            />
          </label>

          <div className="admin-field">
            <span className="admin-field__label">Orientation</span>
            <div className="upload-segmented">
              {['portrait', 'landscape'].map((option) => (
                <button
                  key={option}
                  type="button"
                  disabled={uploading}
                  className={`upload-segment-btn ${
                    orientation === option ? 'upload-segment-btn--active' : ''
                  }`}
                  onClick={() => setOrientation(option)}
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
                disabled={uploading}
                className={`upload-segment-btn ${
                  !isPublished ? 'upload-segment-btn--active' : ''
                }`}
                onClick={() => setIsPublished(false)}
              >
                Draft
              </button>
              <button
                type="button"
                disabled={uploading}
                className={`upload-segment-btn ${
                  isPublished ? 'upload-segment-btn--active' : ''
                }`}
                onClick={() => setIsPublished(true)}
              >
                Published
              </button>
            </div>
          </div>

          {uploading && (
            <div className="upload-progress" aria-live="polite">
              <div className="upload-progress__bar">
                <div
                  className="upload-progress__fill"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <span className="upload-progress__label">
                {STAGE_LABELS[progress.stage] || 'Uploading...'} ({progress.percent}%)
              </span>
            </div>
          )}

          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : 'Upload Video'}
          </button>
        </form>

        <aside className="admin-panel" aria-label="Pre-upload preview">
          <div className="admin-panel__header">
            <div>
              <h2 className="admin-panel__title">Preview</h2>
              <p className="admin-panel__desc">
                Selected {orientation} video preview before upload.
              </p>
            </div>
          </div>

          <div
            className={`upload-preview-frame ${
              orientation === 'landscape'
                ? 'upload-preview-frame--landscape'
                : 'upload-preview-frame--portrait'
            }`}
          >
            {videoPreviewUrl ? (
              <video
                className="upload-preview-video"
                src={videoPreviewUrl}
                poster={thumbnailPreviewUrl || undefined}
                controls
                muted
                playsInline
              />
            ) : (
              <div className="video-card__placeholder">
                <Film size={28} strokeWidth={1.5} aria-hidden="true" />
                <span>Select an MP4 file to preview</span>
              </div>
            )}
          </div>

          {thumbnailPreviewUrl && (
            <img
              src={thumbnailPreviewUrl}
              alt="Selected thumbnail preview"
              className="upload-preview-thumb"
            />
          )}
        </aside>
      </div>
    </AdminLayout>
  )
}
