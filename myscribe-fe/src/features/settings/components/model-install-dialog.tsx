import { useEffect, useRef, useState } from 'react'
import {
  CheckIcon,
  CopyIcon,
  FolderSimpleIcon,
  TerminalWindowIcon,
} from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { TranscriptionModel } from '@/features/files'

import { detectOs, type OperatingSystem } from '../utils/detect-os'

export interface ModelInstallDialogProps {
  model: TranscriptionModel | null
  open: boolean
  whisperCacheDir?: string | undefined
  onOpenChange: (open: boolean) => void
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
    envExample: 'MYSCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'macos',
    label: 'macOS',
    shellLabel: 'zsh / bash',
    note: 'Run either command in Terminal. By default, Hugging Face stores downloaded model files under ~/.cache/huggingface/hub.',
    envExample: 'MYSCRIBE_WHISPER_CACHE_DIR=/path/to/cache',
  },
  {
    value: 'windows',
    label: 'Windows',
    shellLabel: 'PowerShell',
    note: 'Run either command in PowerShell. By default, Hugging Face stores downloaded model files under %USERPROFILE%\\.cache\\huggingface\\hub.',
    envExample: '$env:MYSCRIBE_WHISPER_CACHE_DIR="C:\\path\\to\\cache"',
  },
]

interface CommandBlockProps {
  label: string
  hint: string
  command: string
}

function CommandBlock({ label, hint, command }: CommandBlockProps) {
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const handleCopy = () => {
    if (typeof navigator === 'undefined' || !('clipboard' in navigator)) {
      return
    }

    void navigator.clipboard
      .writeText(command)
      .then(() => {
        setCopied(true)
        if (timeoutRef.current !== null) {
          window.clearTimeout(timeoutRef.current)
        }
        timeoutRef.current = window.setTimeout(() => {
          setCopied(false)
          timeoutRef.current = null
        }, 2000)
      })
      .catch(() => {
        setCopied(false)
      })
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-foreground">{label}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </div>
      <div className="flex min-w-0 items-start gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2.5">
        <pre className="scrollbar-subtle min-w-0 flex-1 overflow-x-auto pb-1 font-mono text-xs leading-relaxed text-foreground">
          <code>{command}</code>
        </pre>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={handleCopy}
          aria-label={copied ? 'Copied' : 'Copy command'}
          className="shrink-0 text-muted-foreground hover:text-foreground"
        >
          {copied ? (
            <CheckIcon
              className="size-3.5 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          ) : (
            <CopyIcon className="size-3.5" aria-hidden="true" />
          )}
        </Button>
      </div>
    </div>
  )
}

export function ModelInstallDialog({
  model,
  open,
  whisperCacheDir,
  onOpenChange,
}: ModelInstallDialogProps) {
  const defaultOs = detectOs()
  const hfCommand =
    model !== null ? `hf download Systran/faster-whisper-${model}` : ''
  const uvCommand =
    model !== null
      ? `uv run python -c "from faster_whisper import WhisperModel; WhisperModel('${model}')"`
      : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-cols-1 overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="flex items-center gap-2 text-lg leading-snug">
            <TerminalWindowIcon
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="min-w-0 break-words">
              Install <span className="font-mono">{model ?? ''}</span> model
            </span>
          </DialogTitle>
          <DialogDescription>
            Download this Transcription Model into the local cache on the
            machine running the MyScribe backend.
          </DialogDescription>
        </DialogHeader>

        {model !== null ? (
          <div className="flex min-w-0 flex-col gap-5">
            <Tabs
              key={model}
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
                      label="Option 2: Python via uv"
                      hint={`Run from myscribe-be (${guide.shellLabel})`}
                      command={uvCommand}
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {guide.note}
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    To use a custom location, set{' '}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                      MYSCRIBE_WHISPER_CACHE_DIR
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
                    MYSCRIBE_WHISPER_CACHE_DIR
                  </code>
                  .
                </p>
              )}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Once the download finishes, return here and click{' '}
              <span className="font-medium text-foreground">Refresh</span> to
              update model availability. No backend server restart is required.
            </p>
          </div>
        ) : null}

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
