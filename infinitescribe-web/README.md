# infinitescribe-web

Public landing page (`/`) and searchable Starlight documentation (`/docs`) for
InfiniteScribe. Built as a standalone static site so it can deploy independently of
the local `infinitescribe-fe` application.

## Prerequisites

- **Node.js `24.24.0` and pnpm `12.28.0`** (pinned in `.nvmrc` and
  `package.json`).

## Commands

Run from `infinitescribe-web/`:

```bash
pnpm install      # install dependencies
pnpm dev          # start local dev server
pnpm format       # format files with Prettier
pnpm format:check # verify formatting
pnpm lint         # run ESLint (--max-warnings 0)
pnpm typecheck    # run astro check
pnpm test:unit    # run unit tests for landing helpers
pnpm build        # build static site + Pagefind index into dist/
pnpm test:smoke   # verify required routes, internal links, and Pagefind index
pnpm check        # full gate: format:check, lint, typecheck, test:unit, build, test:smoke
```

## Vercel Deployment

Create a Vercel project targeting this repository with:

- **Framework Preset:** Astro
- **Root Directory:** `infinitescribe-web`
- **Output Directory:** `dist` (default)

### Web Analytics

Cookie-free traffic monitoring uses Vercel Web Analytics (`src/components/analytics.astro`).
No API keys, tokens, or secrets are stored in this repository. The script tag
(`/_vercel/insights/script.js`) is emitted only when `VERCEL_ENV=production`, so
local dev, preview deployments, and forks omit it automatically.

To start collecting traffic after deploying, open your Vercel project and click
**Analytics → Enable**.
