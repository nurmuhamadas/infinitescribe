import type { ReactNode } from 'react'
import { CpuIcon, InfoIcon } from '@phosphor-icons/react'

import { InlineAlert } from '@/components/common/inline-alert'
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

export interface ProcessingUnitTroubleshootDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CUDA_OOM_REMEDIATION = (
  <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
    <h3 className="text-xs font-medium text-foreground">
      CUDA out-of-memory (OOM) recovery
    </h3>
    <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
      <li>
        Choose a smaller{' '}
        <strong className="text-foreground">Transcription Model</strong> (for
        example <code className="font-mono text-foreground">small</code> or{' '}
        <code className="font-mono text-foreground">medium</code> instead of{' '}
        <code className="font-mono text-foreground">large-v3</code>).
      </li>
      <li>
        Close other GPU-heavy processes to free VRAM, then restart
        InfiniteScribe to clear the fallback warning and re-enable CUDA.
      </li>
    </ul>
  </div>
)

interface CudaOsGuide {
  value: Exclude<OperatingSystem, 'macos'>
  shellLabel: string
  verifyCommand: string
  intro: ReactNode
  note: ReactNode
}

const CUDA_OS_GUIDES: readonly CudaOsGuide[] = [
  {
    value: 'linux',
    shellLabel: 'bash / zsh',
    verifyCommand:
      "python -c \"import ctypes, ctranslate2; print(ctranslate2.get_cuda_device_count()); ctypes.CDLL('libcublas.so.12'); ctypes.CDLL('libcudnn_ops.so.9')\"",
    intro: (
      <>
        faster-whisper / CTranslate2 requires NVIDIA drivers with{' '}
        <strong className="text-foreground">CUDA 12</strong> (
        <code className="font-mono text-foreground">libcublas.so.12</code>) and{' '}
        <strong className="text-foreground">cuDNN 9</strong> (
        <code className="font-mono text-foreground">libcudnn_ops.so.9</code>)
        runtime libraries available on your library path.
      </>
    ),
    note: (
      <>
        Install the NVIDIA CUDA 12 Toolkit and cuDNN 9 runtime packages (for
        example{' '}
        <code className="font-mono text-foreground">libcudnn9-cuda-12</code> or
        the{' '}
        <code className="font-mono text-foreground">nvidia-cublas-cu12</code> /{' '}
        <code className="font-mono text-foreground">nvidia-cudnn-cu12</code>{' '}
        packages), ensure{' '}
        <code className="font-mono text-foreground">LD_LIBRARY_PATH</code>{' '}
        includes the directory containing{' '}
        <code className="font-mono text-foreground">libcublas.so.12</code> and{' '}
        <code className="font-mono text-foreground">libcudnn_ops.so.9</code>,
        then restart InfiniteScribe.
      </>
    ),
  },
  {
    value: 'windows',
    shellLabel: 'PowerShell',
    verifyCommand:
      "python -c \"import ctypes, ctranslate2; print(ctranslate2.get_cuda_device_count()); ctypes.CDLL('cublas64_12.dll'); ctypes.CDLL('cudnn_ops64_9.dll')\"",
    intro: (
      <>
        faster-whisper / CTranslate2 requires up-to-date NVIDIA drivers plus{' '}
        <strong className="text-foreground">CUDA 12</strong> (
        <code className="font-mono text-foreground">cublas64_12.dll</code>) and{' '}
        <strong className="text-foreground">cuDNN 9</strong> (
        <code className="font-mono text-foreground">cudnn_ops64_9.dll</code>)
        DLLs on your <code className="font-mono text-foreground">PATH</code>.
      </>
    ),
    note: (
      <>
        Install the NVIDIA CUDA 12 Toolkit and cuDNN 9 for Windows, add their{' '}
        <code className="font-mono text-foreground">bin</code> directories
        (containing{' '}
        <code className="font-mono text-foreground">cublas64_12.dll</code> and{' '}
        <code className="font-mono text-foreground">cudnn_ops64_9.dll</code>) to
        your system <code className="font-mono text-foreground">PATH</code>,
        open a new PowerShell window, and restart InfiniteScribe.
      </>
    ),
  },
]

const OS_TABS: readonly { value: OperatingSystem; label: string }[] = [
  { value: 'linux', label: 'Linux' },
  { value: 'macos', label: 'macOS' },
  { value: 'windows', label: 'Windows' },
]

export function ProcessingUnitTroubleshootDialog({
  open,
  onOpenChange,
}: ProcessingUnitTroubleshootDialogProps) {
  const defaultOs = detectOs()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-cols-1 overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="flex items-center gap-2 text-lg leading-snug">
            <CpuIcon
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>Processing Unit troubleshooting</span>
          </DialogTitle>
          <DialogDescription>
            Configure NVIDIA GPU acceleration (CUDA 12 and cuDNN 9) or resolve
            CUDA out-of-memory fallbacks for faster-whisper / CTranslate2.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={defaultOs} className="min-w-0 gap-4">
          <TabsList aria-label="Operating system">
            {OS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {CUDA_OS_GUIDES.map((guide) => (
            <TabsContent
              key={guide.value}
              value={guide.value}
              className="flex min-w-0 flex-col gap-4"
            >
              <p className="text-xs leading-relaxed text-muted-foreground">
                {guide.intro}
              </p>
              <div className="flex min-w-0 flex-col gap-3">
                <CommandBlock
                  label="Verify NVIDIA driver and GPU"
                  hint={guide.shellLabel}
                  command="nvidia-smi"
                />
                <CommandBlock
                  label="Verify CUDA 12 & cuDNN 9 libraries"
                  hint={`Run in the environment where InfiniteScribe is installed (${guide.shellLabel})`}
                  command={guide.verifyCommand}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {guide.note}
              </p>
              {CUDA_OOM_REMEDIATION}
            </TabsContent>
          ))}

          <TabsContent value="macos" className="flex min-w-0 flex-col gap-4">
            <InlineAlert
              icon={<InfoIcon aria-hidden="true" />}
              title="macOS runs on CPU"
              description="faster-whisper / CTranslate2 does not support Apple Silicon GPU (Metal/MPS) or CUDA on macOS. Transcription runs on CPU using int8 quantization."
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              For faster transcription on macOS, choose a smaller{' '}
              <strong className="text-foreground">Transcription Model</strong>{' '}
              such as <code className="font-mono text-foreground">base</code>,{' '}
              <code className="font-mono text-foreground">small</code>, or{' '}
              <code className="font-mono text-foreground">large-v3-turbo</code>.
            </p>
          </TabsContent>
        </Tabs>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
