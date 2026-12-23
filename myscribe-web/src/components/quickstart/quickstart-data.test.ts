import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { QUICKSTART_BADGES, QUICKSTART_STEPS } from './quickstart-data.ts'

describe('quickstart-data', () => {
  it('defines three sequential local setup steps with real commands', () => {
    assert.equal(QUICKSTART_STEPS.length, 3)

    const allCommands = QUICKSTART_STEPS.map((step) => step.command).join('\n')
    assert.match(allCommands, /docker compose up -d/)
    assert.match(allCommands, /alembic upgrade head/)
    assert.match(allCommands, /faster-whisper/)
    assert.match(allCommands, /pnpm dev/)

    for (const [index, step] of QUICKSTART_STEPS.entries()) {
      assert.equal(step.stepNumber, `0${index + 1}`)
      assert.ok(step.title.length > 0)
      assert.ok(step.command.trim().length > 0)
    }
  })

  it('includes 100-language and MIT license badges', () => {
    const codes = QUICKSTART_BADGES.map((badge) => badge.code)
    assert.ok(codes.includes('100'))
    assert.ok(codes.includes('MIT'))
    assert.ok(!codes.includes('en'))
    assert.ok(!codes.includes('id'))
  })
})
