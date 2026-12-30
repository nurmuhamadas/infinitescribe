import type { DriveStep } from 'driver.js'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAppTour } from './use-app-tour'

export function useSettingsTour(): void {
  const { t } = useTranslation()

  const steps = useMemo<DriveStep[]>(
    () => [
      {
        element: '[data-tour="settings-appearance"]',
        popover: {
          title: t('tour.settings.appearance.title'),
          description: t('tour.settings.appearance.description'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-defaults"]',
        popover: {
          title: t('tour.settings.defaults.title'),
          description: t('tour.settings.defaults.description'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-models"]',
        popover: {
          title: t('tour.settings.models.title'),
          description: t('tour.settings.models.description'),
          side: 'bottom',
          align: 'start',
        },
      },
      {
        element: '[data-tour="settings-system"]',
        popover: {
          title: t('tour.settings.system.title'),
          description: t('tour.settings.system.description'),
          side: 'top',
          align: 'start',
        },
      },
    ],
    [t],
  )

  useAppTour({
    milestone: 'settings',
    steps,
  })
}
