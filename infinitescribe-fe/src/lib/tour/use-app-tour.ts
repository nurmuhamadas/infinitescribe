import {
  driver,
  type Config,
  type DestroyReason,
  type DriveStep,
} from 'driver.js'
import { useEffect, useRef } from 'react'

import {
  isTourMilestoneSeen,
  markTourMilestoneSeen,
  type TourMilestone,
} from './tour-storage'

export const TOUR_POPOVER_CLASS = 'infinitescribe-tour-popover'

const USER_DISMISS_REASONS = new Set<DestroyReason>([
  'close',
  'escape',
  'overlay',
])

export interface UseAppTourOptions {
  milestone: TourMilestone
  steps: DriveStep[]
  enabled?: boolean
  config?: Omit<Config, 'steps' | 'onDestroyed'>
  onDone?: () => void
}

const areStepTargetsPresent = (steps: DriveStep[]): boolean =>
  steps.every((step) => {
    if (typeof step.element === 'string') {
      return document.querySelector(step.element) !== null
    }
    return step.element !== undefined
  })

export function useAppTour({
  milestone,
  steps,
  enabled = true,
  config,
  onDone,
}: UseAppTourOptions): void {
  const onDoneRef = useRef(onDone)

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    if (!enabled || steps.length === 0 || isTourMilestoneSeen(milestone)) {
      return
    }
    if (!areStepTargetsPresent(steps)) {
      return
    }

    const driverInstance = driver({
      animate: true,
      allowClose: true,
      overlayClickBehavior: 'close',
      showProgress: steps.length > 1,
      popoverClass: TOUR_POPOVER_CLASS,
      stagePadding: 6,
      stageRadius: 8,
      ...config,
      steps,
      onDestroyed: (_element, _step, opts) => {
        if (opts.reason === 'done') {
          markTourMilestoneSeen(milestone)
          onDoneRef.current?.()
        } else if (opts.reason && USER_DISMISS_REASONS.has(opts.reason)) {
          markTourMilestoneSeen(milestone)
        }
      },
    })

    driverInstance.drive()

    return () => {
      if (driverInstance.isActive()) {
        driverInstance.destroy()
      }
    }
  }, [config, enabled, milestone, steps])
}
