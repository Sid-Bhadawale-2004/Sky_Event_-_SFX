import { useCallback, useEffect, useRef, useState } from 'react'
import { useGSAP } from '@gsap/react'
import { ArrowUpRight, Mail, MapPin, Phone, Play, Sparkles, X } from 'lucide-react'
import gsap from 'gsap'
import { getVideoAssetUrl } from '../lib/videoAssets'
import './About.css'

gsap.registerPlugin(useGSAP)

const SPECIALITIES = [
  'Bride & Groom Entries',
  'Flower Blower',
  'Cold Pyros',
  'Bubble / Smoke / Snow Machine',
  'Dry Ice Pot / Machine',
  'Surprise Decoration',
  'CO2 Confetti Shower',
  'Birthday / Wedding Decoration',
  'CO2 Gun / Jets',
  'Welcome Decoration',
]

const PHONE_NUMBERS = ['7620483397', '9607097915']
const EMAIL_ADDRESSES = ['swarupgavate@gmail.com', 'darshangavate302@gmail.com']
const INSTAGRAM_URL = 'https://www.instagram.com/_sky.events_/'
const MAPS_URL = 'https://maps.app.goo.gl/2pjjFULxN1vRCCAV6'
const ABOUT_POSTER = '/images/about-background.png'
const PYRO_HOVER_DELAY = 650
const MACHINE_HOVER_DELAY = 550
const MACHINE_CLOSE_DELAY = 320
const PYRO_VIDEO_SRC = getVideoAssetUrl('about/about-pyro.mp4', '/videos/about-pyro.mp4')
const SFX_MACHINES = [
  {
    label: 'COLD PYRO MACHINE',
    src: getVideoAssetUrl('sfx-machines/cold-pyro.webm', '/videos/sfx-machines/cold-pyro.webm'),
  },
  {
    label: 'CO2 JET MACHINE',
    src: getVideoAssetUrl('sfx-machines/co2-jet.webm', '/videos/sfx-machines/co2-jet.webm'),
  },
  {
    label: 'FLOWER BLOWER',
    src: getVideoAssetUrl(
      'sfx-machines/flower-blower.webm',
      '/videos/sfx-machines/flower-blower.webm'
    ),
  },
  {
    label: 'DRY ICE MACHINE',
    src: getVideoAssetUrl('sfx-machines/dry-ice.webm', '/videos/sfx-machines/dry-ice.webm'),
  },
]

function InstagramIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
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

function AboutVideoBackdrop({ src, pause = false }) {
  const sceneRef = useRef(null)
  const videoRef = useRef(null)
  const [isIntersecting, setIsIntersecting] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [videoFailed, setVideoFailed] = useState(false)
  const shouldPlay = isIntersecting && !pause && !prefersReducedMotion && !videoFailed

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setPrefersReducedMotion(preference.matches)

    updatePreference()
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene) return undefined

    const observer = new IntersectionObserver(
      ([entry]) => setIsIntersecting(entry.isIntersecting),
      { rootMargin: '0px', threshold: 0.05 }
    )
    observer.observe(scene)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined

    if (!shouldPlay || !src) {
      video.pause()
      video.removeAttribute('src')
      video.load()
      return undefined
    }

    let active = true
    video.src = src
    video.load()
    video.play().catch(() => {
      if (active) setVideoFailed(true)
    })

    return () => {
      active = false
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
  }, [shouldPlay, src])

  return (
    <div className="about__scene" ref={sceneRef} aria-hidden="true">
      <img className="about__scene-poster" src={ABOUT_POSTER} alt="" />
      {src && !videoFailed && (
        <video
          ref={videoRef}
          className="about__scene-video"
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          onError={() => setVideoFailed(true)}
        />
      )}
      <div className="about__scene-wash" />
    </div>
  )
}

export default function About() {
  const aboutRef = useRef(null)
  const pyroFeatureRef = useRef(null)
  const pyroOverlayVideoRef = useRef(null)
  const pyroCloseRef = useRef(null)
  const hoverTimerRef = useRef(null)
  const machineFeatureRef = useRef(null)
  const machineVideoRef = useRef(null)
  const machineCloseRef = useRef(null)
  const machineHoverTimerRef = useRef(null)
  const machineCloseTimerRef = useRef(null)
  const machineHoverArmedRef = useRef(true)
  const machineOverlayOpenRef = useRef(false)
  const machineClosingRef = useRef(false)
  const previousMachineRef = useRef(null)
  const machineScrollYRef = useRef(0)
  const machineFocusReturnRef = useRef(null)
  const hoverArmedRef = useRef(true)
  const pyroOverlayOpenRef = useRef(false)
  const savedScrollYRef = useRef(0)
  const focusReturnRef = useRef(null)
  const [pyroOverlayOpen, setPyroOverlayOpen] = useState(false)
  const [pyroNeedsTap, setPyroNeedsTap] = useState(false)
  const [pyroFailed, setPyroFailed] = useState(false)
  const [machineOverlayOpen, setMachineOverlayOpen] = useState(false)
  const [machineOverlayClosing, setMachineOverlayClosing] = useState(false)
  const [selectedMachine, setSelectedMachine] = useState(null)
  const [machineNeedsTap, setMachineNeedsTap] = useState(false)
  const [machineFailed, setMachineFailed] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setPrefersReducedMotion(preference.matches)

    updatePreference()
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  const closePyroExperience = useCallback(() => {
    pyroOverlayOpenRef.current = false
    const video = pyroOverlayVideoRef.current
    if (video) {
      video.pause()
      video.currentTime = 0
    }
    setPyroOverlayOpen(false)
  }, [])

  const openPyroExperience = useCallback(() => {
    if (!PYRO_VIDEO_SRC || pyroOverlayOpenRef.current || machineOverlayOpenRef.current) return
    clearTimeout(hoverTimerRef.current)
    hoverArmedRef.current = false
    pyroOverlayOpenRef.current = true
    savedScrollYRef.current = window.scrollY
    focusReturnRef.current =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : pyroFeatureRef.current
    setPyroNeedsTap(false)
    setPyroFailed(false)
    setPyroOverlayOpen(true)
  }, [])

  const handlePyroPointerEnter = (event) => {
    if (
      !PYRO_VIDEO_SRC ||
      prefersReducedMotion ||
      event.pointerType !== 'mouse' ||
      !hoverArmedRef.current
    ) return

    hoverArmedRef.current = false
    hoverTimerRef.current = setTimeout(openPyroExperience, PYRO_HOVER_DELAY)
  }

  const handlePyroPointerLeave = () => {
    clearTimeout(hoverTimerRef.current)
    if (!pyroOverlayOpenRef.current) hoverArmedRef.current = true
  }

  const closeMachineShowcase = useCallback(() => {
    if (!machineOverlayOpenRef.current || machineClosingRef.current) return

    machineClosingRef.current = true
    clearTimeout(machineCloseTimerRef.current)
    setMachineOverlayClosing(true)
    if (machineVideoRef.current) machineVideoRef.current.pause()
    machineCloseTimerRef.current = window.setTimeout(() => {
      machineOverlayOpenRef.current = false
      machineClosingRef.current = false
      setMachineOverlayOpen(false)
      setMachineOverlayClosing(false)
    }, MACHINE_CLOSE_DELAY)
  }, [])

  const openMachineShowcase = useCallback(() => {
    if (machineOverlayOpenRef.current || pyroOverlayOpenRef.current) return

    const availableMachines = SFX_MACHINES.filter(
      (machine) => machine.src && machine.src !== previousMachineRef.current
    )
    if (!availableMachines.length) return

    clearTimeout(machineHoverTimerRef.current)
    clearTimeout(machineCloseTimerRef.current)
    machineHoverArmedRef.current = false
    machineClosingRef.current = false
    const machine = availableMachines[Math.floor(Math.random() * availableMachines.length)]
    previousMachineRef.current = machine.src
    machineOverlayOpenRef.current = true
    machineScrollYRef.current = window.scrollY
    machineFocusReturnRef.current = machineFeatureRef.current
    setSelectedMachine(machine)
    setMachineNeedsTap(false)
    setMachineFailed(false)
    setMachineOverlayClosing(false)
    setMachineOverlayOpen(true)
  }, [])

  const handleMachinePointerEnter = (event) => {
    if (
      !SFX_MACHINES.some((machine) => machine.src) ||
      prefersReducedMotion ||
      event.pointerType !== 'mouse' ||
      !machineHoverArmedRef.current
    ) return

    machineHoverArmedRef.current = false
    machineHoverTimerRef.current = window.setTimeout(openMachineShowcase, MACHINE_HOVER_DELAY)
  }

  const handleMachinePointerLeave = () => {
    clearTimeout(machineHoverTimerRef.current)
    if (!machineOverlayOpenRef.current) machineHoverArmedRef.current = true
  }

  const playMachineVideo = useCallback(async () => {
    const video = machineVideoRef.current
    if (!video) return

    setMachineNeedsTap(false)
    setMachineFailed(false)
    video.currentTime = 0
    try {
      await video.play()
    } catch {
      if (machineOverlayOpenRef.current) setMachineNeedsTap(true)
    }
  }, [])

  const playOverlayVideo = useCallback(async () => {
    const video = pyroOverlayVideoRef.current
    if (!video) return

    setPyroNeedsTap(false)
    setPyroFailed(false)
    video.currentTime = 0
    try {
      await video.play()
    } catch {
      setPyroNeedsTap(true)
    }
  }, [])

  useEffect(() => {
    if (!pyroOverlayOpen) return undefined

    const bodyStyles = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    }
    const scrollY = savedScrollYRef.current
    document.body.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollY}px`
    document.body.style.width = '100%'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closePyroExperience()
      if (event.key === 'Tab') {
        const dialog = document.querySelector('.about__pyro-overlay')
        const focusableElements = dialog?.querySelectorAll('button:not(:disabled)')
        if (!focusableElements?.length) return

        const firstElement = focusableElements[0]
        const lastElement = focusableElements[focusableElements.length - 1]
        if (event.shiftKey && document.activeElement === firstElement) {
          event.preventDefault()
          lastElement.focus()
        } else if (!event.shiftKey && document.activeElement === lastElement) {
          event.preventDefault()
          firstElement.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    pyroCloseRef.current?.focus({ preventScroll: true })
    const video = pyroOverlayVideoRef.current
    if (video) {
      video.currentTime = 0
      video.play().catch(() => setPyroNeedsTap(true))
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = bodyStyles.overflow
      document.body.style.position = bodyStyles.position
      document.body.style.top = bodyStyles.top
      document.body.style.width = bodyStyles.width
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      focusReturnRef.current?.focus({ preventScroll: true })

      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    }
  }, [pyroOverlayOpen, closePyroExperience])

  useEffect(() => {
    if (!machineOverlayOpen) return undefined

    const bodyStyles = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    }
    const scrollY = machineScrollYRef.current
    let active = true
    document.body.style.overflow = 'hidden'
    document.body.style.position = 'fixed'
    document.body.style.top = `-${scrollY}px`
    document.body.style.width = '100%'

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeMachineShowcase()
      if (event.key !== 'Tab') return

      const dialog = document.querySelector('.about__machine-overlay')
      const focusableElements = dialog?.querySelectorAll('button:not(:disabled)')
      if (!focusableElements?.length) return

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[focusableElements.length - 1]
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    machineCloseRef.current?.focus({ preventScroll: true })
    const video = machineVideoRef.current
    if (video) {
      video.currentTime = 0
      video.play().catch(() => {
        if (active) setMachineNeedsTap(true)
      })
    }

    return () => {
      active = false
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = bodyStyles.overflow
      document.body.style.position = bodyStyles.position
      document.body.style.top = bodyStyles.top
      document.body.style.width = bodyStyles.width
      window.scrollTo({ top: scrollY, behavior: 'instant' })
      machineFocusReturnRef.current?.focus({ preventScroll: true })

      if (video) {
        video.pause()
        video.currentTime = 0
      }
    }
  }, [machineOverlayOpen, closeMachineShowcase])

  useEffect(() => {
    if (machineOverlayOpen) return undefined

    let frameId = window.requestAnimationFrame(() => {
      frameId = window.requestAnimationFrame(() => {
        if (!machineFeatureRef.current?.matches(':hover')) {
          machineHoverArmedRef.current = true
        }
      })
    })
    return () => window.cancelAnimationFrame(frameId)
  }, [machineOverlayOpen])

  useEffect(
    () => () => {
      clearTimeout(hoverTimerRef.current)
      clearTimeout(machineHoverTimerRef.current)
      clearTimeout(machineCloseTimerRef.current)
    },
    []
  )

  useGSAP(
    () => {
      const motion = gsap.matchMedia()
      motion.add('(prefers-reduced-motion: no-preference)', () => {
        const revealObserver = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return
              gsap.fromTo(
                entry.target,
                { autoAlpha: 0, y: 18 },
                {
                  autoAlpha: 1,
                  y: 0,
                  duration: 0.65,
                  ease: 'power3.out',
                }
              )
              observer.unobserve(entry.target)
            })
          },
          { threshold: 0.12 }
        )

        gsap.utils.toArray('.about__reveal', aboutRef.current).forEach((element) => {
          revealObserver.observe(element)
        })
        return () => revealObserver.disconnect()
      })

      return () => motion.revert()
    },
    { scope: aboutRef }
  )

  return (
    <>
      <div id="about" className="about" ref={aboutRef}>
        <section className="about__chapter about__chapter--story" aria-labelledby="about-heading">
          <div className="about__story-scene">
            <AboutVideoBackdrop
              src={getVideoAssetUrl('about/about-intro.mp4', '/videos/about-intro.mp4')}
              pause={pyroOverlayOpen}
            />
            <header className="about__story-copy about__reveal">
              <p className="about__eyebrow">OUR STORY</p>
              <h2 id="about-heading" className="about__heading">
                More Than Effects.
                <span>We Create Moments.</span>
              </h2>
              <p className="about__description">
                SKY EVENTS &amp; SFX brings celebrations to life with spectacular special
                effects, grand entries, and unforgettable event experiences. From weddings
                and birthdays to grand celebrations, we help make every moment extraordinary.
              </p>
            </header>
          </div>
        </section>

        <section
          className="about__chapter about__chapter--specialities"
          aria-labelledby="about-specialities-heading"
        >
          <div className="about__chapter-heading-scene">
            <AboutVideoBackdrop
              src={getVideoAssetUrl(
                'about/about-specialities.mp4',
                '/videos/about-specialities.mp4'
              )}
              pause={pyroOverlayOpen}
            />
            <header className="about__chapter-heading about__reveal">
              <p className="about__eyebrow">MADE FOR THE MOMENT</p>
              <h2 id="about-specialities-heading">Our Specialities</h2>
            </header>
          </div>
          <div className="about__content-width">
            <ol className="about__speciality-list">
              {SPECIALITIES.map((speciality, index) => (
                <li className="about__speciality about__reveal" key={speciality}>
                  <span className="about__speciality-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{speciality}</span>
                  <ArrowUpRight
                    className="about__speciality-icon"
                    size={17}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </li>
              ))}
            </ol>
          </div>

          <div className="about__content-width about__pyro-wrap">
            <button
              ref={pyroFeatureRef}
              className="about__pyro-feature"
              type="button"
              onPointerEnter={handlePyroPointerEnter}
              onPointerLeave={handlePyroPointerLeave}
              onClick={openPyroExperience}
              aria-haspopup="dialog"
              aria-label="Experience the effects. Hover or tap to play the pyro video."
            >
              <span className="about__pyro-feature-art" aria-hidden="true">
                <Sparkles size={31} strokeWidth={1.4} />
                <span className="about__pyro-play-indicator">
                  <Play size={18} fill="currentColor" />
                </span>
              </span>
              <span className="about__pyro-feature-copy">
                <span className="about__eyebrow">A MOMENT IN MOTION</span>
                <span className="about__pyro-title">Experience the Effects</span>
                <span className="about__pyro-description">
                  Every effect is designed to make a moment unforgettable.
                </span>
                <span className="about__pyro-hint">Hover or tap to experience</span>
              </span>
              <ArrowUpRight className="about__pyro-arrow" size={22} aria-hidden="true" />
            </button>
          </div>

          <div className="about__content-width about__machine-wrap">
            <button
              ref={machineFeatureRef}
              className="about__machine-feature"
              type="button"
              onPointerEnter={handleMachinePointerEnter}
              onPointerLeave={handleMachinePointerLeave}
              onClick={openMachineShowcase}
              aria-haspopup="dialog"
              aria-label="Explore the SFX machines. Hover or tap to view a machine video."
            >
              <span className="about__machine-feature-art" aria-hidden="true">
                <Sparkles size={29} strokeWidth={1.4} />
              </span>
              <span className="about__machine-feature-copy">
                <span className="about__eyebrow">SKY EVENTS &amp; SFX</span>
                <span className="about__machine-feature-title">SFX Machine Showcase</span>
                <span className="about__pyro-description">
                  Discover the machines behind the moment.
                </span>
                <span className="about__pyro-hint">Hover or tap to explore</span>
              </span>
              <ArrowUpRight className="about__pyro-arrow" size={22} aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="about__chapter about__chapter--team" aria-labelledby="about-team-heading">
          <div className="about__chapter-heading-scene about__chapter-heading-scene--team">
            <AboutVideoBackdrop
              src={getVideoAssetUrl('about/about-team.mp4', '/videos/about-team.mp4')}
              pause={pyroOverlayOpen}
            />
            <header className="about__chapter-heading about__reveal">
              <p className="about__eyebrow">THE PEOPLE BEHIND THE MOMENTS</p>
              <h2 id="about-team-heading">Our People &amp; Contact</h2>
            </header>
          </div>

          <div className="about__content-width">
            <div className="about__founders about__reveal">
              <span>Swarup Gavate</span>
              <span className="about__founder-divider" aria-hidden="true" />
              <span>Darshan Gavate</span>
            </div>

            <section id="contact" className="about__contact about__reveal" aria-label="Contact details">
              <div className="about__contact-details">
                <div className="about__contact-group">
                  <p className="about__contact-label">
                    <Phone size={16} aria-hidden="true" />
                    Phone
                  </p>
                  {PHONE_NUMBERS.map((number) => (
                    <a className="about__contact-link" href={`tel:${number}`} key={number}>
                      {number}
                    </a>
                  ))}
                </div>

                <div className="about__contact-group">
                  <p className="about__contact-label">
                    <Mail size={16} aria-hidden="true" />
                    Email
                  </p>
                  {EMAIL_ADDRESSES.map((email) => (
                    <a className="about__contact-link" href={`mailto:${email}`} key={email}>
                      {email}
                    </a>
                  ))}
                </div>

                <div className="about__contact-group about__contact-group--address">
                  <p className="about__contact-label">
                    <MapPin size={16} aria-hidden="true" />
                    Visit
                  </p>
                  <p className="about__address">
                    Narayan Peth, Near Kabir Baug, Pune – 411030, Maharashtra, India.
                  </p>
                  <a
                    className="about__directions"
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Get Directions
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </div>
              </div>

              <a
                className="about__instagram"
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="about__instagram-label">
                  <InstagramIcon />
                  Follow Us on Instagram
                </span>
                <ArrowUpRight size={19} strokeWidth={1.6} aria-hidden="true" />
              </a>
            </section>
          </div>
        </section>
      </div>

      {pyroOverlayOpen && (
        <div className="about__pyro-overlay" role="dialog" aria-modal="true" aria-label="Pyro effect video">
          <video
            ref={pyroOverlayVideoRef}
            className="about__pyro-overlay-video"
            src={PYRO_VIDEO_SRC}
            // src="/videos/about-pyro.webm" 
            playsInline
            preload="auto"
            onEnded={closePyroExperience}
            onError={() => setPyroFailed(true)}
          />
          <button
            ref={pyroCloseRef}
            className="about__pyro-close"
            type="button"
            onClick={closePyroExperience}
            aria-label="Close effect video"
          >
            <X size={20} aria-hidden="true" />
          </button>
          {pyroNeedsTap && !pyroFailed && (
            <button className="about__pyro-fallback" type="button" onClick={playOverlayVideo}>
              <span className="about__pyro-play-indicator">
                <Play size={18} fill="currentColor" aria-hidden="true" />
              </span>
              Tap to play effect
            </button>
          )}
          {pyroFailed && (
            <p className="about__pyro-error" role="status">
              The effect video could not be loaded.
            </p>
          )}
        </div>
      )}
      {machineOverlayOpen && selectedMachine && (
        <div
          className={`about__machine-overlay${machineOverlayClosing ? ' is-closing' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="about-machine-name"
        >
          <h2 id="about-machine-name" className="about__machine-name">
            {selectedMachine.label}
          </h2>
          <video
            ref={machineVideoRef}
            className="about__machine-video"
            src={selectedMachine.src}
            // muted
            playsInline
            preload="metadata"
            onEnded={closeMachineShowcase}
            onError={() => setMachineFailed(true)}
            aria-label={`${selectedMachine.label} demonstration`}
          />
          <button
            ref={machineCloseRef}
            className="about__machine-close"
            type="button"
            onClick={closeMachineShowcase}
            aria-label={`Close ${selectedMachine.label.toLowerCase()} showcase`}
          >
            <X size={20} aria-hidden="true" />
          </button>
          {machineNeedsTap && !machineFailed && (
            <button
              className="about__machine-fallback"
              type="button"
              onClick={playMachineVideo}
            >
              <span className="about__pyro-play-indicator">
                <Play size={18} fill="currentColor" aria-hidden="true" />
              </span>
              Tap to play
            </button>
          )}
          {machineFailed && (
            <p className="about__machine-error" role="status">
              This machine video could not be loaded.
            </p>
          )}
        </div>
      )}
    </>
  )
}
