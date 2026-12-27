import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  isTourMilestoneSeen,
  markTourMilestoneSeen,
  readTourState,
  TOUR_MILESTONES,
  TOUR_STORAGE_KEY,
} from './tour-storage'

describe('tour-storage', () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('treats all five milestones as unseen when storage is empty', () => {
    expect(TOUR_MILESTONES).toEqual([
      'home',
      'settings',
      'projectCreateFolder',
      'projectNestedFolders',
      'projectDragAndDrop',
    ])

    for (const milestone of TOUR_MILESTONES) {
      expect(isTourMilestoneSeen(milestone)).toBe(false)
    }
    expect(readTourState()).toEqual({})
  })

  it('marks milestones independently without affecting other flags', () => {
    markTourMilestoneSeen('home')

    expect(isTourMilestoneSeen('home')).toBe(true)
    expect(isTourMilestoneSeen('settings')).toBe(false)
    expect(isTourMilestoneSeen('projectCreateFolder')).toBe(false)
    expect(isTourMilestoneSeen('projectNestedFolders')).toBe(false)
    expect(isTourMilestoneSeen('projectDragAndDrop')).toBe(false)

    markTourMilestoneSeen('projectCreateFolder')

    expect(isTourMilestoneSeen('home')).toBe(true)
    expect(isTourMilestoneSeen('projectCreateFolder')).toBe(true)
    expect(isTourMilestoneSeen('settings')).toBe(false)
  })

  it('recovers defensively from malformed or non-object storage values', () => {
    window.localStorage.setItem(TOUR_STORAGE_KEY, '{not-json')
    expect(isTourMilestoneSeen('home')).toBe(false)
    expect(readTourState()).toEqual({})

    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(['home']))
    expect(isTourMilestoneSeen('home')).toBe(false)

    window.localStorage.setItem(
      TOUR_STORAGE_KEY,
      JSON.stringify({ home: 'yes', settings: true, unknown: true }),
    )
    expect(isTourMilestoneSeen('home')).toBe(false)
    expect(isTourMilestoneSeen('settings')).toBe(true)
    expect(readTourState()).toEqual({ settings: true })

    markTourMilestoneSeen('home')
    expect(readTourState()).toEqual({ home: true, settings: true })
  })

  it('ignores localStorage access errors without throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    expect(() => readTourState()).not.toThrow()
    expect(isTourMilestoneSeen('home')).toBe(false)
    expect(() => {
      markTourMilestoneSeen('home')
    }).not.toThrow()
  })
})
