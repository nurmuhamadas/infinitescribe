import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  envExample: string
}

const OS_GUIDES: readonly OsGuide[] = [
  {
    value: 'linux',
    label: 'Linux',
    shellLabel: 'bash / zsh',
    envExample: 'INFINITESCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'macos',
    label: 'macOS',
    shellLabel: 'zsh / bash',
    envExample: 'INFINITESCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'windows',
    label: 'Windows',
    shellLabel: 'PowerShell',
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
  const { t } = useTranslation()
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
          {t('settings.manualInstall.toggle')}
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
              {t('settings.manualInstall.intro')}
            </p>
            <div className="flex w-full flex-col gap-1.5 sm:w-44">
              <label
                htmlFor="manual-install-model-select"
                className="text-xs font-medium text-muted-foreground"
              >
                {t('settings.manualInstall.modelLabel')}
              </label>
              <SelectInput
                id="manual-install-model-select"
                aria-label={t('settings.manualInstall.modelAriaLabel')}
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
            <TabsList aria-label={t('settings.manualInstall.osTabsAriaLabel')}>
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
                    label={t('settings.manualInstall.option1Label')}
                    hint={guide.shellLabel}
                    command={hfCommand}
                  />
                  <CommandBlock
                    label={t('settings.manualInstall.option2Label')}
                    hint={t('settings.manualInstall.pythonHint', {
                      shell: guide.shellLabel,
                    })}
                    command={pythonCommand}
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t(`settings.manualInstall.notes.${guide.value}`)}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t('settings.manualInstall.envNotePrefix')}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                    INFINITESCRIBE_WHISPER_CACHE_DIR
                  </code>
                  {t('settings.manualInstall.envNoteMiddle')}
                  <code className="rounded bg-muted px-1 py-0.5 font-mono break-all text-foreground">
                    {guide.envExample}
                  </code>
                  {t('settings.manualInstall.envNoteSuffix')}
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
              <span>{t('settings.manualInstall.activeCacheDir')}</span>
            </div>
            {whisperCacheDir ? (
              <code className="block font-mono text-xs break-all text-foreground">
                {whisperCacheDir}
              </code>
            ) : (
              <p className="text-xs text-muted-foreground">
                {t('settings.manualInstall.cacheUnavailablePrefix')}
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
