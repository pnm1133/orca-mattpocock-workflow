English | [简体中文](README.zh-CN.md)

# protocol

Message types and constants exchanged by the worker and the panel.

- Types and constants only; no logic.
- `i18n.ts` is the message catalog shared by the panel and worker (`zh-CN` / `en`, keys one-to-one).
  Language resolution and interpolation live in `src/panel/i18n.ts`.
- `skill-command.ts` holds the skill command styles (`claude` / `omp` / `codex`), their gesture
  prefixes, the `skillCommand` setting key and the `skill.command` method name. The styles are
  constants; the rule that picks one lives in `src/core/skill-command.ts`.
- No dependency on any other directory (a convention, not a tool-enforced rule).
- The panel may talk to the worker only through the types defined here; it must not import `core`,
  `adapters` or `worker` directly.

RPC methods (the panel calls `orca.plugin.request(method, params)`; the worker answers with a
same-named handler):

- `snapshot.get` / `snapshot.resolveBlockers`: list snapshots and blocker completion.
- `snapshot.refresh`: incremental refresh with the local `storeRevision`; returns a full
  snapshot, a delta, or a not-modified reply.
- `snapshot.loadMore`: fetches the next slice by the snapshot cursor and appends it to the loaded
  list; the parameter is `{ workspaceRoot }`. Backends that fetch everything at once return the
  current snapshot unchanged.
- `snapshot.cache`: reads or clears the local snapshot store (cache is keyed by repository; multiple
  worktrees of one repository share it).
- `env.check`: environment check; also reports the state (`missing` / `current` / `different` /
  `managed`) and exact folder of each intake skill in every existing CLI skill directory.
- `ticket.get`: reads one ticket detail; the parameter is `{ workspaceRoot, ref, number }`.
- `ticket.update`: submits one change patch; parameters are the detail parameters plus `patch`, and
  success returns `{ applied: true }`.
- `ticket.options`: reads repository labels and assignable users; the parameter is `{ workspaceRoot }`
  and the result is `TicketOptions`.
- `ticket.delete`: permanently deletes one ticket; parameters are the detail parameters plus
  `confirm: 'delete'`, and success returns `{ deleted: true }`.
- `ticket.worktree`: creates an Orca-managed worktree for a remote ticket; the parameter is
  `{ workspaceRoot, ref, number }` and the result carries the worktree id, absolute path, branch
  name, display name, ticket link and `created` (false when a workspace already exists on the same
  branch). The link comes from the backend detail; when Orca does not recognize it, the link is not
  attached and only goes into the comment, while the panel still shows the original link.
- `avatar.read`: reads an http(s) avatar URL supplied by a backend into `data:image/…`. The panel
  frame's CSP allows only `data:` images, so remote URLs are blocked by the host; the worker proxies
  the download, accepting only `image/*` with a 1 MiB cap.

Besides the ticket RPC methods, the plugin has extra handlers in `src/worker/rpc-bridge.ts`:

- `workspace.current`: the workspace the worker claimed, plus candidates when it cannot claim one.
- `skills.install`: writes missing intake skills into existing agent skill directories, never
  writes through a symbolic link, reports each unwritable file with its reason, and returns the
  updated skill states.
- `skills.update`: replaces `agents/openai.yaml` and `SKILL.md` of one `different` intake skill
  folder after user confirmation, refuses when the files changed since they were inspected or when a
  symbolic link is involved, reports each unwritable file with its reason, and returns the updated
  skill states.
- `skills.remove`: deletes `SKILL.md` then `agents/openai.yaml` of one `current` or `different`
  intake skill folder (after user confirmation when `different`) and removes empty `agents` and
  skill folders, refuses `missing`/`managed` skills, symbolic links, or files that changed since
  inspection, reports each undeletable file with its reason, and returns the updated skill states.
- `skill.command`: the skill command style in effect (style, where it came from, and the plugins
  whose skills need a namespace in Codex). The panel asks
  for it right before copying a gesture, so the copied text matches the client the user pastes
  into.

The worker resolves `workspaceRoot` itself: the panel never sends a path. When the worker cannot
claim a workspace it pushes candidates once through the `workspace.candidates` event (with the owning
focus-context key, so the panel can tell whether a pick is still valid). After the user picks, the
panel sends the candidate's `path` on later requests, and the worker stores it in the current focus
context; subsequent requests and refresh commands that omit `workspaceRoot` reuse it.

`workspaceRoot` is the command execution location (git / gh / glab / tea all run under it). The host
turns it into the **repository scope** for cache identity (the repository's main worktree root):
multiple worktrees of one repository share one snapshot-store entry, one in-memory snapshot, one
incremental chain and one backend probe. Local Markdown is the exception: its "repository" is the
current workspace's `.scratch/`, so its cache is isolated per workspace. The protocol shape does not
change; the panel still sends only `workspaceRoot`.

Detail-related error codes are `ticket-not-found` (the number does not exist or was deleted) and
`capability-unsupported` (the current backend does not provide the requested detail, completion
candidates, write / delete capability or remote link). Worktree has two more error codes:
`orca-missing` (the Orca CLI cannot be found; an environment problem) and `worktree-create-failed`
(creation failed; the message carries CLI diagnostics, and Orca rejecting the ticket link is
given its own explanation). Deleting without permission returns `fetch-failed` with the
required role in the message. The UI maps error codes to one set of copy.

An error body carries `detail`, a message id with parameters, next to `message`. The worker does not
know the panel's language, so the UI translates `detail` and falls back to `message`, a
fixed-language diagnostic for logs and CLI callers. The types are in `message.ts`.

Creators, comment authors and assignees in details are `TicketAuthor` (login / display name / avatar
URL), the same shape as the list snapshot's creator; local Markdown has null creators and comment
authors and an empty assignee array.

## Snapshot payload

`snapshot.get`, `snapshot.loadMore` and `snapshot.resolveBlockers` return a full `WorkspaceSnapshot`;
`snapshot.refresh` returns a `SnapshotRefreshResult` in one of three shapes:

- `{ kind: 'snapshot', snapshot }`: a full snapshot (first fetch, full refresh, or no usable change
  set);
- `{ kind: 'delta', changed, removed, ... }`: only changed rows and tombstones, with all other
  metadata (metrics, counts, versions, data time) computed from the same source as a full snapshot;
  the client merges it into the current list;
- `{ kind: 'not-modified', revision, storeRevision, fetchedAt }`: the fetched data has no visible
  change and the client is exactly at the store commit; no row changes, `fetchedAt` is the
  verification time, and the client clears the stale warning and local-cache badge. The host marks
  its memory cache as verified too, so later `snapshot.get` and `snapshot.resolveBlockers` calls do
  not hand back the stale local copy.

Fields of a full snapshot:

- Ticket level: verdict (`status`, `category`), close time (`closedAt`, only when available),
  blocking references (`blockedBy`, only when available; GitHub list queries have no dependency
  edges), assignees (`assignees`, structured users; an empty array when unassigned), the parent
  reference (`parent`, only when available; a cross-repository parent is `owner/name#number`, a
  GitLab epic is `&iid`), the page URL (`url`, only when the backend provides it; local Markdown
  has no remote link) and the linked pull requests (`linkedPullRequests`, each with `number`, `url`
  and `state` `open` / `merged`, plus `draft` for an open one when GitHub says; GitHub only,
  omitted when there are none; a missing `draft` on an open link counts as a draft);
- Work progress (`workProgress`, on every snapshot result: the full snapshot, a delta, a
  not-modified result and the load more and blocker results): a map from ticket ref to
  `in-progress` or `ready-to-close`, decided by the host for every ticket in its own snapshot.
  Refs with no value are left out. The panel replaces its previous map with each one it gets, never
  merges, and the host never stores it;
- Agent state (`agentState`, on every snapshot result alongside `workProgress`): a map from ticket
  ref to `{ state, lastActivityAt }`, where `state` is `working`, `waiting` or `stopped` and
  `lastActivityAt` is the winning worktree's millisecond timestamp or `null`. Decided by the host
  only for In progress tickets with a matching local worktree of the panel's repository, using no
  display text. Refs with no value are left out. The panel replaces its previous map each time,
  never merges, and the host never stores it;
- Snapshot level: repository identity, backend, instance host, fetch time, loaded and total counts,
  whether blockers are final, the signed-in user (`viewer`, null when it cannot be identified; the
  people filter relies on it to know who "me" is), and the hierarchy capability source (`hierarchy`:
  `native` / `convention` / `none`). With `none` the panel disables the tree layout and explains why,
  while the flat layout works as usual; parent-child relations take no part in verdicts, statistics
  or metrics.
- Version level: `revision` is the source revision (null for local Markdown or when the backend
  cannot provide one), kept for diagnostics only; `storeRevision` is the local store commit
  sequence. A refresh sends back `storeRevision` and scans the change window itself: version
  identifiers are too coarse to prove an edit never happened, so the host compares ticket content
  instead of short-circuiting on `revision`.
- Paging: `hasMore` is true when the backend still has unloaded tickets, and the UI exposes "Load
  more" accordingly. Cursors stay inside the host (the snapshot-store entry's `nextCursor`) and are
  never exposed to the panel; backends that fetch everything at once always return `hasMore: false`.
- Metrics level: `metrics`, with the three pressure dimensions (`PressureDimension` /
  `PressureTier`), key numbers, sample coverage (`coverage`) and the attention list (`attention`).
  `MetricValue` uses `value: null` + `gap` for metrics a backend cannot provide; when a dimension has
  insufficient data, `PressureDimensionReport.tier` is `null`, and the overall tier merges only the
  dimensions that can be classified.

The host computes metrics once when the list arrives and recomputes them after blocker completion;
the UI only renders them and never reclassifies. Thresholds and classification rules live in core.

`snapshot-test-support.ts` is only a test fixture (an all-zero metrics payload) and is never imported
by production code. It sits with the message types so host and client tests share the same defaults.
