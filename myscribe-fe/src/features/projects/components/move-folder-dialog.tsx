import { useMemo, useState } from 'react'
import {
  CheckIcon,
  FolderSimpleIcon,
  StackSimpleIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import { useUpdateFolder } from '../hooks/use-update-folder'
import {
  MAX_FOLDER_DEPTH,
  type Folder,
  type FolderTreeNode,
} from '../types/folder'
import { getFolderMutationErrorMessage } from '../utils/error-message'
import { collectDescendantIds, getSubtreeHeight } from '../utils/folder-tree'

export interface MoveFolderDialogProps {
  projectId: string
  folder: Folder | null
  folderTree: FolderTreeNode[]
  nodeById: Map<string, FolderTreeNode>
  open: boolean
  onOpenChange: (open: boolean) => void
  onMoved?: ((movedFolder: Folder) => void) | undefined
}

interface DestinationOptionProps {
  label: string
  icon: typeof FolderSimpleIcon
  isSelected: boolean
  disabledReason: string | null
  onSelect: () => void
}

function DestinationOption({
  label,
  icon: Icon,
  isSelected,
  disabledReason,
  onSelect,
}: DestinationOptionProps) {
  const isDisabled = disabledReason !== null

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      disabled={isDisabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        isDisabled
          ? 'cursor-not-allowed border-transparent text-muted-foreground/60'
          : isSelected
            ? 'border-primary/40 bg-primary/[0.08] font-medium text-primary'
            : 'border-transparent text-foreground hover:bg-accent/70',
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          weight={isSelected ? 'duotone' : 'regular'}
          className="size-4 shrink-0"
          aria-hidden="true"
        />
        <span className="truncate">{label}</span>
      </span>
      {disabledReason !== null ? (
        <span className="shrink-0 text-[11px] text-muted-foreground/80">
          {disabledReason}
        </span>
      ) : isSelected ? (
        <CheckIcon
          className="size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
      ) : null}
    </button>
  )
}

interface DestinationBranchProps {
  nodes: FolderTreeNode[]
  selectedParentId: string | null | undefined
  getDisabledReason: (
    candidateParentId: string | null,
    candidateDepth: number,
  ) => string | null
  onSelect: (parentId: string) => void
}

function DestinationBranch({
  nodes,
  selectedParentId,
  getDisabledReason,
  onSelect,
}: DestinationBranchProps) {
  return (
    <ul className="flex flex-col gap-0.5">
      {nodes.map((node) => {
        const disabledReason = getDisabledReason(node.folder.id, node.depth)
        return (
          <li key={node.folder.id} className="flex flex-col gap-0.5">
            <DestinationOption
              label={node.folder.name}
              icon={FolderSimpleIcon}
              isSelected={selectedParentId === node.folder.id}
              disabledReason={disabledReason}
              onSelect={() => {
                onSelect(node.folder.id)
              }}
            />
            {node.children.length > 0 ? (
              <div className="ml-3 border-l border-border/80 pl-2">
                <DestinationBranch
                  nodes={node.children}
                  selectedParentId={selectedParentId}
                  getDisabledReason={getDisabledReason}
                  onSelect={onSelect}
                />
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

function MoveFolderDialogForm({
  projectId,
  folder,
  folderTree,
  nodeById,
  onOpenChange,
  onMoved,
}: Omit<MoveFolderDialogProps, 'open' | 'folder'> & { folder: Folder }) {
  const [selectedParentId, setSelectedParentId] = useState<
    string | null | undefined
  >(undefined)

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

export function MoveFolderDialog({
  projectId,
  folder,
  folderTree,
  nodeById,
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
          folderTree={folderTree}
          nodeById={nodeById}
          onOpenChange={onOpenChange}
          onMoved={onMoved}
        />
      ) : null}
    </Dialog>
  )
}
