import { TerminalWindowIcon } from '@phosphor-icons/react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { detectOs, type OperatingSystem } from '../utils/detect-os'
import { CommandBlock } from './command-block'

export interface FfmpegInstallDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface FfmpegOsGuide {
  value: OperatingSystem
  label: string
  shellLabel: string
  installLabel: string
  installCommand: string
  note: string
}

const FFMPEG_OS_GUIDES: readonly FfmpegOsGuide[] = [
  {
    value: 'linux',
    label: 'Linux',
    shellLabel: 'bash / zsh',
    installLabel: 'Install ffmpeg and ffprobe (Debian / Ubuntu)',
    installCommand: 'sudo apt update && sudo apt install -y ffmpeg',
    note: 'On Fedora use sudo dnf install ffmpeg; on Arch use sudo pacman -S ffmpeg.',
  },
  {
    value: 'macos',
    label: 'macOS',
    shellLabel: 'zsh / bash',
    installLabel: 'Install ffmpeg and ffprobe via Homebrew',
    installCommand: 'brew install ffmpeg',
    note: 'Homebrew installs both ffmpeg and ffprobe on your PATH automatically.',
  },
  {
    value: 'windows',
    label: 'Windows',
    shellLabel: 'PowerShell',
    installLabel: 'Install ffmpeg and ffprobe via winget',
    installCommand: 'winget install Gyan.FFmpeg',
    note: 'After installation, open a new terminal (or restart the backend) so the updated PATH takes effect.',
  },
]

const VERIFY_COMMAND = 'ffmpeg -version && ffprobe -version'

export function FfmpegInstallDialog({
  open,
  onOpenChange,
}: FfmpegInstallDialogProps) {
  const defaultOs = detectOs()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-cols-1 overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="flex items-center gap-2 text-lg leading-snug">
            <TerminalWindowIcon
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>Install ffmpeg and ffprobe</span>
          </DialogTitle>
          <DialogDescription>
            InfiniteScribe uses ffmpeg and ffprobe on the backend machine to
            inspect and decode audio and video recordings.
          </DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-5">
          <Tabs defaultValue={defaultOs} className="min-w-0 gap-4">
            <TabsList aria-label="Operating system">
              {FFMPEG_OS_GUIDES.map((guide) => (
                <TabsTrigger key={guide.value} value={guide.value}>
                  {guide.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {FFMPEG_OS_GUIDES.map((guide) => (
              <TabsContent
                key={guide.value}
                value={guide.value}
                className="flex min-w-0 flex-col gap-4"
              >
                <div className="flex min-w-0 flex-col gap-3">
                  <CommandBlock
                    label={guide.installLabel}
                    hint={guide.shellLabel}
                    command={guide.installCommand}
                  />
                  <CommandBlock
                    label="Verify installation"
                    hint={guide.shellLabel}
                    command={VERIFY_COMMAND}
                  />
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {guide.note}
                </p>
              </TabsContent>
            ))}
          </Tabs>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Once installed, restart the backend if its PATH changed and click{' '}
            <span className="font-medium text-foreground">Refresh</span> on the
            Settings page to re-check availability.
          </p>
        </div>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
