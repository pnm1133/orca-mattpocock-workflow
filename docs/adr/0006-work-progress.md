# ADR 0006: work progress is a whole map the host sends with every refresh

- Status: accepted for #42; updated for #78 (Factory signal removed per [ADR 0008](0008-own-skills-replace-agent-harness.md))
  and for #52 (blocked tickets can have work progress)

## Context

The ticket list shows one status badge per row: closed, blocked, ready (`ready-for-agent`) or open.
A ticket with work under way still reads "Ready". In this repository #29 and #41 both have draft
pull request #43 linked, and both rows said "Ready". The Owner could not tell which tickets are in
progress and which are ready to close (#42).

The signals live in two places. Linked pull requests are backend data in the snapshot (the
`factory-claimed` label signal originally included in #42 was removed in #78 per
[ADR 0008](0008-own-skills-replace-agent-harness.md)). Worktrees are local:
`git worktree list --porcelain` sees them, and they can appear or go away while no ticket changes.

`snapshot.refresh` returns a full snapshot, a delta (only changed rows and removed refs; other rows
stay as they are) or `not-modified` (no rows). The host keeps no record of what each panel last
received. So a value carried on each row cannot change when only a worktree was added or removed.

## Decision

- **Work progress** (GLOSSARY) has two values, **In progress** and **Ready to close**. One pure
  function in `src/core/` decides it from a ticket and a set of local branch names:
  - Ready to close: at least one linked pull request that is merged, or open and not a draft, and
    no linked pull request that is an open draft.
  - In progress: an open draft linked pull request; or no linked pull request and either a local
    branch `<bugfix|feat>/<number>` or `<bugfix|feat>/<number>-<slug>` (the `AGENTS.md` branch
    model), or `<prefix>/issue-<number>` or `<prefix>/issue-<number>-<slug>` with any prefix (the
    shape of hand-made Orca worktrees; the Owner chose this at the #42 gate), or `ticket-<number>`
    or `ticket-<number>-<slug>`, with or without a prefix (the integration and worker branches of
    the harness; the Owner added this in the review of PR #50). The Factory signal
    (`factory-claimed`) is gone (#78): work progress comes only from linked pull requests and
    branch names. A leftover matching worktree does not turn Ready to close back into In progress.
  - Closed tickets have no work progress.
  - Blocked tickets follow the same rule with one change: an open draft pull request alone does not
    count as In progress, only a matching branch does (the Owner chose this for #52). `/implement-spec`
    builds the tickets of a spec on one branch and links its one draft pull request to all of them,
    also to those nobody has started. The blockers stay open on GitHub until that pull request is
    merged, so without this rule finished tickets read Blocked.
- The GitHub query reads the draft flag of each linked pull request and stores it as raw backend
  data, an optional `draft` on `LinkedPullRequest`. A missing `draft` on an open pull request counts
  as draft, so a cache written before this change never shows a wrong Ready to close. A merged pull
  request is never a draft. `SNAPSHOT_STORE_VERSION` does not change; the next refresh re-reads the
  links ([ADR 0005](0005-linked-pull-requests.md)) and fills the flag.
- Rows carry no work progress field. Every result that carries tickets or answers a refresh (full
  snapshot, delta, `not-modified`, load more) carries one map from ticket ref to `in-progress` or
  `ready-to-close`. It covers every ticket in the host's current snapshot and leaves out refs with
  neither value. The panel replaces its whole map with each new one and never merges.
- The host builds the map fresh each time from the core function and a fresh
  `git worktree list --porcelain` in the current workspace. It does not reuse the cached repository
  scope result. The map is never written to the local snapshot library.
- When git fails, no ticket gets the worktree signal. The pull request signal still applies, and
  no error banner appears.
- The panel only renders the value. The row badge order is Closed > Ready to close > In progress >
  the ticket status (Blocked / Ready / Open). A blocked ticket still offers no command and no new
  worktree, whatever its work progress. A ticket with no map entry shows its ticket
  status, as before. How the default list groups tickets is under **Action group** in
  [GLOSSARY](../../GLOSSARY.md#action-group).
- After a successful "Create worktree" (not a failure and not "already exists"), the panel asks for
  one normal refresh, so the row turns In progress right away.

## Where the code goes

| Part | Place | Rule |
|---|---|---|
| Work progress rule and branch parsing | new `src/core/work-progress.ts` with its test | Pure: ticket + branch names in, value out. The only place the rule lives. |
| Draft flag | `src/adapters/github/` query and parser, `LinkedPullRequest` in `src/core/ticket.ts` and `src/protocol/tracker.ts` | Raw backend data only. |
| Map on results | `src/protocol/tracker.ts` result types | One optional map field, same name on every result kind. |
| Building the map | `src/worker/snapshot-service.ts`, branch list through a new injected dependency of the service, wired in `src/worker/main.ts` | Fresh git call per result; failure gives an empty branch set. |
| Badge, grouping, refresh after create | `src/panel/` (`ticket-list.tsx`, `ticket-view.ts`, `worktree-action.tsx`), texts in `src/protocol/i18n.ts` in both languages | Panel renders only. |

The seam to test the rule is the core function. The worker is tested with a fake command runner;
the panel with a map in its input.

## Considered options

- A work progress field on each row, with the host remembering what it last sent and turning
  `not-modified` into a delta when a value moved. Rejected: that memory gets out of step with a
  second panel, a restart or a cached first screen.
- The panel asks the worker for branch names and decides the badge itself. Rejected: the panel never
  re-derives verdicts (`src/panel/README.md`), and the rule would split between host and panel.
- New `TicketStatus` values. Rejected: they would change filter segments, counts and the overview,
  which the goal does not ask for.
- A new `in-progress` tracker label. Rejected: it changes the label contract
  (`docs/agents/triage-labels.md`) and every skill would have to set and remove it.

## Consequences

- `TicketStatus`, filter segments, counts, statistics and the overview do not change. No new filter
  segment is added; the default list groups tickets by Action group (GLOSSARY).
- Every refresh runs one extra local `git worktree list --porcelain` and sends one small map.
- GitLab, Gitea and local Markdown have no linked pull requests: their tickets can be In progress
  (worktree only; the `factory-claimed` signal is gone) but never Ready to close.
- A worktree is seen only on this machine. A worktree on a branch of another shape, such as
  `issue-29-loading-spinner` with no prefix, gives no signal; that ticket relies on its pull
  requests.
- A blocked ticket that someone works on still reads Blocked when its branch does not name it and its
  pull request is a draft.
- The ticket detail header keeps its current status display. Closing tickets and changing labels
  from the panel stay out of scope.
