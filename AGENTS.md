## Agent skills

### Issue tracker

Issues live in `nurmuhamadas/myscribe` GitHub Issues, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical roles, each label named after its role (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See `docs/agents/triage-labels.md`.

### Domain docs

Single-context. See `docs/agents/domain.md`.

### Frontend

Node 24.24.0 and pnpm 12.28.0 live at `~/.nvm/versions/node/v24.24.0/bin`. Run frontend commands from `myscribe-fe/` with that bin first on `PATH`. See `myscribe-fe/README.md` for commands, gates, conventions, and the TypeScript 6/7 and ESLint 9 toolchain notes.

### Coding standards

Judgement calls the linter cannot enforce live in `CODING_STANDARDS.md`.
