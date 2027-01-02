import { mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createNodeSnapshotStore } from '../adapters/fs/snapshot-store.ts'
import type {
  CommandRunner,
  LinkedPullRequest,
  Ticket,
  Tracker,
  TrackerChanges,
  TrackerSnapshot,
} from '../core/ticket.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { RPC_METHODS, type SnapshotRefreshResult } from '../protocol/tracker.ts'
import type { ResolvedBackend } from './backend-resolver.ts'
import { createWorkspaceStatusReader, WORKSPACE_STATUS_TIMEOUT_MS } from './agent-state.ts'
import type { OrcaWorkerApi } from './orca-types.ts'
import { createSnapshotService, type SnapshotServiceResult } from './snapshot-service.ts'
import type { TimerLike } from './timer.ts'
import { createLocalWorktreeReader } from './worktree-branches.ts'

const NOW = 1_700_000_000_000
const ROOT = '/repo/main'
const PR_URL = 'https://github.com/acme/repo/pull/'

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
    url: `https://github.com/acme/repo/issues/${String(number)}`,
    ...overrides,
  }
}

const worktreeBlock = (path: string, branch: string): string =>
  `worktree ${path}\nHEAD 1\nbranch refs/heads/${branch}\n\n`

interface FakeHostWorkspace {
  readonly id?: string
  readonly path: string
  readonly branch: string | null
  readonly hostId?: string | null
  readonly status?: {
    readonly state: string
    readonly unread?: boolean
    readonly terminalCount?: number
    readonly lastActivityAt: number | null
  }
}

function fakeHost() {
  const state = {
    hasWorkspaceList: true,
    fail: false,
    workspaces: [] as FakeHostWorkspace[],
    calls: [] as { method: string; params: unknown }[],
  }
  const host: OrcaWorkerApi['host'] = {
    has: (method) => method === 'workspace.list' && state.hasWorkspaceList,
    call: async (method, params) => {
      state.calls.push({ method, params })
      if (state.fail) throw new Error('workspace.list failed')
      return { workspaces: state.workspaces, truncated: false }
    },
  }
  return { state, host }
}

function fakeGit() {
  const state = {
    output: '',
    fail: false,
    calls: [] as { args: readonly string[]; cwd: string | undefined }[],
  }
  const run: CommandRunner = (_command, args, options) => {
    state.calls.push({ args, cwd: options?.cwd })
    if (state.fail) return Promise.reject(new Error('not a git repo'))
    return Promise.resolve({ stdout: state.output, stderr: '' })
  }
  return { state, run }
}

let storeRoot = ''

beforeEach(async () => {
  storeRoot = await mkdtemp(join(tmpdir(), 'agent-state-'))
})

afterEach(async () => {
  await rm(storeRoot, { recursive: true, force: true })
})

interface ServiceOptions {
  readonly pages?: readonly (readonly Ticket[])[]
  readonly links?: () => TrackerChanges['linkedPullRequests']
  readonly blockers?: ReadonlyMap<string, number>
  readonly run: CommandRunner
  readonly host: OrcaWorkerApi['host']
  readonly timer?: TimerLike
  readonly timeoutMs?: number
  readonly canonicalize?: (path: string) => Promise<string>
}

function createService(tickets: readonly Ticket[], options: ServiceOptions) {
  const pages = options.pages ?? [tickets]
  const page = (index: number): TrackerSnapshot => {
    const next = pages[index + 1] === undefined ? {} : { nextCursor: String(index + 1) }
    return {
      repository: 'acme/repo',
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
          resolveBlockers: () =>
            Promise.resolve({ open: options.blockers ?? new Map(), blockedBy: new Map() }),
        }),
  }
  const resolved: ResolvedBackend = {
    kind: 'github',
    tracker,
    choice: { kind: 'github', source: 'remote' },
    address: { host: 'github.com', path: 'acme/repo' },
  }
  const snapshots = createSnapshotService({
    resolve: () => Promise.resolve(resolved),
    scope: (workspaceRoot) => Promise.resolve(workspaceRoot),
    now: () => NOW,
    labels: TRACKER_LABELS,
    log: () => {},
    store: createNodeSnapshotStore({ root: storeRoot }),
    worktrees: createLocalWorktreeReader({ run: options.run }),
    workspaces: createWorkspaceStatusReader(options.host, {
      ...(options.timer === undefined ? {} : { timer: options.timer }),
      ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
      ...(options.canonicalize === undefined ? {} : { canonicalize: options.canonicalize }),
    }),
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

describe('agent state on snapshot results', () => {
  it('calls workspace.list with includeStatus: true and maps all five Orca statuses', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = [
      worktreeBlock('/repo/w1', 'feat/1'),
      worktreeBlock('/repo/w2', 'bugfix/2-wait'),
      worktreeBlock('/repo/w3', 'pnm1133/issue-3'),
      worktreeBlock('/repo/w4', 'ticket-4'),
      worktreeBlock('/repo/w5', 'pnm1133/ticket-5'),
    ].join('')
    orca.state.workspaces = [
      { path: '/repo/w1', branch: 'feat/1', status: { state: 'working', lastActivityAt: 1_000 } },
      {
        path: '/repo/w2',
        branch: 'refs/heads/bugfix/2-wait',
        status: { state: 'permission', lastActivityAt: 2_000 },
      },
      { path: '/repo/w3', branch: 'pnm1133/issue-3', status: { state: 'done', lastActivityAt: 3_000 } },
      { path: '/repo/w4', branch: 'ticket-4', status: { state: 'active', lastActivityAt: 4_000 } },
      {
        path: '/repo/w5',
        branch: 'refs/heads/pnm1133/ticket-5',
        status: { state: 'inactive', lastActivityAt: null },
      },
    ]

    const tickets = [ticket(1), ticket(2), ticket(3), ticket(4), ticket(5)]
    const result = await createService(tickets, { run: git.run, host: orca.host }).get()

    expect(orca.state.calls).toEqual([{ method: 'workspace.list', params: { includeStatus: true } }])
    expect(git.state.calls).toHaveLength(1)
    expect(result).toMatchObject({
      agentState: {
        '#1': { state: 'working', lastActivityAt: 1_000 },
        '#2': { state: 'waiting', lastActivityAt: 2_000 },
        '#3': { state: 'stopped', lastActivityAt: 3_000 },
        '#4': { state: 'stopped', lastActivityAt: 4_000 },
        '#5': { state: 'stopped', lastActivityAt: null },
      },
    })
  })

  it('excludes worktrees of another repository and remote SSH workspaces', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = worktreeBlock('/repo/main', 'main')
    orca.state.workspaces = [
      {
        path: '/other-repo/wt-73',
        branch: 'feat/73',
        hostId: 'local',
        status: { state: 'permission', lastActivityAt: 5_000 },
      },
      {
        path: '/repo/main',
        branch: 'feat/73',
        hostId: 'ssh:remote-box',
        status: { state: 'working', lastActivityAt: 6_000 },
      },
    ]
    const tickets = [ticket(73, { linkedPullRequests: [pr(10, 'open', true)] })]

    const result = await createService(tickets, { run: git.run, host: orca.host }).get()

    expect(result).toMatchObject({
      workProgress: { '#73': 'in-progress' },
      agentState: {},
    })
  })

  it('gives no agent state and still loads when status is missing, unknown, or workspace.list fails', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = [
      worktreeBlock('/repo/w1', 'feat/1'),
      worktreeBlock('/repo/w2', 'feat/2'),
    ].join('')
    const tickets = [ticket(1), ticket(2)]

    // Missing status (older Orca) and unknown status value
    orca.state.workspaces = [
      { path: '/repo/w1', branch: 'feat/1' },
      { path: '/repo/w2', branch: 'feat/2', status: { state: 'mystery', lastActivityAt: 1_000 } },
    ]
    const first = await createService(tickets, { run: git.run, host: orca.host }).get()
    expect(first).toMatchObject({
      workProgress: { '#1': 'in-progress', '#2': 'in-progress' },
      agentState: {},
    })

    // workspace.list throws
    orca.state.fail = true
    const failed = await createService(tickets, { run: git.run, host: orca.host }).get()
    expect(failed).toMatchObject({
      workProgress: { '#1': 'in-progress', '#2': 'in-progress' },
      agentState: {},
      refreshError: null,
    })

    // Older host without workspace.list
    orca.state.fail = false
    orca.state.hasWorkspaceList = false
    const missing = await createService(tickets, { run: git.run, host: orca.host }).get()
    expect(missing).toMatchObject({
      workProgress: { '#1': 'in-progress', '#2': 'in-progress' },
      agentState: {},
      refreshError: null,
    })
  })

  it('updates agent state on a not-modified refresh when only the agent status changed', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = worktreeBlock('/repo/wt-73', 'feat/73')
    orca.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'working', lastActivityAt: 1_000 } },
    ]
    const running = createService([ticket(73)], { run: git.run, host: orca.host })

    const first = await running.get()
    if ('kind' in first) throw new Error('expected snapshot')
    expect(first.agentState).toEqual({ '#73': { state: 'working', lastActivityAt: 1_000 } })

    orca.state.workspaces = [
      {
        path: '/repo/wt-73',
        branch: 'feat/73',
        status: { state: 'permission', lastActivityAt: 2_000 },
      },
    ]
    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed).toMatchObject({
      kind: 'not-modified',
      agentState: { '#73': { state: 'waiting', lastActivityAt: 2_000 } },
    })
  })

  it('updates agent state on a delta refresh for tickets not in changed', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = worktreeBlock('/repo/wt-73', 'feat/73')
    orca.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'working', lastActivityAt: 1_000 } },
    ]
    let links: TrackerChanges['linkedPullRequests']
    const running = createService([ticket(73), ticket(74)], {
      run: git.run,
      host: orca.host,
      links: () => links,
    })

    const first = await running.get()
    if ('kind' in first) throw new Error('expected snapshot')

    // #74 changes, #73 does not change on the tracker, but #73's agent stopped.
    links = new Map([['#74', [pr(40, 'open', false)]]])
    orca.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'done', lastActivityAt: 3_000 } },
    ]
    const refreshed = await running.refresh(first.storeRevision)

    expect(refreshed.kind).toBe('delta')
    expect(refreshed).toMatchObject({
      workProgress: { '#73': 'in-progress', '#74': 'ready-to-close' },
      agentState: { '#73': { state: 'stopped', lastActivityAt: 3_000 } },
    })
  })

  it('attaches agent state on cached first screen, full refresh, load more and resolve blockers, and never stores it', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = [
      worktreeBlock('/repo/wt-1', 'feat/1'),
      worktreeBlock('/repo/wt-2', 'feat/2'),
    ].join('')
    orca.state.workspaces = [
      { path: '/repo/wt-1', branch: 'feat/1', status: { state: 'working', lastActivityAt: 1_000 } },
      { path: '/repo/wt-2', branch: 'feat/2', status: { state: 'permission', lastActivityAt: 2_000 } },
    ]

    const paged = createService([], {
      pages: [[ticket(1)], [ticket(2)]],
      run: git.run,
      host: orca.host,
      blockers: new Map(),
    })
    const first = await paged.get()
    expect(first).toMatchObject({ agentState: { '#1': { state: 'working', lastActivityAt: 1_000 } } })

    const more = await paged.more()
    expect(more).toMatchObject({
      agentState: {
        '#1': { state: 'working', lastActivityAt: 1_000 },
        '#2': { state: 'waiting', lastActivityAt: 2_000 },
      },
    })

    const settled = await paged.blockers()
    expect(settled).toMatchObject({
      agentState: {
        '#1': { state: 'working', lastActivityAt: 1_000 },
        '#2': { state: 'waiting', lastActivityAt: 2_000 },
      },
    })

    // Fresh service over the same store simulates a restart: cached first screen gets live agentState.
    const restarted = createService([], { run: git.run, host: orca.host })
    const cached = await restarted.get()
    expect(cached).toMatchObject({
      source: 'cache',
      agentState: {
        '#1': { state: 'working', lastActivityAt: 1_000 },
        '#2': { state: 'waiting', lastActivityAt: 2_000 },
      },
    })

    // Full refresh also carries agentState.
    if ('kind' in first) throw new Error('expected snapshot')
    const fullRefresh = await paged.refresh(first.storeRevision + 99)
    expect(fullRefresh.kind === 'snapshot' ? fullRefresh.snapshot.agentState : undefined).toEqual({
      '#1': { state: 'working', lastActivityAt: 1_000 },
    })

    // Never persisted to the local snapshot store.
    const files = await readdir(storeRoot, { recursive: true, withFileTypes: true })
    for (const file of files.filter((entry) => entry.isFile())) {
      expect(await readFile(join(file.parentPath, file.name), 'utf8')).not.toContain('agentState')
    }
  })

  it('never emits agent state for non-In-progress tickets even when a matching worktree exists', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    git.state.output = [
      worktreeBlock('/repo/wt-1', 'feat/1'),
      worktreeBlock('/repo/wt-2', 'feat/2'),
    ].join('')
    orca.state.workspaces = [
      { path: '/repo/wt-1', branch: 'feat/1', status: { state: 'permission', lastActivityAt: 1_000 } },
      { path: '/repo/wt-2', branch: 'feat/2', status: { state: 'working', lastActivityAt: 2_000 } },
    ]
    const tickets = [
      // Ready to close (non-draft open PR)
      ticket(1, { linkedPullRequests: [pr(10, 'open', false)] }),
      // Closed ticket
      ticket(2, { state: 'closed' }),
    ]

    const result = await createService(tickets, { run: git.run, host: orca.host }).get()

    expect(result).toMatchObject({
      workProgress: { '#1': 'ready-to-close' },
      agentState: {},
    })
  })
})

function fakeTimer() {
  const entries: { readonly callback: () => void; readonly delay: number; cancelled: boolean }[] = []
  const waiters: { readonly count: number; readonly resolve: () => void }[] = []
  const notify = (): void => {
    for (let index = waiters.length - 1; index >= 0; index -= 1) {
      const waiter = waiters[index]
      if (waiter !== undefined && entries.length >= waiter.count) {
        waiters.splice(index, 1)
        waiter.resolve()
      }
    }
  }
  const timer: TimerLike = {
    timeout(callback, delay) {
      const entry = { callback, delay, cancelled: false }
      entries.push(entry)
      notify()
      return () => {
        entry.cancelled = true
      }
    },
  }
  const waitForEntry = (count: number): Promise<void> =>
    entries.length >= count
      ? Promise.resolve()
      : new Promise((resolve) => {
          waiters.push({ count, resolve })
        })
  const fireAll = (): void => {
    for (const entry of entries) {
      if (!entry.cancelled) entry.callback()
    }
  }
  return { timer, entries, waitForEntry, fireAll }
}

describe('agent state lookup timeout', () => {
  it('still loads a cached first screen and a refresh when workspace.list never settles', async () => {
    const git = fakeGit()
    git.state.output = worktreeBlock('/repo/wt-73', 'feat/73')

    // Populate the on-disk snapshot store first.
    const primingHost = fakeHost()
    primingHost.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'working', lastActivityAt: 1_000 } },
    ]
    const initial = await createService([ticket(73)], { run: git.run, host: primingHost.host }).get()
    if ('kind' in initial) throw new Error('expected snapshot')
    expect(initial.agentState).toEqual({ '#73': { state: 'working', lastActivityAt: 1_000 } })

    // A fresh service over the same store serves the cached first screen, then a refresh,
    // while workspace.list hangs forever.
    const clock = fakeTimer()
    const hangingHost: OrcaWorkerApi['host'] = {
      has: (method) => method === 'workspace.list',
      call: () => new Promise(() => undefined),
    }
    const restarted = createService([ticket(73)], {
      run: git.run,
      host: hangingHost,
      timer: clock.timer,
    })

    const cachedPromise = restarted.get()
    await clock.waitForEntry(1)
    expect(clock.entries).toHaveLength(1)
    expect(clock.entries[0]?.delay).toBe(WORKSPACE_STATUS_TIMEOUT_MS)
    clock.fireAll()

    const cached = await cachedPromise
    expect(cached).toMatchObject({
      source: 'cache',
      workProgress: { '#73': 'in-progress' },
      agentState: {},
      refreshError: null,
    })

    const refreshPromise = restarted.refresh(initial.storeRevision)
    await clock.waitForEntry(2)
    expect(clock.entries).toHaveLength(2)
    clock.fireAll()

    const refreshed = await refreshPromise
    expect(refreshed).toMatchObject({
      kind: 'not-modified',
      workProgress: { '#73': 'in-progress' },
      agentState: {},
    })
  })

  it('clears the timer when workspace.list finishes before the timeout', async () => {
    const git = fakeGit()
    const orca = fakeHost()
    const clock = fakeTimer()
    git.state.output = worktreeBlock('/repo/wt-73', 'feat/73')
    orca.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'working', lastActivityAt: 1_000 } },
    ]

    const result = await createService([ticket(73)], {
      run: git.run,
      host: orca.host,
      timer: clock.timer,
    }).get()

    expect(result).toMatchObject({ agentState: { '#73': { state: 'working', lastActivityAt: 1_000 } } })
    expect(clock.entries).toHaveLength(1)
    expect(clock.entries[0]?.cancelled).toBe(true)
  })

  it('ignores a late resolution or late rejection after timeout without unhandled rejections', async () => {
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)

    try {
      // Case 1: late resolution
      let resolveLate!: (value: unknown) => void
      const signals: (AbortSignal | undefined)[] = []
      const clock1 = fakeTimer()
      const reader1 = createWorkspaceStatusReader(
        {
          has: () => true,
          call: (_method, _params, options) => {
            signals.push(options?.signal)
            return new Promise((resolve) => {
              resolveLate = resolve
            })
          },
        },
        { timer: clock1.timer },
      )

      const pending1 = reader1(new Set(['/repo/wt-73']))
      clock1.fireAll()
      expect(await pending1).toEqual({ workspaces: [], repoPaths: new Set() })
      expect(signals[0]?.aborted).toBe(true)
      resolveLate({
        workspaces: [
          { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'permission', lastActivityAt: 1_000 } },
        ],
      })

      // Case 2: late rejection
      let rejectLate!: (reason: unknown) => void
      const clock2 = fakeTimer()
      const reader2 = createWorkspaceStatusReader(
        {
          has: () => true,
          call: () =>
            new Promise((_resolve, reject) => {
              rejectLate = reject
            }),
        },
        { timer: clock2.timer },
      )

      const pending2 = reader2(new Set(['/repo/wt-73']))
      clock2.fireAll()
      expect(await pending2).toEqual({ workspaces: [], repoPaths: new Set() })
      rejectLate(new Error('late host failure'))

      // Flush the event loop turn so Node would report any unhandled rejection.
      await new Promise<void>((resolve) => setImmediate(resolve))
      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('also bounds hanging path resolution with the same timeout', async () => {
    const orca = fakeHost()
    const clock = fakeTimer()
    orca.state.workspaces = [
      { path: '/repo/wt-73', branch: 'feat/73', status: { state: 'working', lastActivityAt: 1_000 } },
    ]
    let markCanonicalizeStarted!: () => void
    const canonicalizeStarted = new Promise<void>((resolve) => {
      markCanonicalizeStarted = resolve
    })
    const reader = createWorkspaceStatusReader(orca.host, {
      timer: clock.timer,
      canonicalize: () => {
        markCanonicalizeStarted()
        return new Promise(() => undefined)
      },
    })

    const pending = reader(new Set(['/repo/wt-73']))
    await Promise.all([clock.waitForEntry(1), canonicalizeStarted])
    clock.fireAll()

    expect(await pending).toEqual({ workspaces: [], repoPaths: new Set() })
  })

  it('returns raw git worktree roots without running realpath so path resolution cannot change or lose Work progress', async () => {
    const targetDir = join(storeRoot, 'real-wt')
    const linkDir = join(storeRoot, 'link-wt')
    await mkdir(targetDir)
    await symlink(targetDir, linkDir)

    const git = fakeGit()
    git.state.output = worktreeBlock(linkDir, 'feat/73')
    const read = createLocalWorktreeReader({ run: git.run })

    const result = await read(ROOT)

    expect(result.branches).toEqual(new Set(['feat/73']))
    expect(result.paths).toEqual(new Set([linkDir]))
  })

  it('bounds a hanging Git worktree root path resolution under the single agent state timeout and keeps Work progress on cached first screen and refresh', async () => {
    const git = fakeGit()
    git.state.output = worktreeBlock('/stalled-mount/wt-73', 'feat/73')

    // Prime the on-disk snapshot store first.
    const primingHost = fakeHost()
    primingHost.state.workspaces = [
      {
        path: '/stalled-mount/wt-73',
        branch: 'feat/73',
        status: { state: 'working', lastActivityAt: 1_000 },
      },
    ]
    const initial = await createService([ticket(73)], {
      run: git.run,
      host: primingHost.host,
    }).get()
    if ('kind' in initial) throw new Error('expected snapshot')

    // On a restarted service, Orca returns quickly for a healthy path, while resolving
    // the Git worktree root `/stalled-mount/wt-73` hangs forever.
    const orca = fakeHost()
    orca.state.workspaces = [
      { path: '/healthy/wt-99', branch: 'feat/99', status: { state: 'working', lastActivityAt: 2_000 } },
    ]
    const clock = fakeTimer()
    let stalledCalls = 0
    let notifyStalled: (() => void) | undefined
    const waitForStalledCall = (count: number): Promise<void> =>
      stalledCalls >= count
        ? Promise.resolve()
        : new Promise((resolve) => {
            notifyStalled = resolve
          })
    const lateRejects: ((reason: unknown) => void)[] = []
    const canonicalize = (path: string): Promise<string> => {
      if (path === '/stalled-mount/wt-73') {
        stalledCalls += 1
        notifyStalled?.()
        return new Promise((_resolve, reject) => {
          lateRejects.push(reject)
        })
      }
      return Promise.resolve(path)
    }

    const restarted = createService([ticket(73)], {
      run: git.run,
      host: orca.host,
      timer: clock.timer,
      canonicalize,
    })

    // Cached first screen
    const cachedPromise = restarted.get()
    await Promise.all([clock.waitForEntry(1), waitForStalledCall(1)])
    expect(clock.entries).toHaveLength(1)
    expect(clock.entries[0]?.delay).toBe(WORKSPACE_STATUS_TIMEOUT_MS)
    expect(clock.entries[0]?.cancelled).toBe(false)
    clock.fireAll()

    const cached = await cachedPromise
    expect(cached).toMatchObject({
      source: 'cache',
      workProgress: { '#73': 'in-progress' },
      agentState: {},
      refreshError: null,
    })

    // Refresh
    const refreshPromise = restarted.refresh(initial.storeRevision)
    await Promise.all([clock.waitForEntry(2), waitForStalledCall(2)])
    expect(clock.entries).toHaveLength(2)
    expect(clock.entries[1]?.cancelled).toBe(false)
    clock.fireAll()

    const refreshed = await refreshPromise
    expect(refreshed).toMatchObject({
      kind: 'not-modified',
      workProgress: { '#73': 'in-progress' },
      agentState: {},
    })

    // Late rejection from the stalled mount must not become an unhandled rejection.
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)
    try {
      for (const reject of lateRejects) reject(new Error('mount died'))
      await new Promise<void>((resolve) => setImmediate(resolve))
      expect(unhandled).toEqual([])
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('matches a symlinked Git worktree root with its real Orca workspace path inside the agent state lookup', async () => {
    const targetDir = join(storeRoot, 'real-wt-73')
    const linkDir = join(storeRoot, 'link-wt-73')
    await mkdir(targetDir)
    await symlink(targetDir, linkDir)

    const git = fakeGit()
    git.state.output = worktreeBlock(linkDir, 'feat/73')
    const orca = fakeHost()
    orca.state.workspaces = [
      {
        path: await realpath(targetDir),
        branch: 'feat/73',
        status: { state: 'permission', lastActivityAt: 9_000 },
      },
    ]

    const result = await createService([ticket(73)], { run: git.run, host: orca.host }).get()

    expect(result).toMatchObject({
      workProgress: { '#73': 'in-progress' },
      agentState: { '#73': { state: 'waiting', lastActivityAt: 9_000 } },
    })
  })
})
