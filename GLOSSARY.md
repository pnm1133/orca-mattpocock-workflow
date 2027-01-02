English | [简体中文](GLOSSARY.zh-CN.md)

# Glossary

Domain terms used in this repository. When docs, issues or test names use these concepts, use the
words defined here.

## Repository scope

The root directory of a repository's main worktree, used as the **repository-level identity** for
ticket caches.

- Read the first surviving `worktree <path>` line from `git worktree list --porcelain`; when the main
  worktree directory has been deleted, fall through to the next surviving one.
- When resolution fails (not a git repository, git missing, unparsable output), fall back to the
  current workspace root.
- Managed backends (GitHub / GitLab / Gitea) group local snapshot-store entries, in-memory snapshots,
  first-screen deduplication, incremental chains and backend resolution results by this identity:
  multiple worktrees of the same repository share one copy.
- It is a cache identity, not a command location: git / gh / glab / tea still run in the current
  workspace.

Code: `src/core/repository-scope.ts` (pure parsing and cache keys), `src/worker/repository-scope.ts`
(runs the command). Introduced in #7.

## Workspace scope

The current workspace root (the `workspaceRoot` in panel requests), used as the **cache identity**
for the local Markdown backend.

- The local Markdown "repository" is the `.scratch/` directory tree inside the current workspace, so
  it is naturally workspace-local. It is isolated per workspace: a ticket in one worktree never leaks
  into another.
- In a non-git directory, repository scope falls back to the workspace root, so both scopes are the
  same cache.

The cache-key choice lives in one place: `storeKeyOf` (managed backends use repository scope, local
Markdown uses workspace scope). Introduced in #7.

The panel's view preference (filter, sort key, direction, the two people toggles, the four row-display
toggles (assignees, author, created time, updated time) and layout) follows the same rule, but the
panel cannot see repository scope, so it uses the repository identity from the snapshot instead:
`viewPreferenceKey` (`src/panel/view-preference.ts`).

_Avoid_: calling repository scope "repository root" or "repo root" — that reads as the git top-level
directory of the current worktree, and an attached worktree's top-level directory is exactly not the
repository scope.

## Local snapshot library

The on-disk cache that keeps the last successfully fetched raw ticket data for a cache key across
process restarts.

- One cache key = one directory: `meta.json` is the commit point, `tickets/<hash>.json` holds one
  ticket per file, and `changes.jsonl` is an append-only change log delimited by store revision.
- A write always commits in the order "ticket files → change log → meta". The meta file is written
  last and the read path resolves only the ticket refs it names, so a crash never exposes half a
  batch. Orphan ticket files are removed by the next write.
- Deletion uses tombstones instead of physically removing rows: a tombstone only says "not present
  in this version", and is cleared when the ticket reappears.
- Only raw backend data and overview metrics computed at write time are stored; readiness, blocking
  and skill-action decisions are not.
- Single-writer assumption; no file locking for concurrent writes from multiple host processes yet.
- Entries older than 30 days, or whose repository directory is gone, are pruned at startup; at most
  20 repositories are kept.
- The format version is `SNAPSHOT_STORE_VERSION`; entries with another version are treated as "no
  cache", with no migration.

Code: `src/adapters/fs/snapshot-store.ts` (directory I/O) and `src/core/snapshot-store.ts`
(meta and ticket validation). See `docs/adr/0001-directory-snapshot-library.md`; introduced in #24.

_Avoid_: calling the local snapshot library a "cache file" — it is no longer one whole JSON file.

## Source revision

A comparable identifier a backend gives for "the current ticket state of this repository", returned
with each snapshot and incremental result and shaped as `{ id, total }`. `id` is only compared for
equality; `total` is the authoritative ticket count at that moment.

- It is returned with snapshots and change results for diagnostics, and its `total` is the
  authoritative count used for reconciliation; a refresh does not send `id` back and never
  short-circuits the change window on it.
- Local Markdown has no source revision (`null`). When a backend cannot provide the authoritative
  total, that refresh falls back to a full fetch.
- It answers "what does the remote look like?" for diagnostics; the store revision is the refresh
  freshness gate.

## Store revision

The monotonically increasing commit sequence of the local snapshot library (`meta.storeRevision`);
the change log and tombstones are delimited by it.

- A client sends back the store revision it last saw; the host uses `changesSince` to return only
  changed rows and tombstones.
- When the log has rotated past the baseline, the client version is newer than the store, or a
  ticket file is unreadable, no change set can be produced and the host returns a full snapshot.
- It answers "what is in the local store?", and must not be used to decide whether the remote
  changed.

## Viewer

The currently signed-in user in a list snapshot: GitHub GraphQL's `viewer.login`, GitLab's
`username` from `glab api user`, Gitea's `login` from `tea api /user`. Local Markdown has no remote
user, so it is always `null`.

- Stored in the snapshot's `viewer` field and in local snapshot-store entries, as the login only.
- A failed identity lookup is not a list failure: `viewer` is recorded as `null` (full refresh) or
  omitted (incremental refresh, keeping the previous value).
- When a full refresh returns `null` but the same repository has a previously known identity, the
  previous one is kept, so one transient failure does not make the people-filter row disappear.
- The UI shows `@login` in the filter row and matches case-insensitively.

Code: `src/core/ticket.ts` (`TrackerSnapshot.viewer`), `src/protocol/tracker.ts`
(`WorkspaceSnapshot.viewer`).

## People filter

Two independent toggles in the list view: "Assigned to me" and "Created by me". The data comes from
the snapshot's viewer and each ticket's assignees' logins; matching is implemented once, in the
presentation logic of `src/panel/ticket-view.ts`.

- Both off: no people filtering; one on: only that role; both on: the union (assigned to me ∪
  created by me).
- Combined with the status filter in a fixed order: status filter → people filter → keyword
  filter → sort.
- Counts are computed on the status-filtered set, and the two roles do not affect each other; the
  status segments and statistics are still based on the whole snapshot.
- Login comparison is case-insensitive; a `null` creator (local Markdown, anonymized) never counts as
  "created by me".
- When the viewer is `null`, the whole row is not rendered; saved toggles are kept and take effect
  again once the identity is back.

List snapshots store assignees as structured `TicketAuthor` records (`Ticket.assignees` /
`TicketSnapshot.assignees`), with login, display name and avatar; detail assignees use the same
shape. Changing assignees in a detail does not immediately write back to the list snapshot
(`assignSelf` would need another viewer lookup); the next refresh catches up, and until then the
people filter may still use the old assignees.

## Keyword search

The keyword input in the list toolbar sits between the people filter and the sort control, as the
third filter dimension. Matching is implemented once, in the presentation logic of
`src/panel/ticket-view.ts`.

- Matches the title, the number (`12` and `#12` both find `#12`), any label, and the body excerpt
  when the backend provides one; without an excerpt the other three fields still match.
- Comparison is case-insensitive; a blank keyword does not filter.
- Combined with the status and people filters in a fixed order: status filter → people filter →
  keyword filter → sort.
- Filters only the currently loaded window; "Loaded N of M", filter counts, statistics and pressure
  tiers are unchanged.
- The keyword is session state: it is not written to the view preference and clears when the
  workspace changes.

## Flat layout

The default list layout: all tickets in one line, by the current filter and sort, with no
collapsing, child counts or parent badges. Verdicts, statistics and prompts behave exactly as in the
tree layout.

Code: the `flat` branch of `buildTicketRows` in `src/panel/ticket-tree.ts` and `layout: 'flat'` in
`src/panel/view-preference.ts`. Introduced in #14.

## Tree layout

The list layout that indents child tickets under their parent by **parent-child relation**. A parent
can collapse / expand its whole subtree, and a parent row shows its descendant count in the currently
visible tree. It only changes layout; it does not change ready / blocked / closed verdicts,
filtering, sorting, statistics or load-more.

Code: `src/panel/ticket-tree.ts` (tree building, cycle and missing-parent fallback),
`src/panel/tickets-view.tsx` (collapse state and expand-on-locate). Introduced in #14.

## Hierarchy capability

Where the parent-child relations declared by a snapshot come from:

- `native`: the backend has native child tickets (GitHub sub-issues, GitLab work-item hierarchy);
- `convention`: derived from a body convention (the `Parent:` line in local Markdown, the
  `Part of #number` first line in a Gitea child ticket);
- `none`: the backend provides no hierarchy, or this refresh could not fetch it (Gitea also reads
  `none` from a pre-upgrade cache).

With `none`, the panel disables the tree layout and explains why; the flat layout works as usual.
The field is `hierarchy`. Introduced in #14.

Gitea has no native sub-issues; `to-tickets` puts `Part of #<spec>` on the first non-empty line of a
child body, and the panel reads only that line from the list response already in hand. Other forms
and blocking dependencies produce no parent-child relation.

## Parent-child relation

The organizational relation of one ticket hanging under another; see **Hierarchy capability** for
sources. Used for list layout and the relationship overview (#3): there is no status roll-up, a parent does not become ready
because all its children are done, and a child is not judged blocked because its parent is blocked.

## Parent ticket / child ticket

A ticket in the same list that can act as a parent is a **parent ticket**; tickets under it are
**child tickets**. In the tree layout a parent can collapse its whole subtree and shows its visible
descendant count; when the parent is not in the current view, the child moves to the top level and
shows a parent-reference badge.

## Parent reference

The `parent` field on a ticket. It stores only a reference string and never copies the parent's
title, status or object. Its shape matches `ref`: a ticket in the same list is `#number` or a
relative file path; a parent outside the list is `owner/name#number` (a cross-repository GitHub
parent) or `&iid` (a GitLab epic). When the parent is not among the currently visible tickets, the
child moves to the top level and shows a parent-reference badge; no fake parent row is made up.

Code: the `parent` field in `src/core/ticket.ts` / `src/protocol/tracker.ts`. Introduced in #14.

_Avoid_: calling a parent reference a "parent object" or "parent snapshot" — it is only a reference;
parent information is still looked up from the current list.

## Ticket relationship

A directed connection between two ticket references. A parent points to its child and a blocker
points to the ticket it blocks. The same pair can have both relationships. A plain mention does
not establish either one. A **ticket link** is the URL of a ticket.

## Relationship overview

The **Relationships** diagram (#3) starts at any issue or spec represented by a ticket.
It follows both relationship types in either direction and draws each link in its original
direction. GitHub supplies accessible issues in the same repository on demand, including
issues outside the loaded list. Other trackers use the workspace snapshot. Unavailable or
external references mark boundaries. See [ADR 0003](docs/adr/0003-ticket-relationships.md).

## Ticket link

The page URL of a remote ticket on its code-hosting service, supplied verbatim by the backend:
GitHub takes the GraphQL `url`, GitLab takes `web_url`, and Gitea takes `html_url`. The panel never
assembles the address from host and project path — a self-hosted instance may live under a subpath,
and a guessed URL would not open. The link travels with the list snapshot and the local snapshot
store; old cached tickets without the field are treated as having no link and fill in after a
refresh. Local Markdown has no remote link.

Clicking a ticket number in the list copies the ticket link; the number in the detail header opens
in an Orca browser tab by default (the worker runs `orca tab create` in the current workspace), or
in the external browser with Orca's modifier click (Shift+Cmd on macOS, Shift+Ctrl elsewhere) or the
middle mouse button (the worker uses the system opener), with a separate "Copy link" button next to
it. The snapshot fields are
`Ticket.url` / `TicketSnapshot.url`, both optional.

Code: `src/adapters/github/tracker.ts` (GraphQL node fields), `src/adapters/gitlab/parse.ts` and
`src/adapters/gitea/parse.ts` (list parsing), `src/panel/ticket-list.tsx` (the copy entry point),
`src/panel/external-link.tsx` (click and modifier routing) and `src/worker/link-open-service.ts`
(opening links in an Orca tab or the external browser).
Introduced in #17.

_Avoid_: calling the number text (`#15`) a ticket link — it is a reference and does not open
anything; also avoid having the panel build URLs itself.

## Linked pull request

A pull request that GitHub's own closing references attach to a ticket: a closing keyword such as
`Closes #9`, or a manual link. A closing keyword counts only when the pull request targets the
repository's default branch. A pull request that only mentions the number is not linked. It is
either **open** (a draft counts as open) or **merged**; one closed without merging is not linked.

Only GitHub provides it. It is raw backend data: it travels with the list snapshot, the ticket
detail and the local snapshot store, as `linkedPullRequests`. Linking a pull request does not change
the ticket's update time, so an incremental refresh reads the links of the loaded tickets again
([ADR 0005](docs/adr/0005-linked-pull-requests.md)).

Code: `src/adapters/github/graphql.ts` (parsing), `src/adapters/github/tracker.ts` (queries),
`src/panel/linked-pull-requests.tsx` (the button). Introduced in #13.

_Avoid_: "related pull request" or "mentioned pull request" — both include plain mentions.

## Work progress

How far the work on an open ticket has come, shown in the ticket list in place of the status badge and used to place the ticket in an
Action group.
It has two values, and every other ticket has none:

- **Ready to close**: the ticket has at least one linked pull request that is merged or open and
  not a draft, and no linked pull request that is an open draft.
- **In progress**: the ticket has a linked pull request that is an open draft; or it has no linked
  pull request and a local worktree is on a branch that names the ticket (`<bugfix|feat>/<number>`
  or `<bugfix|feat>/<number>-<slug>`, the branch model in `AGENTS.md`; or
  `<prefix>/issue-<number>[-<slug>]`, the shape of hand-made Orca worktrees; or
  `ticket-<number>[-<slug>]` with or without a prefix, the shape of harness branches).

On a blocked ticket an open draft pull request alone gives no value; a branch that names the ticket
still makes it In progress. One draft can be linked to every ticket of a spec, also to those nobody
has started.

Order on the row: Closed > Ready to close > In progress > the ticket status (Blocked / Ready / Open).

It never changes the ticket status: filter segments, counts, statistics and the overview still use
the status. It is derived, so it is never stored. Only GitHub has linked pull requests, so on other
backends a ticket can be In progress but never Ready to close. A worktree is seen only on this
machine, and a worktree on a branch of another shape (such as `issue-<number>` with no prefix) gives
no signal. See [ADR 0006](docs/adr/0006-work-progress.md). Introduced in #42.

_Avoid_: "status", "stage" or "state" — those mean the ticket status (ready / blocked / open /
closed) or the open / closed state.

## Agent state

Whether the agent in an **In progress** ticket's matching local worktree is working, waiting for a
person, or stopped, paired with the worktree's last activity time when Orca provides one. It has
three values:

- **Working** (`working`): an agent is working now (Orca workspace status `working`).
- **Waiting for you** (`waiting`): an agent needs a person (Orca workspace status `permission`).
- **Stopped** (`stopped`): no agent is working now (Orca workspace status `done`, `active` or
  `inactive`).

Only local worktrees of the repository in the panel count, matched by path against
`git worktree list --porcelain` and by branch via `branchNamesTicket()` (accepting branches with or
without `refs/heads/`). When several worktrees match one ticket, **Waiting for you** beats
**Working**, and **Working** beats **Stopped**; the activity time comes from the winning worktree.
Tickets that are not In progress never show an agent state.

It is derived fresh on every refresh (as fresh as the last panel refresh, the same as Work
progress), sent as one whole `agentState` map that the panel replaces without merging, and never
stored. Missing status, an unknown value, an older Orca, or a failed or timed-out host call gives no agent
state and no error. It never changes Work progress, Action group, order, filters or counts. See
[ADR 0009](docs/adr/0009-agent-state.md). Introduced in #73.

_Avoid_: calling it "work progress" or "ticket status" — those describe the ticket itself, whereas
agent state describes the agent inside a matching local worktree.

## Action group

Who has to act next on a ticket, used to group the default ticket list: **Needs you**,
**In progress**, **Ready**, **Blocked** and **Closed**, in that order. Closed comes
first in the rule; then work progress (Ready to close is Needs you); then Blocked; then the labels
(`ready-for-agent` is Ready, every other open ticket is Needs you). It changes no ticket status,
count or filter. Introduced in #42.

_Avoid_: "status group" or "stage" — the group says who acts, not what state the ticket is in.

## Publish tree

The set of files in the commit a version tag points at: the bytes Orca installs and the catalog sees.

- A Git tree is the only distribution carrier: the npm registry and Release attachments are not Orca
  plugin channels.
- Four build artifacts are committed: the worker entry, the panel page, the panel script and the panel
  theme styles; generate them with `pnpm build:release`; source maps are not committed.
- `main` is also the default branch: versionless installs read this commit, pinned installs use
  `vX.Y.Z`.
- The repository root must not contain symlinks, submodules or unknown entries.
- The publish-readiness check (`pnpm release:check`) is the only gate: it exports the publish tree
  from HEAD, runs Orca's validation, rebuilds and compares the artifacts in the tree, checks the
  version tag, license and topic, and finally prints the catalog entry.

Code: `scripts/release-check.mjs` (runner), `scripts/lib/publish-readiness.mjs` (verdict). Introduced
in #11.

_Avoid_: treating an `orca plugin dev load` development folder as a distribution format — it never
goes through a Git tree and is never listed by the catalog.
