import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CheckIcon, CopyIcon } from '@phosphor-icons/react'

import { Button } from '@/components/ui/button'

export interface CommandBlockProps {
  label: string
  hint: string
  command: string
}

export function CommandBlock({ label, hint, command }: CommandBlockProps) {
  const { t } = useTranslation()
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
          aria-label={
            copied
              ? t('settings.commandBlock.copied')
              : t('settings.commandBlock.copy')
          }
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
