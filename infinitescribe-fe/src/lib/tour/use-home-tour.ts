import type { DriveStep } from 'driver.js'
import { useCallback } from 'react'
import { useNavigate } from 'react-router'

import { useAppTour } from './use-app-tour'

const HOME_TOUR_STEPS: DriveStep[] = [
  {
    element: '[data-tour="nav-projects"]',
    popover: {
      title: 'Projects',
      description:
        'Create Projects, organize Files into Folders, and review your Transcripts.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="nav-docs"]',
    popover: {
      title: 'Docs',
      description:
        'Open the InfiniteScribe documentation anytime for setup guides and troubleshooting.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="nav-theme"]',
    popover: {
      title: 'Theme toggle',
      description: 'Switch between light and dark themes at any time.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="nav-settings"]',
    popover: {
      title: 'Settings',
      description:
        'Start here first to download a local Transcription Model before transcribing a File, and verify your runtime setup.',
      side: 'bottom',
      align: 'end',
      doneBtnText: 'Open Settings',
    },
  },
]

export function useHomeTour(): void {
  const navigate = useNavigate()

  const handleDone = useCallback(() => {
    void navigate('/settings')
  }, [navigate])

  useAppTour({
    milestone: 'home',
    steps: HOME_TOUR_STEPS,
    onDone: handleDone,
  })
}
