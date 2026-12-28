// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  typeInto,
  click,
  mustFind,
  render,
  setupDom,
  teardownDom,
  settleWith,
} from './dom-test-support.ts'
import { TaskPanel } from './task-panel.tsx'
import { clearDetailCache } from './detail-cache.ts'
import { deferred, makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'
import type { TicketRelationships } from '../protocol/tracker.ts'

beforeEach(() => {
  setupDom()
  clearDetailCache()
})
afterEach(teardownDom)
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
    expect(nodes[0]?.getAttribute('data-ref')).toBe(ref)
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

it.each([20, 25, 44])('connects %i parallel branches in an 80px gutter', async (count) => {
  const children = Array.from({ length: count }, (_, i) => makeTicket({ ref: '#' + (i + 2) }))
  const bounds = vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const port = this.dataset.port
      const y = port ? Number(port.replace(/\D/g, '')) * 24 + (port.startsWith('to') ? 1200 : 0) : 0
      return new DOMRect(this.dataset.ref ? 80 : 0, y, 200, 20)
    })
  try {
    await enter({
      getRelationships: async () =>
        ok({
          ...graph,
          nodes: [start, ...children],
          edges: children.map(({ ref }) => ({ kind: 'parent' as const, from: '#1', to: ref })),
        }),
    })
    const paths = mustFind('diagram').querySelectorAll('path[marker-end]')
    expect(paths).toHaveLength(count)
    const lanes = Array.from(paths, (path, i) => {
      const d = path.getAttribute('d')!
      const lane = Number(d.split(' ')[4])
      expect(d).toBe(`M 80 ${10 + i * 24} H ${lane} V ${1210 + i * 24} H 79`)
      const width = Number(path.getAttribute('stroke-width'))
      expect(width).toBeGreaterThanOrEqual(0.7)
      expect(lane - width / 2).toBeGreaterThan(0)
      expect(lane).toBeLessThanOrEqual(64)
      return { lane, width }
    }).sort((a, b) => a.lane - b.lane)
    for (let i = 1; i < lanes.length; i++) {
      const gap = lanes[i]!.lane - lanes[i - 1]!.lane
      if (count === 20) expect(gap).toBeGreaterThanOrEqual(3)
      expect(gap - (lanes[i]!.width + lanes[i - 1]!.width) / 2).toBeGreaterThan(0.7)
    }
  } finally {
    bounds.mockRestore()
  }
})
