import { describe, expect, it } from 'vitest'

import type { WorkProgressMap } from '../protocol/tracker.ts'
import {
  agentStateMap,
  mapOrcaWorkspaceState,
  normalizeWorktreePath,
  type AgentStateTicket,
  type WorkspaceAgentStatus,
} from './agent-state.ts'

function ticket(number: number | null, ref = number === null ? 'local/task.md' : `#${String(number)}`): AgentStateTicket {
  return { ref, number }
}

function workspace(
  path: string,
  branch: string | null,
  state?: string,
  lastActivityAt: number | null = 1_700_000_000_000,
): WorkspaceAgentStatus {
  return {
    path,
    branch,
    ...(state === undefined ? {} : { status: { state, lastActivityAt } }),
  }
}

describe('mapOrcaWorkspaceState', () => {
  it.each([
    ['working', 'working'],
    ['permission', 'waiting'],
    ['done', 'stopped'],
    ['active', 'stopped'],
    ['inactive', 'stopped'],
  ] as const)('maps Orca status %s to %s', (raw, expected) => {
    expect(mapOrcaWorkspaceState(raw)).toBe(expected)
  })

  it.each(['', 'unknown', 'paused', 'WORKING', 'error'])(
    'returns undefined for unknown status %j',
    (raw) => {
      expect(mapOrcaWorkspaceState(raw)).toBeUndefined()
    },
  )
})

describe('normalizeWorktreePath', () => {
  it('strips trailing slashes while preserving root', () => {
    expect(normalizeWorktreePath('/repo/wt/')).toBe('/repo/wt')
    expect(normalizeWorktreePath('/repo//wt///')).toBe('/repo/wt')
    expect(normalizeWorktreePath('/')).toBe('/')
  })

  it('normalizes Windows separators and casing when case-insensitive', () => {
    expect(normalizeWorktreePath('C:\\Users\\Dev\\Repo\\', true)).toBe('c:/users/dev/repo')
    expect(normalizeWorktreePath('c:/users/dev/repo', true)).toBe('c:/users/dev/repo')
    expect(normalizeWorktreePath('C:\\', true)).toBe('c:/')
  })
})

describe('agentStateMap', () => {
  it('maps all five Orca workspace statuses for In progress tickets', () => {
    const tickets = [ticket(1), ticket(2), ticket(3), ticket(4), ticket(5)]
    const progress: WorkProgressMap = {
      '#1': 'in-progress',
      '#2': 'in-progress',
      '#3': 'in-progress',
      '#4': 'in-progress',
      '#5': 'in-progress',
    }
    const paths = new Set(['/repo/w1', '/repo/w2', '/repo/w3', '/repo/w4', '/repo/w5'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/repo/w1', 'feat/1-working', 'working', 1_000),
      workspace('/repo/w2', 'refs/heads/bugfix/2-waiting', 'permission', 2_000),
      workspace('/repo/w3', 'pnm1133/issue-3-done', 'done', 3_000),
      workspace('/repo/w4', 'ticket-4-active', 'active', 4_000),
      workspace('/repo/w5', 'refs/heads/pnm1133/ticket-5', 'inactive', null),
    ]

    expect(agentStateMap(tickets, progress, workspaces, paths)).toEqual({
      '#1': { state: 'working', lastActivityAt: 1_000 },
      '#2': { state: 'waiting', lastActivityAt: 2_000 },
      '#3': { state: 'stopped', lastActivityAt: 3_000 },
      '#4': { state: 'stopped', lastActivityAt: 4_000 },
      '#5': { state: 'stopped', lastActivityAt: null },
    })
  })

  it('uses Waiting for you > Working > Stopped across multiple matching worktrees and keeps the winning time', () => {
    const tickets = [ticket(73), ticket(74), ticket(75)]
    const progress: WorkProgressMap = {
      '#73': 'in-progress',
      '#74': 'in-progress',
      '#75': 'in-progress',
    }
    const paths = new Set([
      '/repo/a',
      '/repo/b',
      '/repo/c',
      '/repo/d',
      '/repo/e',
      '/repo/f',
    ])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      // Working has a newer timestamp, but Waiting for you still wins and keeps its own time.
      workspace('/repo/a', 'feat/73-one', 'working', 9_000),
      workspace('/repo/b', 'bugfix/73-two', 'permission', 4_000),
      // Stopped has a newer timestamp, but Working wins and keeps its own time.
      workspace('/repo/c', 'feat/74-one', 'done', 8_000),
      workspace('/repo/d', 'feat/74-two', 'working', 3_000),
      // Waiting with null time beats Working with a timestamp; time stays null.
      workspace('/repo/e', 'feat/75-one', 'permission', null),
      workspace('/repo/f', 'feat/75-two', 'working', 7_000),
    ]

    expect(agentStateMap(tickets, progress, workspaces, paths)).toEqual({
      '#73': { state: 'waiting', lastActivityAt: 4_000 },
      '#74': { state: 'working', lastActivityAt: 3_000 },
      '#75': { state: 'waiting', lastActivityAt: null },
    })
  })

  it('breaks equal-state ties by choosing the latest non-null activity time', () => {
    const paths = new Set(['/repo/a', '/repo/b', '/repo/c'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/repo/a', 'feat/73-a', 'working', null),
      workspace('/repo/b', 'feat/73-b', 'working', 2_000),
      workspace('/repo/c', 'feat/73-c', 'working', 5_000),
    ]

    expect(agentStateMap([ticket(73)], { '#73': 'in-progress' }, workspaces, paths)).toEqual({
      '#73': { state: 'working', lastActivityAt: 5_000 },
    })
  })

  it('ignores worktrees from other repositories even when the branch names the ticket', () => {
    const paths = new Set(['/repo/main'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/other-repo/wt-73', 'feat/73-same-number', 'permission', 5_000),
      workspace('/repo/main', 'main', 'working', 6_000),
    ]

    expect(agentStateMap([ticket(73)], { '#73': 'in-progress' }, workspaces, paths)).toEqual({})
  })

  it('matches repository paths despite trailing slashes or Windows casing', () => {
    const paths = new Set(['C:\\Work\\Repo\\wt-73\\'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('c:/work/repo/wt-73', 'feat/73', 'working', 1_234),
    ]

    expect(
      agentStateMap([ticket(73)], { '#73': 'in-progress' }, workspaces, paths, {
        caseInsensitivePaths: true,
      }),
    ).toEqual({
      '#73': { state: 'working', lastActivityAt: 1_234 },
    })
  })

  it('gives no agent state for missing status, unknown status, null branch, or look-alike branch', () => {
    const paths = new Set(['/repo/w1', '/repo/w2', '/repo/w3', '/repo/w4'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/repo/w1', 'feat/73-no-status'),
      workspace('/repo/w2', 'feat/73-unknown', 'mystery', 1_000),
      workspace('/repo/w3', null, 'working', 2_000),
      workspace('/repo/w4', 'feat/730-other', 'working', 3_000),
    ]

    expect(agentStateMap([ticket(73)], { '#73': 'in-progress' }, workspaces, paths)).toEqual({})
  })

  it('omits tickets that are not In progress and local Markdown tickets without numbers', () => {
    const tickets = [ticket(1), ticket(2), ticket(3), ticket(null)]
    const progress: WorkProgressMap = {
      '#1': 'ready-to-close',
      '#3': 'in-progress',
    }
    const paths = new Set(['/repo/w1', '/repo/w2', '/repo/w3'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/repo/w1', 'feat/1', 'working', 1_000),
      workspace('/repo/w2', 'feat/2', 'permission', 2_000),
      workspace('/repo/w3', 'feat/3', 'working', 3_000),
    ]

    const result = agentStateMap(tickets, progress, workspaces, paths)
    expect(result).toEqual({ '#3': { state: 'working', lastActivityAt: 3_000 } })
    expect(Object.keys(result)).toEqual(['#3'])
  })

  it('treats non-finite timestamps as null', () => {
    const paths = new Set(['/repo/w1'])
    const workspaces: readonly WorkspaceAgentStatus[] = [
      workspace('/repo/w1', 'feat/73', 'working', Number.NaN),
    ]

    expect(agentStateMap([ticket(73)], { '#73': 'in-progress' }, workspaces, paths)).toEqual({
      '#73': { state: 'working', lastActivityAt: null },
    })
  })
})
