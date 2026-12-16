import type { Folder } from '../../types/folder'
import { MoveFolderDialogForm } from './move-folder-dialog-form'

export interface MoveFolderDialogProps {
  projectId: string
  folder: Folder | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFolder: Folder) => void) | undefined
}

export function MoveFolderDialog({
  projectId,
  folder,
  open,
  onOpenChange,
  onMoved,
}: MoveFolderDialogProps) {
  if (!open || folder === null) {
    return null
  }

  return (
    <MoveFolderDialogForm
      key={folder.id}
      projectId={projectId}
      folder={folder}
      open={open}
      onOpenChange={onOpenChange}
      onMoved={onMoved}
    />
  )
}
