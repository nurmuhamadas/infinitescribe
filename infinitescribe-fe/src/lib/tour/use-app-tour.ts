import {
  driver,
  type Config,
  type DestroyReason,
  type DriveStep,
} from 'driver.js'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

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
  onSeen?: () => void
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
  onSeen,
}: UseAppTourOptions): void {
  const { t } = useTranslation()
  const onDoneRef = useRef(onDone)
  const onSeenRef = useRef(onSeen)

  useEffect(() => {
    onDoneRef.current = onDone
    onSeenRef.current = onSeen
  }, [onDone, onSeen])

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
      nextBtnText: t('tour.controls.next'),
      prevBtnText: t('tour.controls.prev'),
      doneBtnText: t('tour.controls.done'),
      progressText: t('tour.controls.progress', {
        current: '{{current}}',
        total: '{{total}}',
      }),
      popoverClass: TOUR_POPOVER_CLASS,
      stagePadding: 6,
      stageRadius: 8,
      ...config,
      steps,
      onDestroyed: (_element, _step, opts) => {
        if (opts.reason === 'done') {
          markTourMilestoneSeen(milestone)
          onDoneRef.current?.()
          onSeenRef.current?.()
        } else if (opts.reason && USER_DISMISS_REASONS.has(opts.reason)) {
          markTourMilestoneSeen(milestone)
          onSeenRef.current?.()
        }
      },
    })

    driverInstance.drive()

    return () => {
      if (driverInstance.isActive()) {
        driverInstance.destroy()
      }
    }
  }, [config, enabled, milestone, steps, t])
}
