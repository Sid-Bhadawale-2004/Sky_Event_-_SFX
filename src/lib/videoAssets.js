import migratedVideoAssets from '../data/migrated-video-assets.json'

const SUPABASE_STORAGE_VIDEO_PLAYBACK_ENABLED = false

export function isSupabaseStorageVideoUrl(url) {
  if (typeof url !== 'string') return false

  try {
    const parsedUrl = new URL(url)
    const isSupabaseHost =
      parsedUrl.hostname.endsWith('.supabase.co') ||
      parsedUrl.hostname.endsWith('.supabase.in')
    return isSupabaseHost && parsedUrl.pathname.includes('/storage/v1/object/')
  } catch {
    return false
  }
}

export function isPublicVideoPlaybackDisabled(url) {
  return !SUPABASE_STORAGE_VIDEO_PLAYBACK_ENABLED && isSupabaseStorageVideoUrl(url)
}

export function getVideoAssetUrl(storagePath, localPath) {
  const url = migratedVideoAssets[storagePath]
  return isPublicVideoPlaybackDisabled(url) ? null : url || localPath
}
