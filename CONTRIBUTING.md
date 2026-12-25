# Contributing to InfiniteScribe

Thank you for your interest in contributing to InfiniteScribe! Whether you are fixing
a bug, improving documentation, or proposing a new feature, this guide explains
how to get started.

By participating in this project, you agree to abide by our
[Code of Conduct](CODE_OF_CONDUCT.md).

## Before You Start

- Search existing issues and pull requests first to avoid duplicate work.
- For large features, architecture changes, or behavior changes, **open an issue
  first** so we can align on the approach before you invest time in code.
- Review [`GLOSSARY.md`](GLOSSARY.md) so your code, UI copy, and docs use the
  canonical domain terms (**Project**, **Folder**, **File**, **Transcript**,
  **Segment**, **Transcription Model**).
- Review [`CODING_STANDARDS.md`](CODING_STANDARDS.md) for reviewer judgement
  calls that linters cannot enforce.

## Local Setup

Follow the [Development](README.md#development) section in the root README to
run the FastAPI backend (with embedded SQLite) and the React frontend locally.

App-specific commands and layout live in:

- [`infinitescribe-be/README.md`](infinitescribe-be/README.md) — backend
- [`infinitescribe-fe/README.md`](infinitescribe-fe/README.md) — frontend
- [`infinitescribe-web/README.md`](infinitescribe-web/README.md) — website & docs

## Making Changes

1. Fork the repository and create a branch from `main`:

   ```bash
   git checkout -b feat/short-description
   ```

2. Keep your changes focused on a single concern. Avoid bundling unrelated
   refactors or formatting churn.
3. Add or update tests alongside your code changes:
   - **Frontend:** Vitest unit/component tests beside the module under test
     (`*.test.ts` / `*.test.tsx`).
   - **Backend:** pytest unit tests (run without a database via
     `uv run pytest -m "not database"`) and database-marked integration tests
     where appropriate.
4. Keep documentation in sync when you change setup steps, commands, structure,
   or API behavior.

## Commit Messages

We recommend [Conventional Commits](https://www.conventionalcommits.org/) as a
lightweight convention (not CI-enforced):

- `feat:` — new feature
- `fix:` — bug fix
- `docs:` — documentation only
- `refactor:` — code change that neither fixes a bug nor adds a feature
- `test:` — adding or updating tests
- `chore:` — maintenance, dependencies, or tooling

## Required Checks

CI runs the following checks on every pull request targeting `main` (see
[`.github/workflows/ci.yml`](.github/workflows/ci.yml)). Run them locally before
opening a PR:

### Frontend (`infinitescribe-fe/`)

```bash
pnpm check
```

Runs `format:check`, `lint` (zero warnings), `typecheck`, `test`, and `build`.
Run `pnpm format` first if Prettier reports formatting differences.

### Backend (`infinitescribe-be/`)

```bash
make check
```

Runs `ruff check .`, `ruff format --check .`, `mypy` (strict mode), and
`pytest` (runs against disposable temporary SQLite files — no external database
required).

### Website & Docs (`infinitescribe-web/`)

```bash
pnpm check
```

Runs `format:check`, `lint`, `astro check`, unit/SEO tests, `astro build`, and
site smoke tests.

## Opening a Pull Request

1. Push your branch to your fork and open a pull request against `main`.
2. Fill out the pull request template clearly, linking any related issue (e.g.,
   `Closes #123`).
3. Make sure all CI checks pass and be ready to address review feedback.

## Contributor License Grant

By submitting a pull request or other contribution to this repository, you agree
that your contribution is licensed under the repository's
[`AGPL-3.0-only`](LICENSE) license, and you grant the project maintainer a
perpetual, worldwide, non-exclusive, royalty-free, irrevocable license to
redistribute, relicense, or dual-license your contribution (including under a
separate commercial license).

## AI-Assisted Contributions

If you use an AI coding agent while working on InfiniteScribe, please point it to
[`AGENTS.md`](AGENTS.md) and [`docs/agents/`](docs/agents/) so it follows the
repository's conventions and verification gates. You are responsible for
reviewing, understanding, and testing every line in your pull request.
