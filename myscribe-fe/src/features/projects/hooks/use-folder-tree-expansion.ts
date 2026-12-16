import { useCallback, useState } from 'react'

import type { Folder } from '../types/folder'

interface FolderTreeExpansionState {
  projectId: string
  lastExpandedPathKey: string | null
  collapsedIds: ReadonlySet<string>
}

const removeFolderIds = (
  collapsedIds: ReadonlySet<string>,
  folderIds: readonly string[],
): ReadonlySet<string> => {
  let next: Set<string> | null = null
  for (const id of folderIds) {
    if (collapsedIds.has(id)) {
      next ??= new Set(collapsedIds)
      next.delete(id)
    }
  }
  return next ?? collapsedIds
}

export function useFolderTreeExpansion(
  projectId: string,
  activeAncestors: readonly Folder[],
) {
  const activePathKey =
    activeAncestors.length > 0
      ? activeAncestors.map((folder) => folder.id).join('/')
      : null

  const [state, setState] = useState<FolderTreeExpansionState>(() => ({
    projectId,
    lastExpandedPathKey: activePathKey,
    collapsedIds: new Set<string>(),
  }))

  if (state.projectId !== projectId) {
    setState({
      projectId,
      lastExpandedPathKey: activePathKey,
      collapsedIds: new Set<string>(),
    })
  } else if (state.lastExpandedPathKey !== activePathKey) {
    const strictAncestorIds = activeAncestors
      .slice(0, -1)
      .map((folder) => folder.id)
    setState({
      projectId,
      lastExpandedPathKey: activePathKey,
      collapsedIds:
        strictAncestorIds.length > 0
          ? removeFolderIds(state.collapsedIds, strictAncestorIds)
          : state.collapsedIds,
    })
  }

  const toggleFolder = useCallback((folderId: string) => {
    setState((prev) => {
      const next = new Set(prev.collapsedIds)
      if (next.has(folderId)) {
        next.delete(folderId)
      } else {
        next.add(folderId)
      }
      return { ...prev, collapsedIds: next }
    })
  }, [])

  const expandFolders = useCallback((folderIds: readonly string[]) => {
    if (folderIds.length === 0) {
      return
    }
    setState((prev) => {
      const next = removeFolderIds(prev.collapsedIds, folderIds)
      return next === prev.collapsedIds ? prev : { ...prev, collapsedIds: next }
    })
  }, [])

  return {
    collapsedFolderIds: state.collapsedIds,
    toggleFolder,
    expandFolders,
  }
}
