# Coding Standards

Judgement calls that lint, typing, and tests cannot settle. Mechanical rules
(naming, feature boundaries, formatting) live in the frontend linter; this file
exists for what a reviewer has to weigh.

## Shared

### Use canonical Tailwind v4 class syntax

Prefer Tailwind v4's canonical shorthand over bracketed arbitrary values when a
built-in scale exists (for example, `bg-destructive/4` instead of
`bg-destructive/[0.04]`, `bg-primary/8` instead of `bg-primary/[0.08]`, or
`text-(--sl-color-text)` instead of `text-[var(--sl-color-text)]`).

### Indonesian localization register and domain vocabulary

Write Bahasa Indonesia copy across the app and web/docs in the
friendly-professional `"kamu"` register (`parity.test.ts`,
`landing-copy.test.ts`, and `smoke-test.mjs` block `"Anda"`) using the canonical
terms: **Proyek**, **Folder**, **File**, **Transkrip**, **Segmen**, **Model
Transkripsi**, **Bahasa Tampilan**, and **Bahasa Transkripsi**. Reserve
capitalized **Folder** for the InfiniteScribe domain entity (use lowercase
`folder` or `direktori` for OS filesystem paths), use the full **Transcription
Model** / **Model Transkripsi** term rather than an unqualified `model`, and
format Indonesian decimal measurements and multipliers with comma decimals (for
example, `0,5×`, `18,4 MB`) while keeping dot notation for technical literals
such as version numbers, IP addresses, and CLI flags.

## Frontend (`infinitescribe-fe`)

### Documented structure is real

The tree in `infinitescribe-fe/README.md` must match `src/`. A planned directory is
created with a `.gitkeep` when it is documented, and dropped from the docs when
it stops existing. Reviewers compare `ls src` with the README.

### Preset wiring is exercised

Preset pieces that are installed are used by the shell on the first screen: an
icon renders, a heading uses `font-heading`, a control uses the preset radius.
An installed-but-unused dependency is not evidence that the preset works.

### Feature boundaries beyond the linter

The linter blocks deep imports across features. Reviewers also check that a
feature's public API is all another part of the app needs: no cross-feature
state, no shared feature types reached through deep paths, and no `index.ts`
that re-exports the whole internal tree.

### When to extract a feature vs. split a component

Keep a domain concept inside an existing `features/<name>/` module when it
shares the same aggregate and screen lifecycle and its mutations tightly couple
their query cache (for example, **Folders** live inside `features/projects/`).
Extract a new `features/<name>/` module when a concept has its own standalone
routes/workflow or heavy independent subsystem (for example, `files` or
`transcription`), rather than creating one feature per database entity.

When a component grows into (or a touched component file already contains)
multiple distinct UI sections or internal helper components (roughly 3+
cohesive sub-parts), split it into a **1-level** subdirectory under
`components/<component-name>/`:

- Siblings import the main component file directly (e.g.
  `./project-contents-panel/project-contents-panel`).
- Co-locate single-use leaf child components (such as `folder-card.tsx` or
  `project-card.tsx`) and test files alongside their parent inside that
  subdirectory. Promote a child back to `components/` only when a second
  component starts importing it.
- Keep single-purpose forms, dialogs, and small components flat rather than
  splitting purely by line count.

### Query keys don't overlap across invalidation boundaries

Give distinct resources distinct root query keys, and check that a mutation's
`invalidateQueries` calls don't prefix-match the same query twice.

### Scoped state: TanStack Query for server data, Context for screen actions

Keep server state in TanStack Query and let top-level panels/dialogs subscribe
directly via shared feature hooks rather than drilling derived query data and
loading flags through intermediate components (secondary subscribers should pass
`refetchOnMount: false` and `retryOnMount: false` when a parent screen already
owns the primary fetch).

When screen-local action commands (such as opening hoisted dialogs) would
otherwise be drilled through 3+ component hops, group them in a single
feature-scoped React Context whose provider owns the action handlers and dialog
state (with a fail-fast consumer hook), while keeping dialog rendering in a
dedicated component. Keep leaf/recursive components prop-driven for their own
data slice.

### Reuse `src/components/common/` for shared UI compositions

Build new form dialogs with `FormDialog`, confirmation/delete dialogs with
`ConfirmDialog`, three-dots action dropdowns with `ActionsMenu`, search bars
with `SearchInput`, select dropdowns with `SelectInput`, and status/error alerts
with `InlineAlert` from `src/components/common/` instead of duplicating
`Dialog`/`AlertDialog` shells, pending close-blocking, `Alert` + icon markup,
overflow menu triggers, `Select` boilerplate, or search input clear-button
markup. When a `src/components/ui/` composition repeats with the same structure,
keep the shared wrapper in `features/<name>/components/` while only one feature
uses it, and promote it to `src/components/common/` once a second feature needs
it.

### Use `react-hook-form` + `zod` for forms

Handle form state and validation with `react-hook-form` (`zodResolver`) and a
co-located Zod schema under the feature's `schemas/` directory rather than
manual `useState` field validation.

### Compose shadcn/ui primitives before hand-rolling UI markup

Use `src/components/ui/` primitives (for example `Table`, `Badge`, `Tabs`,
`Select`, `Alert`) for standard UI elements instead of raw HTML markup; install
missing primitives with `npx shadcn@latest add <name>`.

### Localization: live switching and nested surfaces

- **Follow through to views, UI primitives, nested shared components, and
  formatters.** When localizing a screen or feature, verify that every rendered
  view (`src/views/`), shadcn/ui primitive (`src/components/ui/`, which can
  ship hardcoded English labels such as `"Close"`), child component (badges,
  dialogs, empty states), and formatter (`Intl.NumberFormat`,
  `Intl.DateTimeFormat`, `Intl.DisplayNames`, label mappers) reads the active
  locale rather than leaving hardcoded English or `'en-US'`. Format
  interpolated numbers and decimals (counts, byte limits, multipliers,
  percentages) with `Intl.NumberFormat(INTL_LOCALE_MAP[locale])` and localize
  enum parameters (such as `status`) before passing them to `t(...)`, so
  Indonesian copy never renders dot decimals or raw English enum values. In
  components that only read or format with the active locale, use
  `useTranslation()` with `getActiveLocale()` / `INTL_LOCALE_MAP` (reserve
  `useLocale()` for controls that call `setLocale`), so leaf components
  re-render live without requiring `<LocaleProvider>` in unit tests.
- **Resolve copy lazily at render or evaluation time.** Store raw errors, error
  codes, or keys in React state rather than pre-translated strings from
  `onError`/`catch` callbacks, and in Zod schemas, tour configs, error mappers,
  and utility functions call `i18n.t(...)` at evaluation time (for example via
  Zod v4 `error: () => i18n.t(...)` or factory functions) instead of
  module-level string constants, so switching Display Language updates every
  visible message without reloading.

## Review

- A rule that reduces to a fixed syntactic pattern belongs in the linter, not
  here. When prose here starts mapping to a deterministic check, promote it and
  delete the prose.
- When a standard here conflicts with the issue spec, the spec wins for that
  change. Surface the conflict in the PR instead of silently overriding either.
