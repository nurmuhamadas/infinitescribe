# Separate `infinitescribe-web` from `infinitescribe-fe`

- **Status:** Accepted
- **Date:** 2026-12-21

## Context

InfiniteScribe needs a public-facing website at `/` and searchable user documentation
at `/docs` so prospective open-source users can understand InfiniteScribe's offline
transcription workflow, install it locally, and look up usage guidance without
browsing raw repository files.

The existing frontend (`infinitescribe-fe`) is a React single-page application (SPA)
designed for single-user local development. Its routes expect a running FastAPI
backend and PostgreSQL 18 database on `localhost`. Deploying `infinitescribe-fe` to a
public host would expose non-functional application routes, ship unnecessary
runtime dependencies (TanStack Query, React Router, react-hook-form, Zod) to
visitors, and couple public marketing/docs changes to the app bundle.

## Decision

Create a standalone static site and documentation package (`infinitescribe-web`) at
the repository root using Astro, Starlight, React islands, Tailwind CSS v4, and
Pagefind, leaving `infinitescribe-fe` untouched.

- `infinitescribe-web` owns the public `/` landing page and Starlight `/docs`
  documentation, deployed independently on Vercel with **Root Directory** set to
  `infinitescribe-web`.
- Shared visual identity (**Studio Paper & Cobalt Ink** OKLCH light/dark tokens,
  `Instrument Sans Variable` + `IBM Plex Sans Variable` typography, and the
  Cobalt Ink waveform brand mark) is mirrored directly in `infinitescribe-web` so both
  packages stay visually aligned without introducing a monorepo workspace or
  shared UI build step.
- `infinitescribe-web` carries its own `package.json`, `pnpm-lock.yaml`, Node/pnpm
  version pins, and unified `pnpm check` gate (`format:check`, `lint`,
  `astro check`, `astro build`, and a build-output smoke test).

## Considered options

- **Add landing and docs routes inside `infinitescribe-fe` (rejected).** Forces a
  public static host to serve the local SPA shell and broken app routes, bloats
  the initial bundle, and requires custom prerendering/search plumbing instead
  of Starlight and Pagefind.
- **Create a shared npm workspace package for design tokens (rejected for
  now).** Adds workspace tooling overhead (`pnpm-workspace.yaml`, build ordering,
  cross-package CI triggers) for a small set of CSS custom properties and an SVG
  mark that rarely change.

## Consequences

- `infinitescribe-web` deploys cleanly to Vercel as pure static HTML/CSS/JS with zero
  backend dependencies and built-in Pagefind search for `/docs`.
- `infinitescribe-fe` remains focused on the local transcription workspace with no
  routing, bundle, or configuration churn.
- Design tokens and the brand mark exist in both `infinitescribe-fe` and
  `infinitescribe-web`; visual token changes must be updated in both places until a
  shared package is warranted.
