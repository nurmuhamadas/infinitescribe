import type { Folder, FolderTreeNode } from '../../types/folder'
import { FolderTreeRow } from './folder-tree-row'

interface FolderTreeBranchProps {
  nodes: FolderTreeNode[]
  activeFolderId: string | null
  onSelectFolder: (folderId: string | null) => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FolderTreeBranch({
  nodes,
  activeFolderId,
  onSelectFolder,
  onCreateInFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeBranchProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => {
        const isActive = activeFolderId === node.folder.id
        return (
          <li key={node.folder.id} className="flex flex-col gap-0.5">
            <FolderTreeRow
              folder={node.folder}
              depth={node.depth}
              isActive={isActive}
              onSelect={() => {
                onSelectFolder(node.folder.id)
              }}
              onCreateInFolder={onCreateInFolder}
              onRenameFolder={onRenameFolder}
              onDeleteFolder={onDeleteFolder}
            />
            {node.children.length > 0 ? (
              <div className="ml-3.5 border-l border-border/80 pl-2.5">
                <FolderTreeBranch
                  nodes={node.children}
                  activeFolderId={activeFolderId}
                  onSelectFolder={onSelectFolder}
                  onCreateInFolder={onCreateInFolder}
                  onRenameFolder={onRenameFolder}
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
