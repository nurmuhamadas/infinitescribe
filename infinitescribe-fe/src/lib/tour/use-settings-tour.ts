import type { DriveStep } from 'driver.js'

import { useAppTour } from './use-app-tour'

const SETTINGS_TOUR_STEPS: DriveStep[] = [
  {
    element: '[data-tour="settings-appearance"]',
    popover: {
      title: 'Appearance',
      description: 'Switch between Light and Dark themes for this device.',
      side: 'bottom',
      align: 'start',
    },
  },
  {
    element: '[data-tour="settings-defaults"]',
    popover: {
      title: 'Transcription Defaults',
      description:
        'Set the default Transcription Model and language pre-selected when uploading a File.',
      side: 'bottom',
      align: 'start',
    },
  },
  {
    element: '[data-tour="settings-models"]',
    popover: {
      title: 'Transcription Models',
      description:
        'Required first step: download at least one local Transcription Model here before transcribing a File.',
      side: 'bottom',
      align: 'start',
    },
  },
  {
    element: '[data-tour="settings-system"]',
    popover: {
      title: 'System Requirements & Runtime',
      description:
        'Check your active Processing Unit (CPU or CUDA GPU), storage paths, and backend connection status.',
      side: 'top',
      align: 'start',
    },
  },
]

export function useSettingsTour(): void {
  useAppTour({
    milestone: 'settings',
    steps: SETTINGS_TOUR_STEPS,
  })
}
