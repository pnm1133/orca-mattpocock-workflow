# orca-mattpocock-workflow

## Issue tracker, triage labels and domain docs

### Issue tracker

Issues and specs live in GitHub Issues on `pnm1133/orca-mattpocock-workflow`; every operation goes through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The seven role labels keep their default names (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, `bug`, `enhancement`), matching `TRACKER_LABELS` in `src/protocol/labels.ts`. See `docs/agents/triage-labels.md`.

### Domain docs

Single context: `GLOSSARY.zh-CN.md` at the repository root (the Chinese glossary for Chinese-speaking agents; `GLOSSARY.md` is the English style-guide version) plus `docs/adr/` for decision records. See `docs/agents/domain.md`.

## Branch model

Single trunk (trunk-based): `main` is the only long-lived branch — no `develop`, `release/*`, or `staging`. Development branches, including Orca worktree branches named `<bugfix|feat>/<ticket>[-<slug>]`, fork from `main`, stay short-lived, and are deleted once merged. Changes reach `main` only through a pull request — no direct pushes or local merges into `main` — and pull requests merge on GitHub with a merge commit ("Create a merge commit"), never squash or rebase merge; `pr/*` branches exist only to receive external PRs. Releases ride annotated `vX.Y.Z` tags on `main`, never release branches (only the tag is pushed outside a pull request). See the release process in `docs/development.md`.

## Checks

Work is done when `pnpm typecheck && pnpm test` passes and `dist/` is rebuilt with `pnpm build:release` and committed. GitHub runs the same check on every pull request (`.github/workflows/check.yml`).

The tests cannot see layout. After a change to how the panel looks, take a picture of each changed screen and look at it: see "Looking at the panel" in `docs/development.md`.
