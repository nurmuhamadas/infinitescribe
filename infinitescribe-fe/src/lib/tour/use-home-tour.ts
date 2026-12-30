import type { DriveStep } from 'driver.js'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { useAppTour } from './use-app-tour'

export function useHomeTour(): void {
  const { t } = useTranslation()
  const navigate = useNavigate()

  const steps = useMemo<DriveStep[]>(
    () => [
      {
        element: '[data-tour="nav-projects"]',
        popover: {
          title: t('tour.home.projects.title'),
          description: t('tour.home.projects.description'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="nav-docs"]',
        popover: {
          title: t('tour.home.docs.title'),
          description: t('tour.home.docs.description'),
          side: 'bottom',
          align: 'center',
        },
      },
      {
        element: '[data-tour="nav-theme"]',
        popover: {
          title: t('tour.home.theme.title'),
          description: t('tour.home.theme.description'),
          side: 'bottom',
          align: 'end',
        },
      },
      {
        element: '[data-tour="nav-settings"]',
        popover: {
          title: t('tour.home.settings.title'),
          description: t('tour.home.settings.description'),
          side: 'bottom',
          align: 'end',
          doneBtnText: t('tour.home.settings.doneBtnText'),
        },
      },
    ],
    [t],
  )

  const handleDone = useCallback(() => {
    void navigate('/settings')
  }, [navigate])

  useAppTour({
    milestone: 'home',
    steps,
    onDone: handleDone,
  })
}
