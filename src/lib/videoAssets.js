import migratedVideoAssets from '../data/migrated-video-assets.json'

export function getVideoAssetUrl(storagePath, localPath) {
  return migratedVideoAssets[storagePath] || localPath
}
