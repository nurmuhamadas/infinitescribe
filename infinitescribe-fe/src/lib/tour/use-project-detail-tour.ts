import type { DriveStep } from 'driver.js'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { readTourState, type TourMilestone } from './tour-storage'
import { useAppTour } from './use-app-tour'

const EMPTY_STEPS: DriveStep[] = []

interface ActiveTourStage {
  milestone: TourMilestone
  target: 'newFolder' | 'nestedFolders' | 'dragFolder' | 'dragFile'
}

export interface UseProjectDetailTourOptions {
  isReady: boolean
  canCreateFolder: boolean
  hasVisibleFolderCard: boolean
  hasNestedFolder: boolean
  totalFolderCount: number
  projectFileCount: number
  visibleFileCount: number
}

function isDragAndDropActionable(
  options: UseProjectDetailTourOptions,
): boolean {
  const hasFileInProject =
    options.projectFileCount > 0 || options.visibleFileCount > 0
  return (
    options.hasNestedFolder ||
    (options.totalFolderCount >= 1 && hasFileInProject) ||
    options.totalFolderCount >= 2
  )
}

function selectActiveStage(
  options: UseProjectDetailTourOptions,
): ActiveTourStage | null {
  if (!options.isReady) {
    return null
  }

  const seen = readTourState()

  if (!seen.projectCreateFolder) {
    return options.canCreateFolder
      ? {
          milestone: 'projectCreateFolder',
          target: 'newFolder',
        }
      : null
  }

  if (!seen.projectNestedFolders) {
    return options.hasVisibleFolderCard
      ? {
          milestone: 'projectNestedFolders',
          target: 'nestedFolders',
        }
      : null
  }

  if (!seen.projectDragAndDrop && isDragAndDropActionable(options)) {
    if (options.hasVisibleFolderCard) {
      return {
        milestone: 'projectDragAndDrop',
        target: 'dragFolder',
      }
    }
    if (options.visibleFileCount > 0) {
      return {
        milestone: 'projectDragAndDrop',
        target: 'dragFile',
      }
    }
  }

  return null
}

export function useProjectDetailTour(
  options: UseProjectDetailTourOptions,
): void {
  const { t } = useTranslation()
  const [, setStageRevision] = useState(0)

  const handleSeen = useCallback(() => {
    setStageRevision((revision) => revision + 1)
  }, [])

  const activeStage = selectActiveStage(options)
  const activeStageMilestone = activeStage?.milestone ?? 'projectCreateFolder'
  const activeStageTarget = activeStage?.target ?? null

  const steps = useMemo<DriveStep[]>(() => {
    if (activeStageTarget === null) {
      return EMPTY_STEPS
    }
    if (activeStageTarget === 'newFolder') {
      return [
        {
          element: '[data-tour="project-new-folder"]',
          popover: {
            title: t('tour.projectDetail.createFolder.title'),
            description: t('tour.projectDetail.createFolder.description'),
            side: 'bottom',
            align: 'end',
          },
        },
      ]
    }
    if (activeStageTarget === 'nestedFolders') {
      return [
        {
          element: '[data-tour="project-folder-card"]',
          popover: {
            title: t('tour.projectDetail.nestedFolders.title'),
            description: t('tour.projectDetail.nestedFolders.description'),
            side: 'bottom',
            align: 'start',
          },
        },
      ]
    }
    const dragPopover = {
      title: t('tour.projectDetail.dragAndDrop.title'),
      description: t('tour.projectDetail.dragAndDrop.description'),
      side: 'bottom' as const,
      align: 'start' as const,
    }
    return [
      {
        element:
          activeStageTarget === 'dragFolder'
            ? '[data-tour="project-folder-card"]'
            : '[data-tour="project-file-row"]',
        popover: dragPopover,
      },
    ]
  }, [activeStageTarget, t])

  useAppTour({
    milestone: activeStageMilestone,
    steps,
    enabled: activeStageTarget !== null,
    onSeen: handleSeen,
  })
}
