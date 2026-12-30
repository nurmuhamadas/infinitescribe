import { useTranslation } from 'react-i18next'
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

interface CudaOsMeta {
  value: Exclude<OperatingSystem, 'macos'>
  shellLabel: string
  verifyCommand: string
}

const CUDA_OS_META: readonly CudaOsMeta[] = [
  {
    value: 'linux',
    shellLabel: 'bash / zsh',
    verifyCommand:
      'python -c "import ctypes, ctranslate2; print(ctranslate2.get_cuda_device_count()); ctypes.CDLL(\'libcublas.so.12\')"',
  },
  {
    value: 'windows',
    shellLabel: 'PowerShell',
    verifyCommand:
      'python -c "import ctypes, ctranslate2; print(ctranslate2.get_cuda_device_count()); ctypes.CDLL(\'cublas64_12.dll\')"',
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
  const { t } = useTranslation()
  const defaultOs = detectOs()

  const cudaOomRemediation = (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-3">
      <h3 className="text-xs font-medium text-foreground">
        {t('settings.troubleshoot.oom.heading')}
      </h3>
      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">
        <li>
          {t('settings.troubleshoot.oom.bullet1Before')}
          <strong className="text-foreground">
            {t('settings.troubleshoot.transcriptionModelTerm')}
          </strong>
          {t('settings.troubleshoot.oom.bullet1Between')}
          <code className="font-mono text-foreground">small</code>
          {t('settings.troubleshoot.oom.bullet1Or')}
          <code className="font-mono text-foreground">medium</code>
          {t('settings.troubleshoot.oom.bullet1InsteadOf')}
          <code className="font-mono text-foreground">large-v3</code>
          {t('settings.troubleshoot.oom.bullet1End')}
        </li>
        <li>{t('settings.troubleshoot.oom.bullet2')}</li>
      </ul>
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100svh-2rem)] grid-cols-1 overflow-x-hidden overflow-y-auto sm:max-w-xl">
        <DialogHeader className="min-w-0 pr-8">
          <DialogTitle className="flex items-center gap-2 text-lg leading-snug">
            <CpuIcon
              className="size-5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{t('settings.troubleshoot.title')}</span>
          </DialogTitle>
          <DialogDescription>
            {t('settings.troubleshoot.description')}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue={defaultOs} className="min-w-0 gap-4">
          <TabsList aria-label={t('settings.troubleshoot.osTabsAriaLabel')}>
            {OS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {CUDA_OS_META.map((guide) => (
            <TabsContent
              key={guide.value}
              value={guide.value}
              className="flex min-w-0 flex-col gap-4"
            >
              <p className="text-xs leading-relaxed text-muted-foreground">
                {guide.value === 'linux' ? (
                  <>
                    {t('settings.troubleshoot.linux.introBeforeCuda')}
                    <strong className="text-foreground">CUDA 12</strong> (
                    <code className="font-mono text-foreground">
                      libcublas.so.12
                    </code>
                    ){t('settings.troubleshoot.linux.introBetween')}
                    <strong className="text-foreground">cuDNN 9</strong> (
                    <code className="font-mono text-foreground">
                      libcudnn_ops.so.9
                    </code>
                    ){t('settings.troubleshoot.linux.introEnd')}
                  </>
                ) : (
                  <>
                    {t('settings.troubleshoot.windows.introBeforeCuda')}
                    <strong className="text-foreground">CUDA 12</strong> (
                    <code className="font-mono text-foreground">
                      cublas64_12.dll
                    </code>
                    ){t('settings.troubleshoot.windows.introOnPath')}
                    <code className="font-mono text-foreground">PATH</code>
                    {t('settings.troubleshoot.windows.introBetween')}
                    <strong className="text-foreground">cuDNN 9</strong> (
                    <code className="font-mono text-foreground">
                      cudnn_ops64_9.dll
                    </code>
                    ){t('settings.troubleshoot.windows.introEnd')}
                  </>
                )}
              </p>
              <div className="flex min-w-0 flex-col gap-3">
                <CommandBlock
                  label={t('settings.troubleshoot.verifyDriverLabel')}
                  hint={guide.shellLabel}
                  command="nvidia-smi"
                />
                <CommandBlock
                  label={t('settings.troubleshoot.verifyCudaLabel')}
                  hint={t('settings.troubleshoot.verifyCudaHint', {
                    shell: guide.shellLabel,
                  })}
                  command={guide.verifyCommand}
                />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {guide.value === 'linux' ? (
                  <>
                    {t('settings.troubleshoot.linux.noteBeforeCublas')}
                    <code className="font-mono text-foreground">
                      nvidia-cublas-cu12
                    </code>
                    {t('settings.troubleshoot.linux.noteBetween1')}
                    <code className="font-mono text-foreground">
                      libcudnn9-cuda-12
                    </code>{' '}
                    /{' '}
                    <code className="font-mono text-foreground">
                      nvidia-cudnn-cu12
                    </code>
                    {t('settings.troubleshoot.linux.noteBetween2')}
                    <code className="font-mono text-foreground">
                      LD_LIBRARY_PATH
                    </code>
                    {t('settings.troubleshoot.linux.noteBetween3')}
                    <code className="font-mono text-foreground">
                      libcublas.so.12
                    </code>
                    {t('settings.troubleshoot.linux.noteEnd')}
                  </>
                ) : (
                  <>
                    {t('settings.troubleshoot.windows.noteBeforeBin')}
                    <code className="font-mono text-foreground">bin</code>
                    {t('settings.troubleshoot.windows.noteBetween1')}
                    <code className="font-mono text-foreground">
                      cublas64_12.dll
                    </code>
                    {t('settings.troubleshoot.windows.noteBetween2')}
                    <code className="font-mono text-foreground">PATH</code>
                    {t('settings.troubleshoot.windows.noteEnd')}
                  </>
                )}
              </p>
              {cudaOomRemediation}
            </TabsContent>
          ))}

          <TabsContent value="macos" className="flex min-w-0 flex-col gap-4">
            <InlineAlert
              icon={<InfoIcon aria-hidden="true" />}
              title={t('settings.troubleshoot.macos.alertTitle')}
              description={t('settings.troubleshoot.macos.alertDescription')}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t('settings.troubleshoot.macos.hintBefore')}
              <strong className="text-foreground">
                {t('settings.troubleshoot.transcriptionModelTerm')}
              </strong>
              {t('settings.troubleshoot.macos.hintBetween')}
              <code className="font-mono text-foreground">base</code>,{' '}
              <code className="font-mono text-foreground">small</code>
              {t('settings.troubleshoot.macos.hintOr')}
              <code className="font-mono text-foreground">large-v3-turbo</code>
              {t('settings.troubleshoot.macos.hintEnd')}
            </p>
          </TabsContent>
        </Tabs>

        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  )
}
