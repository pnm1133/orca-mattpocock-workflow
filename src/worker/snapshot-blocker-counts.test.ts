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

/** GitLab and Gitea: the `Blocked by:` line of the ticket text gives `blockedBy` and the count. */
describe('blocker counts from the ticket text', () => {
  it('recounts an unchanged ticket when a blocker closes', async () => {
    const running = service({
      kind: 'gitea',
      tickets: [ticket(45), ticket(46), ticket(47, { openBlockers: 2, blockedBy: ['#45', '#46'] })],
      changes: [{ tickets: [closed(46)] }, { tickets: [closed(45)] }],
    })
    const first = await running.get()

    await running.refresh(first.storeRevision)
    const second = await running.get()
    expect(row(second, 47)).toEqual({ status: 'blocked', openBlockers: 1 })

    await running.refresh(second.storeRevision)
    expect(row(await running.get(), 47)).toEqual({ status: 'ready', openBlockers: 0 })
  })

  it('recounts a changed ticket against every loaded ticket, not only the changed ones', async () => {
    const running = service({
      kind: 'gitea',
      tickets: [closed(46), ticket(47, { blockedBy: ['#46'] })],
      // The window holds only #47, so the backend could not see that #46 is closed.
      changes: [{ tickets: [ticket(47, { title: 'renamed', openBlockers: 1, blockedBy: ['#46'] })] }],
    })
    const first = await running.get()

    await running.refresh(first.storeRevision)

    expect(row(await running.get(), 47)).toEqual({ status: 'ready', openBlockers: 0 })
  })

  it('keeps counting a blocker that is not loaded as open', async () => {
    const running = service({
      kind: 'gitea',
      tickets: [ticket(46), ticket(47, { openBlockers: 2, blockedBy: ['#46', '#900'] })],
      changes: [{ tickets: [closed(46)] }],
    })
    const first = await running.get()

    await running.refresh(first.storeRevision)

    expect(row(await running.get(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })
  })
})

/** GitLab and Gitea: the completion phase reads native dependencies ticket by ticket. */
describe('native blocker counts', () => {
  const rename = (number: number) => ({
    tickets: [ticket(number, { title: 'renamed', updatedAt: '2026-11-03T00:00:00Z' })],
  })

  /** A backend whose native dependencies can change or fail between refreshes. */
  function dependencies(edges: Readonly<Record<string, readonly string[]>>) {
    const open = new Set(Object.values(edges).flat())
    const state = { fail: false }
    return {
      state,
      close: (ref: string) => open.delete(ref),
      native: (refs: readonly string[]): BlockerResolution => {
        if (state.fail) throw new Error('offline')
        const known = refs.filter((ref) => edges[ref] !== undefined)
        return {
          open: new Map(refs.map((ref) => [ref, (edges[ref] ?? []).filter((item) => open.has(item)).length])),
          blockedBy: new Map(known.map((ref) => [ref, edges[ref] ?? []])),
        }
      },
    }
  }

  it('keeps the count of an unchanged ticket after another ticket changed', async () => {
    const backend = dependencies({ '#47': ['#46'] })
    const running = service({
      kind: 'gitea',
      tickets: [ticket(46), ticket(47), ticket(48)],
      changes: [rename(48)],
      native: backend.native,
    })
    const first = await running.get()
    expect(row(await running.resolve(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })

    await running.refresh(first.storeRevision)

    expect(row(await running.get(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })
    expect(row(await running.resolve(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })
    expect(running.reads).toEqual([['#46', '#47', '#48'], ['#48']])
  })

  it('reads the tickets that a closed ticket blocked again, and only those', async () => {
    const backend = dependencies({ '#47': ['#46'], '#49': ['#48'] })
    const running = service({
      kind: 'gitea',
      tickets: [ticket(46), ticket(47), ticket(48), ticket(49)],
      changes: [{ tickets: [closed(46)] }],
      native: backend.native,
    })
    const first = await running.get()
    await running.resolve()

    backend.close('#46')
    await running.refresh(first.storeRevision)
    const settled = await running.resolve()

    expect(row(settled, 47)).toEqual({ status: 'ready', openBlockers: 0 })
    expect(row(settled, 49)).toEqual({ status: 'blocked', openBlockers: 1 })
    expect(running.reads[1]).toEqual(['#47'])
  })

  it('reads a blocked ticket again when the backend gave a count but no references', async () => {
    let open = 1
    const running = service({
      kind: 'gitlab',
      tickets: [ticket(46), ticket(47)],
      changes: [{ tickets: [closed(46)] }],
      native: (refs) => ({
        open: new Map(refs.map((ref) => [ref, ref === '#47' ? open : 0])),
        blockedBy: new Map(),
      }),
    })
    const first = await running.get()
    await running.resolve()

    open = 0
    await running.refresh(first.storeRevision)

    expect(row(await running.resolve(), 47)).toEqual({ status: 'ready', openBlockers: 0 })
  })

  it('keeps the old count when the read fails, and reads the same tickets on the next change', async () => {
    const backend = dependencies({ '#47': ['#46'] })
    const running = service({
      kind: 'gitea',
      tickets: [ticket(46), ticket(47), ticket(48)],
      changes: [{ tickets: [closed(46)] }, rename(48)],
      native: backend.native,
    })
    const first = await running.get()
    await running.resolve()

    backend.close('#46')
    backend.state.fail = true
    await running.refresh(first.storeRevision)
    const failed = await running.resolve()
    expect(row(failed, 47)).toEqual({ status: 'blocked', openBlockers: 1 })

    backend.state.fail = false
    await running.refresh(failed.storeRevision)
    expect(row(await running.resolve(), 47)).toEqual({ status: 'ready', openBlockers: 0 })
    expect(running.reads[2]).toEqual(['#47', '#48'])
  })

  it('tries a failed read again on the next refresh, even when nothing changed', async () => {
    const backend = dependencies({ '#47': ['#46'] })
    const running = service({
      kind: 'gitea',
      tickets: [ticket(46), ticket(47), ticket(48)],
      changes: [{ tickets: [closed(46)] }, {}, {}],
      native: backend.native,
    })
    const first = await running.get()
    await running.resolve()

    backend.close('#46')
    backend.state.fail = true
    await running.refresh(first.storeRevision)
    const failed = await running.resolve()

    backend.state.fail = false
    const retried = await running.refresh(failed.storeRevision)
    expect(retried).toMatchObject({
      kind: 'snapshot',
      snapshot: { blockersFinalized: false, storeRevision: failed.storeRevision },
    })
    const settled = await running.resolve()
    expect(row(settled, 47)).toEqual({ status: 'ready', openBlockers: 0 })
    expect(running.reads[2]).toEqual(['#47'])

    expect((await running.refresh(settled.storeRevision)).kind).toBe('not-modified')
  })

  it('blocks a ticket again when its closed blocker reopens', async () => {
    let open = 0
    const running = service({
      kind: 'gitlab',
      tickets: [closed(46), ticket(47), ticket(48)],
      changes: [{ tickets: [ticket(46, { updatedAt: '2026-11-04T00:00:00Z' })] }],
      // GitLab gives no references for a ticket without an open blocker.
      native: (refs) => ({
        open: new Map(refs.map((ref) => [ref, ref === '#47' ? open : 0])),
        blockedBy: new Map(open > 0 && refs.includes('#47') ? [['#47', ['#46']]] : []),
      }),
    })
    const first = await running.get()
    expect(row(await running.resolve(), 47)).toEqual({ status: 'ready', openBlockers: 0 })

    open = 1
    await running.refresh(first.storeRevision)

    expect(row(await running.resolve(), 47)).toEqual({ status: 'blocked', openBlockers: 1 })
  })

  it('reads a ticket again when its blocker is not loaded, so nothing says whether it closed', async () => {
    const backend = dependencies({ '#47': ['#900'] })
    const running = service({
      kind: 'gitea',
      tickets: [ticket(47), ticket(48), ticket(49)],
      changes: [rename(48)],
      native: backend.native,
    })
    const first = await running.get()
    await running.resolve()

    backend.close('#900')
    await running.refresh(first.storeRevision)

    expect(row(await running.resolve(), 47)).toEqual({ status: 'ready', openBlockers: 0 })
    expect(running.reads[1]).toEqual(['#47', '#48'])
  })
})
