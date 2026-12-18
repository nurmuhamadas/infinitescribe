import { useCallback, useState } from 'react'

import { FormDialog } from '@/components/common/form-dialog'
import { useMoveFile, type ProjectFile } from '@/features/files'
import { extractApiDetail, mapApiMutationError } from '@/utils/api-error'

import { useProjectFolderTree } from '../hooks/use-project-folder-tree'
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
  const [selectedFolderId, setSelectedFolderId] = useState<
    string | null | undefined
  >(undefined)

  const { folderTree } = useProjectFolderTree(projectId)
  const moveMutation = useMoveFile(projectId)
  const { isPending, isError, error } = moveMutation

  const getDisabledReason = useCallback(
    (candidateParentId: string | null) =>
      candidateParentId === file.folder_id ? 'Current location' : null,
    [file.folder_id],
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
      title="Move file"
      description={`Choose a destination for “${file.name}”.`}
      submitLabel="Move"
      pendingLabel="Moving…"
      isPending={isPending}
      submitDisabled={selectedFolderId === undefined}
      errorTitle="Could not move file"
      errorMessage={
        isError
          ? mapApiMutationError(
              error,
              (apiError) =>
                extractApiDetail(apiError.body) ??
                'Could not move this file. Please try again.',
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
