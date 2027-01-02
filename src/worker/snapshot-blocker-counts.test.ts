import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createNodeSnapshotStore } from '../adapters/fs/snapshot-store.ts'
import type { BackendKind } from '../protocol/backend.ts'
import type { BlockerResolution, Ticket, Tracker, TrackerChanges } from '../core/ticket.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { RPC_METHODS, type WorkspaceSnapshot } from '../protocol/tracker.ts'
import { createSnapshotService } from './snapshot-service.ts'

const NOW = 1_700_000_000_000
const ROOT = '/workspace'

function ticket(number: number, overrides: Partial<Ticket> = {}): Ticket {
  return {
    ref: `#${String(number)}`,
    number,
    title: `ticket ${String(number)}`,
    state: 'open',
    labels: ['ready-for-agent'],
    author: null,
    assignees: [],
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-02T00:00:00Z',
    openBlockers: 0,
    url: `https://example.test/issues/${String(number)}`,
    ...overrides,
  }
}

/** The same ticket after it was closed: closing moves its own `updatedAt`. */
function closed(number: number): Ticket {
  return ticket(number, { state: 'closed', updatedAt: '2026-11-03T00:00:00Z' })
}

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'blocker-counts-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

interface Backend {
  readonly kind?: BackendKind
  readonly tickets: readonly Ticket[]
  /** One entry per refresh, in order. */
  readonly changes: readonly Partial<TrackerChanges>[]
  /** Reads the native counts of the given refs; absent means no completion phase. */
  readonly native?: (refs: readonly string[]) => BlockerResolution
}

function service(backend: Backend) {
  const kind = backend.kind ?? 'github'
  const pending = [...backend.changes]
  const total = backend.tickets.length
  const { native } = backend
  const reads: (readonly string[])[] = []
  const tracker: Tracker = {
    fetchSnapshot: () =>
      Promise.resolve({
        repository: 'cnzgray/repo',
        fetchedAt: NOW,
        loaded: total,
        total,
        tickets: backend.tickets,
        viewer: null,
        hierarchy: 'native',
        revision: { id: 'r1', total },
      }),
    fetchChanges: () =>
      Promise.resolve({
        tickets: [],
        truncated: false,
        hierarchy: 'native',
        revision: { id: 'r2', total },
        ...pending.shift(),
      }),
    ...(native === undefined
      ? {}
      : {
          resolveBlockers: async (_root, targets) => {
            const refs = targets.map((target) => target.ref)
            reads.push(refs)
            return native(refs)
          },
        }),
  }
  const snapshots = createSnapshotService({
    resolve: () =>
      Promise.resolve({
        kind,
        tracker,
        choice: { kind, source: 'remote' },
        address: { host: 'example.test', path: 'cnzgray/repo' },
      }),
    scope: (workspaceRoot) => Promise.resolve(workspaceRoot),
    now: () => NOW,
    labels: TRACKER_LABELS,
    log: () => {},
    store: createNodeSnapshotStore({ root }),
  })
  const whole = async (method: string): Promise<WorkspaceSnapshot> => {
    const result = await snapshots.handle(method, { workspaceRoot: ROOT })
    if (!result.ok || 'kind' in result.result) throw new Error('expected a snapshot')
    return result.result
  }
  return {
    reads,
    get: () => whole(RPC_METHODS.snapshotGet),
    resolve: () => whole(RPC_METHODS.snapshotResolveBlockers),
    refresh: async (storeRevision: number) => {
      const result = await snapshots.handle(RPC_METHODS.snapshotRefresh, {
        workspaceRoot: ROOT,
        storeRevision,
      })
      if (!result.ok || !('kind' in result.result)) throw new Error('expected a refresh result')
      return result.result
    },
  }
}

function row(snapshot: WorkspaceSnapshot, number: number) {
  const found = snapshot.tickets.find((item) => item.number === number)
  if (found === undefined) throw new Error(`no ticket ${String(number)}`)
  return { status: found.status, openBlockers: found.openBlockers }
}

describe('open blocker counts after an incremental refresh', () => {
  it('unblocks a ticket when its last blocker closes, though its updatedAt did not move', async () => {
    const running = service({
      tickets: [ticket(46), ticket(47, { openBlockers: 1 })],
      changes: [{ tickets: [closed(46)], openBlockers: new Map([['#46', 0], ['#47', 0]]) }],
    })
    const first = await running.get()
    expect(row(first, 47)).toEqual({ status: 'blocked', openBlockers: 1 })

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    if (refreshed.kind !== 'delta') return
    expect(refreshed.changed.find((item) => item.ref === '#47')).toMatchObject({
      status: 'ready',
      openBlockers: 0,
      skillAction: 'implement',
    })
  })

  it('shows one open blocker after one of two closes', async () => {
    const running = service({
      tickets: [ticket(45), ticket(46), ticket(47, { openBlockers: 2 })],
      changes: [{ tickets: [closed(46)], openBlockers: new Map([['#47', 1]]) }],
    })
    const first = await running.get()

    await running.refresh(first.storeRevision)

    expect(row(await running.get(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })
  })

  it('writes nothing when the counts did not change', async () => {
    const running = service({
      tickets: [ticket(46), ticket(47, { openBlockers: 1 })],
      changes: [{ openBlockers: new Map([['#46', 0], ['#47', 1]]) }],
    })
    const first = await running.get()

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({ kind: 'not-modified', storeRevision: first.storeRevision })
  })
})
