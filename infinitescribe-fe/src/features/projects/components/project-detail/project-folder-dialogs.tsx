import { useFolderActions } from '../../context/folder-actions-context'
import { useProjectFolderTree } from '../../hooks/use-project-folder-tree'
import { getFolderAncestors } from '../../utils/folder-tree'
import { CreateFolderDialog } from '../create-folder-dialog'
import { DeleteFolderDialog } from '../delete-folder-dialog'
import { MoveFileDialog } from '../move-file-dialog'
import { MoveFolderDialog } from '../move-folder-dialog/move-folder-dialog'
import { RenameFolderDialog } from '../rename-folder-dialog'

interface ProjectFolderDialogsProps {
  projectId: string
  activeFolderId: string | null
  onExpandFolders: (folderIds: string[]) => void
  onNavigateToFolder: (folderId: string | null) => void
}

export function ProjectFolderDialogs({
  projectId,
  activeFolderId,
  onExpandFolders,
  onNavigateToFolder,
}: ProjectFolderDialogsProps) {
  const {
    isCreateFolderOpen,
    createFolderParent,
    renameFolderTarget,
    folderToMove,
    fileToMove,
    folderToDelete,
    setCreateFolderOpen,
    closeRenameFolder,
    closeMoveFolder,
    closeMoveFile,
    closeDeleteFolder,
  } = useFolderActions()
  const { nodeById, ancestors: activeAncestors } = useProjectFolderTree(
    projectId,
    activeFolderId,
  )

  const expandParentAncestors = (parentId: string | null) => {
    if (parentId !== null) {
      onExpandFolders(
        getFolderAncestors(parentId, nodeById).map((folder) => folder.id),
      )
    }
  }

  return (
    <>
      <CreateFolderDialog
        projectId={projectId}
        open={isCreateFolderOpen}
        onOpenChange={setCreateFolderOpen}
        parentFolder={createFolderParent}
        onCreated={(created) => {
          expandParentAncestors(created.parent_id)
          onNavigateToFolder(created.id)
        }}
      />
      <RenameFolderDialog
        projectId={projectId}
        folder={renameFolderTarget}
        open={renameFolderTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            closeRenameFolder()
          }
        }}
      />
      <MoveFolderDialog
        projectId={projectId}
        folder={folderToMove}
        open={folderToMove !== null}
        onOpenChange={(open) => {
          if (!open) {
            closeMoveFolder()
          }
        }}
        onMoved={(movedFolder) => {
          expandParentAncestors(movedFolder.parent_id)
        }}
      />
      <MoveFileDialog
        projectId={projectId}
        file={fileToMove}
        open={fileToMove !== null}
        onOpenChange={(open) => {
          if (!open) {
            closeMoveFile()
          }
        }}
        onMoved={(movedFile) => {
          expandParentAncestors(movedFile.folder_id)
        }}
      />
      <DeleteFolderDialog
        projectId={projectId}
        open={folderToDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            closeDeleteFolder()
          }
        }}
        folder={folderToDelete}
        onDeleted={(deletedFolder) => {
          const affectsActivePath = activeAncestors.some(
            (ancestor) => ancestor.id === deletedFolder.id,
          )
          if (affectsActivePath) {
            onNavigateToFolder(deletedFolder.parent_id)
          }
        }}
      />
    </>
  )
}
