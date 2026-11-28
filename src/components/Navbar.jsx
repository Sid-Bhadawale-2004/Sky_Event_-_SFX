import { useState, useEffect } from 'react'
import { Menu, X } from 'lucide-react'
import { useLogoTransition } from '../hooks/useLogoTransition'
import LogoTransitionOverlay from './LogoTransitionOverlay'
import './Navbar.css'

const NAV_LINKS = [
  { label: 'HOME', href: '#home' },
  { label: 'SERVICES', href: '#services' },
  { label: 'SHOWCASE', href: '#showcase' },
  { label: 'ABOUT', href: '#about' },
  { label: 'CONTACT', href: '#contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const {
    overlayVisible,
    overlayFading,
    triggerTransition,
    handleTransitionEnd,
    handleTransitionError,
  } = useLogoTransition()

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', handleResize)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', handleResize)
    }
  }, [menuOpen])

  // Lock body scroll while overlay is showing
  useEffect(() => {
    if (overlayVisible) {
      document.body.style.overflow = 'hidden'
    } else if (!menuOpen) {
      document.body.style.overflow = ''
    }
  }, [overlayVisible, menuOpen])

  const closeMenu = () => setMenuOpen(false)

  const handleLogoClick = (e) => {
    e.preventDefault()
    closeMenu()
    triggerTransition()
  }

  return (
    <>
      <LogoTransitionOverlay
        visible={overlayVisible}
        fading={overlayFading}
        onEnd={handleTransitionEnd}
        onError={handleTransitionError}
      />

      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="navbar__inner">
          {/* Logo — clicking triggers cinematic transition to About */}
          <a
            href="#about"
            className="navbar__logo"
            aria-label="Sky Events — scroll to About"
            onClick={handleLogoClick}
          >
            <span className="navbar__logo-text">SKY EVENTS & SFX</span>
          </a>

          <nav className="navbar__nav" aria-label="Primary">
            <ul className="navbar__links">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <a href={link.href} className="navbar__link">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            className="navbar__toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
          </button>
        </div>

        <div
          id="mobile-navigation"
          className={`navbar__mobile ${menuOpen ? 'navbar__mobile--open' : ''}`}
          aria-hidden={!menuOpen}
        >
          <nav aria-label="Mobile Navigation">
            <ul className="navbar__mobile-links">
              {NAV_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="navbar__mobile-link"
                    onClick={closeMenu}
                    tabIndex={menuOpen ? 0 : -1}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
    </>
  )
}
