import { supabase, isSupabaseConfigured } from './supabase'

export const VIDEO_BUCKET = 'event-videos'
export const MAX_VIDEO_SIZE_BYTES = 50 * 1024 * 1024 // 50 MB
export const MAX_THUMBNAIL_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

const ALLOWED_VIDEO_TYPES = new Set(['video/mp4'])
const ALLOWED_THUMBNAIL_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const ALLOWED_ORIENTATIONS = new Set(['portrait', 'landscape'])

function ensureSupabaseClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Check your .env file.')
  }
}

function sanitizeBaseName(fileName) {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '')
  const cleaned = withoutExt
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'media'
}

function generateUniqueSuffix() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function validateVideoFile(file) {
  if (!(file instanceof File)) {
    throw new Error('Please select a valid MP4 video file.')
  }

  const hasMp4Extension = file.name.toLowerCase().endsWith('.mp4')
  if (!ALLOWED_VIDEO_TYPES.has(file.type) && !hasMp4Extension) {
    throw new Error('Only MP4 video files are supported.')
  }

  if (file.size <= 0) {
    throw new Error('The selected video file is empty.')
  }

  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    throw new Error('Video file exceeds the 50 MB maximum size limit.')
  }
}

export function validateThumbnailFile(file) {
  if (!(file instanceof File)) {
    throw new Error('Please select a valid thumbnail image.')
  }

  if (!ALLOWED_THUMBNAIL_TYPES.has(file.type)) {
    throw new Error('Thumbnail must be a JPEG, PNG, or WebP image.')
  }

  if (file.size <= 0) {
    throw new Error('The selected thumbnail file is empty.')
  }

  if (file.size > MAX_THUMBNAIL_SIZE_BYTES) {
    throw new Error('Thumbnail image exceeds the 5 MB maximum size limit.')
  }
}

export function buildStorageObjectPath(userId, folder, file) {
  const safeUserId = userId || 'anonymous'
  const baseName = sanitizeBaseName(file.name)
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]+)$/)
  const ext = extMatch ? extMatch[1] : folder === 'videos' ? 'mp4' : 'jpg'
  return `${safeUserId}/${folder}/${Date.now()}-${generateUniqueSuffix()}-${baseName}.${ext}`
}

async function uploadToBucket(path, file, contentType) {
  ensureSupabaseClient()

  const { data, error } = await supabase.storage
    .from(VIDEO_BUCKET)
    .upload(path, file, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new Error(error.message || 'Storage upload failed.')
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(data.path)

  return {
    path: data.path,
    publicUrl,
  }
}

export async function uploadVideoFile(file, userId) {
  validateVideoFile(file)
  const path = buildStorageObjectPath(userId, 'videos', file)
  return uploadToBucket(path, file, file.type || 'video/mp4')
}

export async function uploadThumbnailFile(file, userId) {
  validateThumbnailFile(file)
  const path = buildStorageObjectPath(userId, 'thumbnails', file)
  return uploadToBucket(path, file, file.type)
}

export async function createVideoRecord({
  title,
  categoryId = null,
  videoUrl,
  thumbnailUrl = null,
  orientation = 'portrait',
  isPublished = false,
  uploadedBy,
}) {
  ensureSupabaseClient()

  const trimmedTitle = title?.trim()
  if (!trimmedTitle) {
    throw new Error('Video title is required.')
  }

  if (!videoUrl) {
    throw new Error('Video URL is required.')
  }

  if (!ALLOWED_ORIENTATIONS.has(orientation)) {
    throw new Error('Orientation must be either "portrait" or "landscape".')
  }

  const { data, error } = await supabase
    .from('videos')
    .insert({
      title: trimmedTitle,
      category_id: categoryId || null,
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl || null,
      orientation,
      is_published: Boolean(isPublished),
      uploaded_by: uploadedBy,
    })
    .select()
    .single()

  if (error) {
    throw new Error(error.message || 'Failed to save video metadata.')
  }

  return data
}

/**
 * Full upload workflow: validates files, uploads video (and optional thumbnail)
 * to Supabase Storage, and inserts the metadata row into `public.videos`.
 */
export async function uploadEventVideo({
  file,
  thumbnailFile = null,
  title,
  categoryId = null,
  orientation = 'portrait',
  isPublished = false,
  onProgress,
}) {
  ensureSupabaseClient()

  const reportProgress = (stage, percent) => {
    if (typeof onProgress === 'function') {
      onProgress({ stage, percent })
    }
  }

  reportProgress('validating', 5)
  validateVideoFile(file)
  if (thumbnailFile) {
    validateThumbnailFile(thumbnailFile)
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('You must be signed in to upload videos.')
  }

  reportProgress('uploading-video', 25)
  const uploadedVideo = await uploadVideoFile(file, user.id)

  let uploadedThumbnail = null
  if (thumbnailFile) {
    reportProgress('uploading-thumbnail', 70)
    uploadedThumbnail = await uploadThumbnailFile(thumbnailFile, user.id)
  }

  reportProgress('saving-metadata', 90)
  const record = await createVideoRecord({
    title,
    categoryId,
    videoUrl: uploadedVideo.publicUrl,
    thumbnailUrl: uploadedThumbnail?.publicUrl ?? null,
    orientation,
    isPublished,
    uploadedBy: user.id,
  })

  reportProgress('complete', 100)
  return record
}
