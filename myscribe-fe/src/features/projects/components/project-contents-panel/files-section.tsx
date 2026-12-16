import { WaveformIcon } from '@phosphor-icons/react'

import { AppState } from '@/components/common/app-state'

import type { Folder } from '../../types/folder'

interface FilesSectionProps {
  activeFolder: Folder | null
  searchQuery?: string | undefined
}

export function FilesSection({
  activeFolder,
  searchQuery = '',
}: FilesSectionProps) {
  if (searchQuery.trim() !== '') {
    return null
  }
  return (
    <section
      aria-labelledby="contents-files-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="contents-files-heading"
          className="font-heading text-sm font-semibold tracking-tight text-foreground"
        >
          Files{' '}
          <span className="font-normal text-muted-foreground tabular-nums">
            (0)
          </span>
        </h2>
      </div>
      <AppState
        icon={<WaveformIcon weight="duotone" />}
        title={
          activeFolder !== null
            ? `No files in ${activeFolder.name}`
            : 'No files yet'
        }
        description={
          activeFolder !== null
            ? 'Audio and video files added to this folder will appear here for transcription.'
            : 'Audio and video files added to this project will appear here for transcription.'
        }
        className="border-dashed bg-muted/25 py-12"
      />
    </section>
  )
}
