import { useMemo, useState } from 'react'
import { StackSimpleIcon } from '@phosphor-icons/react'

import { FormDialog } from '@/components/common/form-dialog'

import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { useUpdateFolder } from '../../hooks/use-update-folder'
import type { Folder } from '../../types/folder'
import { getFolderMutationErrorMessage } from '../../utils/error-message'
import { createFolderMoveValidator } from '../../utils/folder-tree'
import { DestinationBranch } from './destination-branch'
import { DestinationOption } from './destination-option'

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

  const rootDisabledReason = getDisabledReason(null, 0)

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Move folder"
      description={`Choose a destination for “${folder.name}”.`}
      submitLabel="Move"
      pendingLabel="Moving…"
      isPending={isPending}
      submitDisabled={selectedParentId === undefined}
      errorTitle="Could not move folder"
      errorMessage={
        isError
          ? getFolderMutationErrorMessage(
              error,
              'Could not move this folder. Please try again.',
            )
          : null
      }
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
    >
      <div
        role="radiogroup"
        aria-label="Destination folder"
        className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border border-border bg-background p-2"
      >
        <DestinationOption
          label="Project root"
          icon={StackSimpleIcon}
          isSelected={selectedParentId === null}
          disabledReason={rootDisabledReason}
          onSelect={() => {
            setSelectedParentId(null)
          }}
        />
        {folderTree.length > 0 ? (
          <div className="border-t border-border/70 pt-1">
            <DestinationBranch
              nodes={folderTree}
              selectedParentId={selectedParentId}
              getDisabledReason={getDisabledReason}
              onSelect={(parentId) => {
                setSelectedParentId(parentId)
              }}
            />
          </div>
        ) : null}
      </div>
    </FormDialog>
  )
}
