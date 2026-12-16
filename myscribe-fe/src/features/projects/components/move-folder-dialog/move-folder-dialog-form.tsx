import { useMemo, useState } from 'react'
import { StackSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { useUpdateFolder } from '../../hooks/use-update-folder'
import { MAX_FOLDER_DEPTH, type Folder } from '../../types/folder'
import { getFolderMutationErrorMessage } from '../../utils/error-message'
import { collectDescendantIds, getSubtreeHeight } from '../../utils/folder-tree'
import { DestinationBranch } from './destination-branch'
import { DestinationOption } from './destination-option'

interface MoveFolderDialogFormProps {
  projectId: string
  folder: Folder
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFolder: Folder) => void) | undefined
}

export function MoveFolderDialogForm({
  projectId,
  folder,
  onOpenChange,
  onMoved,
}: MoveFolderDialogFormProps) {
  const [selectedParentId, setSelectedParentId] = useState<
    string | null | undefined
  >(undefined)

  const { folderTree, nodeById } = useProjectFolderTree(projectId)
  const updateMutation = useUpdateFolder(projectId)
  const { isPending, isError, error } = updateMutation

  const { subtreeHeight, descendantIds } = useMemo(() => {
    const node = nodeById.get(folder.id)
    if (node === undefined) {
      return { subtreeHeight: 1, descendantIds: new Set<string>() }
    }
    return {
      subtreeHeight: getSubtreeHeight(node),
      descendantIds: collectDescendantIds(node),
    }
  }, [folder.id, nodeById])

  const getDisabledReason = (
    candidateParentId: string | null,
    candidateDepth: number,
  ): string | null => {
    if (candidateParentId === folder.id) {
      return 'Current folder'
    }
    if (candidateParentId !== null && descendantIds.has(candidateParentId)) {
      return 'Inside this folder'
    }
    if (candidateParentId === folder.parent_id) {
      return 'Current location'
    }
    if (candidateDepth + subtreeHeight > MAX_FOLDER_DEPTH) {
      return `Exceeds ${String(MAX_FOLDER_DEPTH)}-level limit`
    }
    return null
  }

  const handleClose = () => {
    if (isPending) {
      return
    }
    onOpenChange(false)
  }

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
    <DialogContent showCloseButton={!isPending}>
      <DialogHeader>
        <DialogTitle>Move folder</DialogTitle>
        <DialogDescription>
          {`Choose a destination for “${folder.name}”.`}
        </DialogDescription>
      </DialogHeader>

      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          handleSubmit()
        }}
      >
        {isError ? (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertTitle>Could not move folder</AlertTitle>
            <AlertDescription>
              {getFolderMutationErrorMessage(
                error,
                'Could not move this folder. Please try again.',
              )}
            </AlertDescription>
          </Alert>
        ) : null}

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

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={handleClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isPending || selectedParentId === undefined}
          >
            {isPending ? 'Moving…' : 'Move'}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
