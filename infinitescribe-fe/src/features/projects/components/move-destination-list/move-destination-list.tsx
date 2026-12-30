import { StackSimpleIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import type { FolderTreeNode } from '../../types/folder'
import { DestinationBranch } from './destination-branch'
import { DestinationOption } from './destination-option'

interface MoveDestinationListProps {
  folderTree: FolderTreeNode[]
  selectedParentId: string | null | undefined
  getDisabledReason: (
    candidateParentId: string | null,
    candidateDepth: number,
  ) => string | null
  onSelect: (parentId: string | null) => void
}

export function MoveDestinationList({
  folderTree,
  selectedParentId,
  getDisabledReason,
  onSelect,
}: MoveDestinationListProps) {
  const { t } = useTranslation()
  const rootDisabledReason = getDisabledReason(null, 0)

  return (
    <div
      role="radiogroup"
      aria-label={t('folders.dialogs.destinationAriaLabel')}
      className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-background p-2"
    >
      <DestinationOption
        label={t('folders.projectRoot')}
        icon={StackSimpleIcon}
        isSelected={selectedParentId === null}
        disabledReason={rootDisabledReason}
        onSelect={() => {
          onSelect(null)
        }}
      />
      {folderTree.length > 0 ? (
        <div className="border-t border-border/70 pt-1">
          <DestinationBranch
            nodes={folderTree}
            selectedParentId={selectedParentId}
            getDisabledReason={getDisabledReason}
            onSelect={onSelect}
          />
        </div>
      ) : null}
    </div>
  )
}
