import { describe, expect, it } from 'vitest'

import type { Folder } from '../types/folder'
import {
  buildFolderTree,
  createFolderMoveValidator,
  searchFoldersInSubtree,
} from './folder-tree'

const makeFolder = (overrides: Partial<Folder> = {}): Folder => ({
  id: 'f-1',
  project_id: 'p-1',
  parent_id: null,
  name: 'Folder',
  created_at: '2026-12-15T10:00:00Z',
  updated_at: '2026-12-15T10:00:00Z',
  ...overrides,
})

describe('searchFoldersInSubtree', () => {
  it('matches folders case-insensitively across descendants, ordered newest-first, with relative paths', () => {
    const season1 = makeFolder({
      id: 'f-s1',
      name: 'Season 1',
      created_at: '2026-12-15T09:00:00Z',
    })
    const ep1 = makeFolder({
      id: 'f-ep1',
      parent_id: 'f-s1',
      name: 'Episode 1',
      created_at: '2026-12-15T10:00:00Z',
    })
    const rawS1 = makeFolder({
      id: 'f-raw-1',
      parent_id: 'f-ep1',
      name: 'Raw Audio',
      created_at: '2026-12-15T11:00:00Z',
    })
    const season2 = makeFolder({
      id: 'f-s2',
      name: 'Season 2',
      created_at: '2026-12-15T12:00:00Z',
    })
    const rawS2 = makeFolder({
      id: 'f-raw-2',
      parent_id: 'f-s2',
      name: 'Raw Recordings',
      created_at: '2026-12-15T13:00:00Z',
    })

    // API returns newest-first
    const { roots, nodeById } = buildFolderTree([
      rawS2,
      season2,
      rawS1,
      ep1,
      season1,
    ])

    // From project root, searching "raw" finds both nested matches newest-first
    const rootMatches = searchFoldersInSubtree(roots, 'RAW')
    expect(rootMatches.map((m) => m.node.folder.id)).toEqual([
      'f-raw-2',
      'f-raw-1',
    ])
    expect(rootMatches[0]?.relativePath).toBe('Season 2')
    expect(rootMatches[1]?.relativePath).toBe('Season 1 / Episode 1')

    // From Season 1, searching "raw" only finds f-raw-1 and relativePath omits Season 1
    const s1Children = nodeById.get('f-s1')?.children ?? []
    const s1Matches = searchFoldersInSubtree(s1Children, 'raw')
    expect(s1Matches.map((m) => m.node.folder.id)).toEqual(['f-raw-1'])
    expect(s1Matches[0]?.relativePath).toBe('Episode 1')

    // Direct child matches have null relativePath
    const directMatches = searchFoldersInSubtree(s1Children, 'episode')
    expect(directMatches.map((m) => m.node.folder.id)).toEqual(['f-ep1'])
    expect(directMatches[0]?.relativePath).toBeNull()
  })
})

describe('createFolderMoveValidator', () => {
  it('rejects self, descendants, current parent, and targets exceeding MAX_FOLDER_DEPTH while allowing valid targets', () => {
    const season1 = makeFolder({ id: 'f-s1', name: 'Season 1' })
    const episode1 = makeFolder({
      id: 'f-ep1',
      parent_id: 'f-s1',
      name: 'Episode 1',
    })
    const rawTakes = makeFolder({
      id: 'f-raw',
      parent_id: 'f-ep1',
      name: 'Raw Takes',
    })
    const season2 = makeFolder({ id: 'f-s2', name: 'Season 2' })
    const s2Ep1 = makeFolder({
      id: 'f-s2-ep1',
      parent_id: 'f-s2',
      name: 'S2 Episode 1',
    })

    const { nodeById } = buildFolderTree([
      season1,
      episode1,
      rawTakes,
      season2,
      s2Ep1,
    ])

    // Moving Episode 1 (subtreeHeight = 2: Episode 1 -> Raw Takes)
    const ep1Validator = createFolderMoveValidator(
      episode1,
      nodeById.get(episode1.id),
    )

    expect(ep1Validator(episode1.id, 2)).toBe('Current folder')
    expect(ep1Validator(rawTakes.id, 3)).toBe('Inside this folder')
    expect(ep1Validator(season1.id, 1)).toBe('Current location')
    // s2Ep1 is at depth 2; 2 + 2 = 4 > MAX_FOLDER_DEPTH (3)
    expect(ep1Validator(s2Ep1.id, 2)).toBe('Exceeds 3-level limit')
    // season2 is at depth 1; 1 + 2 = 3 <= 3 -> valid
    expect(ep1Validator(season2.id, 1)).toBeNull()
    // Project root is depth 0; 0 + 2 = 2 <= 3 -> valid
    expect(ep1Validator(null, 0)).toBeNull()

    // Moving root folder Season 1 (already at root) to root is rejected as Current location
    const s1Validator = createFolderMoveValidator(
      season1,
      nodeById.get(season1.id),
    )
    expect(s1Validator(null, 0)).toBe('Current location')
  })
})
