import { useState } from 'react'
import {
  CaretDownIcon,
  FolderSimpleIcon,
  TerminalWindowIcon,
} from '@phosphor-icons/react'

import { SelectInput } from '@/components/common/select-input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { TRANSCRIPTION_MODELS, type TranscriptionModel } from '@/features/files'
import { cn } from '@/lib/utils'

import { detectOs, type OperatingSystem } from '../../utils/detect-os'
import { CommandBlock } from '../command-block'

export interface ManualInstallSectionProps {
  defaultModel?: TranscriptionModel
  whisperCacheDir?: string | undefined
}

interface OsGuide {
  value: OperatingSystem
  label: string
  shellLabel: string
  note: string
  envExample: string
}

const OS_GUIDES: readonly OsGuide[] = [
  {
    value: 'linux',
    label: 'Linux',
    shellLabel: 'bash / zsh',
    note: 'Run either command in your terminal. By default, Hugging Face stores downloaded model files under ~/.cache/huggingface/hub.',
    envExample: 'INFINITESCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'macos',
    label: 'macOS',
    shellLabel: 'zsh / bash',
    note: 'Run either command in Terminal. By default, Hugging Face stores downloaded model files under ~/.cache/huggingface/hub.',
    envExample: 'INFINITESCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'windows',
    label: 'Windows',
    shellLabel: 'PowerShell',
    note: 'Run either command in PowerShell. By default, Hugging Face stores downloaded model files under %USERPROFILE%\\.cache\\huggingface\\hub.',
    envExample: '$env:INFINITESCRIBE_WHISPER_CACHE_DIR="C:\\path\\to\\cache"',
  },
]

const MODEL_OPTIONS = TRANSCRIPTION_MODELS.map((model) => ({
  value: model,
  label: model,
}))

const MODEL_REPO_IDS: Record<TranscriptionModel, string> = {
  tiny: 'Systran/faster-whisper-tiny',
  base: 'Systran/faster-whisper-base',
  small: 'Systran/faster-whisper-small',
  medium: 'Systran/faster-whisper-medium',
  'large-v3': 'Systran/faster-whisper-large-v3',
  'large-v3-turbo': 'mobiuslabsgmbh/faster-whisper-large-v3-turbo',
}

export function ManualInstallSection({
  defaultModel = 'small',
  whisperCacheDir,
}: ManualInstallSectionProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedModel, setSelectedModel] =
    useState<TranscriptionModel>(defaultModel)
  const defaultOs = detectOs()

  const hfCommand = `hf download ${MODEL_REPO_IDS[selectedModel]}`
  const pythonCommand = `python -c "from faster_whisper import WhisperModel; WhisperModel('${selectedModel}')"`

  return (
    <div className="rounded-lg border border-border bg-card">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="manual-offline-install-panel"
        onClick={() => {
          setIsOpen((prev) => !prev)
        }}
        className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-foreground">
          <TerminalWindowIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          Manual / Offline install
        </span>
        <CaretDownIcon
          className={cn(
            'size-4 shrink-0 text-muted-foreground transition-transform',
            isOpen && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          id="manual-offline-install-panel"
          className="flex min-w-0 flex-col gap-4 border-t border-border px-5 py-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <p className="max-w-lg text-xs leading-relaxed text-muted-foreground">
              Download a Transcription Model from your terminal on the machine
              running the InfiniteScribe backend, then click Refresh above.
            </p>
            <div className="flex w-full flex-col gap-1.5 sm:w-44">
              <label
                htmlFor="manual-install-model-select"
                className="text-xs font-medium text-muted-foreground"
              >
                Model
              </label>
              <SelectInput
                id="manual-install-model-select"
                aria-label="Manual install model"
                value={selectedModel}
                onValueChange={(value) => {
                  setSelectedModel(value)
                }}
                options={MODEL_OPTIONS}
              />
            </div>
          </div>

          <Tabs
            key={selectedModel}
            defaultValue={defaultOs}
            className="min-w-0 gap-4"
          >
            <TabsList aria-label="Operating system">
              {OS_GUIDES.map((guide) => (
                <TabsTrigger key={guide.value} value={guide.value}>
                  {guide.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {OS_GUIDES.map((guide) => (
              <TabsContent
                key={guide.value}
                value={guide.value}
                className="flex min-w-0 flex-col gap-4"
              >
                <div className="flex min-w-0 flex-col gap-3">
                  <CommandBlock
                    label="Option 1: Hugging Face CLI"
                    hint={guide.shellLabel}
                    command={hfCommand}
                  />
                  <CommandBlock
                    label="Option 2: Python"
                    hint={`Run in the environment where InfiniteScribe is installed (${guide.shellLabel})`}
                    command={pythonCommand}
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {guide.note}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  To use a custom location, set{' '}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                    INFINITESCRIBE_WHISPER_CACHE_DIR
                  </code>{' '}
                  (for example{' '}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono break-all text-foreground">
                    {guide.envExample}
                  </code>
                  ) before starting the backend.
                </p>
              </TabsContent>
            ))}
          </Tabs>

          <div className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <FolderSimpleIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <span>Active cache directory</span>
            </div>
            {whisperCacheDir ? (
              <code className="block font-mono text-xs break-all text-foreground">
                {whisperCacheDir}
              </code>
            ) : (
              <p className="text-xs text-muted-foreground">
                Cache directory unavailable right now. Check the backend
                environment or{' '}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                  INFINITESCRIBE_WHISPER_CACHE_DIR
                </code>
                .
              </p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
