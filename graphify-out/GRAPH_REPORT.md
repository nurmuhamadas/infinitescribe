# Graph Report - MyScribe  (2026-12-14)

## Corpus Check
- 70 files · ~9,198 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 19 file(s) not represented in the graph (top: (none) 14, .example 2, .ini 1)

## Summary
- 461 nodes · 684 edges · 37 communities (20 shown, 17 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0f8e70dc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backend FastAPI Core
- eslint.config.js
- Coding Standards and ADR
- Health Feature and Config
- TypeScript App Config
- main.tsx
- devDependencies
- Database and Migrations
- shadcn Component Aliases
- TypeScript Node Config
- PostgreSQL Compose Service
- Backend Routers and Schemas
- Frontend Package Scripts
- package.json
- Issue Triage Workflow
- test_test_database.py
- Node Version Script
- Vite Env Types
- TypeScript Project References
- Import Alias Ownership
- Favicon Asset
- Backend Package Metadata
- vite.config.ts
- MyScribe
- vitest
- engines
- dependencies
- eslint-plugin-react
- eslint-plugin-react-refresh

## God Nodes (most connected - your core abstractions)
1. `Settings` - 27 edges
2. `compilerOptions` - 27 edges
3. `compilerOptions` - 19 edges
4. `create_app()` - 15 edges
5. `create_database_engine()` - 11 edges
6. `scripts` - 11 edges
7. `MyScribe FastAPI Backend` - 9 edges
8. `Use Async SQLAlchemy + asyncpg on PostgreSQL 18` - 9 edges
9. `test_database()` - 8 edges
10. `_maintenance_connection()` - 8 edges

## Surprising Connections (you probably didn't know these)
- `Feature Boundaries Beyond the Linter` --semantically_similar_to--> `Feature Public API via index.ts`  [INFERRED] [semantically similar]
  CODING_STANDARDS.md → myscribe-fe/README.md
- `Issue Spec Wins, Conflict Surfaced in the PR` --semantically_similar_to--> `Flag ADR Conflicts Instead of Silently Overriding`  [INFERRED] [semantically similar]
  CODING_STANDARDS.md → docs/agents/domain.md
- `One Owner Per @/ Alias` --conceptually_related_to--> `Frontend Naming Conventions`  [INFERRED]
  CODING_STANDARDS.md → myscribe-fe/README.md
- `Root Documentation Map` --references--> `Single-Context Repo Layout (GLOSSARY.md at root)`  [INFERRED]
  README.md → docs/agents/domain.md
- `Alembic over the Async Engine` --implements--> `Use Async SQLAlchemy + asyncpg on PostgreSQL 18`  [EXTRACTED]
  myscribe-be/README.md → docs/adr/0001-async-sqlalchemy-asyncpg-postgresql-18.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Frontend Gate and Structure Discipline** — myscribe_fe_readme_commands, myscribe_fe_readme_structure, coding_standards_documented_structure_is_real, coding_standards_preset_wiring_is_exercised [INFERRED 0.75]
- **Agent Convention Pointers in AGENTS.md** — agents_issue_tracker_pointer, agents_triage_label_roles, agents_domain_docs_single_context, agents_coding_standards_pointer, agents_graphify_usage_policy [INFERRED 0.85]
- **Async PostgreSQL 18 Data Stack** — docs_adr_0001_async_sqlalchemy_asyncpg_postgresql_18_decision, myscribe_be_readme_database, myscribe_be_readme_alembic_async_migrations, myscribe_be_readme_session_dependency [INFERRED 0.85]

## Communities (37 total, 17 thin omitted)

### Community 0 - "Backend FastAPI Core"
Cohesion: 0.06
Nodes (26): Settings, create_database_engine(), get_db_session(), create_app(), alembic_config(), app_settings(), client(), _create_database() (+18 more)

### Community 1 - "eslint.config.js"
Cohesion: 0.12
Nodes (15): componentNamingRules, featureBoundaryRules, namingConventionRules, eslint-config-prettier@^10.2.0, @eslint/js@^9.39.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-unicorn@^65.0.1, globals@^17.15.0 (+7 more)

### Community 2 - "Coding Standards and ADR"
Cohesion: 0.06
Nodes (23): Agent Coding Standards Pointer, Agent Domain Docs are Single-Context, Coding Standards (judgement calls the linter cannot enforce), Read Relevant ADRs Before Exploring, GLOSSARY.md Vocabulary Discipline, Single-Context Repo Layout (GLOSSARY.md at root), Alembic over the Async Engine, Backend Checks (pytest, ruff, mypy) (+15 more)

### Community 3 - "Health Feature and Config"
Cohesion: 0.11
Nodes (20): AppConfig, appConfig, configuredApiBaseUrl, fetchHealth(), HealthStatus(), StatusRow(), StatusRowProps, healthQueryKey (+12 more)

### Community 4 - "TypeScript App Config"
Cohesion: 0.07
Nodes (28): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, exactOptionalPropertyTypes, forceConsistentCasingInFileNames, jsx, lib (+20 more)

### Community 5 - "main.tsx"
Cohesion: 0.13
Nodes (14): react@^19.3.1, react-dom@^19.3.1, AppLayout(), queryClient, rootElement, AppProviders(), AppProvidersProps, router (+6 more)

### Community 6 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, eslint@^9.39.5, jsdom@^31.3.0, prettier@^3.10.2, @testing-library/dom@^10.4.2, typescript@npm:@typescript/typescript6@^6.0.2, typescript7@npm:typescript@^7.0.2, vite@^8.4.0 (+7 more)

### Community 7 - "Database and Migrations"
Cohesion: 0.11
Nodes (7): get_settings(), Base, configure_database_url(), do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online()

### Community 8 - "shadcn Component Aliases"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 9 - "TypeScript Node Config"
Cohesion: 0.10
Nodes (20): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+12 more)

### Community 10 - "PostgreSQL Compose Service"
Cohesion: 0.11
Nodes (17): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, interval, retries, start_period, test, timeout (+9 more)

### Community 11 - "Backend Routers and Schemas"
Cohesion: 0.16
Nodes (5): read_health(), create_v1_router(), read_api_root(), ApiRootResponse, HealthResponse

### Community 12 - "Frontend Package Scripts"
Cohesion: 0.18
Nodes (11): scripts, build, check, dev, format, format:check, lint, preinstall (+3 more)

### Community 13 - "package.json"
Cohesion: 0.14
Nodes (13): prettier-plugin-tailwindcss@^0.8.1, @types/node@^24.19.5, @types/react@^19.3.0, @types/react-dom@^19.3.0, name, packageManager, private, type (+5 more)

### Community 14 - "Issue Triage Workflow"
Cohesion: 0.29
Nodes (7): Agent Issue Tracker Convention, Agent Triage Label Roles, Native Issue Blocking Dependencies, GitHub Issue Tracker via gh CLI, PRs as a Request Surface: no, Wayfinder Operations (map plus child tickets), Five Canonical Triage Roles

### Community 15 - "test_test_database.py"
Cohesion: 0.11
Nodes (6): preflight(), test_cors_preflight_allows_configured_origin(), test_cors_preflight_rejects_default_origin_when_not_configured(), test_health_returns_ok(), test_database_client_serves_handlers_from_the_test_database(), test_test_database_is_disposable_and_migrated()

### Community 30 - "vite.config.ts"
Cohesion: 0.33
Nodes (4): @tailwindcss/vite@^4.3.5, @vitejs/plugin-react@^6.3.0, @tailwindcss/vite, @vitejs/plugin-react

### Community 32 - "vitest"
Cohesion: 0.29
Nodes (6): @testing-library/jest-dom@^8.0.0, @testing-library/react@^16.3.3, vitest@^5.1.2, @testing-library/jest-dom, @testing-library/react, vitest

### Community 33 - "engines"
Cohesion: 0.67
Nodes (3): engines, node, pnpm

### Community 34 - "dependencies"
Cohesion: 0.09
Nodes (23): dependencies, @base-ui/react@^1.9.0, class-variance-authority@^0.7.1, cn@^0.5.2, @fontsource-variable/nunito-sans@^5.3.1, @fontsource-variable/roboto@^5.3.1, @phosphor-icons/react@^2.1.10, react-router@^8.5.4 (+15 more)

## Knowledge Gaps
- **15 isolated node(s):** `myscribe-be`, `Native Issue Blocking Dependencies`, `PRs as a Request Surface: no`, `Agent Issue Tracker Convention`, `Agent Triage Label Roles` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 207 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `devDependencies` connect `devDependencies` to `vitest`, `eslint.config.js`, `eslint-plugin-react`, `eslint-plugin-react-refresh`, `package.json`, `vite.config.ts`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `create_app()` (e.g. with `Settings` and `lifespan()`) actually correct?**
  _`create_app()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `myscribe-be`, `Native Issue Blocking Dependencies`, `PRs as a Request Surface: no` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backend FastAPI Core` be split into smaller, more focused modules?**
  _Cohesion score 0.05536568694463431 - nodes in this community are weakly interconnected._
- **Why does `react` connect `main.tsx` to `Health Feature and Config`, `package.json`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `eslint.config.js` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `Settings` connect `Backend FastAPI Core` to `Database and Migrations`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._