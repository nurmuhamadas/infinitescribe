# InfiniteScribe Frontend

React single-page frontend for InfiniteScribe. Vite, React 19, TypeScript 7, React
Router 8 (data mode), Tailwind CSS 4, and shadcn/ui (`base-vega` style,
Studio Paper & Cobalt Ink OKLCH theme, phosphor icons, IBM Plex Sans body,
Instrument Sans headings).

The Home view shows the workspace overview (completed transcription hours,
completed **File** and **Project** counts, recent **Files**, and backend
health). The Projects view lists **Projects**, **Project Detail** manages nested **Folders** and
**Files**, **File Detail** plays audio and edits/exports **Transcript
Segments**, and **Settings** manages appearance preferences and local
**Transcription Model** downloads and capabilities. The root [README](../README.md)
covers running both applications and the expected connected state.

## Prerequisites

- Node 24.24.0 — use `nvm use` in this directory (see `.nvmrc`); it does not
  change your global Node default. The preinstall check in
  `scripts/check-node-version.mjs` fails an install on another Node version
  instead of letting it succeed quietly.
- pnpm 12.28.0.

## Commands

```sh
pnpm install       # install dependencies
pnpm dev           # start the Vite dev server
pnpm test          # run the unit tests once with Vitest
pnpm check         # run every required gate in order
pnpm build         # type check, then build for production
pnpm typecheck     # TypeScript only
pnpm lint          # ESLint, zero warnings allowed
pnpm format        # write Prettier formatting
pnpm format:check  # verify formatting
pnpm preview       # serve the production build locally
```

`pnpm check` runs the required gates: `format:check`, `lint`, `typecheck`,
`test`, then `build`. Run `pnpm format` before `pnpm check` so formatting
issues do not short-circuit the later gates, and run `pnpm check` before
opening a PR. For a single test file, use `pnpm exec vitest run <path>`
(`pnpm test -- <path>` forwards `--` literally and runs the full suite). When
iterating on a new file, run `pnpm exec eslint <path> --max-warnings 0` first
to catch strict ESLint rules faster than a full `pnpm lint`.

## Structure

```txt
src/
├── assets/          # static files
├── components/
│   ├── common/      # shared domain-agnostic compositions (ActionsMenu, AppState, ConfirmDialog, FormDialog, InlineAlert, SearchInput, SelectInput)
│   ├── layout/      # app shells
│   └── ui/          # shadcn/ui primitives
├── config/          # app configuration and environment values
├── features/        # domain modules
│   ├── dashboard/   # root overview metrics, recent files table, and query hook
│   ├── files/       # file upload, list, capabilities hooks, and upload dialog
│   ├── health/      # backend liveness request, query hook, and status
│   ├── projects/    # project and folder requests, hooks, dialogs, cards, tree, and states
│   └── settings/    # appearance preferences, transcription model status, and install guides
├── hooks/           # global custom hooks
├── lib/             # HTTP client, query client, i18n (`lib/i18n/`), dnd, tour, and utilities
├── providers/       # global React context providers (`AppProviders`, `LocaleProvider`, `ThemeProvider`)
├── routes/          # the single browser router and its route tree
├── store/           # global client state
├── test/            # shared Vitest setup and helpers (selectOption, mockMatchMedia, stubNavigatorLanguages, createCapabilitiesFixture, project-fixtures, tour-test-helpers)
├── types/           # global TypeScript types
├── utils/           # shared pure helpers (api-error, route-error, table-row)
└── views/           # thin page compositions used by routes
```

`assets` and `store` currently hold a `.gitkeep` and arrive with the domain work
that needs them.

Route definitions live only in `src/routes`. Views compose layout and feature
components and contain no routing logic.

Feature modules expose a public API from their `index.ts`. Code outside a
feature imports only the feature root (for example `@/features/transcription`);
feature internals are reached with relative paths from inside the feature. The
linter blocks deep imports through both the `@/` alias and relative paths, and an
explicit `index` import is still allowed.

Views compose layout, `@/lib/*` hooks, and feature root exports (`@/features/<name>`) without cross-feature deep imports. Each feature owns its own API requests, query/mutation hooks, components, and types.

`src/components/common/` holds domain-agnostic UI compositions shared across
features: `ActionsMenu` (three-dots action dropdowns), `AppState` (empty and
error panels with action slots), `FormDialog`, `ConfirmDialog`, and
`SearchInput`. Paginated list responses use the shared `CursorPage<T>` type
from `src/types/pagination.ts`.

## Testing

`pnpm test` runs Vitest once in a jsdom environment via `vite.config.ts`. Test
files sit beside the module they cover with a `.test.ts` or `.test.tsx` suffix.
`src/test/setup.ts` registers Testing Library's DOM matchers, clears
`localStorage`, and resets `i18n` to `'en'` in `afterEach`. Reusable test
helpers live in `src/test/`—including `selectOption(trigger, optionName)` for
Base UI `Select` interactions in jsdom (`pointerDown` → `mouseUp` → `click`) and
`stubNavigatorLanguages(languages)` for browser-locale tests. Components using
`useLocale()` (such as `AppLayout` and Settings) require `LocaleProvider` in
test harnesses. `src/lib/i18n/resources/parity.test.ts` enforces `en`/`id` key
parity, interpolation placeholder parity, non-empty values, and the `"kamu"`
register. The command is part of `pnpm check`.

## Environment configuration

`src/config/env.ts` reads all `VITE_*` variables; see `.env.example` for the
complete list and defaults (and the root
[README](../README.md#advanced-configuration)). For API requests, the dev
server proxies `/api` and `/health` to `http://localhost:8000`; setting
`VITE_API_BASE_URL` to an absolute origin such as `http://localhost:8000/api/v1`
bypasses the proxy and uses the backend CORS allow-list instead.

`src/lib/http-client.ts` is a dependency-free fetch wrapper with ky-like
options: JSON response parsing, query parameters, per-request base URL
overrides, and a typed `ApiError` carrying the HTTP status and parsed response
body.

## Conventions

- Files are kebab-case.
- Components are PascalCase. The linter enforces PascalCase for function
  declarations under `components/`, `views/`, feature `components/` directories,
  and `providers/`, for arrow-function components under `views/`, and for
  component names at JSX usage sites. A component that is never rendered and is
  declared as a lowercase arrow function is the one remaining gap.
- Functions are camelCase.
- Imports use the `@/` alias for `src`.

## TypeScript tooling note

TypeScript 7 does not expose a programmatic API yet, so the linter runs against
the TypeScript 6 API. `typescript` is aliased to `@typescript/typescript6` and
`typescript7` is aliased to TypeScript 7, which provides the `tsc` binary used
by `pnpm typecheck` and `pnpm build`. This follows the side-by-side setup
recommended by the TypeScript team and should be removed once typescript-eslint
supports the TypeScript 7 API.
