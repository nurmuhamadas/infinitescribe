import { FolderSimpleIcon, PlusIcon } from '@phosphor-icons/react'

import { AppState } from '@/components/app-state'
import { Button } from '@/components/ui/button'

import type { Folder } from '../../types/folder'
import type { FolderSearchMatch } from '../../utils/folder-tree'
import { FolderCard } from './folder-card'

interface FoldersSectionProps {
  projectId: string
  activeFolder: Folder | null
  folders: FolderSearchMatch[]
  onCreateFolder: () => void
  onCreateInFolder: (folder: Folder) => void
  onRenameFolder: (folder: Folder) => void
  onMoveFolder: (folder: Folder) => void
  onDeleteFolder: (folder: Folder) => void
}

export function FoldersSection({
  projectId,
  activeFolder,
  folders,
  onCreateFolder,
  onCreateInFolder,
  onRenameFolder,
  onMoveFolder,
  onDeleteFolder,
}: FoldersSectionProps) {
  return (
    <section
      aria-labelledby="contents-folders-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="contents-folders-heading"
          className="font-heading text-sm font-semibold tracking-tight text-foreground"
        >
          Folders{' '}
          <span className="font-normal text-muted-foreground tabular-nums">
            ({folders.length})
          </span>
        </h2>
        <Button type="button" size="sm" onClick={onCreateFolder}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          New folder
        </Button>
      </div>
      {folders.length > 0 ? (
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {folders.map(({ node, relativePath }) => (
            <FolderCard
              key={node.folder.id}
              projectId={projectId}
              node={node}
              relativePath={relativePath}
              onCreateInFolder={onCreateInFolder}
              onRenameFolder={onRenameFolder}
              onMoveFolder={onMoveFolder}
              onDeleteFolder={onDeleteFolder}
            />
          ))}
        </ul>
      ) : (
        <AppState
          icon={<FolderSimpleIcon weight="duotone" />}
          title={
            activeFolder !== null
              ? `No folders in ${activeFolder.name}`
              : 'No folders yet'
          }
          description={
            activeFolder !== null
              ? 'Create a folder to organize recordings inside this folder.'
              : 'Create a folder to organize recordings in this project.'
          }
          className="border-dashed bg-muted/25 py-10"
        />
      )}
    </section>
  )
}
