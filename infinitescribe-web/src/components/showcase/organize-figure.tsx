import {
  FileAudioIcon,
  FileVideoIcon,
  FolderSimpleIcon,
  MagnifyingGlassIcon,
} from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useId, useState } from 'react'

import { type WebLocale } from '../../lib/i18n'
import { interpolate, LANDING_COPY } from '../../lib/landing-copy'
import { revealItem } from './feature-row'

const INDENT_REM = 1.25

interface OrganizeFigureProps {
  locale?: WebLocale
}

export function OrganizeFigure({ locale = 'en' }: OrganizeFigureProps) {
  const copy = LANDING_COPY[locale].showcase.organize
  const searchId = useId()
  const [query, setQuery] = useState('')
  const normalized = query.trim().toLowerCase()
  const matchCount = normalized
    ? copy.nodes.filter(
        (node) =>
          node.kind === 'file' && node.name.toLowerCase().includes(normalized),
      ).length
    : null

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
        <span className="font-heading text-sm font-semibold text-foreground">
          {copy.projectName}
        </span>
        <div className="relative w-full sm:w-56">
          <label htmlFor={searchId} className="sr-only">
            {copy.searchLabel}
          </label>
          <MagnifyingGlassIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.searchPlaceholder}
            className="h-8 w-full rounded-md border border-input bg-background pr-2.5 pl-8 text-sm text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
          />
        </div>
      </div>

      <ul
        className="py-2"
        aria-label={interpolate(copy.contentsAriaTemplate, {
          project: copy.projectName,
        })}
      >
        {copy.nodes.map((node) => {
          const isMatch =
            node.kind === 'file' &&
            normalized !== '' &&
            node.name.toLowerCase().includes(normalized)
          const isDimmed = normalized !== '' && !isMatch
          return (
            <motion.li
              key={`${node.depth}-${node.name}`}
              variants={revealItem}
              className={`relative flex items-center gap-2 py-1.5 pr-5 text-sm transition-opacity duration-200 ${
                isDimmed ? 'opacity-40' : ''
              } ${isMatch ? 'bg-primary/8' : ''}`}
              style={{
                paddingLeft: `${1.25 + (node.depth - 1) * INDENT_REM}rem`,
              }}
            >
              {Array.from({ length: node.depth - 1 }, (_, level) => (
                <span
                  key={level}
                  aria-hidden="true"
                  className="absolute inset-y-0 w-px bg-border"
                  style={{ left: `${1.75 + level * INDENT_REM}rem` }}
                />
              ))}
              {node.kind === 'folder' ? (
                <>
                  <FolderSimpleIcon
                    className="size-4 shrink-0 text-primary"
                    weight="fill"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                    {node.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {copy.levelPrefix} {node.depth}
                    {node.depth === 3 ? ` ${copy.levelMaxSuffix}` : ''}
                  </span>
                </>
              ) : (
                <>
                  {node.media === 'video' ? (
                    <FileVideoIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    <FileAudioIcon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`min-w-0 flex-1 truncate ${
                      isMatch
                        ? 'font-medium text-foreground'
                        : 'text-foreground'
                    }`}
                  >
                    {node.name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                    {node.size}
                  </span>
                </>
              )}
            </motion.li>
          )
        })}
      </ul>

      <p
        className="border-t border-border bg-muted/40 px-5 py-2.5 text-xs text-muted-foreground"
        aria-live="polite"
      >
        {matchCount === null
          ? copy.defaultHint
          : matchCount === 0
            ? interpolate(copy.noMatchesTemplate, { query: query.trim() })
            : interpolate(
                matchCount === 1
                  ? copy.oneMatchTemplate
                  : copy.manyMatchesTemplate,
                { count: matchCount, query: query.trim() },
              )}
      </p>
    </>
  )
}
