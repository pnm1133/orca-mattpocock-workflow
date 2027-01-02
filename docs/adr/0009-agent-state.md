# ADR 0009: agent state is derived on the host from Orca workspace status and repository worktrees

**Agent state** ([GLOSSARY](../../GLOSSARY.md#agent-state)) tells a person whether the agent in an
In progress ticket's local worktree is `working`, `waiting` (Waiting for you), or `stopped`, with
its last activity time when Orca gives one (#73). Like Work progress ([ADR 0006](0006-work-progress.md)),
an agent can start, stop or ask for permission while no ticket changes, so the host sends one whole
`agentState` map with every result that carries `workProgress`, and the panel replaces its map each
time without merging and without storing it.

- **Source of status:** the worker calls Orca's `workspace.list` with `{ includeStatus: true }`
  (host API 1.7, covered by the existing `workspace:read` capability) fresh on every snapshot result.
  Only local workspaces (`hostId` absent, `null`, or `'local'`) are read.
- **Repository boundary:** only workspaces whose canonical path matches one of the repository's own
  worktree roots from the same `git worktree list --porcelain` run used for Work progress count, so
  a matching branch in another repository never leaks into this panel. Work progress reads only the
  parsed branch names directly from Git, so path resolution cannot change or lose Work progress and
  can delay a result by at most the two-second agent state limit.
- **Branch matching and mapping:** `src/core/agent-state.ts` owns the pure rule, free of the Orca
  API (ADR 0008). It strips any `refs/heads/` prefix, uses `branchNamesTicket()` with no second
  rule, maps `working` → `working`, `permission` → `waiting`, and `done` / `active` / `inactive` →
  `stopped`, and emits entries only for tickets whose Work progress is `in-progress`.
- **Multiple worktrees:** when several worktrees of this repository name the same ticket,
  `waiting` > `working` > `stopped` decides, and `lastActivityAt` comes from the winning worktree
  (equal states break ties by the latest non-null time).
- **Silent degradation and no display text:** missing `status`, an unknown status value, an older
  Orca, a failed `workspace.list` call, or a lookup that exceeds its single 2-second time limit
  (`WORKSPACE_STATUS_TIMEOUT_MS`, covering the host call, Orca workspace path resolution, and Git
  worktree root path resolution together) produces no agent state and no error, while Work progress
  and the ticket list still load normally. The host sends only structured values (`state` and
  `lastActivityAt`); the panel localizes all copy.

## Considered options

- **Subscribe to `agent.status.changed` for live updates between refreshes.** Rejected for this scope:
  matching the refresh cadence of Work progress avoids extra state synchronization in the panel and
  keeps a single snapshot-replacement path.
- **Match `workspace.list` entries by branch name alone.** Rejected: another repository can have a
  branch with the same ticket number (`feat/73`).
- **Move tickets whose agent is Waiting for you into the Needs you Action group.** Rejected: Action
  groups, ordering, filters and counts stay unchanged so the list does not jump under the user.

## Consequences

- Each snapshot result makes one extra local host call (`workspace.list({ includeStatus: true })`)
  in parallel with `git worktree list --porcelain`.
- Agent state is as fresh as the last panel refresh; changes between refreshes appear on the next
  refresh.
- When `git worktree list` or `workspace.list` fails or times out, the ticket list still loads with
  no agent state and no error.
