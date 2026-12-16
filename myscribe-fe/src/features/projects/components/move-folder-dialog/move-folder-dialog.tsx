import { Dialog } from '@/components/ui/dialog'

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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && folder !== null ? (
        <MoveFolderDialogForm
          key={folder.id}
          projectId={projectId}
          folder={folder}
          onOpenChange={onOpenChange}
          onMoved={onMoved}
        />
      ) : null}
    </Dialog>
  )
}
