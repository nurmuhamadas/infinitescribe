import { FolderSimpleIcon, WaveformIcon } from '@phosphor-icons/react'
import { NavLink, Outlet } from 'react-router'

import { cn } from '@/lib/utils'

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  cn(
    'inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none',
    isActive
      ? 'bg-muted text-foreground'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )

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
          <nav aria-label="Primary" className="ml-auto">
            <NavLink to="/projects" className={navLinkClassName}>
              <FolderSimpleIcon className="size-4" aria-hidden="true" />
              Projects
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
