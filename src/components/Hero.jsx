import { useState } from 'react'
import { getVideoAssetUrl } from '../lib/videoAssets'
import './Hero.css'

const HERO_VIDEO_SRC = getVideoAssetUrl('hero/hero.mp4', '/videos/hero.mp4')

export default function Hero() {
  const [videoAvailable, setVideoAvailable] = useState(true)

  return (
    <section id="home" className="hero" aria-label="Sky Events Hero">
      <div className="hero__media" aria-hidden="true">
        {videoAvailable && HERO_VIDEO_SRC && (
          <video
            className="hero__video"
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            onError={() => setVideoAvailable(false)}
          >
            <source
              src={HERO_VIDEO_SRC}
              type="video/mp4"
            />
          </video>
        )}
        <div className="hero__overlay" />
      </div>

      <div className="hero__content">
        <p className="hero__eyebrow hero__animate hero__animate--1">
          EVENTS &bull; CELEBRATIONS &bull; SPECIAL EFFECTS
        </p>

        <h1 className="hero__title hero__animate hero__animate--2">
          Make Every Moment
          <span className="hero__title-accent">Unforgettable.</span>
        </h1>

        <p className="hero__subtitle hero__animate hero__animate--3">
          We create extraordinary experiences through spectacular effects and
          unforgettable celebrations.
        </p>

        <div className="hero__actions hero__animate hero__animate--4">
          <a href="#services" className="hero__btn hero__btn--primary">
            EXPLORE OUR SERVICES
          </a>
          <a href="#contact" className="hero__btn hero__btn--secondary">
            BOOK YOUR EVENT
          </a>
        </div>
      </div>

      <a
        href="#services"
        className="hero__scroll hero__animate hero__animate--5"
        aria-label="Scroll down"
      >
        <span className="hero__scroll-label">SCROLL</span>
        <span className="hero__scroll-track">
          <span className="hero__scroll-line" />
        </span>
      </a>
    </section>
  )
}
