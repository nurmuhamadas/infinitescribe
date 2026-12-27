import {
  ArrowUpRightIcon,
  BookOpenIcon,
  FolderSimpleIcon,
  GearIcon,
  MoonIcon,
  SunIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { Link, NavLink, Outlet } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { appConfig } from '@/config/env'
import { cn } from '@/lib/utils'
import { useTheme } from '@/providers'

const navItemClassName = (isActive: boolean, extraClassName: string) =>
  cn(
    'relative inline-flex items-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
    extraClassName,
  )

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  navItemClassName(isActive, 'h-8 gap-1.5 px-3 text-sm font-medium')

const navIconLinkClassName = ({ isActive }: { isActive: boolean }) =>
  navItemClassName(isActive, 'size-7 justify-center')

export function AppLayout() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const themeActionLabel = isDark
    ? 'Switch to light theme'
    : 'Switch to dark theme'

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-6 px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 rounded-md focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <WaveformIcon
                className="size-4"
                weight="bold"
                aria-hidden="true"
              />
            </span>
            <span className="font-heading text-base font-semibold tracking-tight text-foreground">
              InfiniteScribe
            </span>
          </Link>
          <nav aria-label="Primary" className="ml-auto flex items-center gap-1">
            <NavLink
              to="/projects"
              data-tour="nav-projects"
              className={navLinkClassName}
            >
              <FolderSimpleIcon className="size-4" aria-hidden="true" />
              Projects
            </NavLink>
            <a
              href={appConfig.docsUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-tour="nav-docs"
              className={navLinkClassName({ isActive: false })}
            >
              <BookOpenIcon className="size-4" aria-hidden="true" />
              Docs
              <ArrowUpRightIcon
                className="size-3.5 opacity-60"
                aria-hidden="true"
              />
            </a>
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleTheme}
                    aria-label={themeActionLabel}
                    data-tour="nav-theme"
                    className="text-muted-foreground hover:text-foreground"
                  />
                }
              >
                {isDark ? (
                  <SunIcon className="size-4" aria-hidden="true" />
                ) : (
                  <MoonIcon className="size-4" aria-hidden="true" />
                )}
              </TooltipTrigger>
              <TooltipContent>{themeActionLabel}</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <NavLink
                    to="/settings"
                    aria-label="Settings"
                    data-tour="nav-settings"
                    className={navIconLinkClassName}
                  />
                }
              >
                <GearIcon className="size-4" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>Settings</TooltipContent>
            </Tooltip>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
