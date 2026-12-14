# Graph Report - MyScribe  (2026-12-14)

## Corpus Check
- 66 files · ~8,268 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 19 file(s) not represented in the graph (top: (none) 14, .example 2, .ini 1)

## Summary
- 407 nodes · 568 edges · 29 communities (15 shown, 14 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5d3b19de`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Backend FastAPI Core
- Frontend ESLint Config
- Coding Standards and ADR
- Health Feature and Config
- TypeScript App Config
- Frontend UI Dependencies
- App Shell and Providers
- Database and Migrations
- shadcn Component Aliases
- TypeScript Node Config
- PostgreSQL Compose Service
- Backend Routers and Schemas
- Frontend Package Scripts
- Issue Triage Workflow
- Backend CORS Tests
- Node Version Script
- Vite Env Types
- TypeScript Project References
- Import Alias Ownership
- Favicon Asset
- Backend Package Metadata

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 27 edges
2. `Settings` - 19 edges
3. `compilerOptions` - 19 edges
4. `create_app()` - 14 edges
5. `scripts` - 10 edges
6. `create_database_engine()` - 9 edges
7. `MyScribe FastAPI Backend` - 9 edges
8. `Use Async SQLAlchemy + asyncpg on PostgreSQL 18` - 9 edges
9. `get_settings()` - 7 edges
10. `create_v1_router()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Feature Boundaries Beyond the Linter` --semantically_similar_to--> `Feature Public API via index.ts`  [INFERRED] [semantically similar]
  CODING_STANDARDS.md → myscribe-fe/README.md
- `Issue Spec Wins, Conflict Surfaced in the PR` --semantically_similar_to--> `Flag ADR Conflicts Instead of Silently Overriding`  [INFERRED] [semantically similar]
  CODING_STANDARDS.md → docs/agents/domain.md
- `Root Documentation Map` --references--> `Single-Context Repo Layout (GLOSSARY.md at root)`  [INFERRED]
  README.md → docs/agents/domain.md
- `One Owner Per @/ Alias` --conceptually_related_to--> `Frontend Naming Conventions`  [INFERRED]
  CODING_STANDARDS.md → myscribe-fe/README.md
- `Alembic over the Async Engine` --implements--> `Use Async SQLAlchemy + asyncpg on PostgreSQL 18`  [EXTRACTED]
  myscribe-be/README.md → docs/adr/0001-async-sqlalchemy-asyncpg-postgresql-18.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Frontend Gate and Structure Discipline** — myscribe_fe_readme_commands, myscribe_fe_readme_structure, coding_standards_documented_structure_is_real, coding_standards_preset_wiring_is_exercised [INFERRED 0.75]
- **Agent Convention Pointers in AGENTS.md** — agents_issue_tracker_pointer, agents_triage_label_roles, agents_domain_docs_single_context, agents_coding_standards_pointer, agents_graphify_usage_policy [INFERRED 0.85]
- **Async PostgreSQL 18 Data Stack** — docs_adr_0001_async_sqlalchemy_asyncpg_postgresql_18_decision, myscribe_be_readme_database, myscribe_be_readme_alembic_async_migrations, myscribe_be_readme_session_dependency [INFERRED 0.85]

## Communities (29 total, 14 thin omitted)

### Community 0 - "Backend FastAPI Core"
Cohesion: 0.07
Nodes (17): get_settings(), Settings, create_database_engine(), get_db_session(), create_app(), client(), settings(), read_example_environment() (+9 more)

### Community 1 - "Frontend ESLint Config"
Cohesion: 0.06
Nodes (50): componentNamingRules, featureBoundaryRules, namingConventionRules, @tailwindcss/vite@^4.3.5, devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.2.0, @eslint/js@^9.39.5 (+42 more)

### Community 2 - "Coding Standards and ADR"
Cohesion: 0.06
Nodes (23): Agent Coding Standards Pointer, Agent Domain Docs are Single-Context, Coding Standards (judgement calls the linter cannot enforce), Read Relevant ADRs Before Exploring, GLOSSARY.md Vocabulary Discipline, Single-Context Repo Layout (GLOSSARY.md at root), Alembic over the Async Engine, Backend Checks (pytest, ruff, mypy) (+15 more)

### Community 3 - "Health Feature and Config"
Cohesion: 0.12
Nodes (19): AppConfig, appConfig, configuredApiBaseUrl, fetchHealth(), HealthStatus(), StatusRow(), StatusRowProps, healthQueryKey (+11 more)

### Community 4 - "TypeScript App Config"
Cohesion: 0.07
Nodes (28): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, exactOptionalPropertyTypes, forceConsistentCasingInFileNames, jsx, lib (+20 more)

### Community 5 - "Frontend UI Dependencies"
Cohesion: 0.09
Nodes (23): dependencies, @base-ui/react@^1.9.0, class-variance-authority@^0.7.1, cn@^0.5.2, @fontsource-variable/nunito-sans@^5.3.1, @fontsource-variable/roboto@^5.3.1, @phosphor-icons/react@^2.1.10, react-router@^8.5.4 (+15 more)

### Community 6 - "App Shell and Providers"
Cohesion: 0.13
Nodes (15): react@^19.3.1, react-dom@^19.3.1, AppLayout(), queryClient, rootElement, AppProviders(), AppProvidersProps, router (+7 more)

### Community 7 - "Database and Migrations"
Cohesion: 0.12
Nodes (6): Base, configure_database_url(), do_run_migrations(), run_async_migrations(), run_migrations_offline(), run_migrations_online()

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
Cohesion: 0.17
Nodes (5): read_health(), create_v1_router(), read_api_root(), ApiRootResponse, HealthResponse

### Community 12 - "Frontend Package Scripts"
Cohesion: 0.20
Nodes (10): scripts, build, check, dev, format, format:check, lint, preinstall (+2 more)

### Community 14 - "Issue Triage Workflow"
Cohesion: 0.29
Nodes (7): Agent Issue Tracker Convention, Agent Triage Label Roles, Native Issue Blocking Dependencies, GitHub Issue Tracker via gh CLI, PRs as a Request Surface: no, Wayfinder Operations (map plus child tickets), Five Canonical Triage Roles

### Community 15 - "Backend CORS Tests"
Cohesion: 0.48
Nodes (3): preflight(), test_cors_preflight_allows_configured_origin(), test_cors_preflight_rejects_default_origin_when_not_configured()

## Knowledge Gaps
- **15 isolated node(s):** `myscribe-be`, `GLOSSARY.md Vocabulary Discipline`, `Agent Domain Docs are Single-Context`, `Native Issue Blocking Dependencies`, `PRs as a Request Surface: no` (+10 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 191 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `App Shell and Providers` to `Frontend ESLint Config`, `Health Feature and Config`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `Settings` (e.g. with `create_database_engine()` and `create_app()`) actually correct?**
  _`Settings` has 5 INFERRED edges - model-reasoned connections that need verification._
- **What connects `myscribe-be`, `GLOSSARY.md Vocabulary Discipline`, `Agent Domain Docs are Single-Context` to the rest of the system?**
  _15 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Backend FastAPI Core` be split into smaller, more focused modules?**
  _Cohesion score 0.07197763801537387 - nodes in this community are weakly interconnected._
- **Why does `@phosphor-icons/react` connect `Frontend UI Dependencies` to `Frontend ESLint Config`, `Health Feature and Config`, `App Shell and Providers`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `Frontend ESLint Config` be split into smaller, more focused modules?**
  _Cohesion score 0.055904961565338925 - nodes in this community are weakly interconnected._
- **Should `Coding Standards and ADR` be split into smaller, more focused modules?**
  _Cohesion score 0.06219512195121951 - nodes in this community are weakly interconnected._