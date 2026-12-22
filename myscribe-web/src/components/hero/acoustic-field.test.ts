import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import {
  createAcousticParticles,
  getAcousticCanvasBudget,
  sampleWaveY,
  shouldRenderAcousticFrame,
  stepAcousticParticles,
} from './acoustic-field.ts'

describe('acoustic-field helpers', () => {
  it('generates deterministic particles within viewport bounds', () => {
    const first = createAcousticParticles(24, 1200, 640)
    const second = createAcousticParticles(24, 1200, 640)

    assert.equal(first.length, 24)
    assert.deepEqual(first, second)

    for (const p of first) {
      assert.ok(p.x >= 0 && p.x <= 1200)
      assert.ok(p.y >= 0 && p.y <= 640)
      assert.ok(p.radius > 0 && p.radius <= 3)
      assert.ok(p.alpha > 0 && p.alpha <= 1)
    }
  })

  it('advances particles smoothly and wraps horizontally across bounds', () => {
    const particles = createAcousticParticles(12, 800, 500)
    const before = particles.map((p) => ({ x: p.x, y: p.y }))

    stepAcousticParticles(particles, {
      width: 800,
      height: 500,
      deltaSeconds: 0.5,
      elapsedSeconds: 1.2,
      interaction: {
        pointerX: 0.25,
        pointerY: -0.15,
        scrollProgress: 0.3,
      },
    })

    let movedCount = 0
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i]
      assert.ok(p.x >= -20 && p.x <= 820)
      assert.ok(p.y >= -20 && p.y <= 520)
      if (p.x !== before[i].x || p.y !== before[i].y) {
        movedCount += 1
      }
    }
    assert.equal(movedCount, particles.length)
  })

  it('computes bounded acoustic wave elevations that respond gently to pointer and scroll', () => {
    const neutral = sampleWaveY({
      xNormalized: 0.5,
      baseY: 300,
      amplitude: 28,
      frequency: 2,
      phase: 0,
      interaction: {
        pointerX: 0,
        pointerY: 0,
        scrollProgress: 0,
      },
    })
    const nudged = sampleWaveY({
      xNormalized: 0.5,
      baseY: 300,
      amplitude: 28,
      frequency: 2,
      phase: 0,
      interaction: {
        pointerX: 0.6,
        pointerY: 0.5,
        scrollProgress: 0.4,
      },
    })

    assert.ok(Math.abs(neutral - 300) <= 60)
    assert.ok(Math.abs(nudged - 300) <= 90)
    assert.notEqual(neutral, nudged)
  })

  it('budgets mobile viewports with fewer particles, fewer wave segments, and 24-30fps pacing', () => {
    const mobile = getAcousticCanvasBudget(390)
    const tablet = getAcousticCanvasBudget(768)
    const desktop = getAcousticCanvasBudget(1280)

    assert.ok(mobile.particleCount < tablet.particleCount)
    assert.ok(tablet.particleCount < desktop.particleCount)
    assert.ok(mobile.particleCount <= 16)
    assert.ok(mobile.waveSegments < desktop.waveSegments)
    assert.ok(mobile.targetFps >= 24 && mobile.targetFps <= 30)
    assert.ok(
      mobile.minFrameIntervalMs >= 33 && mobile.minFrameIntervalMs <= 42,
    )
    assert.ok(mobile.maxDpr <= 1.5)
    assert.equal(desktop.targetFps, 60)
    assert.equal(desktop.minFrameIntervalMs, 0)
    assert.equal(desktop.maxDpr, 2)
  })

  it('throttles frame rendering according to the minimum frame interval', () => {
    const interval = 1000 / 24
    assert.equal(shouldRenderAcousticFrame(0, 16, interval), true)
    assert.equal(shouldRenderAcousticFrame(100, 120, interval), false)
    assert.equal(shouldRenderAcousticFrame(100, 142, interval), true)
    assert.equal(shouldRenderAcousticFrame(100, 108, 0), true)
  })
})
