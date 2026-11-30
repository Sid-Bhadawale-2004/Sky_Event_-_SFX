import { useEffect, useRef } from 'react'
import { getVideoAssetUrl } from '../lib/videoAssets'
import './LogoTransitionOverlay.css'

const VIDEO_SRC = getVideoAssetUrl(
  'effects/sky-logo-transition.mp4',
  '/videos/sky-logo-transition.mp4'
)
// If the video hasn't started playing within this many ms, treat it as an error.
const STALL_TIMEOUT_MS = 4000

/**
 * LogoTransitionOverlay
 *
 * Full-screen fixed overlay shown during the cinematic logo transition.
 * Mounts only when `visible` is true; triggers `onEnd` when the video
 * finishes naturally, or `onError` on failure / timeout.
 */
export default function LogoTransitionOverlay({ visible, fading, onEnd, onError }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (!visible) return

    if (!VIDEO_SRC) {
      onError()
      return undefined
    }

    const video = videoRef.current
    if (!video) return

    let stallTimer = null
    const clearStallTimer = () => {
      clearTimeout(stallTimer)
      stallTimer = null
    }
    const startStallTimer = () => {
      clearStallTimer()
      stallTimer = setTimeout(onError, STALL_TIMEOUT_MS)
    }

    startStallTimer()

    const handleEnded = () => {
      clearStallTimer()
      onEnd()
    }

    const handleError = () => {
      clearStallTimer()
      onError()
    }

    const handlePlaying = () => clearStallTimer()
    const handleWaiting = () => startStallTimer()

    video.addEventListener('ended', handleEnded)
    video.addEventListener('error', handleError)
    video.addEventListener('playing', handlePlaying)
    video.addEventListener('waiting', handleWaiting)
    video.addEventListener('stalled', handleWaiting)

    video.currentTime = 0
    video.play().catch(handleError)

    return () => {
      clearStallTimer()
      video.removeEventListener('ended', handleEnded)
      video.removeEventListener('error', handleError)
      video.removeEventListener('playing', handlePlaying)
      video.removeEventListener('waiting', handleWaiting)
      video.removeEventListener('stalled', handleWaiting)
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [visible, onEnd, onError])

  if (!visible) return null

  return (
    <div
      className={`logo-overlay${fading ? ' logo-overlay--fading' : ''}`}
      aria-hidden="true"
      role="presentation"
    >
      {VIDEO_SRC && (
        <video
          ref={videoRef}
          className="logo-overlay__video"
          src={VIDEO_SRC}
          muted
          playsInline
          preload="auto"
          loop={false}
          disablePictureInPicture
          disableRemotePlayback
        />
      )}
    </div>
  )
}
