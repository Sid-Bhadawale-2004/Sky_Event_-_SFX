import { useEffect, useRef } from 'react'
import './GlobalPointerLight.css'

export default function GlobalPointerLight() {
  const lightRef = useRef(null)

  useEffect(() => {
    const light = lightRef.current
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointerCapability = window.matchMedia('(hover: hover) and (pointer: fine)')

    if (!light) return undefined

    let frameId = 0
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    let isVisible = false
    let pointerListenersActive = false

    const renderFrame = () => {
      currentX += (targetX - currentX) * 0.14
      currentY += (targetY - currentY) * 0.14
      light.style.setProperty('--pointer-light-x', `${currentX}px`)
      light.style.setProperty('--pointer-light-y', `${currentY}px`)

      if (Math.abs(targetX - currentX) > 0.35 || Math.abs(targetY - currentY) > 0.35) {
        frameId = requestAnimationFrame(renderFrame)
      } else {
        frameId = 0
      }
    }

    const updateVisibility = () => {
      const enabled = pointerCapability.matches && !motionPreference.matches
      light.dataset.enabled = String(enabled)
      if (enabled && !pointerListenersActive) {
        window.addEventListener('pointermove', handlePointerMove, { passive: true })
        window.addEventListener('pointerout', handlePointerOut, { passive: true })
        pointerListenersActive = true
      } else if (!enabled && pointerListenersActive) {
        cancelAnimationFrame(frameId)
        frameId = 0
        isVisible = false
        light.dataset.visible = 'false'
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerout', handlePointerOut)
        pointerListenersActive = false
      }
    }

    const handlePointerMove = (event) => {
      if (!pointerCapability.matches || motionPreference.matches || event.pointerType === 'touch') {
        return
      }

      targetX = event.clientX
      targetY = event.clientY

      if (!isVisible) {
        currentX = targetX
        currentY = targetY
        light.style.setProperty('--pointer-light-x', `${currentX}px`)
        light.style.setProperty('--pointer-light-y', `${currentY}px`)
        light.dataset.visible = 'true'
        isVisible = true
      }

      if (!frameId) frameId = requestAnimationFrame(renderFrame)
    }

    const handlePointerOut = (event) => {
      if (event.relatedTarget === null) {
        light.dataset.visible = 'false'
        isVisible = false
      }
    }

    updateVisibility()
    pointerCapability.addEventListener('change', updateVisibility)
    motionPreference.addEventListener('change', updateVisibility)

    return () => {
      cancelAnimationFrame(frameId)
      pointerCapability.removeEventListener('change', updateVisibility)
      motionPreference.removeEventListener('change', updateVisibility)
      if (pointerListenersActive) {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerout', handlePointerOut)
      }
    }
  }, [])

  return <div ref={lightRef} className="global-pointer-light" aria-hidden="true" />
}
