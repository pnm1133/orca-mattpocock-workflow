// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  typeInto,
  click,
  find,
  loadingIcons,
  mustFind,
  render,
  setupDom,
  teardownDom,
  settleWith,
} from './dom-test-support.ts'
import { TaskPanel } from './task-panel.tsx'
import { clearDetailCache } from './detail-cache.ts'
import { deferred, fail, makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'
import { MESSAGES } from '../protocol/i18n.ts'
import type { TicketRelationships } from '../protocol/tracker.ts'

beforeEach(() => {
  setupDom()
  clearDetailCache()
})
afterEach(teardownDom)
const LOADING = MESSAGES['zh-CN']['relationships.loading']
const FAILED = MESSAGES['zh-CN']['relationships.failed']
type Reply = Awaited<ReturnType<PanelClient['getRelationships']>>
const start = makeTicket({ ref: '#1', number: 1 })
const snapshot = makeSnapshot({ tickets: [start] })
const graph: TicketRelationships = {
  startRef: '#1',
  nodes: [start, makeTicket({ ref: '#9', title: 'Outside' })],
  edges: [{ kind: 'blocks', from: '#9', to: '#1' }],
  unresolvedRefs: [],
  coverage: { status: 'partial', reasons: ['denied'] },
}
function panel(client: PanelClient, workspaceRoot = '/ws', refreshToken = 0) {
  return (
    <TaskPanel
      client={client}
      workspaceRoot={workspaceRoot}
      refreshToken={refreshToken}
      copy={{ canCopy: true, copy: async () => ({ outcome: 'copied', reason: null }) }}
    />
  )
}
async function enter(overrides: Partial<PanelClient> = {}) {
  const client = {
    get: async () => ok(snapshot),
    getDetail: async (_root: string, ref: string, number: number | null) =>
      ok(makeDetail({ ref, number })),
    getRelationships: vi.fn(async () => ok(graph)),
    ...overrides,
  } as PanelClient
  await render(panel(client))
  await click(mustFind('ticket-row'))
  await click(mustFind('relationships'))
  return client
}
it('opens off-list detail and retraces focus and scroll through partial results', async () => {
  const client = await enter()
  expect(document.activeElement).toBe(mustFind('relationship-heading'))
  expect(mustFind('coverage').textContent).toContain('分支')
  const node = mustFind('node-#9')
  node.focus()
  mustFind('diagram').scrollTop = 35
  await click(node)
  expect(mustFind('detail-ref').textContent).toBe('#9')
  await click(mustFind('detail-back'))
  expect(document.activeElement).toBe(mustFind('node-#9'))
  expect(mustFind('diagram').scrollTop).toBe(35)
  await settleWith(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })
  expect(document.activeElement).toBe(mustFind('relationships'))
  await click(mustFind('detail-back'))
  expect(mustFind('ticket-row')).toBeTruthy()
  expect(client.getRelationships).toHaveBeenCalledTimes(1)
})

it('ignores late replies and resets history on workspace change', async () => {
  const late = deferred<Awaited<ReturnType<PanelClient['getRelationships']>>>()
  const read = vi
    .fn<PanelClient['getRelationships']>()
    .mockReturnValueOnce(late.promise)
    .mockResolvedValue(
      ok({ ...graph, nodes: [start], edges: [], coverage: { status: 'complete', reasons: [] } }),
    )
  const client = await enter({ get: async () => ok({ ...snapshot }), getRelationships: read })
  expect(mustFind('coverage').textContent).toContain('正在加载')
  await render(panel(client, '/ws', 1))
  expect(read).toHaveBeenCalledTimes(2)
  await settleWith(() => late.resolve(ok(graph)))
  expect(mustFind('coverage').textContent).toContain('没有关联')
  await render(panel(client, '/new', 1))
  expect(document.querySelector('[data-testid="diagram"]')).toBeNull()
  await render(panel(client))
  expect(document.querySelector('[data-testid="diagram"]')).toBeNull()
})

it('keeps a focused ticket through refresh and falls back to the heading if removed', async () => {
  const read = vi.fn<PanelClient['getRelationships']>().mockResolvedValue(ok(graph))
  const client = await enter({ get: async () => ok({ ...snapshot }), getRelationships: read })
  mustFind('node-#9').focus()
  const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
  event.preventDefault()
  await settleWith(() => {
    window.dispatchEvent(event)
  })
  const reveal = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
  await render(panel(client, '/ws', 1))
  expect(document.activeElement).toBe(mustFind('node-#9'))
  expect(reveal.mock.instances).toContain(mustFind('node-#9'))
  reveal.mockRestore()
  read.mockResolvedValue(ok({ ...graph, nodes: [start], edges: [] }))
  await render(panel(client, '/ws', 2))
  expect(document.activeElement).toBe(mustFind('relationship-heading'))
})

it.each(['ticket-not-found', 'fetch-failed'] as const)('explains %s', async (code) => {
  await enter({ getRelationships: async () => ({ ok: false, error: { code, message: 'error' } }) })
  expect(mustFind('coverage').textContent).toContain(
    code === 'ticket-not-found' ? '起始' : '无法加载',
  )
})

it.each(['#1', '#2', '#3', '#4'])(
  'shows the full loaded branch from %s without an RPC',
  async (ref) => {
    const tickets = ['#1', '#2', '#3', '#4'].map((id, i) =>
      makeTicket({
        ref: id,
        number: i + 1,
        ...(i ? { parent: '#1' } : {}),
        blockedBy: i > 1 ? ['#' + i] : [],
      }),
    )
    tickets.sort((a, b) => Number(b.ref === ref) - Number(a.ref === ref))
    const getRelationships = vi.fn()
    const local = makeSnapshot({ backend: 'gitlab', tickets })
    const client = {
      get: async () => ok(local),
      getRelationships,
      getDetail: async () => ok(makeDetail({ ref })),
    } as unknown as PanelClient
    await render(panel(client))
    await click(
      document.querySelector<HTMLElement>('[data-testid="ticket-row"][data-ref="' + ref + '"]')!,
    )
    await click(mustFind('relationships'))
    const nodes = mustFind('diagram').querySelectorAll('button[data-ref]')
    expect(nodes).toHaveLength(4)
    expect(Array.from(nodes, (n) => n.getAttribute('data-ref'))).toEqual(['#1', '#2', '#3', '#4'])
    expect(getRelationships).not.toHaveBeenCalled()
    expect(mustFind('diagram').querySelectorAll('path[marker-end]')).toHaveLength(5)
  },
)

it('keeps external refs inert and counts separate when blocker identities are missing', async () => {
  const local = makeSnapshot({
    backend: 'gitlab',
    tickets: [{ ...start, openBlockers: 3, parent: 'other/repo#2' }],
  })
  const client = await enter({ get: async () => ok(local) })
  expect(mustFind('node-other/repo#2').tagName).toBe('DIV')
  expect(mustFind('node-#1').textContent).toContain('未关闭的阻塞工单 · 3')
  expect(mustFind('coverage').textContent).toContain('身份未知')
  expect(client.getRelationships).not.toHaveBeenCalled()
})

it('preserves the session search and invoking list row', async () => {
  const client = {
    get: async () => ok(snapshot),
    getDetail: async () => ok(makeDetail({ ref: '#1' })),
    getRelationships: async () => ok(graph),
  } as unknown as PanelClient
  await render(panel(client))
  await click(mustFind('ticket-search-trigger'))
  await typeInto(mustFind('ticket-search') as HTMLInputElement, 'Ticket')
  mustFind('ticket-list').scrollTop = 73
  await click(mustFind('ticket-row'))
  await click(mustFind('relationships'))
  await click(mustFind('diagram').querySelector('button')!)
  await click(mustFind('detail-back'))
  expect((mustFind('ticket-search') as HTMLInputElement).value).toBe('Ticket')
  expect(document.activeElement).toBe(mustFind('ticket-row'))
  expect(mustFind('ticket-list').scrollTop).toBe(73)
})

it.each([3, 6, 20, 44])('spreads %i skipping edges over an 80px gutter', async (count) => {
  const children = Array.from({ length: count }, (_, i) => makeTicket({ ref: '#' + (i + 2) }))
  const bounds = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const card = this.closest<HTMLElement>('[data-ref]')
      const index = card ? Number(card.dataset.ref!.slice(1)) : 0
      const top = card ? (index - 1) * 100 : 0
      if (this.dataset.edges) return new DOMRect(80, top + (this.dataset.side === 'from' ? 60 : 20), 200, 0)
      return new DOMRect(card ? 80 : 0, top, 200, 80)
    })
  try {
    await enter({
      getRelationships: async () =>
        ok({
          ...graph,
          nodes: [start, ...children],
          // The last child is blocked by the first, so every edge skips cards except two.
          edges: children.map(({ ref }) => ({ kind: 'parent' as const, from: '#1', to: ref })),
        }),
    })
    const paths = Array.from(mustFind('diagram').querySelectorAll('path[marker-end]'))
    expect(paths).toHaveLength(count)
    const [near, ...far] = paths
    expect(near?.getAttribute('d')).toMatch(/^M \d+ 80 V 100$/)
    const lanes = far.map((path) => {
      const d = path.getAttribute('d')!
      expect(d).toMatch(/^M 80 60 H \d+(\.\d+)? V \d+ H 79$/)
      expect(path.getAttribute('stroke-width')).toBe('1.5')
      return Number(d.split(' ')[4])
    })
    expect(new Set(lanes).size).toBe(lanes.length)
    const sorted = [...lanes].sort((a, b) => b - a)
    expect(sorted[0]).toBeLessThanOrEqual(64)
    expect(sorted.at(-1)).toBeGreaterThanOrEqual(2)
    const pitch = lanes.length > 1 ? sorted[0]! - sorted[1]! : 8
    if (lanes.length <= 6) expect(pitch).toBeGreaterThanOrEqual(8)
    else expect(pitch).toBeGreaterThan(0)
  } finally {
    bounds.mockRestore()
  }
})

it('lists incoming before outgoing links, merges labels and keeps focus on the heading', async () => {
  const reveal = vi.spyOn(HTMLElement.prototype, 'scrollIntoView')
  const mid = makeTicket({ ref: '#1', number: 1 })
  await enter({
    getRelationships: async () =>
      ok({
        ...graph,
        nodes: [mid, ...['#2', '#3', '#8', '#9'].map((ref) => makeTicket({ ref }))],
        edges: [
          { kind: 'blocks', from: '#1', to: '#3' },
          { kind: 'blocks', from: '#1', to: '#2' },
          { kind: 'blocks', from: '#8', to: '#1' },
          { kind: 'parent', from: '#9', to: '#1' },
        ],
      }),
  })
  const lines = Array.from(mustFind('node-#1').querySelectorAll('[data-edges]'), (n) =>
    n.textContent?.replace(/\s+/g, ' ').trim(),
  )
  expect(lines).toHaveLength(3)
  expect(lines[0]).toContain('#9')
  expect(lines[1]).toContain('#8')
  expect(lines[2]).toMatch(/#2, #3$/)
  expect(
    Array.from(mustFind('diagram').querySelectorAll('button[data-ref]'), (n) => n.getAttribute('data-ref')),
  ).toEqual(['#8', '#9', '#1', '#2', '#3'])
  expect(reveal.mock.instances).toContain(mustFind('node-#1'))
  expect(document.activeElement).toBe(mustFind('relationship-heading'))
  reveal.mockRestore()
})

/** Loading: the icon and the loading text, and no diagram. */
function expectLoading() {
  expect(mustFind('coverage').textContent).toBe(LOADING)
  expect(loadingIcons()).toHaveLength(1)
  expect(find('node-#1')).toBeNull()
}

it.each([
  { end: 'content', reply: ok(graph), node: true, message: '分支' },
  { end: 'failure', reply: fail<TicketRelationships>({ code: 'fetch-failed', message: 'x' }), node: false, message: FAILED },
])('shows the icon until $end and keeps one mounted live region', async ({ reply, node, message }) => {
  const first = deferred<Reply>()
  const read = vi.fn<PanelClient['getRelationships']>(() => first.promise)
  await enter({ getRelationships: read })
  expect(read).toHaveBeenCalledTimes(1)
  expectLoading()
  const region = mustFind('coverage')
  expect(region.getAttribute('role')).toBe('status')
  expect(region.getAttribute('aria-live')).toBe('polite')
  expect(document.activeElement).toBe(mustFind('relationship-heading'))

  await settleWith(() => first.resolve(reply))
  expect(loadingIcons()).toHaveLength(0)
  expect(find('node-#1') !== null).toBe(node)
  expect(mustFind('coverage')).toBe(region)
  expect(region.textContent).toContain(message)
  expect(document.activeElement).toBe(mustFind('relationship-heading'))
})

/** A `get` that hands out a new snapshot object each time, as a real refresh does. */
const freshGet: PanelClient['get'] = async () => ok({ ...snapshot })
const newer: TicketRelationships = {
  ...graph,
  nodes: [start, makeTicket({ ref: '#5', title: 'Newer' })],
  edges: [{ kind: 'blocks', from: '#5', to: '#1' }],
}

it('keeps the diagram without an icon while a refresh re-reads, then replaces it', async () => {
  const second = deferred<Reply>()
  const read = vi
    .fn<PanelClient['getRelationships']>()
    .mockResolvedValueOnce(ok(graph))
    .mockReturnValueOnce(second.promise)
  const client = await enter({ get: freshGet, getRelationships: read })
  const card = mustFind('node-#9')
  const region = mustFind('coverage')
  const coverage = region.textContent
  card.focus()

  await render(panel(client, '/ws', 1))
  expect(read).toHaveBeenCalledTimes(2)
  expect(mustFind('node-#9')).toBe(card)
  expect(document.activeElement).toBe(card)
  expect(loadingIcons()).toHaveLength(0)
  expect(mustFind('coverage')).toBe(region)
  expect(region.textContent).toBe(coverage)

  await settleWith(() => second.resolve(ok(newer)))
  expect(mustFind('node-#5')).toBeTruthy()
  expect(find('node-#9')).toBeNull()
  expect(mustFind('coverage')).toBe(region)
  expect(read).toHaveBeenCalledTimes(2)
})

it('reads again after a card was opened during a refresh, with the old diagram on screen', async () => {
  const dropped = deferred<Reply>()
  const third = deferred<Reply>()
  const read = vi
    .fn<PanelClient['getRelationships']>()
    .mockResolvedValueOnce(ok(graph))
    .mockReturnValueOnce(dropped.promise)
    .mockReturnValueOnce(third.promise)
  const client = await enter({ get: freshGet, getRelationships: read })
  await render(panel(client, '/ws', 1))
  expect(read).toHaveBeenCalledTimes(2)

  await click(mustFind('node-#9'))
  expect(mustFind('detail-ref').textContent).toBe('#9')
  await click(mustFind('detail-back'))
  expect(read).toHaveBeenCalledTimes(3)
  expect(mustFind('node-#9')).toBeTruthy()
  expect(loadingIcons()).toHaveLength(0)

  await settleWith(() => third.resolve(ok(newer)))
  expect(mustFind('node-#5')).toBeTruthy()
  expect(find('node-#9')).toBeNull()
  expect(read).toHaveBeenCalledTimes(3)
})

it.each([false, true])(
  'shows a failed re-read, then the icon on the next refresh (reached by going back: %s)',
  async (viaCard) => {
    const third = deferred<Reply>()
    const read = vi
      .fn<PanelClient['getRelationships']>()
      .mockResolvedValueOnce(ok(graph))
      .mockResolvedValueOnce(fail({ code: 'fetch-failed', message: 'x' }))
      .mockReturnValueOnce(third.promise)
    const client = await enter({ get: freshGet, getRelationships: read })
    if (viaCard) {
      await click(mustFind('node-#9'))
      await click(mustFind('detail-back'))
      expect(read).toHaveBeenCalledTimes(1)
    }
    await render(panel(client, '/ws', 1))
    expect(read).toHaveBeenCalledTimes(2)
    expect(mustFind('coverage').textContent).toBe(FAILED)
    expect(find('node-#1')).toBeNull()

    await render(panel(client, '/ws', 2))
    expect(read).toHaveBeenCalledTimes(3)
    expectLoading()

    await settleWith(() => third.resolve(ok(graph)))
    expect(mustFind('node-#9')).toBeTruthy()
    expect(loadingIcons()).toHaveLength(0)
  },
)

/** Opens a card and comes back, so the way back holds the first diagram, then lets one refresh finish. */
async function refreshAfterCard(second: Reply, third: Promise<Reply>) {
  const read = vi
    .fn<PanelClient['getRelationships']>()
    .mockResolvedValueOnce(ok(graph))
    .mockResolvedValueOnce(second)
    .mockReturnValueOnce(third)
  const client = await enter({ get: freshGet, getRelationships: read })
  await click(mustFind('node-#9'))
  await click(mustFind('detail-back'))
  await render(panel(client, '/ws', 1))
  expect(read).toHaveBeenCalledTimes(2)
  return read
}

async function visitHelp() {
  await click(mustFind('tips'))
  expect(find('diagram')).toBeNull()
  await click(mustFind('help-back'))
}

it('shows the refreshed diagram, not the one before it, after a visit to Help', async () => {
  const third = deferred<Reply>()
  const read = await refreshAfterCard(ok(newer), third.promise)
  expect(mustFind('node-#5')).toBeTruthy()

  await visitHelp()
  expect(mustFind('node-#5')).toBeTruthy()
  expect(find('node-#9')).toBeNull()
  expect(loadingIcons()).toHaveLength(0)
  expect(read).toHaveBeenCalledTimes(3)

  await settleWith(() => third.resolve(ok(graph)))
  expect(mustFind('node-#9')).toBeTruthy()
  expect(read).toHaveBeenCalledTimes(3)
})

it('does not bring the old diagram back after a failed refresh and a visit to Help', async () => {
  const third = deferred<Reply>()
  const read = await refreshAfterCard(fail({ code: 'fetch-failed', message: 'x' }), third.promise)
  expect(mustFind('coverage').textContent).toBe(FAILED)

  await visitHelp()
  expect(read).toHaveBeenCalledTimes(3)
  expectLoading()

  await settleWith(() => third.resolve(ok(newer)))
  expect(mustFind('node-#5')).toBeTruthy()
  expect(loadingIcons()).toHaveLength(0)
  expect(read).toHaveBeenCalledTimes(3)
})

it('reads again after a card was opened before the re-read that follows Help replied', async () => {
  const dropped = deferred<Reply>()
  const fourth = deferred<Reply>()
  const read = await refreshAfterCard(ok(newer), dropped.promise)
  read.mockReturnValueOnce(fourth.promise)
  await visitHelp()
  expect(read).toHaveBeenCalledTimes(3)

  await click(mustFind('node-#5'))
  expect(mustFind('detail-ref').textContent).toBe('#5')
  await click(mustFind('detail-back'))
  expect(read).toHaveBeenCalledTimes(4)
  expect(mustFind('node-#5')).toBeTruthy()
  expect(loadingIcons()).toHaveLength(0)

  await settleWith(() => fourth.resolve(ok(graph)))
  expect(mustFind('node-#9')).toBeTruthy()
  expect(find('node-#5')).toBeNull()

  // That reply is current, so opening a card and coming back does not read once more.
  await click(mustFind('node-#9'))
  await click(mustFind('detail-back'))
  expect(mustFind('node-#9')).toBeTruthy()
  expect(read).toHaveBeenCalledTimes(4)
})

it('never shows a kept diagram for another workspace', async () => {
  const other = deferred<Reply>()
  const read = vi.fn<PanelClient['getRelationships']>((root) =>
    root === '/new' ? other.promise : Promise.resolve(ok(graph)),
  )
  const client = await enter({ getRelationships: read })
  expect(mustFind('node-#9')).toBeTruthy()

  await render(panel(client, '/new'))
  expect(find('diagram')).toBeNull()
  await click(mustFind('ticket-row'))
  await click(mustFind('relationships'))
  expect(read).toHaveBeenLastCalledWith('/new', '#1')
  expectLoading()
  expect(find('node-#9')).toBeNull()
})

it('never shows a kept diagram for another starting ticket', async () => {
  const other = deferred<Reply>()
  const read = vi.fn<PanelClient['getRelationships']>((_root, ref) =>
    ref === '#9' ? other.promise : Promise.resolve(ok(graph)),
  )
  await enter({ getRelationships: read })
  await click(mustFind('node-#9'))
  await click(mustFind('relationships'))
  expect(read).toHaveBeenLastCalledWith('/ws', '#9')
  expectLoading()

  // Back through #9's detail, the first diagram is still the one of #1.
  await click(mustFind('diagram-back'))
  await click(mustFind('detail-back'))
  expect(mustFind('node-#1')).toBeTruthy()
  expect(loadingIcons()).toHaveLength(0)
})
