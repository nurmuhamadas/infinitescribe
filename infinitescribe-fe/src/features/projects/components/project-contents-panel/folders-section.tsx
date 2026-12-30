import { FolderSimpleIcon, PlusIcon } from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'

import { AppState } from '@/components/common/app-state'
import { Button } from '@/components/ui/button'
import { getActiveLocale, INTL_LOCALE_MAP } from '@/lib/i18n'

import { useFolderActions } from '../../context/folder-actions-context'
import type { Folder } from '../../types/folder'
import type { FolderSearchMatch } from '../../utils/folder-tree'
import { FolderCard } from './folder-card'

interface FoldersSectionProps {
  projectId: string
  activeFolder: Folder | null
  folders: FolderSearchMatch[]
}

export function FoldersSection({
  projectId,
  activeFolder,
  folders,
}: FoldersSectionProps) {
  const { t } = useTranslation()
  const { createFolder } = useFolderActions()
  const formattedCount = new Intl.NumberFormat(
    INTL_LOCALE_MAP[getActiveLocale()],
  ).format(folders.length)

  return (
    <section
      aria-labelledby="contents-folders-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="contents-folders-heading"
          className="font-heading text-sm font-semibold tracking-tight text-foreground"
        >
          {t('folders.heading')}{' '}
          <span className="font-normal text-muted-foreground tabular-nums">
            ({formattedCount})
          </span>
        </h2>
        <Button
          type="button"
          size="sm"
          data-tour="project-new-folder"
          onClick={() => {
            createFolder(activeFolder)
          }}
        >
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          {t('folders.newFolder')}
        </Button>
      </div>
      {folders.length > 0 ? (
        <ul className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {folders.map(({ node, relativePath }) => (
            <FolderCard
              key={node.folder.id}
              projectId={projectId}
              node={node}
              relativePath={relativePath}
            />
          ))}
        </ul>
      ) : (
        <AppState
          icon={<FolderSimpleIcon weight="duotone" />}
          title={
            activeFolder !== null
              ? t('folders.empty.inFolderTitle', { name: activeFolder.name })
              : t('folders.empty.title')
          }
          description={
            activeFolder !== null
              ? t('folders.empty.inFolderDescription')
              : t('folders.empty.description')
          }
          className="border-dashed bg-muted/25 py-10"
        />
      )}
    </section>
  )
}
