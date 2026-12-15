## Agent skills

### Issue tracker

Issues live in `nurmuhamadas/myscribe` GitHub Issues. Always run `gh` with `BypassSandbox: true` and `--json ...` (plain `gh issue view` fails on the Projects-classic deprecation). See `docs/agents/issue-tracker.md`.

### Sandbox & search

- **Needs `BypassSandbox: true`**: `gh`, `docker compose`, `uv run pytest` (connects to PostgreSQL on `127.0.0.1:5432`), `git` writes, and `pnpm install`/`add`/`remove` (uses the global store; sandboxed runs create a local `.pnpm-store/`).
- **Search**: `rg` is not installed. Use `graphify` first for codebase/symbol lookups (`.agents/rules/graphify.md`); use `grep -rn` only for raw text when `graphify` does not cover it.

### Triage labels

Five canonical roles, each label named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Read `GLOSSARY.md` before writing domain copy, symbols, or PRs. Single-context; see `docs/agents/domain.md`.

### Frontend

Node 24.24.0 and pnpm 12.28.0 live at `~/.nvm/versions/node/v24.24.0/bin`. Run frontend commands from `myscribe-fe/` with that bin first on `PATH`. See `myscribe-fe/README.md` for commands, gates, conventions, and the TypeScript 6/7 and ESLint 9 toolchain notes.

### Coding standards

Judgement calls the linter cannot enforce live in `CODING_STANDARDS.md`.
