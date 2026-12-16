import { useId } from 'react'

import type { Folder, FolderTreeNode } from '../../types/folder'
import { FolderTreeRow } from './folder-tree-row'

interface FolderTreeBranchProps {
  nodes: FolderTreeNode[]
  activeFolderId: string | null
  collapsedFolderIds: ReadonlySet<string>
  onToggleFolder: (folderId: string) => void
  onSelectFolder: (folderId: string | null) => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onMoveFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FolderTreeBranch({
  nodes,
  activeFolderId,
  collapsedFolderIds,
  onToggleFolder,
  onSelectFolder,
  onCreateInFolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
}: FolderTreeBranchProps) {
  const branchIdPrefix = useId()

  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => {
        const isActive = activeFolderId === node.folder.id
        const hasChildren = node.children.length > 0
        const isExpanded = !collapsedFolderIds.has(node.folder.id)
        const childrenId = `${branchIdPrefix}-${node.folder.id}`
        return (
          <li key={node.folder.id} className="flex flex-col gap-0.5">
            <FolderTreeRow
              folder={node.folder}
              depth={node.depth}
              isActive={isActive}
              expansion={
                hasChildren
                  ? {
                      isExpanded,
                      controlsId: childrenId,
                      onToggle: () => {
                        onToggleFolder(node.folder.id)
                      },
                    }
                  : undefined
              }
              onSelect={() => {
                onSelectFolder(node.folder.id)
              }}
              onCreateInFolder={onCreateInFolder}
              onRenameFolder={onRenameFolder}
              onMoveFolder={onMoveFolder}
              onDeleteFolder={onDeleteFolder}
            />
            {hasChildren && isExpanded ? (
              <div
                id={childrenId}
                className="ml-3 border-l border-border/80 pl-2"
              >
                <FolderTreeBranch
                  nodes={node.children}
                  activeFolderId={activeFolderId}
                  collapsedFolderIds={collapsedFolderIds}
                  onToggleFolder={onToggleFolder}
                  onSelectFolder={onSelectFolder}
                  onCreateInFolder={onCreateInFolder}
                  onRenameFolder={onRenameFolder}
                  onMoveFolder={onMoveFolder}
                  onDeleteFolder={onDeleteFolder}
                />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
