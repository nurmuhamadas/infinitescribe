import { FolderSimpleIcon } from '@phosphor-icons/react'

import type { FolderTreeNode } from '../../types/folder'
import { DestinationOption } from './destination-option'

interface DestinationBranchProps {
  nodes: FolderTreeNode[]
  selectedParentId: string | null | undefined
  getDisabledReason: (
    candidateParentId: string | null,
    candidateDepth: number,
  ) => string | null
  onSelect: (parentId: string) => void
}

export function DestinationBranch({
  nodes,
  selectedParentId,
  getDisabledReason,
  onSelect,
}: DestinationBranchProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => {
        const disabledReason = getDisabledReason(node.folder.id, node.depth)
        return (
          <li key={node.folder.id} className="flex flex-col gap-0.5">
            <DestinationOption
              label={node.folder.name}
              icon={FolderSimpleIcon}
              isSelected={selectedParentId === node.folder.id}
              disabledReason={disabledReason}
              onSelect={() => {
                onSelect(node.folder.id)
              }}
            />
            {node.children.length > 0 ? (
              <div className="ml-3 border-l border-border/80 pl-2">
                <DestinationBranch
                  nodes={node.children}
                  selectedParentId={selectedParentId}
                  getDisabledReason={getDisabledReason}
                  onSelect={onSelect}
                />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
