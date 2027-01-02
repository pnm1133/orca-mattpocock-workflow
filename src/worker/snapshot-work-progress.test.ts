import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createNodeSnapshotStore } from '../adapters/fs/snapshot-store.ts'
import type { CommandRunner, LinkedPullRequest, Ticket, Tracker, TrackerChanges, TrackerSnapshot } from '../core/ticket.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { RPC_METHODS, type SnapshotRefreshResult, type WorkProgressMap } from '../protocol/tracker.ts'
import type { ResolvedBackend } from './backend-resolver.ts'
import { createWorktreeBranchReader } from './worktree-branches.ts'
import { createSnapshotService, type SnapshotServiceResult } from './snapshot-service.ts'

const NOW = 1_700_000_000_000
const ROOT = '/workspace'
const PR_URL = 'https://github.com/cnzgray/repo/pull/'

function pr(number: number, state: 'open' | 'merged', draft?: boolean): LinkedPullRequest {
  return { number, url: `${PR_URL}${String(number)}`, state, ...(draft === undefined ? {} : { draft }) }
}

function ticket(number: number, overrides: Partial<Ticket> = {}): Ticket {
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
    ...overrides,
  }
}

/** Ticket 5: open draft. 4: ready. 3: merged. 2: factory-claimed only (no progress). 1: nothing. */
const TICKETS = [
  ticket(5, { linkedPullRequests: [pr(15, 'open', true)] }),
  ticket(4, { linkedPullRequests: [pr(14, 'open', false)] }),
  ticket(3, { linkedPullRequests: [pr(13, 'merged')] }),
  ticket(2, { labels: ['factory-claimed'] }),
  ticket(1),
]
const EXPECTED: WorkProgressMap = {
  '#5': 'in-progress',
  '#4': 'ready-to-close',
  '#3': 'ready-to-close',
}

let root = ''

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'work-progress-'))
})

afterEach(async () => {
  await rm(root, { recursive: true, force: true })
})

interface Options {
  readonly pages?: readonly (readonly Ticket[])[]
  readonly links?: () => TrackerChanges['linkedPullRequests']
  readonly blockers?: ReadonlyMap<string, number>
  readonly run?: CommandRunner
}

/** A fresh service over the same store directory, like a restarted worker. */
function service(tickets: readonly Ticket[], options: Options = {}) {
  const pages = options.pages ?? [tickets]
  const page = (index: number): TrackerSnapshot => {
    const next = pages[index + 1] === undefined ? {} : { nextCursor: String(index + 1) }
    return {
      repository: 'cnzgray/repo',
      fetchedAt: NOW,
      loaded: pages.slice(0, index + 1).flat().length,
      total: pages.flat().length,
      tickets: pages[index] ?? [],
      viewer: null,
      hierarchy: 'native',
      revision: { id: 'r1', total: pages.flat().length },
      ...next,
    }
  }
  const tracker: Tracker = {
    fetchSnapshot: (_root, request) =>
      Promise.resolve(page(request?.cursor === undefined ? 0 : Number(request.cursor))),
    fetchChanges: () => {
      const linkedPullRequests = options.links?.()
      return Promise.resolve({
        tickets: [],
        truncated: false,
        hierarchy: 'native',
        revision: { id: 'r1', total: tickets.length },
        ...(linkedPullRequests === undefined ? {} : { linkedPullRequests }),
      })
    },
    ...(options.blockers === undefined
      ? {}
      : {
          resolveBlockers: () => Promise.resolve({ open: options.blockers ?? new Map(), blockedBy: new Map() }),
        }),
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
    ...(options.run === undefined ? {} : { branches: createWorktreeBranchReader({ run: options.run }) }),
  })
  const call = async (method: string, extra: object = {}): Promise<SnapshotServiceResult> => {
    const result = await snapshots.handle(method, { workspaceRoot: ROOT, ...extra })
    if (!result.ok) throw new Error('expected success')
    return result.result
  }
  return {
    get: () => call(RPC_METHODS.snapshotGet),
    refresh: async (storeRevision: number): Promise<SnapshotRefreshResult> => {
      const result = await call(RPC_METHODS.snapshotRefresh, { storeRevision })
      if (!('kind' in result)) throw new Error('expected a refresh result')
      return result
    },
    more: () => call(RPC_METHODS.snapshotLoadMore),
    blockers: () => call(RPC_METHODS.snapshotResolveBlockers),
  }
}

describe('work progress on snapshot results', () => {
  it('is on the live first screen, covering every ticket and omitting refs with no value', async () => {
    const result = await service(TICKETS).get()

    expect(result).toMatchObject({ workProgress: EXPECTED })
    expect(Object.keys('workProgress' in result ? (result.workProgress ?? {}) : {})).not.toContain('#1')
    expect(Object.keys('workProgress' in result ? (result.workProgress ?? {}) : {})).not.toContain('#2')
  })

  it('is on the cached first screen after a restart', async () => {
    await service(TICKETS).get()

    const cached = await service([]).get()

    expect(cached).toMatchObject({ source: 'cache', workProgress: EXPECTED })
  })

  it('treats a cached open link without the draft flag as a draft', async () => {
    const old = ticket(5, { linkedPullRequests: [pr(15, 'open')] })
    await service([old, ticket(3, { linkedPullRequests: [pr(13, 'merged')] })]).get()

    const cached = await service([]).get()

    expect(cached).toMatchObject({ workProgress: { '#5': 'in-progress', '#3': 'ready-to-close' } })
  })

  it('is on a full refresh result', async () => {
    const running = service(TICKETS)
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')

    // No incremental window for a missing baseline: the host reads the whole list again.
    const refreshed = await running.refresh(first.storeRevision + 99)

    expect(refreshed.kind === 'snapshot' ? refreshed.snapshot.workProgress : undefined).toEqual(EXPECTED)
  })

  it('is on a delta and covers tickets that are not in the delta', async () => {
    const running = service(TICKETS, { links: () => new Map([['#1', [pr(11, 'open', true)]]]) })
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    expect(refreshed).toMatchObject({ workProgress: { ...EXPECTED, '#1': 'in-progress' } })
  })

  it('is on a not-modified result', async () => {
    const running = service(TICKETS)
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({ kind: 'not-modified', workProgress: EXPECTED })
  })

  it('moves a ticket from in progress to ready to close when its pull request leaves draft', async () => {
    let links: TrackerChanges['linkedPullRequests']
    const running = service(TICKETS, { links: () => links })
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')
    expect(first.workProgress?.['#5']).toBe('in-progress')

    // The ticket itself did not change: no `updatedAt` move, only the link flag.
    links = new Map([['#5', [pr(15, 'open', false)]]])
    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    if (refreshed.kind !== 'delta') return
    expect(refreshed.changed).toMatchObject([{ ref: '#5', linkedPullRequests: [pr(15, 'open', false)] }])
    expect(refreshed.workProgress?.['#5']).toBe('ready-to-close')
  })

  it('is on a load more result', async () => {
    const running = service([], { pages: [[ticket(5, { linkedPullRequests: [pr(15, 'open', true)] })], [ticket(3, { linkedPullRequests: [pr(13, 'merged')] })]] })
    const first = await running.get()
    expect(first).toMatchObject({ workProgress: { '#5': 'in-progress' } })

    const more = await running.more()

    expect(more).toMatchObject({ workProgress: { '#5': 'in-progress', '#3': 'ready-to-close' } })
  })

  it('is on a resolve blockers result and drops a ticket that turned blocked', async () => {
    const running = service(TICKETS, { blockers: new Map([['#5', 1]]) })
    const first = await running.get()
    expect(first).toMatchObject({ workProgress: { '#5': 'in-progress' } })

    const settled = await running.blockers()

    expect(settled).toMatchObject({ workProgress: { '#4': 'ready-to-close', '#3': 'ready-to-close' } })
    expect('workProgress' in settled ? settled.workProgress : {}).not.toHaveProperty('#5')
  })

  it('never writes the map to the store', async () => {
    const running = service(TICKETS)
    await running.get()
    const first = await running.get()
    const second = await running.get()

    expect(second).not.toBe(first)
    const files = await readdir(root, { recursive: true, withFileTypes: true })
    for (const file of files.filter((entry) => entry.isFile())) {
      expect(await readFile(join(file.parentPath, file.name), 'utf8')).not.toContain('workProgress')
    }
  })
})

/** A fake git whose `worktree list` answer can change between calls. */
function fakeGit() {
  const state = { output: '', fail: false, calls: [] as { args: readonly string[]; cwd: string | undefined }[] }
  const run: CommandRunner = (_command, args, options) => {
    state.calls.push({ args, cwd: options?.cwd })
    if (state.fail) return Promise.reject(new Error('not a git repository'))
    return Promise.resolve({ stdout: state.output, stderr: '' })
  }
  return { state, run }
}

const record = (branch: string): string => `worktree /w/${branch}\nHEAD 1\nbranch refs/heads/${branch}\n\n`

describe('work progress from local worktrees', () => {
  it('changes on a not-modified result when only the worktrees change', async () => {
    const git = fakeGit()
    const running = service(TICKETS, { run: git.run })
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')
    expect(first.workProgress).toEqual(EXPECTED)

    git.state.output = record('pnm1133/issue-1-spinner')
    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({ kind: 'not-modified', workProgress: { ...EXPECTED, '#1': 'in-progress' } })
  })

  it('changes on a delta when only the worktrees change', async () => {
    const git = fakeGit()
    const running = service(TICKETS, { run: git.run, links: () => new Map([['#2', [pr(12, 'open', false)]]]) })
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')

    git.state.output = record('feat/1')
    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    expect(refreshed).toMatchObject({ workProgress: { '#1': 'in-progress', '#2': 'ready-to-close' } })
  })

  it('reads git once per result, in the request workspace', async () => {
    const git = fakeGit()
    const running = service(TICKETS, { run: git.run })
    const first = await running.get()
    expect(git.state.calls).toHaveLength(1)
    await running.get()
    expect(git.state.calls).toHaveLength(2)
    if ('kind' in first) throw new Error('expected a snapshot')
    await running.refresh(first.storeRevision)

    expect(git.state.calls).toHaveLength(3)
    for (const call of git.state.calls) {
      expect(call.args).toEqual(['worktree', 'list', '--porcelain'])
      expect(call.cwd).toBe(ROOT)
    }
  })

  it('ignores a detached worktree', async () => {
    const git = fakeGit()
    git.state.output = 'worktree /w/d\nHEAD 1\ndetached\n\n'
    const result = await service(TICKETS, { run: git.run }).get()

    expect(result).toMatchObject({ workProgress: EXPECTED })
  })

  it('keeps pull request signals, without an error, when git fails', async () => {
    const git = fakeGit()
    git.state.fail = true
    const running = service(TICKETS, { run: git.run })
    const first = await running.get()
    if ('kind' in first) throw new Error('expected a snapshot')
    expect(first.workProgress).toEqual(EXPECTED)

    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({ kind: 'not-modified', workProgress: EXPECTED })
    expect(JSON.stringify(refreshed)).not.toContain('refreshError":"')
    expect(refreshed).not.toHaveProperty('refreshError', expect.any(String))
  })
})
