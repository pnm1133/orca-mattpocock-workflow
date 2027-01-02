/**
 * Reads local workspaces with their agent status from Orca (`workspace.list({ includeStatus: true })`,
 * host API 1.7) and canonicalizes both Orca workspace paths and Git worktree roots under one shared
 * time limit (#73). Never rejects: missing capability, older Orca, malformed data, a failed host
 * call or a slow lookup / stalled mount all produce empty inputs, so path resolution cannot change
 * or lose Work progress and can delay a result by at most the two-second limit, with no error.
 */
import { realpath } from 'node:fs/promises'

import type { WorkspaceAgentStatus } from '../core/agent-state.ts'
import { isRecord } from '../core/json.ts'
import type { OrcaWorkerApi } from './orca-types.ts'
import { createTimer, type TimerLike } from './timer.ts'

/**
 * One overall time limit for the optional agent state lookup (`workspace.list`, Orca workspace path
 * canonicalization, and Git worktree root canonicalization together). Every snapshot result,
 * including the cached first screen, awaits this lookup; local host IPC and `realpath` normally
 * finish in milliseconds, so 2 seconds tolerates brief local contention without letting a stalled
 * status call or mount hold up the ticket list.
 */
export const WORKSPACE_STATUS_TIMEOUT_MS = 2_000

/** Canonicalized inputs for `agentStateMap`. */
export interface AgentStateInputs {
  readonly workspaces: readonly WorkspaceAgentStatus[]
  readonly repoPaths: ReadonlySet<string>
}

export const EMPTY_AGENT_STATE_INPUTS: AgentStateInputs = {
  workspaces: [],
  repoPaths: new Set<string>(),
}

/**
 * Reads local Orca workspaces and canonicalizes them alongside the repository's Git worktree roots
 * under one time limit. Never rejects.
 */
export type WorkspaceStatusReader = (
  repoPaths: Promise<ReadonlySet<string>> | ReadonlySet<string>,
) => Promise<AgentStateInputs>

export interface WorkspaceStatusReaderOptions {
  readonly timer?: TimerLike
  readonly timeoutMs?: number
  readonly canonicalize?: (path: string) => Promise<string>
}

/** Resolve symlinks (such as `/var` -> `/private/var` on macOS) when the path exists on disk. */
export async function canonicalPath(path: string): Promise<string> {
  try {
    return await realpath(path)
  } catch {
    return path
  }
}

/**
 * Create a reader backed by `orca.host.call('workspace.list', { includeStatus: true })`.
 * @param host - The worker host API.
 * @param options - Optional timer, timeout override and path canonicalizer.
 * @returns A reader bounded by one overall timeout covering the host call, Orca paths and Git roots.
 */
export function createWorkspaceStatusReader(
  host: OrcaWorkerApi['host'],
  options: WorkspaceStatusReaderOptions = {},
): WorkspaceStatusReader {
  const timer = options.timer ?? createTimer()
  const timeoutMs = options.timeoutMs ?? WORKSPACE_STATUS_TIMEOUT_MS
  const canonicalize = options.canonicalize ?? canonicalPath

  return async (repoPathsInput) => {
    if (!host.has('workspace.list')) return EMPTY_AGENT_STATE_INPUTS
    const controller = new AbortController()
    return await new Promise<AgentStateInputs>((resolve) => {
      let settled = false
      let cancel = (): void => undefined
      const finish = (value: AgentStateInputs): void => {
        if (settled) return
        settled = true
        cancel()
        resolve(value)
      }
      cancel = timer.timeout(() => {
        controller.abort()
        finish(EMPTY_AGENT_STATE_INPUTS)
      }, timeoutMs)

      void readAgentStateInputs(host, repoPathsInput, canonicalize, controller.signal).then(
        (inputs) => {
          finish(inputs)
        },
        () => {
          finish(EMPTY_AGENT_STATE_INPUTS)
        },
      )
    })
  }
}

async function readAgentStateInputs(
  host: OrcaWorkerApi['host'],
  repoPathsInput: Promise<ReadonlySet<string>> | ReadonlySet<string>,
  canonicalize: (path: string) => Promise<string>,
  signal: AbortSignal,
): Promise<AgentStateInputs> {
  const raw = await host.call('workspace.list', { includeStatus: true }, { signal })
  if (signal.aborted || !isRecord(raw)) return EMPTY_AGENT_STATE_INPUTS
  const entries = raw['workspaces']
  if (!Array.isArray(entries)) return EMPTY_AGENT_STATE_INPUTS

  const parsed: WorkspaceAgentStatus[] = []
  for (const entry of entries) {
    const workspace = parseWorkspace(entry)
    if (workspace !== undefined) parsed.push(workspace)
  }
  if (parsed.length === 0) return EMPTY_AGENT_STATE_INPUTS

  const rawRepoPaths = await repoPathsInput
  if (signal.aborted || rawRepoPaths.size === 0) return EMPTY_AGENT_STATE_INPUTS

  const [workspaces, resolvedRepoPaths] = await Promise.all([
    Promise.all(
      parsed.map(async (workspace) => ({
        ...workspace,
        path: await canonicalize(workspace.path),
      })),
    ),
    Promise.all([...rawRepoPaths].map((path) => canonicalize(path))),
  ])
  if (signal.aborted) return EMPTY_AGENT_STATE_INPUTS
  return { workspaces, repoPaths: new Set(resolvedRepoPaths) }
}

function parseWorkspace(value: unknown): WorkspaceAgentStatus | undefined {
  if (!isRecord(value)) return undefined
  const path = value['path']
  if (typeof path !== 'string' || path.length === 0) return undefined

  // Only local workspaces on this machine can match local git worktree paths.
  const hostId = value['hostId']
  if (typeof hostId === 'string' && hostId !== 'local') return undefined

  const rawBranch = value['branch']
  const branch = typeof rawBranch === 'string' ? rawBranch : null

  const rawStatus = value['status']
  if (!isRecord(rawStatus)) return { path, branch }
  const state = rawStatus['state']
  if (typeof state !== 'string') return { path, branch }
  const rawTime = rawStatus['lastActivityAt']
  const lastActivityAt =
    typeof rawTime === 'number' && Number.isFinite(rawTime) ? rawTime : null
  return { path, branch, status: { state, lastActivityAt } }
}
