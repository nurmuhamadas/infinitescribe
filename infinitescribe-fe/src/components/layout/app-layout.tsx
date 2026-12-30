import {
  ArrowUpRightIcon,
  BookOpenIcon,
  FolderSimpleIcon,
  GearIcon,
  GlobeIcon,
  MoonIcon,
  SunIcon,
  WaveformIcon,
} from '@phosphor-icons/react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { appConfig } from '@/config/env'
import {
  getLocalizedDocsUrl,
  isSupportedLocale,
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
} from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { useLocale, useTheme } from '@/providers'

const navItemClassName = (isActive: boolean, extraClassName: string) =>
  cn(
    'relative inline-flex items-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
    extraClassName,
  )

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  navItemClassName(
    isActive,
    'size-8 justify-center text-sm font-medium sm:w-auto sm:gap-1.5 sm:px-3',
  )

const navIconLinkClassName = ({ isActive }: { isActive: boolean }) =>
  navItemClassName(isActive, 'size-7 justify-center')

export function AppLayout() {
  const { t } = useTranslation()
  const { locale, setLocale } = useLocale()
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'
  const themeActionLabel = isDark
    ? t('nav.switchToLightTheme')
    : t('nav.switchToDarkTheme')
  const docsUrl = getLocalizedDocsUrl(appConfig.docsUrl, locale)
  const languageLabel = t('language.switcherAriaLabel')

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-w-0 shrink items-center gap-2 rounded-md focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none sm:gap-2.5"
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <WaveformIcon
                className="size-4"
                weight="bold"
                aria-hidden="true"
              />
            </span>
            <span className="truncate font-heading text-sm font-semibold tracking-tight text-foreground sm:text-base">
              {t('common.appName')}
            </span>
          </Link>
          <nav
            aria-label={t('nav.primaryAriaLabel')}
            className="flex shrink-0 items-center gap-0.5 sm:gap-1"
          >
            <Tooltip>
              <TooltipTrigger
                render={
                  <NavLink
                    to="/projects"
                    data-tour="nav-projects"
                    className={navLinkClassName}
                  />
                }
              >
                <FolderSimpleIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span className="sr-only sm:not-sr-only">
                  {t('nav.projects')}
                </span>
              </TooltipTrigger>
              <TooltipContent className="sm:hidden">
                {t('nav.projects')}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    href={docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-tour="nav-docs"
                    className={navLinkClassName({ isActive: false })}
                  />
                }
              >
                <BookOpenIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">{t('nav.docs')}</span>
                <ArrowUpRightIcon
                  className="hidden size-3.5 opacity-60 sm:inline-block"
                  aria-hidden="true"
                />
              </TooltipTrigger>
              <TooltipContent className="sm:hidden">
                {t('nav.docs')}
              </TooltipContent>
            </Tooltip>
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={languageLabel}
                          data-tour="nav-language"
                          className="h-7 gap-1 px-1.5 text-xs font-medium text-muted-foreground uppercase hover:text-foreground sm:px-2"
                        />
                      }
                    />
                  }
                >
                  <GlobeIcon className="size-3.5" aria-hidden="true" />
                  <span>{locale}</span>
                </TooltipTrigger>
                <TooltipContent>{languageLabel}</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="min-w-44">
                <DropdownMenuRadioGroup
                  value={locale}
                  onValueChange={(value) => {
                    if (isSupportedLocale(value)) {
                      setLocale(value)
                    }
                  }}
                >
                  {SUPPORTED_LOCALES.map((option) => (
                    <DropdownMenuRadioItem key={option} value={option}>
                      {LOCALE_LABELS[option]}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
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
                    aria-label={t('nav.settings')}
                    data-tour="nav-settings"
                    className={navIconLinkClassName}
                  />
                }
              >
                <GearIcon className="size-4" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>{t('nav.settings')}</TooltipContent>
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
