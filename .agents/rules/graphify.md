---
trigger: always_on
description: Consult the graphify knowledge graph at graphify-out/ for codebase and architecture questions.
---

## graphify

When `graphify-out/graph.json` exists, **start every codebase, symbol, or architecture lookup with `graphify` instead of `grep`/`read_file`**, and include this rule in every exploration subagent prompt.

- **Structural lookup (`file:line`)**: `graphify def NAME`, `graphify callers NAME` / `callees NAME` (`--depth 3` for transitive), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, `graphify outline FILE`. (`callers` already cross-checks with rg.)
- **Architecture & concepts**: `graphify query "<exact concept>" --depth 1 --budget 800` (use structural lookups above first for known symbols; inspect known file/directory paths directly instead of passing paths to `graphify query`), `graphify path "<A>" "<B>"`, `graphify explain "<concept>"`.
- **Markdown sections**: `graphify section "<heading>"` prints the section text directly.
- **Navigation**: prefer `graphify-out/wiki/index.md` over raw browsing; read `graphify-out/GRAPH_REPORT.md` only for broad review when the commands above lack context. Read raw source files only for the line ranges `graphify` points to.
- **After code edits**: let the `post-commit` hook rebuild the graph; run `graphify update .` (AST-only, no API cost) only when you need fresh graph queries before committing. `graphify-out/` is git-ignored; never commit it or flag its churn in PRs.
