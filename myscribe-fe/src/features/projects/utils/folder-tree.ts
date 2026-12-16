import type { Folder, FolderTreeNode } from '../types/folder'

/**
 * Assemble a flat list of Folders (ordered newest-first by the API) into a
 * nested tree preserving newest-first sibling order at every level.
 */
export function buildFolderTree(folders: Folder[]): {
  roots: FolderTreeNode[]
  depthById: Map<string, number>
  folderById: Map<string, Folder>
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

  const depthById = new Map<string, number>()
  const nodeById = new Map<string, FolderTreeNode>()

  const buildBranch = (
    parentId: string | null,
    depth: number,
  ): FolderTreeNode[] => {
    const siblings = childrenByParentId.get(parentId) ?? []
    return siblings.map((folder) => {
      depthById.set(folder.id, depth)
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
  return { roots, depthById, folderById, nodeById }
}

/**
 * Return the ordered chain from top-level ancestor down to the target Folder.
 */
export function getFolderAncestors(
  folderId: string,
  folderById: Map<string, Folder>,
): Folder[] {
  const chain: Folder[] = []
  const visited = new Set<string>()
  let current = folderById.get(folderId)

  while (current !== undefined && !visited.has(current.id)) {
    visited.add(current.id)
    chain.push(current)
    current =
      current.parent_id !== null ? folderById.get(current.parent_id) : undefined
  }

  return chain.reverse()
}
