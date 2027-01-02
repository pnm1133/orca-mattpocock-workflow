/**
 * Reads local workspaces with their agent status from Orca (`workspace.list({ includeStatus: true })`,
 * host API 1.7) for the agent state map (#73). Never rejects: missing capability, older Orca,
 * malformed data or a failed host call all produce an empty list so the ticket list still loads.
 */
import type { WorkspaceAgentStatus } from '../core/agent-state.ts'
import { isRecord } from '../core/json.ts'
import type { OrcaWorkerApi } from './orca-types.ts'
import { canonicalPath } from './worktree-branches.ts'

/** Reads local workspaces and their optional Orca agent status. Never rejects. */
export type WorkspaceStatusReader = () => Promise<readonly WorkspaceAgentStatus[]>

/**
 * Create a reader backed by `orca.host.call('workspace.list', { includeStatus: true })`.
 * @param host - The worker host API.
 * @returns A reader that yields only local workspaces (excluding remote SSH / runtime hosts).
 */
export function createWorkspaceStatusReader(
  host: OrcaWorkerApi['host'],
): WorkspaceStatusReader {
  return async () => {
    if (!host.has('workspace.list')) return []
    try {
      const raw = await host.call('workspace.list', { includeStatus: true })
      if (!isRecord(raw)) return []
      const entries = raw['workspaces']
      if (!Array.isArray(entries)) return []

      const parsed: WorkspaceAgentStatus[] = []
      for (const entry of entries) {
        const workspace = parseWorkspace(entry)
        if (workspace !== undefined) parsed.push(workspace)
      }
      return await Promise.all(
        parsed.map(async (workspace) => ({
          ...workspace,
          path: await canonicalPath(workspace.path),
        })),
      )
    } catch {
      return []
    }
  }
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
