import { useState, useRef, useEffect } from 'react'
import { getVideoAssetUrl } from '../lib/videoAssets'
import './Services.css'

const SERVICES = [
  {
    id: 'pyro',
    number: '01',
    title: 'Pyro & Special Effects',
    video: getVideoAssetUrl('effects/services/pyro.mp4', '/videos/services/pyro.mp4'),
    description:
      'Synchronized cold spark fountains, precision stage pyrotechnics, and dramatic visual cues engineered for indoor and outdoor venues.',
  },
  {
    id: 'atmosphere',
    number: '02',
    title: 'Atmospheric Effects',
    video: getVideoAssetUrl('effects/services/atmosphere.mp4', '/videos/services/atmosphere.mp4'),
    description:
      'Low-lying dry ice clouds, theatrical haze, and sculpted lighting layers that transform the room into a cinematic setting.',
  },
  {
    id: 'entries',
    number: '03',
    title: 'Grand Entries',
    video: getVideoAssetUrl('effects/services/entries.mp4', '/videos/services/entries.mp4'),
    description:
      'Choreographed arrival moments combining sparkler walkways, fog curtains, and timed lighting for unforgettable entrances.',
  },
  {
    id: 'celebrations',
    number: '04',
    title: 'Celebration & Decoration',
    video: getVideoAssetUrl(
      'effects/services/celebrations.mp4',
      '/videos/services/celebrations.mp4'
    ),
    description:
      'Custom confetti bursts, CO2 jets, and bespoke event styling tailored to elevate milestone receptions and live productions.',
  },
  {
    id: 'car-delivery',
    number: '05',
    title: 'Car Delivery Celebrations',
    video: getVideoAssetUrl(
      'effects/services/car-delivery.mp4',
      '/videos/services/car-delivery.mp4'
    ),
    description:
      'Signature showroom and private reveal productions featuring cold sparks, atmospheric fog, and theatrical unveiling moments.',
  },
]

export default function Services() {
  const [activeId, setActiveId] = useState(SERVICES[0].id)
  const [loadedIds, setLoadedIds] = useState(() => new Set([SERVICES[0].id]))
  const [failedIds, setFailedIds] = useState(() => new Set())
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const videoRefs = useRef({})

  const activeService = SERVICES.find((service) => service.id === activeId) ?? SERVICES[0]

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    SERVICES.forEach((service) => {
      const videoEl = videoRefs.current[service.id]
      if (!videoEl) return

      if (service.id === activeId && !prefersReducedMotion && !failedIds.has(service.id)) {
        const playPromise = videoEl.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {})
        }
      } else {
        videoEl.pause()
      }
    })
  }, [activeId, prefersReducedMotion, failedIds])

  const activateService = (id) => {
    setActiveId(id)
    setLoadedIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  const handleVideoError = (id) => {
    setFailedIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  return (
    <section id="services" className="services" aria-labelledby="services-heading">
      <div className="services__backdrop" aria-hidden="true">
        {SERVICES.map((service) => {
          const isActive = service.id === activeId
          const shouldLoad = loadedIds.has(service.id)
          const hasFailed = failedIds.has(service.id)

          if (!shouldLoad || hasFailed || !service.video) {
            return null
          }

          return (
            <video
              key={service.id}
              ref={(el) => {
                videoRefs.current[service.id] = el
              }}
              className={`services__video ${isActive ? 'services__video--active' : ''}`}
              autoPlay={isActive && !prefersReducedMotion}
              loop
              muted
              playsInline
              preload={isActive ? 'auto' : 'none'}
              onError={() => handleVideoError(service.id)}
            >
              <source src={service.video} type="video/mp4" />
            </video>
          )
        })}
        <div className="services__overlay" />
      </div>

      <div className="services__container">
        <header className="services__header">
          <p className="services__eyebrow">Our Services</p>
          <h2 id="services-heading" className="services__heading">
            Crafted for <span className="services__heading-accent">Spectacle.</span>
          </h2>
        </header>

        <div className="services__layout">
          <div className="services__spotlight" aria-live="polite">
            <div className="services__spotlight-meta">
              <span className="services__spotlight-number">{activeService.number}</span>
              <span className="services__spotlight-divider" aria-hidden="true" />
              <span className="services__spotlight-label">Featured Production</span>
            </div>

            <h3 className="services__spotlight-title">{activeService.title}</h3>
            <p className="services__spotlight-description">{activeService.description}</p>
          </div>

          <div className="services__list" role="tablist" aria-label="Service categories">
            {SERVICES.map((service) => {
              const isActive = service.id === activeId

              return (
                <button
                  key={service.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`services__item ${isActive ? 'services__item--active' : ''}`}
                  onMouseEnter={() => activateService(service.id)}
                  onFocus={() => activateService(service.id)}
                  onClick={() => activateService(service.id)}
                >
                  <span className="services__item-indicator" aria-hidden="true" />
                  <span className="services__item-number">{service.number}</span>
                  <span className="services__item-body">
                    <span className="services__item-title">{service.title}</span>
                    <span className="services__item-desc">{service.description}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
