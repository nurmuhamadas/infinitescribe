export interface AcousticParticle {
  x: number
  y: number
  baseY: number
  radius: number
  speedX: number
  driftPhase: number
  driftAmplitude: number
  alpha: number
  depth: number
}

export interface AcousticInteraction {
  pointerX: number
  pointerY: number
  scrollProgress: number
}

export interface ParticleStepParams {
  width: number
  height: number
  deltaSeconds: number
  elapsedSeconds: number
  interaction: AcousticInteraction
}

export interface WaveSampleParams {
  xNormalized: number
  baseY: number
  amplitude: number
  frequency: number
  phase: number
  interaction: AcousticInteraction
}

export interface AcousticCanvasBudget {
  particleCount: number
  waveSegments: number
  targetFps: number
  minFrameIntervalMs: number
  maxDpr: number
}

export function getAcousticCanvasBudget(
  viewportWidth: number,
): AcousticCanvasBudget {
  if (viewportWidth < 640) {
    return {
      particleCount: 12,
      waveSegments: 48,
      targetFps: 24,
      minFrameIntervalMs: 1000 / 24,
      maxDpr: 1.5,
    }
  }
  if (viewportWidth < 1024) {
    return {
      particleCount: 24,
      waveSegments: 72,
      targetFps: 30,
      minFrameIntervalMs: 1000 / 30,
      maxDpr: 1.5,
    }
  }
  return {
    particleCount: 42,
    waveSegments: 96,
    targetFps: 60,
    minFrameIntervalMs: 0,
    maxDpr: 2,
  }
}

export function shouldRenderAcousticFrame(
  lastRenderTimestampMs: number,
  currentTimestampMs: number,
  minFrameIntervalMs: number,
): boolean {
  if (minFrameIntervalMs <= 0 || lastRenderTimestampMs <= 0) {
    return true
  }
  return currentTimestampMs - lastRenderTimestampMs >= minFrameIntervalMs
}

/** Deterministic PRNG (Mulberry32) so particle layouts stay reproducible. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createAcousticParticles(
  count: number,
  width: number,
  height: number,
  seed = 87_262,
): AcousticParticle[] {
  const rand = mulberry32(seed)
  const particles: AcousticParticle[] = []
  const safeWidth = Math.max(width, 1)
  const safeHeight = Math.max(height, 1)

  for (let i = 0; i < count; i += 1) {
    const depth = 0.35 + rand() * 0.65
    const bandCenter = safeHeight * (0.24 + rand() * 0.56)
    particles.push({
      x: rand() * safeWidth,
      y: bandCenter,
      baseY: bandCenter,
      radius: 0.9 + depth * 1.45,
      speedX: (4 + rand() * 9) * depth,
      driftPhase: rand() * Math.PI * 2,
      driftAmplitude: 5 + rand() * 14,
      alpha: 0.14 + depth * 0.24,
      depth,
    })
  }

  return particles
}

export function stepAcousticParticles(
  particles: AcousticParticle[],
  params: ParticleStepParams,
): void {
  const { width, height, deltaSeconds, elapsedSeconds, interaction } = params
  const { pointerX, pointerY, scrollProgress } = interaction
  const clampedDelta = Math.min(Math.max(deltaSeconds, 0), 0.1)
  const pad = 16

  for (const p of particles) {
    p.x += (p.speedX + pointerX * 8 * p.depth) * clampedDelta
    if (p.x > width + pad) {
      p.x = -pad
    } else if (p.x < -pad) {
      p.x = width + pad
    }

    const harmonic =
      Math.sin(elapsedSeconds * 0.75 + p.driftPhase) * p.driftAmplitude
    const pointerOffset = pointerY * 14 * p.depth
    const scrollOffset = -scrollProgress * 26 * p.depth
    const targetY = p.baseY + harmonic + pointerOffset + scrollOffset
    p.y = Math.min(Math.max(targetY, -pad), height + pad)
  }
}

export function sampleWaveY(params: WaveSampleParams): number {
  const { xNormalized, baseY, amplitude, frequency, phase, interaction } =
    params
  const { pointerX, pointerY, scrollProgress } = interaction

  const envelope = Math.sin(xNormalized * Math.PI)
  const primary = Math.sin(
    xNormalized * Math.PI * 2 * frequency + phase + pointerX * 0.75,
  )
  const overtone =
    0.35 *
    Math.sin(
      xNormalized * Math.PI * 2 * (frequency * 1.85) -
        phase * 1.3 +
        scrollProgress * 1.4,
    )
  const verticalShift = pointerY * 12 - scrollProgress * 18
  return baseY + (primary + overtone) * amplitude * envelope + verticalShift
}
