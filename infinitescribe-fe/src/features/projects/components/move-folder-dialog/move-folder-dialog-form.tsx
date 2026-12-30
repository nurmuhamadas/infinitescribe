import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/common/form-dialog'

import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { useUpdateFolder } from '../../hooks/use-update-folder'
import type { Folder } from '../../types/folder'
import { getFolderMutationErrorMessage } from '../../utils/error-message'
import { createFolderMoveValidator } from '../../utils/folder-tree'
import { MoveDestinationList } from '../move-destination-list/move-destination-list'

interface MoveFolderDialogFormProps {
  projectId: string
  folder: Folder
  open: boolean
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFolder: Folder) => void) | undefined
}

export function MoveFolderDialogForm({
  projectId,
  folder,
  open,
  onOpenChange,
  onMoved,
}: MoveFolderDialogFormProps) {
  const { t } = useTranslation()
  const [selectedParentId, setSelectedParentId] = useState<
    string | null | undefined
  >(undefined)

  const { folderTree, nodeById } = useProjectFolderTree(projectId)
  const updateMutation = useUpdateFolder(projectId)
  const { isPending, isError, error } = updateMutation

  const getDisabledReason = useMemo(
    () => createFolderMoveValidator(folder, nodeById.get(folder.id)),
    [folder, nodeById],
  )

  const handleSubmit = () => {
    if (selectedParentId === undefined) {
      return
    }

    updateMutation.mutate(
      {
        folderId: folder.id,
        parentId: selectedParentId,
      },
      {
        onSuccess: (movedFolder) => {
          onOpenChange(false)
          onMoved?.(movedFolder)
        },
      },
    )
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('folders.dialogs.moveFolderTitle')}
      description={t('folders.dialogs.moveFolderDescription', {
        name: folder.name,
      })}
      submitLabel={t('folders.dialogs.moveSubmit')}
      pendingLabel={t('folders.dialogs.moving')}
      isPending={isPending}
      submitDisabled={selectedParentId === undefined}
      errorTitle={t('folders.dialogs.moveFolderErrorTitle')}
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              t('folders.dialogs.moveFolderErrorFallback'),
            )
          : null
      }
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
    >
      <MoveDestinationList
        folderTree={folderTree}
        selectedParentId={selectedParentId}
        getDisabledReason={getDisabledReason}
        onSelect={setSelectedParentId}
      />
    </FormDialog>
  )
}
