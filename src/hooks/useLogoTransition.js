import { useCallback, useEffect, useRef, useState } from 'react'

const FADE_OUT_MS = 400

function scrollToAbout() {
  const aboutEl = document.getElementById('about')
  if (!aboutEl) return

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  aboutEl.scrollIntoView({
    behavior: prefersReduced ? 'auto' : 'smooth',
    block: 'start',
  })
}

/**
 * useLogoTransition
 *
 * Returns `triggerTransition` — call it to show the full-screen cinematic
 * logo overlay, play the video, then smooth-scroll to the About section.
 *
 * Rules:
 *  - Only one transition at a time (guard with `isRunning` ref).
 *  - Respects `prefers-reduced-motion`: skips the video entirely.
 *  - Falls back to a plain CSS fade + scroll if the video errors or stalls.
 */
export function useLogoTransition() {
  const [overlayVisible, setOverlayVisible] = useState(false)
  const [overlayFading, setOverlayFading] = useState(false)
  const isRunning = useRef(false)
  const fadeTimer = useRef(null)

  const finishTransition = useCallback(() => {
    if (!isRunning.current || fadeTimer.current) return

    scrollToAbout()
    setOverlayFading(true)
    fadeTimer.current = setTimeout(() => {
      setOverlayVisible(false)
      setOverlayFading(false)
      isRunning.current = false
      fadeTimer.current = null
    }, FADE_OUT_MS)
  }, [])

  const triggerTransition = useCallback(() => {
    if (isRunning.current) return
    isRunning.current = true

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      scrollToAbout()
      isRunning.current = false
      return
    }

    setOverlayFading(false)
    setOverlayVisible(true)
  }, [])

  useEffect(
    () => () => {
      clearTimeout(fadeTimer.current)
      isRunning.current = false
    },
    []
  )

  return {
    overlayVisible,
    overlayFading,
    triggerTransition,
    handleTransitionEnd: finishTransition,
    handleTransitionError: finishTransition,
  }
}
