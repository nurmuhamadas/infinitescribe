import { useMemo } from 'react'

import { MAX_FOLDER_DEPTH, type Folder } from '../types/folder'
import { buildFolderTree, getFolderAncestors } from '../utils/folder-tree'
import { useFolders, type UseFoldersOptions } from './use-folders'

const EMPTY_FOLDERS: Folder[] = []

export function useProjectFolderTree(
  projectId: string,
  activeFolderId: string | null = null,
  options: UseFoldersOptions = { refetchOnMount: false, retryOnMount: false },
) {
  const {
    data: folders = EMPTY_FOLDERS,
    isError,
    isFetching,
    isPending,
    refetch,
  } = useFolders(projectId, options)

  const { roots: folderTree, nodeById } = useMemo(
    () => buildFolderTree(folders),
    [folders],
  )

  const activeFolderNode =
    activeFolderId !== null ? (nodeById.get(activeFolderId) ?? null) : null
  const activeFolder = activeFolderNode?.folder ?? null
  const activeFolderDepth = activeFolderNode?.depth ?? 0
  const canCreateFolder = activeFolderDepth < MAX_FOLDER_DEPTH
  const isFolderNotFound =
    activeFolderId !== null && !isPending && !isError && activeFolder === null

  const ancestors = useMemo(
    () =>
      activeFolder !== null
        ? getFolderAncestors(activeFolder.id, nodeById)
        : [],
    [activeFolder, nodeById],
  )

  const childFolders = activeFolderNode?.children ?? folderTree

  return {
    folderTree,
    nodeById,
    activeFolder,
    ancestors,
    childFolders,
    canCreateFolder,
    isFolderNotFound,
    isPending,
    isError,
    isFetching,
    refetch,
  }
}
