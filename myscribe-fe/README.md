# MyScribe Frontend

React single-page frontend for MyScribe. Vite, React 19, TypeScript 7, React
Router 8 (data mode), Tailwind CSS 4, and the shadcn/ui `b14pk5I7o8` preset
(mira style, olive base, lime theme, phosphor icons, Roboto body, Nunito Sans
headings, large radius).

## Prerequisites

- Node 24.24.0 — use `nvm use` in this directory (see `.nvmrc`); it does not
  change your global Node default.
- pnpm 12.28.0.

## Commands

```sh
pnpm install       # install dependencies
pnpm dev           # start the Vite dev server
pnpm build         # type check, then build for production
pnpm typecheck     # TypeScript only
pnpm lint          # ESLint, zero warnings allowed
pnpm format        # write Prettier formatting
pnpm format:check  # verify formatting
pnpm preview       # serve the production build locally
```

The required gates are `pnpm typecheck`, `pnpm lint`, and `pnpm build`.

## Structure

```txt
src/
├── components/
│   ├── layout/      # app shells
│   └── ui/          # shadcn/ui primitives
├── lib/             # third-party configuration and shared helpers
├── routes/          # the single browser router and its route tree
├── views/           # thin page compositions used by routes
├── features/        # domain modules (empty until the transcription domain lands)
├── hooks/
├── providers/
├── store/
├── types/
└── utils/
```

Route definitions live only in `src/routes`. Views compose layout and feature
components and contain no routing logic.

Feature modules expose a public API from their `index.ts`; imports from outside
a feature must target the feature root, never its internals. ESLint enforces
that boundary.

## Conventions

- Files are kebab-case.
- Components are PascalCase.
- Functions are camelCase.
- Imports use the `@/` alias for `src`.

## TypeScript tooling note

TypeScript 7 does not expose a programmatic API yet, so the linter runs against
the TypeScript 6 API. `typescript` is aliased to `@typescript/typescript6` and
`typescript7` is aliased to TypeScript 7, which provides the `tsc` binary used
by `pnpm typecheck` and `pnpm build`. This follows the side-by-side setup
recommended by the TypeScript team and should be removed once typescript-eslint
supports the TypeScript 7 API.
