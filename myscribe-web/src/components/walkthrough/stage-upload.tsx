import {
  CheckCircleIcon,
  FileAudioIcon,
  FolderOpenIcon,
  FolderSimpleIcon,
  MicrophoneIcon,
  UploadSimpleIcon,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useState } from 'react'

import { MOCK_FILE } from './walkthrough-data'

interface StageUploadProps {
  reducedMotion: boolean
}

const MODELS = ['small', 'medium', 'large-v3-turbo'] as const

export function StageUpload({ reducedMotion }: StageUploadProps) {
  const [inputMode, setInputMode] = useState<'upload' | 'record'>('upload')
  const [selectedModel, setSelectedModel] =
    useState<(typeof MODELS)[number]>('large-v3-turbo')
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'id'>('en')

  return (
    <div className="grid gap-4 md:grid-cols-[200px_1fr]">
      {/* Project & Folder hierarchy */}
      <div className="rounded-lg border border-border bg-background/70 p-3">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="font-heading text-xs font-semibold text-foreground">
            {MOCK_FILE.projectName}
          </span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
            Depth 2/3
          </span>
        </div>

        <ul className="mt-2.5 space-y-1 text-xs" aria-label="Folder tree">
          <li className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground">
            <FolderSimpleIcon
              className="size-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Onboarding Clips</span>
          </li>
          <li>
            <div className="flex items-center gap-2 rounded-md px-2 py-1.5 font-medium text-foreground">
              <FolderOpenIcon
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate">{MOCK_FILE.folderPath[0]}</span>
            </div>
            <ul className="mt-1 ml-3.5 space-y-1 border-l border-border pl-2.5">
              <li className="flex items-center gap-2 rounded-md bg-primary/10 px-2 py-1.5 font-medium text-primary">
                <FolderOpenIcon
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">{MOCK_FILE.folderPath[1]}</span>
              </li>
              <li className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground">
                <FolderSimpleIcon
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="truncate">Raw Audio</span>
              </li>
            </ul>
          </li>
        </ul>

        <p className="mt-3 border-t border-border pt-2.5 text-[11px] leading-relaxed text-muted-foreground">
          Nested Folders up to 3 levels deep keep recordings tidy.
        </p>
      </div>

      {/* Upload or record File panel */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3.5">
        <div
          className="inline-grid grid-cols-2 rounded-md border border-border bg-muted/60 p-0.5 text-xs"
          role="tablist"
          aria-label="File input mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'upload'}
            onClick={() => setInputMode('upload')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
              inputMode === 'upload'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <UploadSimpleIcon className="size-3.5" aria-hidden="true" />
            Upload File
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={inputMode === 'record'}
            onClick={() => setInputMode('record')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
              inputMode === 'record'
                ? 'bg-card text-foreground shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MicrophoneIcon className="size-3.5" aria-hidden="true" />
            Record voice
          </button>
        </div>

        {inputMode === 'upload' ? (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.25 }}
            className="rounded-lg border border-dashed border-primary/45 bg-primary/4 p-3"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/12 text-primary">
                <FileAudioIcon className="size-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {MOCK_FILE.fileName}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {MOCK_FILE.sizeLabel} — verified with ffprobe
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircleIcon
                  className="size-3.5"
                  weight="fill"
                  aria-hidden="true"
                />
                Ready
              </span>
            </div>
            <p className="mt-2.5 text-[11px] text-muted-foreground">
              Supports mp3, wav, m4a, ogg, flac, aac, webm, mp4, mov, and mkv up
              to 500 MB.
            </p>
          </motion.div>
        ) : (
          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full bg-destructive" />
                <span className="text-sm font-medium text-foreground">
                  Browser microphone ready
                </span>
              </div>
              <span className="text-xs text-muted-foreground tabular-nums">
                00:00
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Capture audio directly inside the upload dialog and save it as a
              File in{' '}
              <span className="font-medium text-foreground">
                {MOCK_FILE.folderPath[1]}
              </span>
              .
            </p>
          </div>
        )}

        {/* Model & language choices */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-xs font-medium text-foreground">
              Transcription Model
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {MODELS.map((model) => {
                const active = selectedModel === model
                return (
                  <button
                    key={model}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedModel(model)}
                    className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {model}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-foreground">
              Language
            </span>
            <div className="mt-1.5 flex gap-1.5">
              {(
                [
                  { code: 'en', label: 'English (en)' },
                  { code: 'id', label: 'Indonesian (id)' },
                ] as const
              ).map((lang) => {
                const active = selectedLanguage === lang.code
                return (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedLanguage(lang.code)}
                    className={`rounded-md border px-2 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none ${
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {lang.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-border pt-2.5 text-xs">
          <span className="text-muted-foreground">
            Saved locally to{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-[11px] text-foreground">
              storage/
            </code>
          </span>
          <span className="rounded-md bg-primary px-2.5 py-1 font-medium text-primary-foreground">
            Queued for transcription
          </span>
        </div>
      </div>
    </div>
  )
}
