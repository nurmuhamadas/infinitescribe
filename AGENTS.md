## Agent skills

### Issue tracker

Issues live in `nurmuhamadas/infinitescribe` GitHub Issues. Always run `gh` with `BypassSandbox: true` and `--json ...` (plain `gh issue view` fails on the Projects-classic deprecation). See `docs/agents/issue-tracker.md`.

### Sandbox & search

- **Needs `BypassSandbox: true`**: `gh`, `docker compose`, `uv run pytest` (connects to PostgreSQL on `127.0.0.1:5432`), `git` writes, `pnpm install`/`add`/`remove` (uses the global store; sandboxed runs create a local `.pnpm-store/`), `npx`, and `run_command` calls targeting sibling worktrees (`../InfiniteScribe-*`).
- **Search**: Use `graphify` first for codebase/symbol lookups (`.agents/rules/graphify.md`); use `rg` only for raw text when `graphify` does not cover it.

### Triage labels

Five canonical roles, each label named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Read `GLOSSARY.md` before writing domain copy, symbols, or PRs. Single-context; see `docs/agents/domain.md`.

### Backend

Python 3.12 managed with `uv` in `infinitescribe-be/`. See `infinitescribe-be/README.md` for run commands, database setup, and check gates (`pytest`, `ruff`, `mypy`).

### Frontend

Run `pnpm` and `npx` commands directly from `infinitescribe-fe/` (requires Node 24.24.0 / pnpm 12.28.0; if `node -v` differs, prepend `~/.nvm/versions/node/v24.24.0/bin` to `PATH`), use `npx` instead of `pnpm dlx` for one-off CLI packages, and run `pnpm check` as the final verification gate. See `infinitescribe-fe/README.md` for commands, gates, conventions, and the TypeScript 6/7 and ESLint 9 toolchain notes.

### Web / Docs

Run `pnpm` commands directly from `infinitescribe-web/` (Node `24.x` / pnpm `12.28.0`). Pass `ASTRO_TELEMETRY_DISABLED=1` when running `pnpm check` (`astro check` / `astro build`) inside the sandbox, and keep `typescript` pinned to `6.x` until `@astrojs/check` and `typescript-eslint` support TS 7. See `infinitescribe-web/README.md` for commands and Vercel setup.

### Coding standards

Judgement calls the linter cannot enforce live in `CODING_STANDARDS.md`.
