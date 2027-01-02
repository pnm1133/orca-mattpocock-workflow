/**
 * Agent state: whether the agent in a ticket's matching local worktree is working, waiting for a
 * person, or stopped (#73). The rule lives only here (ADR 0006): the host attaches one whole map
 * to every snapshot result and the panel never decides it.
 */
import type {
  AgentState,
  AgentStateKind,
  AgentStateMap,
  WorkProgressMap,
} from '../protocol/tracker.ts'
import { branchNamesTicket } from './work-progress.ts'
import { normalizeBranch } from './worktree.ts'

/** Structural: the protocol `TicketSnapshot` satisfies it. */
export interface AgentStateTicket {
  readonly ref: string
  readonly number: number | null
}

/** One workspace entry from Orca's `workspace.list({ includeStatus: true })`. */
export interface WorkspaceAgentStatus {
  readonly path: string
  readonly branch: string | null
  readonly status?: {
    readonly state: string
    readonly lastActivityAt: number | null
  } | undefined
}

const STATE_RANK: Readonly<Record<AgentStateKind, number>> = {
  stopped: 1,
  working: 2,
  waiting: 3,
}

/**
 * Map an Orca workspace status string to our three agent states.
 * @param raw - The `status.state` value from Orca.
 * @returns The agent state, or undefined for an unknown value.
 */
export function mapOrcaWorkspaceState(raw: string): AgentStateKind | undefined {
  switch (raw) {
    case 'working':
      return 'working'
    case 'permission':
      return 'waiting'
    case 'done':
    case 'active':
    case 'inactive':
      return 'stopped'
    default:
      return undefined
  }
}

/**
 * Normalize a worktree path so git porcelain paths and Orca workspace paths compare cleanly.
 * @param path - A filesystem path.
 * @param caseInsensitive - True on Windows, where separators and letter case vary.
 * @returns Normalized path with trailing slashes removed (except filesystem roots).
 */
export function normalizeWorktreePath(path: string, caseInsensitive = false): string {
  const slashed = (caseInsensitive ? path.replaceAll('\\', '/') : path).replace(/\/+/g, '/')
  const trimmed =
    slashed.length > 1 && !(caseInsensitive && /^[a-z]:\/$/i.test(slashed))
      ? slashed.replace(/\/+$/, '')
      : slashed
  return caseInsensitive ? trimmed.toLowerCase() : trimmed
}

interface Candidate {
  readonly branch: string
  readonly state: AgentStateKind
  readonly lastActivityAt: number | null
}

function isBetter(candidate: AgentState, current: AgentState): boolean {
  const diff = STATE_RANK[candidate.state] - STATE_RANK[current.state]
  if (diff !== 0) return diff > 0
  if (candidate.lastActivityAt === null) return false
  return current.lastActivityAt === null || candidate.lastActivityAt > current.lastActivityAt
}

/**
 * Decide the agent state of every In progress ticket with a matching local worktree of the
 * repository in the panel.
 *
 * - Only workspaces whose path belongs to `repoWorktreePaths` count.
 * - `branchNamesTicket()` is the only branch-matching rule; `refs/heads/` prefixes are stripped.
 * - When several worktrees match one ticket, Waiting for you > Working > Stopped decides, and the
 *   activity time comes from the winning worktree.
 * - Tickets that are not In progress are never included.
 * @param tickets - The host's tickets.
 * @param workProgress - The host's work progress map for the same tickets.
 * @param workspaces - Local workspaces with optional Orca status.
 * @param repoWorktreePaths - Worktree root paths of the panel's repository.
 * @param options - Path comparison options.
 * @returns Ref to agent state; tickets with no state are left out.
 */
export function agentStateMap(
  tickets: readonly AgentStateTicket[],
  workProgress: WorkProgressMap,
  workspaces: readonly WorkspaceAgentStatus[],
  repoWorktreePaths: ReadonlySet<string>,
  options: { readonly caseInsensitivePaths?: boolean } = {},
): AgentStateMap {
  const caseInsensitive = options.caseInsensitivePaths === true
  const repoPaths = new Set<string>()
  for (const path of repoWorktreePaths) {
    repoPaths.add(normalizeWorktreePath(path, caseInsensitive))
  }
  if (repoPaths.size === 0) return {}

  const candidates: Candidate[] = []
  for (const workspace of workspaces) {
    if (!repoPaths.has(normalizeWorktreePath(workspace.path, caseInsensitive))) continue
    if (workspace.branch === null) continue
    const branch = normalizeBranch(workspace.branch)
    if (branch.length === 0) continue
    if (workspace.status === undefined) continue
    const state = mapOrcaWorkspaceState(workspace.status.state)
    if (state === undefined) continue
    const rawTime = workspace.status.lastActivityAt
    const lastActivityAt =
      typeof rawTime === 'number' && Number.isFinite(rawTime) ? rawTime : null
    candidates.push({ branch, state, lastActivityAt })
  }
  if (candidates.length === 0) return {}

  const map: Record<string, AgentState> = {}
  for (const ticket of tickets) {
    if (workProgress[ticket.ref] !== 'in-progress') continue
    if (ticket.number === null) continue
    let best: AgentState | undefined
    for (const candidate of candidates) {
      if (!branchNamesTicket(candidate.branch, ticket.number)) continue
      const entry: AgentState = {
        state: candidate.state,
        lastActivityAt: candidate.lastActivityAt,
      }
      if (best === undefined || isBetter(entry, best)) best = entry
    }
    if (best !== undefined) map[ticket.ref] = best
  }
  return map
}
