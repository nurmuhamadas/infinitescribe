import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { FormDialog } from '@/components/common/form-dialog'
import { useMoveFile, type ProjectFile } from '@/features/files'

import { useProjectFolderTree } from '../hooks/use-project-folder-tree'
import { getFileMoveErrorMessage } from '../utils/error-message'
import { MoveDestinationList } from './move-destination-list/move-destination-list'

export interface MoveFileDialogProps {
  projectId: string
  file: ProjectFile | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFile: ProjectFile) => void) | undefined
}

interface MoveFileDialogFormProps {
  projectId: string
  file: ProjectFile
  open: boolean
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFile: ProjectFile) => void) | undefined
}

function MoveFileDialogForm({
  projectId,
  file,
  open,
  onOpenChange,
  onMoved,
}: MoveFileDialogFormProps) {
  const { t } = useTranslation()
  const [selectedFolderId, setSelectedFolderId] = useState<
    string | null | undefined
  >(undefined)

  const { folderTree } = useProjectFolderTree(projectId)
  const moveMutation = useMoveFile(projectId)
  const { isPending, isError, error } = moveMutation

  const getDisabledReason = useCallback(
    (candidateParentId: string | null) =>
      candidateParentId === file.folder_id
        ? t('folders.moveReasons.currentLocation')
        : null,
    [file.folder_id, t],
  )

  const handleSubmit = () => {
    if (selectedFolderId === undefined) {
      return
    }

    moveMutation.mutate(
      {
        fileId: file.id,
        folderId: selectedFolderId,
      },
      {
        onSuccess: (movedFile) => {
          onOpenChange(false)
          onMoved?.(movedFile)
        },
      },
    )
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('folders.dialogs.moveFileTitle')}
      description={t('folders.dialogs.moveFileDescription', {
        name: file.name,
      })}
      submitLabel={t('folders.dialogs.moveSubmit')}
      pendingLabel={t('folders.dialogs.moving')}
      isPending={isPending}
      submitDisabled={selectedFolderId === undefined}
      errorTitle={t('folders.dialogs.moveFileErrorTitle')}
      errorMessage={isError ? getFileMoveErrorMessage(error) : null}
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
    >
      <MoveDestinationList
        folderTree={folderTree}
        selectedParentId={selectedFolderId}
        getDisabledReason={getDisabledReason}
        onSelect={setSelectedFolderId}
      />
    </FormDialog>
  )
}

export function MoveFileDialog({
  projectId,
  file,
  open,
  onOpenChange,
  onMoved,
}: MoveFileDialogProps) {
  if (!open || file === null) {
    return null
  }

  return (
    <MoveFileDialogForm
      key={file.id}
      projectId={projectId}
      file={file}
      open={open}
      onOpenChange={onOpenChange}
      onMoved={onMoved}
    />
  )
}
