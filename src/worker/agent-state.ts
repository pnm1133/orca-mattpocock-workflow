/**
 * Reads local workspaces with their agent status from Orca (`workspace.list({ includeStatus: true })`,
 * host API 1.7) for the agent state map (#73). Never rejects: missing capability, older Orca,
 * malformed data, a failed host call or a slow lookup all produce an empty list so the ticket list
 * still loads.
 */
import type { WorkspaceAgentStatus } from '../core/agent-state.ts'
import { isRecord } from '../core/json.ts'
import type { OrcaWorkerApi } from './orca-types.ts'
import { createTimer, type TimerLike } from './timer.ts'
import { canonicalPath } from './worktree-branches.ts'

/**
 * Time limit for the optional agent state lookup (`workspace.list` plus path canonicalization).
 * Every snapshot result, including the cached first screen, awaits this lookup; local host IPC and
 * `realpath` normally finish in milliseconds, so 2 seconds tolerates brief local contention without
 * letting a stalled status call hold up the ticket list.
 */
export const WORKSPACE_STATUS_TIMEOUT_MS = 2_000

/** Reads local workspaces and their optional Orca agent status. Never rejects. */
export type WorkspaceStatusReader = () => Promise<readonly WorkspaceAgentStatus[]>

export interface WorkspaceStatusReaderOptions {
  readonly timer?: TimerLike
  readonly timeoutMs?: number
  readonly canonicalize?: (path: string) => Promise<string>
}

/**
 * Create a reader backed by `orca.host.call('workspace.list', { includeStatus: true })`.
 * @param host - The worker host API.
 * @param options - Optional timer, timeout override and path canonicalizer.
 * @returns A reader that yields only local workspaces (excluding remote SSH / runtime hosts).
 */
export function createWorkspaceStatusReader(
  host: OrcaWorkerApi['host'],
  options: WorkspaceStatusReaderOptions = {},
): WorkspaceStatusReader {
  const timer = options.timer ?? createTimer()
  const timeoutMs = options.timeoutMs ?? WORKSPACE_STATUS_TIMEOUT_MS
  const canonicalize = options.canonicalize ?? canonicalPath

  return async () => {
    if (!host.has('workspace.list')) return []
    const controller = new AbortController()
    return await new Promise<readonly WorkspaceAgentStatus[]>((resolve) => {
      let settled = false
      let cancel = (): void => undefined
      const finish = (value: readonly WorkspaceAgentStatus[]): void => {
        if (settled) return
        settled = true
        cancel()
        resolve(value)
      }
      cancel = timer.timeout(() => {
        controller.abort()
        finish([])
      }, timeoutMs)

      void readWorkspaces(host, canonicalize, controller.signal).then(
        (workspaces) => {
          finish(workspaces)
        },
        () => {
          finish([])
        },
      )
    })
  }
}

async function readWorkspaces(
  host: OrcaWorkerApi['host'],
  canonicalize: (path: string) => Promise<string>,
  signal: AbortSignal,
): Promise<readonly WorkspaceAgentStatus[]> {
  const raw = await host.call('workspace.list', { includeStatus: true }, { signal })
  if (signal.aborted || !isRecord(raw)) return []
  const entries = raw['workspaces']
  if (!Array.isArray(entries)) return []

  const parsed: WorkspaceAgentStatus[] = []
  for (const entry of entries) {
    const workspace = parseWorkspace(entry)
    if (workspace !== undefined) parsed.push(workspace)
  }
  if (parsed.length === 0) return []
  return await Promise.all(
    parsed.map(async (workspace) => ({
      ...workspace,
      path: await canonicalize(workspace.path),
    })),
  )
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
