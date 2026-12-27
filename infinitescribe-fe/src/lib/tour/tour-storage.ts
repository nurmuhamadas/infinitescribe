export const TOUR_STORAGE_KEY = 'infinitescribe-tour'

export const TOUR_MILESTONES = [
  'home',
  'settings',
  'projectCreateFolder',
  'projectNestedFolders',
  'projectDragAndDrop',
] as const

export type TourMilestone = (typeof TOUR_MILESTONES)[number]

export type TourState = Partial<Record<TourMilestone, boolean>>

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function readTourState(): TourState {
  try {
    const raw = window.localStorage.getItem(TOUR_STORAGE_KEY)
    if (!raw) {
      return {}
    }
    const parsed: unknown = JSON.parse(raw)
    if (!isPlainRecord(parsed)) {
      return {}
    }

    const state: TourState = {}
    for (const milestone of TOUR_MILESTONES) {
      if (parsed[milestone] === true) {
        state[milestone] = true
      }
    }
    return state
  } catch {
    // Ignore storage access or malformed JSON errors.
    return {}
  }
}

export function isTourMilestoneSeen(milestone: TourMilestone): boolean {
  return readTourState()[milestone] === true
}

export function markTourMilestoneSeen(milestone: TourMilestone): void {
  try {
    const nextState: TourState = {
      ...readTourState(),
      [milestone]: true,
    }
    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(nextState))
  } catch {
    // Ignore storage write errors (e.g. restricted browsing contexts).
  }
}
