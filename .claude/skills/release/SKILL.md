---
name: release
description: Release a new MattWorkflow version and install it on this machine.
disable-model-invocation: true
---

# Release

Run the steps in order. A script refusal is a stop: report its message and fix the cause.

## 1. Bump

Pick `X.Y.Z` from the commits since the latest tag: any `feat` raises the minor, otherwise the patch. An argument from the Owner wins.

On `chore/release-vX.Y.Z`, forked from `origin/main`:

```sh
node scripts/release.mjs bump X.Y.Z
pnpm build:release
```

Run `commands.check` from `docs/agents/project.toml`, commit `chore(release): bump MattWorkflow to vX.Y.Z`, push, and open a PR.

Done when the PR is open. Give the Owner its link and end your turn: the Owner merges.

## 2. Publish

```sh
git fetch origin
git switch --detach origin/main
node scripts/release.mjs publish X.Y.Z
```

`publish` refuses until the bump is on `origin/main`, so run it as soon as the Owner says it is merged.

Done when it prints `Released vX.Y.Z.`

## 3. Install

```sh
orca plugin install pnm1133/orca-mattpocock-workflow@vX.Y.Z
```

A development copy of this repo has another key (`local.*`) and shows a second MattWorkflow panel. When `orca plugin list` shows one, run `orca plugin dev unload <dir>`. When the install asks for approval, show the Owner the new access and ask.

Done when `orca plugin list` shows `pnm1133.mattpocock-workflow-dev` at `X.Y.Z` and it is the only enabled MattWorkflow.
