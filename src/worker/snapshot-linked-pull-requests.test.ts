import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createNodeSnapshotStore } from '../adapters/fs/snapshot-store.ts'
import type { LinkedPullRequest, Ticket, Tracker, TrackerChanges } from '../core/ticket.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { RPC_METHODS, type WorkspaceSnapshot } from '../protocol/tracker.ts'
import type { ResolvedBackend } from './backend-resolver.ts'
import { createSnapshotService } from './snapshot-service.ts'

const NOW = 1_700_000_000_000
const ROOT = '/workspace'
const PR: LinkedPullRequest = {
  number: 11,
  url: 'https://github.com/cnzgray/repo/pull/11',
  state: 'open',
}

function ticket(number: number, linkedPullRequests?: readonly LinkedPullRequest[]): Ticket {
  return {
    ref: `#${String(number)}`,
    number,
    title: `ticket ${String(number)}`,
    state: 'open',
    labels: [],
    author: null,
    assignees: [],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-02T00:00:00Z',
    openBlockers: 0,
    url: `https://github.com/cnzgray/repo/issues/${String(number)}`,
    ...(linkedPullRequests === undefined ? {} : { linkedPullRequests }),
  }
}

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'linked-pr-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

/** A fresh service over the same directory, like a restarted worker. */
function service(tickets: readonly Ticket[], links?: () => TrackerChanges['linkedPullRequests']) {
  const loaded: (number | undefined)[] = []
  const tracker: Tracker = {
    fetchSnapshot: () =>
      Promise.resolve({
        repository: 'cnzgray/repo',
        fetchedAt: NOW,
        loaded: tickets.length,
        total: tickets.length,
        tickets,
        viewer: null,
        hierarchy: 'native',
        revision: { id: 'r1', total: tickets.length },
      }),
    fetchChanges: (_root, _since, count) => {
      loaded.push(count)
      const linkedPullRequests = links?.()
      return Promise.resolve({
        tickets: [],
        truncated: false,
        hierarchy: 'native',
        revision: { id: 'r1', total: tickets.length },
        ...(linkedPullRequests === undefined ? {} : { linkedPullRequests }),
      })
    },
  }
  const resolved: ResolvedBackend = {
    kind: 'github',
    tracker,
    choice: { kind: 'github', source: 'remote' },
    address: { host: 'github.com', path: 'cnzgray/repo' },
  }
  const snapshots = createSnapshotService({
    resolve: () => Promise.resolve(resolved),
    scope: (workspaceRoot) => Promise.resolve(workspaceRoot),
    now: () => NOW,
    labels: TRACKER_LABELS,
    log: () => {},
    store: createNodeSnapshotStore({ root }),
  })
  const get = async (): Promise<WorkspaceSnapshot> => {
    const result = await snapshots.handle(RPC_METHODS.snapshotGet, { workspaceRoot: ROOT })
    if (!result.ok || 'kind' in result.result) throw new Error('expected a snapshot')
    return result.result
  }
  const refresh = async (storeRevision: number) => {
    const result = await snapshots.handle(RPC_METHODS.snapshotRefresh, {
      workspaceRoot: ROOT,
      storeRevision,
    })
    if (!result.ok || !('kind' in result.result)) throw new Error('expected a refresh result')
    return result.result
  }
  return { get, refresh, loaded }
}

describe('linked pull requests in the snapshot', () => {
  it('shows a newly linked pull request after an incremental refresh and keeps it on disk', async () => {
    const running = service([ticket(5), ticket(4)], () => new Map([['#5', [PR]]]))
    const first = await running.get()

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({
      kind: 'delta',
      changed: [{ ref: '#5', linkedPullRequests: [PR] }],
    })
    expect(running.loaded).toEqual([2])
    const restarted = await service([]).get()
    expect(restarted.tickets[0]?.linkedPullRequests).toEqual([PR])
    expect(restarted.tickets[1]).not.toHaveProperty('linkedPullRequests')
  })

  it('removes the field when the pull request is unlinked or closed without merging', async () => {
    const running = service([ticket(5, [PR])], () => new Map([['#5', []]]))
    const first = await running.get()

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    if (refreshed.kind !== 'delta') return
    expect(refreshed.changed[0]).not.toHaveProperty('linkedPullRequests')
  })

  it('writes nothing when the links did not change', async () => {
    const running = service([ticket(5, [PR]), ticket(4)], () => new Map([['#5', [PR]], ['#4', []]]))
    const first = await running.get()

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('not-modified')
  })

  it('loads a snapshot cached without the field and fills it in on the next refresh', async () => {
    await service([ticket(5)]).get()
    const upgraded = service([ticket(5)], () => new Map([['#5', [PR]]]))

    const cached = await upgraded.get()
    expect(cached.source).toBe('cache')
    expect(cached.tickets[0]).not.toHaveProperty('linkedPullRequests')

    const refreshed = await upgraded.refresh(cached.storeRevision)
    expect(refreshed).toMatchObject({ changed: [{ linkedPullRequests: [PR] }] })
  })
})
