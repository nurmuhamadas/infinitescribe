import { useEffect, useRef } from 'react'

import {
  createAcousticParticles,
  sampleWaveY,
  stepAcousticParticles,
  type AcousticParticle,
} from './acoustic-field'

interface AcousticCanvasProps {
  containerRef: React.RefObject<HTMLElement | null>
}

interface CobaltPalette {
  wavePrimary: string
  waveSecondary: string
  waveTertiary: string
  particleRgb: string
  particleOpacityScale: number
}

function readPalette(): CobaltPalette {
  const isDark =
    document.documentElement.dataset.theme === 'dark' ||
    document.documentElement.classList.contains('dark')

  if (isDark) {
    return {
      wavePrimary: 'rgba(116, 152, 255, 0.24)',
      waveSecondary: 'rgba(116, 152, 255, 0.14)',
      waveTertiary: 'rgba(148, 176, 255, 0.08)',
      particleRgb: '126, 160, 255',
      particleOpacityScale: 0.95,
    }
  }

  return {
    wavePrimary: 'rgba(42, 82, 198, 0.17)',
    waveSecondary: 'rgba(42, 82, 198, 0.10)',
    waveTertiary: 'rgba(62, 102, 214, 0.06)',
    particleRgb: '42, 82, 198',
    particleOpacityScale: 0.8,
  }
}

export function AcousticCanvas({ containerRef }: AcousticCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotionQuery = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    )
    let prefersReducedMotion = reducedMotionQuery.matches
    let palette = readPalette()

    let width = 0
    let height = 0
    let dpr = 1
    let particles: AcousticParticle[] = []

    const pointerTarget = { x: 0, y: 0 }
    const pointerCurrent = { x: 0, y: 0 }
    let scrollTarget = 0
    let scrollCurrent = 0
    let isVisible = true
    let rafId: number | null = null
    let lastTimestamp = 0
    let elapsedSeconds = 0

    function syncSize() {
      if (!canvas || !container || !ctx) return
      const rect = container.getBoundingClientRect()
      width = Math.max(Math.floor(rect.width), 1)
      height = Math.max(Math.floor(rect.height), 1)
      dpr = Math.min(window.devicePixelRatio || 1, 2)

      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = width < 640 ? 22 : width < 1024 ? 34 : 46
      particles = createAcousticParticles(count, width, height)
    }

    function currentInteraction() {
      return {
        pointerX: pointerCurrent.x,
        pointerY: pointerCurrent.y,
        scrollProgress: scrollCurrent,
      }
    }

    function drawWave(
      baseYRatio: number,
      amplitude: number,
      frequency: number,
      phase: number,
      strokeStyle: string,
      lineWidth: number,
    ) {
      if (!ctx) return
      const segments = 96
      const interaction = currentInteraction()
      ctx.beginPath()
      for (let i = 0; i <= segments; i += 1) {
        const xNormalized = i / segments
        const x = xNormalized * width
        const y = sampleWaveY({
          xNormalized,
          baseY: height * baseYRatio,
          amplitude,
          frequency,
          phase,
          interaction,
        })
        if (i === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      }
      ctx.strokeStyle = strokeStyle
      ctx.lineWidth = lineWidth
      ctx.stroke()
    }

    function renderFrame(timeSec: number) {
      if (!ctx) return
      ctx.clearRect(0, 0, width, height)

      // Three restrained acoustic contour lines in Cobalt Ink
      drawWave(0.54, 24, 1.75, timeSec * 0.42, palette.wavePrimary, 1.25)
      drawWave(0.58, 17, 2.3, -timeSec * 0.31 + 1.2, palette.waveSecondary, 1)
      drawWave(0.49, 12, 3.05, timeSec * 0.24 + 2.4, palette.waveTertiary, 0.85)

      for (const p of particles) {
        const alpha = (p.alpha * palette.particleOpacityScale).toFixed(3)
        ctx.fillStyle = `rgba(${palette.particleRgb}, ${alpha})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    function tick(timestamp: number) {
      if (prefersReducedMotion || !isVisible) {
        rafId = null
        return
      }

      if (lastTimestamp === 0) {
        lastTimestamp = timestamp
      }
      const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.05)
      lastTimestamp = timestamp
      elapsedSeconds += deltaSeconds

      // Smooth pointer and scroll easing
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.06
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.06
      scrollCurrent += (scrollTarget - scrollCurrent) * 0.08

      stepAcousticParticles(particles, {
        width,
        height,
        deltaSeconds,
        elapsedSeconds,
        interaction: currentInteraction(),
      })

      renderFrame(elapsedSeconds)
      rafId = window.requestAnimationFrame(tick)
    }

    function startOrDrawStatic() {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
        rafId = null
      }
      lastTimestamp = 0
      if (prefersReducedMotion) {
        pointerCurrent.x = 0
        pointerCurrent.y = 0
        scrollCurrent = 0
        renderFrame(0.6)
        return
      }
      if (isVisible) {
        rafId = window.requestAnimationFrame(tick)
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (prefersReducedMotion || !container) return
      const rect = container.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1
      pointerTarget.x = Math.max(-1, Math.min(1, nx))
      pointerTarget.y = Math.max(-1, Math.min(1, ny))
    }

    function handlePointerLeave() {
      pointerTarget.x = 0
      pointerTarget.y = 0
    }

    function handleScroll() {
      if (prefersReducedMotion || !container) return
      const rect = container.getBoundingClientRect()
      const progress = Math.max(
        0,
        Math.min(1, -rect.top / Math.max(rect.height, 1)),
      )
      scrollTarget = progress
    }

    function handleReducedMotionChange(event: MediaQueryListEvent) {
      prefersReducedMotion = event.matches
      startOrDrawStatic()
    }

    syncSize()
    handleScroll()
    startOrDrawStatic()

    const resizeObserver = new ResizeObserver(() => {
      syncSize()
      if (prefersReducedMotion) {
        renderFrame(0.6)
      }
    })
    resizeObserver.observe(container)

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        isVisible = entry?.isIntersecting ?? true
        if (isVisible && !prefersReducedMotion && rafId === null) {
          lastTimestamp = 0
          rafId = window.requestAnimationFrame(tick)
        }
      },
      { threshold: 0.01 },
    )
    intersectionObserver.observe(container)

    const themeObserver = new MutationObserver(() => {
      palette = readPalette()
      if (prefersReducedMotion) {
        renderFrame(0.6)
      }
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })

    container.addEventListener('pointermove', handlePointerMove, {
      passive: true,
    })
    container.addEventListener('pointerleave', handlePointerLeave)
    window.addEventListener('scroll', handleScroll, { passive: true })
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange)

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId)
      }
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      themeObserver.disconnect()
      container.removeEventListener('pointermove', handlePointerMove)
      container.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('scroll', handleScroll)
      reducedMotionQuery.removeEventListener(
        'change',
        handleReducedMotionChange,
      )
    }
  }, [containerRef])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-hero-canvas="acoustic"
      className="pointer-events-none absolute inset-0 size-full mask-[linear-gradient(to_bottom,black_0%,black_62%,transparent_100%)]"
    />
  )
}
