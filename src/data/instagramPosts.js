export const INSTAGRAM_ACCOUNT_URL = 'https://www.instagram.com/_sky.events_/'

/**
 * Normalizes a public Instagram Reel or Post URL into an official embed URL.
 * Supports both manual entries and future Instagram Graph API responses.
 */
export function getInstagramEmbedUrl(post) {
  if (post?.embedUrl) {
    return post.embedUrl
  }

  if (!post?.permalink) {
    return ''
  }

  try {
    const url = new URL(post.permalink)
    const cleanPath = url.pathname.replace(/\/+$/, '')
    if (!cleanPath) return ''
    return `https://www.instagram.com${cleanPath}/embed/`
  } catch {
    return ''
  }
}

export function isValidInstagramPost(post) {
  return Boolean(post?.permalink && getInstagramEmbedUrl(post))
}

/**
 * Placeholder entries for the Instagram Reel showcase.
 * Replace `permalink` (and optionally `thumbnail`) with real public Instagram Reel URLs.
 * This structure matches fields easily mapped from an official Instagram Graph API backend.
 */
export const instagramPosts = [
  {
    id: 'placeholder-reel-1',
    title: 'Sample Slot — Pyro & Cold Sparks',
    category: 'Pyro & Special Effects',
    thumbnail: '',
    permalink: 'https://www.instagram.com/reel/DT5jKiOjPdF/?utm_source=ig_web_copy_link&jplx=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==',
    embedUrl: '',
  },
  {
    id: 'placeholder-reel-2',
    title: 'Sample Slot — Low Fog & Lighting',
    category: 'Atmospheric Effects',
    thumbnail: '',
    permalink: 'https://www.instagram.com/reel/DSAqZ7gDDGp/?utm_source=ig_web_copy_link&jplx=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==',
    embedUrl: '',
  },
  {
    id: 'placeholder-reel-3',
    title: 'Sample Slot — Grand Entry Production',
    category: 'Grand Entries',
    thumbnail: '',
    permalink: 'https://www.instagram.com/reel/DN5F1ZUDKk4/?utm_source=ig_web_copy_link&fqnt=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==',
    embedUrl: '',
  },
  {
    id: 'placeholder-reel-4',
    title: 'Sample Slot — Car Delivery Reveal',
    category: 'Car Delivery Celebrations',
    thumbnail: '',
    permalink: 'https://www.instagram.com/reel/Dd1uAR1oNNb/?utm_source=ig_web_copy_link&cnvx=MzRlODBiNWFlZA==&avpt=MzRlODBiNWFlZA==',
    embedUrl: '',
  },
]
