import { WaveformIcon } from '@phosphor-icons/react'
import { Outlet } from 'react-router'

export function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-3 px-6">
          <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <WaveformIcon className="size-5" weight="bold" aria-hidden="true" />
          </span>
          <span className="font-heading text-lg font-semibold tracking-tight">
            MyScribe
          </span>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
