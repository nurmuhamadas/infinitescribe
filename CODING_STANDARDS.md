# Coding Standards

Judgement calls that lint, typing, and tests cannot settle. Mechanical rules
(naming, feature boundaries, formatting) live in the frontend linter; this file
exists for what a reviewer has to weigh.

## Frontend

### One owner per alias

Each `@/` alias has one implementation. Preset-generated wrappers own their
alias: shadcn primitives import `cn` from `@/lib/utils`, not from the underlying
package. When a preset is regenerated, update the wrapper instead of adding a
second import path.

### Documented structure is real

The tree in `myscribe-fe/README.md` must match `src/`. A planned directory is
created with a `.gitkeep` when it is documented, and dropped from the docs when
it stops existing. Reviewers compare `ls src` with the README.

### Preset wiring is exercised

Preset pieces that are installed are used by the shell on the first screen: an
icon renders, a heading uses `font-heading`, a control uses the preset radius.
An installed-but-unused dependency is not evidence that the preset works.

### Feature boundaries beyond the linter

The linter blocks deep imports across features. Reviewers also check that a
feature's public API is all another part of the app needs: no cross-feature
state, no shared feature types reached through deep paths, and no `index.ts`
that re-exports the whole internal tree.

## Review

- A rule that reduces to a fixed syntactic pattern belongs in the linter, not
  here. When prose here starts mapping to a deterministic check, promote it and
  delete the prose.
- When a standard here conflicts with the issue spec, the spec wins for that
  change. Surface the conflict in the PR instead of silently overriding either.
