import type { DriveStep } from 'driver.js'
import { useCallback, useState } from 'react'

import { readTourState, type TourMilestone } from './tour-storage'
import { useAppTour } from './use-app-tour'

const EMPTY_STEPS: DriveStep[] = []

const PROJECT_CREATE_FOLDER_STEPS: DriveStep[] = [
  {
    element: '[data-tour="project-new-folder"]',
    popover: {
      title: 'Create a Folder',
      description: 'Create Folders to organize your Files inside this Project.',
      side: 'bottom',
      align: 'end',
    },
  },
]

const PROJECT_NESTED_FOLDERS_STEPS: DriveStep[] = [
  {
    element: '[data-tour="project-folder-card"]',
    popover: {
      title: 'Nested Folders',
      description:
        'Open a Folder or use its menu to create nested Folders up to 3 levels deep.',
      side: 'bottom',
      align: 'start',
    },
  },
]

const PROJECT_DRAG_AND_DROP_POPOVER = {
  title: 'Drag and drop to organize',
  description:
    'Drag and drop Folders and Files onto Folders, the sidebar Folder tree, or the breadcrumb to move them.',
  side: 'bottom',
  align: 'start',
} as const

const PROJECT_DRAG_AND_DROP_FOLDER_STEPS: DriveStep[] = [
  {
    element: '[data-tour="project-folder-card"]',
    popover: PROJECT_DRAG_AND_DROP_POPOVER,
  },
]

const PROJECT_DRAG_AND_DROP_FILE_STEPS: DriveStep[] = [
  {
    element: '[data-tour="project-file-row"]',
    popover: PROJECT_DRAG_AND_DROP_POPOVER,
  },
]

interface ActiveTourStage {
  milestone: TourMilestone
  steps: DriveStep[]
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
          steps: PROJECT_CREATE_FOLDER_STEPS,
        }
      : null
  }

  if (!seen.projectNestedFolders) {
    return options.hasVisibleFolderCard
      ? {
          milestone: 'projectNestedFolders',
          steps: PROJECT_NESTED_FOLDERS_STEPS,
        }
      : null
  }

  if (!seen.projectDragAndDrop && isDragAndDropActionable(options)) {
    if (options.hasVisibleFolderCard) {
      return {
        milestone: 'projectDragAndDrop',
        steps: PROJECT_DRAG_AND_DROP_FOLDER_STEPS,
      }
    }
    if (options.visibleFileCount > 0) {
      return {
        milestone: 'projectDragAndDrop',
        steps: PROJECT_DRAG_AND_DROP_FILE_STEPS,
      }
    }
  }

  return null
}

export function useProjectDetailTour(
  options: UseProjectDetailTourOptions,
): void {
  const [, setStageRevision] = useState(0)

  const handleSeen = useCallback(() => {
    setStageRevision((revision) => revision + 1)
  }, [])

  const activeStage = selectActiveStage(options)

  useAppTour({
    milestone: activeStage?.milestone ?? 'projectCreateFolder',
    steps: activeStage?.steps ?? EMPTY_STEPS,
    enabled: activeStage !== null,
    onSeen: handleSeen,
  })
}
