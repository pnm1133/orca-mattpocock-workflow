English | [简体中文](development.zh-CN.md)

# Development

Load this repository as an Orca development plugin with the Orca CLI and iterate live. Run every
command from the repository root.

## Setup

```bash
pnpm install      # runs one build automatically
pnpm typecheck
pnpm test
pnpm build        # artifacts: dist/worker/main.mjs, dist/panel/panel.{html,js,css}
```

The manifest (`orca-plugin.json`) points at artifacts under `dist/`; four of those files are
committed and source maps are not. **After changing `src/`, run `pnpm build` first, otherwise the
worker still runs the old code** — this is the easiest trap: `orca plugin dev reload` restarts the
worker, not the build.

The Orca CLI and the desktop app must be the same version (`orca --version` has the same origin as
the in-app version). A local install puts the CLI at
`/Applications/Orca.app/Contents/Resources/bin/orca`.

## Loading and approval

```bash
orca plugin validate .          # offline manifest validation; never runs plugin code; exit 0/1/2/3
orca plugin dev load .          # load as a development plugin
```

The plugin runs code and asks for workspace read/write access, so the first load is blocked and the
command prints the grant list and a fingerprint:

```
local.mattpocock-workflow-dev 0.1.0 needs approval before it can run.
Approving MattWorkflow (…) grants:
- Runs its own code in a separate Node.js process …
Fingerprint: ap1-014bde73684c890b2bbec2b2ac55dd75
Next step: To approve, run: orca plugin dev load . --approve ap1-014bde73684c890b2bbec2b2ac55dd75
```

Rerun the command with the `--approve` flag it printed:

```bash
orca plugin dev load . --approve ap1-014bde73684c890b2bbec2b2ac55dd75
```

Exit codes: `0` success, `1` error, `2` invalid plugin, `3` approval required (or stale
fingerprint). The fingerprint is bound to this plugin, version, file set and access combination.
Later code edits do not ask again; new permissions or changed commands do.

After approval the plugin key is `local.mattpocock-workflow-dev`; the commands below use it.

## Daily loop

```bash
orca plugin dev watch .          # load + stream logs and reloads; Ctrl-C exits
```

`watch` is the most useful command while developing: it loads the folder, prints every panel and
worker log line, reloads after each file change, and reports status changes (errored / invalid carry
the error). `Ctrl-C` unloads the development folder (if it was already loaded, it stays loaded). Add
`--check` to run `orca plugin check` after every load and reload; add
`--shot <directory> --shot-panel tickets` to save one panel PNG after every reload.

When you do not want to keep a watcher running, reload manually:

```bash
pnpm build                     # build first
orca plugin dev reload .      # then reload (also catches missed file changes)
```

Changing a command or shortcut requires a new approval; `reload` prints the new fingerprint.

## Looking at the panel

```bash
orca plugin open local.mattpocock-workflow-dev --panel tickets   # open in the right sidebar
orca plugin shot local.mattpocock-workflow-dev --panel tickets --out shots/tickets.png
orca plugin dev inspect local.mattpocock-workflow-dev            # panel DevTools (desktop app only)
orca plugin logs local.mattpocock-workflow-dev                  # recent worker log lines
orca plugin list --json                                      # status of every plugin; dev folders have isDev
```

`orca plugin shot` draws the real panel with real tickets, but only its first screen: Orca cannot
click inside an HTML panel. The PNG has a transparent background. For any other screen, use the
script below. It needs Google Chrome (`CHROME_PATH` names another binary) but not Orca, and it
draws the panel from `src/` with sample tickets, so no build is needed:

```bash
node scripts/panel-shot.mjs --click tips,flow-tab-bug-chain --out .orca/shots/bug-chain.png
node scripts/panel-shot.mjs --click ticket-row --theme light --locale zh-CN --width 320
```

`--click` takes `data-testid` values and clicks them in order. A wrong name fails and lists the names
on that screen. The sample tickets are in `scripts/panel-shot-page.ts`; a screen without sample data,
such as Relationships or Environment, shows its error state. The theme colors are close to those of
Orca, not equal.

The panel runs in an iframe with no network permission (`img-src data:`): remote avatar URLs cannot
be handed to `<img>` directly. A log line such as
`blocked img-src https://avatars.githubusercontent.com` means some code bypassed the worker proxy.
Avatars always go through `avatar.read`: the worker downloads the image, turns it into a data URL,
and the panel renders that.

## Language

The globe icon in the panel's top-right opens a single-choice menu that writes the `language` plugin
setting (`auto` / `zh-CN` / `en`) and takes effect immediately. The entry is an icon rather than a
native dropdown so it always takes one glyph of width and never competes with the view tabs in a
narrow sidebar. `auto` follows Orca's UI locale (`orca.locale`); `zh*` resolves to
Chinese, `en*` to English, and everything else to Chinese. The same setting is available in Orca's
Settings → Plugins; the panel subscribes to setting changes, so no reload is needed.

Messages are maintained only in the two catalogs in `src/protocol/i18n.ts`; a Chinese literal under
`src/` outside those catalogs and the tracker labels is caught by `src/panel/i18n-guard.test.ts`. The worker
does not know the panel's language, so errors and environment check details are sent as message
ids with parameters (`src/protocol/message.ts`) and translated in the panel. Skill bodies always use the `zh-CN`
catalog; content under `skills/` does not follow the UI language.

## Calling the worker

Panel requests go through `orca.plugin.request(name, input)` and land in the worker handler
registered with `orca.panels.handle(name, …)`. The CLI can bypass the panel:

```bash
orca plugin dev request . snapshot.get --data '{}' --json
orca plugin dev request . workspace.current --data '{}' --json
```

Names come from `RPC_METHODS` in `src/protocol/tracker.ts` and the panel-only handlers in
`src/worker/rpc-bridge.ts` (such as `workspace.current`, `workspace.open`, `skills.install` and
`skills.update`). `--data` is the input JSON; when omitted
the handler receives `null`. `--panel` sets the calling panel id (default `orca-cli`);
`--timeout-ms` bounds the wait.

An installed (non-development) plugin refuses these calls; to use `dev request`, load the folder as
a development plugin.

After adding or renaming a handler under `src/`, run `pnpm build` before
`orca plugin dev reload`: the worker registers handlers only on restart, otherwise you get
`unknown_method: no panel handler named …`. If the same error survives `reload`, the host reused the
old worker: `orca plugin dev unload . && orca plugin dev load .` forces a new one.

## Emitting events

The worker and the panel both subscribe to `workspace.changed`; emit one manually:

```bash
orca plugin dev emit . workspace.changed --data '{"context":{"branch":"main","displayName":"demo","terminals":[]}}' --json
```

The payload is validated against the host schema and rejected when invalid. The
`workspace.changed` payload is
`{ context: { workspaceId?, branch, displayName, terminals: [{ id, title? }] } }`; `branch` and
`displayName` are required and `workspaceId` is optional. The `delivered` field in the output says
whether the worker and how many open panels received it.

## Types

```bash
orca plugin types .             # writes .orca/types/orca/*.d.ts and tsconfig.json
```

`.orca/` is in `.gitignore`, and `orca plugin dev load` refreshes it automatically for TypeScript
plugins. This repository does not point `tsconfig.json` at those types: `src/worker/orca-types.ts`
is a small hand-written interface set that covers only the host APIs it uses, which is a smaller
surface to maintain than following the full typings.

## Installing as a regular local plugin

A dev plugin is only good for edit-and-look; to keep it resident in Orca like a normal plugin, use a
folder install:

```bash
pnpm build                     # dist/ holds the artifacts the manifest points to
pnpm run pack:plugin           # produces .orca/plugin-package (a copy of the runtime files)
orca plugin dev unload .       # unload the dev plugin with the same key first, or the keys collide
orca plugin install .orca/plugin-package
```

The first install prints the grant list and a fingerprint; rerun the `--approve` command it gives.
Once installed, the key is `local.mattpocock-workflow-dev`, its source is the `.orca/plugin-package`
folder, and `orca plugin list` no longer marks it `isDev`.

Do not run `orca plugin install .` directly: a folder install copies the whole directory,
skipping only the root `.git`, and pnpm's symlinks in `node_modules` make the install fail
(`symlink not allowed in plugin content`). `.orca/plugin-package` contains only `orca-plugin.json`,
`README.md`, `dist/` and `skills/`, and the directory is already in `.gitignore`.

Daily updates:

```bash
pnpm build && pnpm run pack:plugin
orca plugin update local.mattpocock-workflow-dev
```

A folder-install update copies the directory again; new permissions, commands, panels or a version
change may require re-approval, and the command prints the new fingerprint. Plugin-private data lives
under `~/Library/Application Support/orca/plugins-data/`, keyed by plugin key.

## Cleanup

```bash
orca plugin dev unload .        # remove the development folder
```

Unloading needs no approval; an installed plugin with the same key comes back and asks for approval
again according to its own permissions.

## Branches and merging

`main` is trunk. Changes reach `main` only through a pull request — do not commit, merge locally, or
push directly to `main`. Fork a short-lived `<bugfix|feat>/<ticket>[-<slug>]` branch from
`origin/main`, push it, and open a pull request targeting `main` (with a closing keyword such as
`Closes #12` so merging closes the ticket):

```bash
git fetch origin
git switch -c bugfix/12-gitlab origin/main
# ... commit changes ...
git push -u origin bugfix/12-gitlab
gh pr create --base main
```

If `origin/main` moves ahead while you work, merge `origin/main` into the feature branch
(`git fetch origin && git merge origin/main`) and push normally — no forced push is needed. Do not
set `merge.ff=only` in local git config — it blocks merging `origin/main` into a feature branch —
and leave `pull.rebase` off so pulls do not rewrite branch commits. After the pull request is
merged on GitHub, update your local `main` (`git switch main && git pull --ff-only`) and delete the
short-lived branch (`git branch -d bugfix/12-gitlab`).

GitHub Actions checks every pull request (`.github/workflows/check.yml`): type checking, all tests,
and that the committed `dist/` matches `src/`. When you change `src/`, run `pnpm build:release` and
commit `dist/` in the same pull request.

Pull requests merge into `main` with a merge commit (GitHub's "Create a merge commit"), never
squash or rebase merge. Dependent tickets are built as a chain of branches: a merge commit keeps
earlier commits intact so Git does not apply the same change twice (two branches changing the same
lines can still conflict), while squash and rebase rewrite commits and break the chain. To read or
bisect `main` one pull request at a time, use `git log --first-parent main` and
`git bisect start --first-parent main <known-good>`.

## Publishing

Loading a development folder is not a distribution format. Publishing goes through a Git tree: the
catalog and `orca plugin install` see the files in the commit a version tag points at, so build
artifacts must be committed. npm registry and Release attachments are not Orca plugin channels;
pasting `…/releases/download/…` into the install command silently resolves to the default branch and
installs a source tree with no artifacts.

### Release flow

`main` changes only through a PR, so a release is a version-bump PR followed by a tag. In Claude
Code, `/release` runs these steps and installs the result.

1. On a branch from `origin/main`, write the version into every file that names it, then rebuild:

   ```bash
   node scripts/release.mjs bump X.Y.Z
   pnpm build:release
   ```

2. Run `pnpm typecheck && pnpm test`, confirm `LICENSE` matches the manifest's `license` field, and open a PR.

3. Once it is merged:

   ```bash
   git fetch origin
   git switch --detach origin/main
   ```

4. Publish:

   ```bash
   node scripts/release.mjs publish X.Y.Z
   ```

   It refuses unless the worktree is clean, `HEAD` is `origin/main`, every version file says
   `X.Y.Z` and the tag is new. It then creates the annotated tag, runs `pnpm release:check` and
   pushes only the tag. A failed check removes the tag, so fix the cause and run it again.

5. `release:check` exports the publish tree from `HEAD`, runs `orca plugin validate` offline,
   rebuilds and compares the four artifacts in the tree, checks the version tag, license and topic,
   and prints an entry ready to paste into a catalog file. It needs the local Orca CLI; `gh` is only
   used to read the topic and visibility.

6. Add the topic after the repository is public:

   ```bash
   gh repo edit pnm1133/orca-mattpocock-workflow --add-topic orca-plugin
   ```

7. Check the listing status at
   `https://www.onorca.dev/plugins/pnm1133/orca-mattpocock-workflow`. Listings usually appear within
   an hour; the status page states the exact reason when a plugin is not listed. The community
   catalog is generated automatically by machine checks; the official catalog needs manual review by
   the Orca team and this repository does not submit to it.

Users install a pinned version:

```bash
orca plugin install pnm1133/orca-mattpocock-workflow@vX.Y.Z
```

### Publish-tree rules

- Only the four build artifacts are committed; source maps are not.
- The repository root must not contain symlinks, submodules or unknown entries (Orca's content
  validation rejects them).
- `LICENSE` and the manifest `license` agree; `manifestVersion` is 2; `version` is `X.Y.Z`.
- The tag is annotated and points at HEAD.
- `main` is the default branch: versionless installs read the same commit; pinned installs use the tag.
- The repository is public and carries the `orca-plugin` topic; a private repository can only be
  installed by Git URL and is never listed.

This repository is public (since `v0.1.0`), so the community catalog lists it automatically under the
conditions above.

### Common rejection reasons

| Symptom | Cause | Fix |
|---|---|---|
| `worker entry dist/worker/main.mjs: ENOENT` | Build artifacts are not committed | Commit the four `dist/` files |
| `plugin Git trees cannot contain symlinks, submodules or unknown entries` | The repository root has a symlink or submodule | Replace it with a real file or remove it |
| Manifest is not v2 | Outdated `manifestVersion` | Migrate to the current manifest format |
| No detectable license | Missing `LICENSE`, missing manifest `license`, or unrecognized content | Add an MIT `LICENSE` and the `license` field |
| Not listed in the catalog | No `vX.Y.Z` tag, private repository, fork/archive, missing topic, owner impersonates a reserved name | Fix the matching condition |
| Install gets a source tree with no artifacts | A Release attachment URL was used | Use `owner/repo@vX.Y.Z` |
| `approval_required` | New capabilities, commands, panels or event subscriptions, or a higher execution tier | Approve again as prompted |
| Binary file rejected | TTF/OTF fonts are not allowed; images and WOFF/WOFF2 are | Remove the disallowed font files |

### Release-notes template

Name the new capabilities, commands, panels and event subscriptions in the release notes so users
know what they will be asked to approve:

```markdown
## vX.Y.Z

New capabilities: …
New commands: …
New panels: …
New event subscriptions: …

Fixes / changes:
- …

Install: orca plugin install pnm1133/orca-mattpocock-workflow@vX.Y.Z
```

### Updates and approval

- The first install of a `trusted-worker` plugin must be approved; the approval page lists
  capabilities and contributions.
- An update that adds capabilities, raises the execution tier, adds commands / panels / shortcuts /
  event subscriptions, or changes the repository triggers a new approval. Updates that do not change
  requirements keep the existing approval.
- Auto-update is on by default: community-catalog plugins are auto-installed after 12 hours; official
  catalog plugins install immediately.

## Related docs

- `docs/agents/issue-tracker.md` — ticket backends and the `gh` / `glab` / `tea` conventions.
- `docs/agents/triage-labels.md` — the seven triage labels.
- `src/protocol/README.md` — request names and return shapes between the panel and the worker.
