import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Film, RefreshCw, Volume2, VolumeX } from 'lucide-react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { isPublicVideoPlaybackDisabled } from '../lib/videoAssets'
import './InstagramShowcase.css'

const INSTAGRAM_ACCOUNT_URL = 'https://www.instagram.com/_sky.events_/'

function InstagramIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

function shuffleVideos(items) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// Each card autoplays muted and loops independently.
// The parent only coordinates unmuting: when one card unmutes,
// all other cards are muted via the videoRefs map.
function ShowcaseVideoCard({ video, onUnmute, registerVideoRef }) {
  const localVideoRef = useRef(null)
  const [hasFailed, setHasFailed] = useState(false)
  const [isMuted, setIsMuted] = useState(true)

  const setVideoElement = (element) => {
    localVideoRef.current = element
    registerVideoRef(video.id, element)
  }

  // Drive autoplay as soon as the browser has metadata.
  // The `autoPlay muted` attributes already satisfy autoplay policy;
  // the imperative play() call is a belt-and-suspenders fallback.
  const handleLoadedMetadata = () => {
    const el = localVideoRef.current
    if (!el) return
    el.muted = true
    el.play().catch(() => {})
  }

  const toggleMute = (e) => {
    e.stopPropagation()
    const el = localVideoRef.current
    if (!el) return
    const nextMuted = !isMuted
    el.muted = nextMuted
    setIsMuted(nextMuted)
    if (!nextMuted) {
      // Unmuting this card — parent will mute all others.
      onUnmute(video.id)
    }
  }

  const orientation = video.orientation === 'landscape' ? 'landscape' : 'portrait'
  const categoryName = video.categories?.name || 'Event Production'
  const playbackDisabled = isPublicVideoPlaybackDisabled(video.video_url)

  return (
    <article className="showcase__card">
      <div className={`showcase__media showcase__media--${orientation}`}>
        {hasFailed ? (
          <div className="showcase__fallback">
            <Film size={24} strokeWidth={1.5} aria-hidden="true" />
            <p className="showcase__fallback-text">Video unavailable</p>
          </div>
        ) : (
          <>
            <video
              ref={setVideoElement}
              className="showcase__video"
              src={playbackDisabled ? undefined : video.video_url}
              poster={video.thumbnail_url || undefined}
              autoPlay={!playbackDisabled}
              muted
              loop
              playsInline
              preload={playbackDisabled ? 'none' : 'metadata'}
              onLoadedMetadata={handleLoadedMetadata}
              onError={() => setHasFailed(true)}
            />
            <button
              type="button"
              className="showcase__sound-btn"
              onClick={toggleMute}
              aria-label={
                playbackDisabled
                  ? 'Video playback temporarily disabled'
                  : isMuted
                    ? 'Unmute video'
                    : 'Mute video'
              }
              disabled={playbackDisabled}
            >
              {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </>
        )}
      </div>

      <div className="showcase__card-meta-bar">
        <span className="showcase__category">{categoryName}</span>
        <h3 className="showcase__card-title">{video.title}</h3>
      </div>
    </article>
  )
}

export default function InstagramShowcase() {
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState(
    isSupabaseConfigured ? '' : 'Video showcase is not configured yet.'
  )
  const videoRefs = useRef({})

  const fetchPublishedVideos = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setError('Video showcase is not configured yet.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    const { data, error: fetchError } = await supabase
      .from('videos')
      .select(
        'id, title, video_url, thumbnail_url, orientation, created_at, categories(id, name, slug)'
      )
      .eq('is_published', true)

    if (fetchError) {
      setError(fetchError.message || 'Unable to load event videos right now.')
      setLoading(false)
      return
    }

    setVideos(shuffleVideos(data ?? []))
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined
    let isMounted = true

    supabase
      .from('videos')
      .select(
        'id, title, video_url, thumbnail_url, orientation, created_at, categories(id, name, slug)'
      )
      .eq('is_published', true)
      .then(({ data, error: fetchError }) => {
        if (!isMounted) return

        if (fetchError) {
          setError(fetchError.message || 'Unable to load event videos right now.')
        } else {
          setVideos(shuffleVideos(data ?? []))
        }
        setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  const registerVideoRef = useCallback((id, element) => {
    if (element) {
      videoRefs.current[id] = element
    } else {
      delete videoRefs.current[id]
    }
  }, [])

  // When one card unmutes, imperatively mute every other card's DOM element.
  const handleUnmute = useCallback((activeVideoId) => {
    Object.entries(videoRefs.current).forEach(([id, videoElement]) => {
      if (id !== activeVideoId && videoElement) {
        videoElement.muted = true
      }
    })
  }, [])

  return (
    <section id="showcase" className="showcase" aria-labelledby="showcase-heading">
      <div className="showcase__container">
        <header className="showcase__header">
          <div className="showcase__header-copy">
            <p className="showcase__eyebrow">FOLLOW OUR JOURNEY</p>
            <h2 id="showcase-heading" className="showcase__heading">
              REAL MOMENTS.{' '}
              <span className="showcase__heading-accent">REAL CELEBRATIONS.</span>
            </h2>
            <p className="showcase__description">
              Explore the celebrations, spectacular effects and unforgettable moments
              shared by Sky Events.
            </p>
          </div>

          <a
            href={INSTAGRAM_ACCOUNT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="showcase__follow-btn"
          >
            <InstagramIcon size={16} />
            <span>Follow on Instagram</span>
            <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </a>
        </header>

        {loading ? (
          <div className="showcase__state" role="status" aria-live="polite">
            <p className="showcase__state-title">Loading Showcase</p>
            <p className="showcase__state-text">
              Fetching published event productions...
            </p>
          </div>
        ) : error ? (
          <div className="showcase__state" role="alert">
            <p className="showcase__state-title">Unable to Load Videos</p>
            <p className="showcase__state-text">{error}</p>
            <button
              type="button"
              className="showcase__retry-btn"
              onClick={fetchPublishedVideos}
            >
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : videos.length === 0 ? (
          <div className="showcase__state">
            <Film size={26} strokeWidth={1.5} className="showcase__state-icon" aria-hidden="true" />
            <p className="showcase__state-title">No Published Videos Yet</p>
            <p className="showcase__state-text">
              Published event productions will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="showcase__grid">
            {videos.map((video) => (
              <ShowcaseVideoCard
                key={video.id}
                video={video}
                onUnmute={handleUnmute}
                registerVideoRef={registerVideoRef}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
