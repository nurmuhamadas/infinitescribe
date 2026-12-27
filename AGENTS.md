## Agent skills

### Issue tracker

Issues live in `nurmuhamadas/infinitescribe` GitHub Issues. Always pass `--json ...` to `gh` (plain `gh issue view` fails on the Projects-classic deprecation). See `docs/agents/issue-tracker.md`.

### Search

Use `graphify` first for codebase/symbol lookups (`.agents/rules/graphify.md`); use `rg` only for raw text when `graphify` does not cover it.

### Triage labels

Five canonical roles, each label named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Read `GLOSSARY.md` before writing domain copy, symbols, or PRs. Single-context; see `docs/agents/domain.md`.

### Backend

Python 3.12 managed with `uv` in `infinitescribe-be/`. Uses embedded SQLite (`aiosqlite`) with automatic Alembic migrations on startup (`INFINITESCRIBE_*` env vars). `pytest` runs against disposable temporary SQLite files — no external database daemon is required. See `infinitescribe-be/README.md` for run commands and check gates (`pytest`, `ruff`, `mypy`).

### Frontend

Run `pnpm` and `npx` commands directly from `infinitescribe-fe/` (requires Node 24.24.0 / pnpm 12.28.0; if `node -v` differs, prepend `~/.nvm/versions/node/v24.24.0/bin` to `PATH`), use `npx` instead of `pnpm dlx` for one-off CLI packages, iterate with `pnpm format && pnpm exec eslint <files> --max-warnings 0 && pnpm typecheck` (and `pnpm exec vitest run <file>`), and run `pnpm check` as the final verification gate. Read `infinitescribe-fe/README.md` before adding new frontend files or tests.

### Web / Docs

Run `pnpm` commands directly from `infinitescribe-web/` (Node `24.x` / pnpm `12.28.0`). Pass `ASTRO_TELEMETRY_DISABLED=1` when running `pnpm check` (`astro check` / `astro build`) inside the sandbox, and keep `typescript` pinned to `6.x` until `@astrojs/check` and `typescript-eslint` support TS 7. See `infinitescribe-web/README.md` for commands and Vercel setup.

### Coding standards

Read during code review: judgement calls the linter cannot enforce live in `CODING_STANDARDS.md`.
