import { getActiveLocale, i18n, INTL_LOCALE_MAP } from '@/lib/i18n'

import {
  MAX_FOLDER_DEPTH,
  type Folder,
  type FolderTreeNode,
} from '../types/folder'

export const formatFolderCount = (count: number): string => {
  const formattedCount = new Intl.NumberFormat(
    INTL_LOCALE_MAP[getActiveLocale()],
  ).format(count)
  return i18n.t('folders.folderCount', { count, formattedCount })
}

export const getFolderPath = (
  projectId: string,
  folderId?: string | null,
): string =>
  folderId !== undefined && folderId !== null
    ? `/projects/${projectId}/folders/${folderId}`
    : `/projects/${projectId}`

/**
 * Assemble a flat list of Folders (ordered newest-first by the API) into a
 * nested tree preserving newest-first sibling order at every level.
 */
export function buildFolderTree(folders: Folder[]): {
  roots: FolderTreeNode[]
  nodeById: Map<string, FolderTreeNode>
} {
  const folderById = new Map<string, Folder>()
  for (const folder of folders) {
    folderById.set(folder.id, folder)
  }

  const childrenByParentId = new Map<string | null, Folder[]>()
  for (const folder of folders) {
    // Treat folders whose parent is absent from the list as root-level to avoid dropping data.
    const parentKey =
      folder.parent_id !== null && folderById.has(folder.parent_id)
        ? folder.parent_id
        : null
    const siblings = childrenByParentId.get(parentKey)
    if (siblings !== undefined) {
      siblings.push(folder)
    } else {
      childrenByParentId.set(parentKey, [folder])
    }
  }

  const nodeById = new Map<string, FolderTreeNode>()

  const buildBranch = (
    parentId: string | null,
    depth: number,
  ): FolderTreeNode[] => {
    const siblings = childrenByParentId.get(parentId) ?? []
    return siblings.map((folder) => {
      const node: FolderTreeNode = {
        folder,
        depth,
        children: buildBranch(folder.id, depth + 1),
      }
      nodeById.set(folder.id, node)
      return node
    })
  }

  const roots = buildBranch(null, 1)
  return { roots, nodeById }
}

/**
 * Return the ordered chain from top-level ancestor down to the target Folder.
 */
export function getFolderAncestors(
  folderId: string,
  nodeById: Map<string, FolderTreeNode>,
): Folder[] {
  const chain: Folder[] = []
  const visited = new Set<string>()
  let current = nodeById.get(folderId)?.folder

  while (current !== undefined && !visited.has(current.id)) {
    visited.add(current.id)
    chain.push(current)
    current =
      current.parent_id !== null
        ? nodeById.get(current.parent_id)?.folder
        : undefined
  }

  return chain.reverse()
}

/**
 * Return the 1-based height of a Folder subtree (1 for a leaf Folder).
 */
export function getSubtreeHeight(node: FolderTreeNode): number {
  if (node.children.length === 0) {
    return 1
  }
  let maxChildHeight = 0
  for (const child of node.children) {
    const childHeight = getSubtreeHeight(child)
    if (childHeight > maxChildHeight) {
      maxChildHeight = childHeight
    }
  }
  return 1 + maxChildHeight
}

/**
 * Return the set of all descendant Folder IDs under the given node.
 */
export function collectDescendantIds(node: FolderTreeNode): Set<string> {
  const ids = new Set<string>()
  const stack = [...node.children]
  while (stack.length > 0) {
    const current = stack.pop()
    if (current === undefined) {
      continue
    }
    ids.add(current.folder.id)
    for (const child of current.children) {
      stack.push(child)
    }
  }
  return ids
}

export interface FolderSearchMatch {
  node: FolderTreeNode
  relativePath: string | null
}

/**
 * Search a Folder subtree case-insensitively by name, returning matches
 * ordered newest-first with their relative ancestor path from the subtree root.
 */
export function searchFoldersInSubtree(
  subtreeRoots: FolderTreeNode[],
  query: string,
): FolderSearchMatch[] {
  const normalizedQuery = query.trim().toLowerCase()
  if (normalizedQuery === '') {
    return []
  }

  const matches: FolderSearchMatch[] = []

  const visit = (nodes: FolderTreeNode[], ancestorNames: string[]) => {
    for (const node of nodes) {
      if (node.folder.name.toLowerCase().includes(normalizedQuery)) {
        matches.push({
          node,
          relativePath:
            ancestorNames.length > 0 ? ancestorNames.join(' / ') : null,
        })
      }

      if (node.children.length > 0) {
        visit(node.children, [...ancestorNames, node.folder.name])
      }
    }
  }

  visit(subtreeRoots, [])

  return matches.sort(
    (a, b) =>
      Date.parse(b.node.folder.created_at) -
      Date.parse(a.node.folder.created_at),
  )
}

/**
 * Format the relative Folder path from `activeFolderId` (or Project root when
 * `null`) to `targetFolderId`, returning `null` when the target is at the
 * active location or cannot be resolved.
 */
export function getRelativeFolderPath(
  targetFolderId: string | null,
  activeFolderId: string | null,
  nodeById: Map<string, FolderTreeNode>,
): string | null {
  if (targetFolderId === null || targetFolderId === activeFolderId) {
    return null
  }
  const folderAncestors = getFolderAncestors(targetFolderId, nodeById)
  if (folderAncestors.length === 0) {
    return null
  }
  if (activeFolderId === null) {
    return folderAncestors.map((folder) => folder.name).join(' / ')
  }
  const activeIndex = folderAncestors.findIndex(
    (folder) => folder.id === activeFolderId,
  )
  const relative =
    activeIndex >= 0 ? folderAncestors.slice(activeIndex + 1) : folderAncestors
  return relative.length > 0
    ? relative.map((folder) => folder.name).join(' / ')
    : null
}

/**
 * Build a validator returning a human-readable reason if moving `sourceFolder`
 * to `(candidateParentId, candidateDepth)` is disallowed, or `null` if valid.
 */
export function createFolderMoveValidator(
  sourceFolder: Folder,
  sourceNode: FolderTreeNode | undefined,
): (candidateParentId: string | null, candidateDepth: number) => string | null {
  const subtreeHeight =
    sourceNode !== undefined ? getSubtreeHeight(sourceNode) : 1
  const descendantIds =
    sourceNode !== undefined
      ? collectDescendantIds(sourceNode)
      : new Set<string>()

  return (candidateParentId, candidateDepth) => {
    if (candidateParentId === sourceFolder.id) {
      return i18n.t('folders.moveReasons.currentFolder')
    }
    if (candidateParentId !== null && descendantIds.has(candidateParentId)) {
      return i18n.t('folders.moveReasons.insideThisFolder')
    }
    if (candidateParentId === sourceFolder.parent_id) {
      return i18n.t('folders.moveReasons.currentLocation')
    }
    if (candidateDepth + subtreeHeight > MAX_FOLDER_DEPTH) {
      return i18n.t('folders.moveReasons.exceedsMaxDepth', {
        max: MAX_FOLDER_DEPTH,
      })
    }
    return null
  }
}
