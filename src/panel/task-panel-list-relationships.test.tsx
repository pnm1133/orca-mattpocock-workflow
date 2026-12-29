// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  click,
  keyDown,
  mustFind,
  render,
  setupDom,
  teardownDom,
  settleWith,
} from './dom-test-support.ts'
import { TaskPanel } from './task-panel.tsx'
import { clearDetailCache } from './detail-cache.ts'
import { makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'
import type { TicketRelationships } from '../protocol/tracker.ts'

beforeEach(() => {
  setupDom()
  clearDetailCache()
})
afterEach(teardownDom)

const first = makeTicket({ ref: '#1', number: 1, title: 'First' })
const closed = makeTicket({ ref: '#2', number: 2, title: 'Second', state: 'closed', status: 'closed' })
const snapshot = makeSnapshot({ tickets: [first, closed] })
const graph: TicketRelationships = {
  startRef: '#1',
  nodes: [first, makeTicket({ ref: '#9', title: 'Outside' })],
  edges: [{ kind: 'blocks', from: '#9', to: '#1' }],
  unresolvedRefs: [],
  coverage: { status: 'complete', reasons: [] },
}

async function enter() {
  const client = {
    get: async () => ok(snapshot),
    getDetail: async (_root: string, ref: string, number: number | null) =>
      ok(makeDetail({ ref, number })),
    getRelationships: vi.fn(async () => ok(graph)),
  } as unknown as PanelClient
  await render(
    <TaskPanel
      client={client}
      workspaceRoot="/ws"
      copy={{ canCopy: true, copy: async () => ({ outcome: 'copied', reason: null }) }}
    />,
  )
  await click(mustFind('filter-all'))
  return client
}
function button(ref: string): HTMLButtonElement {
  const found = document.querySelector<HTMLButtonElement>(
    `[data-testid="ticket-relationships"][data-ref="${ref}"]`,
  )
  if (!found) throw new Error('no relationships button for ' + ref)
  return found
}

it('shows a named button with a tooltip on open and closed rows', async () => {
  await enter()
  for (const ref of ['#1', '#2']) {
    expect(button(ref).getAttribute('aria-label')).toContain(ref)
    expect(button(ref).title).toContain(ref)
  }
})

it('opens the diagram from the list without opening detail', async () => {
  const client = await enter()
  await click(button('#1'))
  expect(mustFind('relationship-heading')).toBeTruthy()
  expect(document.querySelector('[data-testid="detail-ref"]')).toBeNull()
  expect(client.getRelationships).toHaveBeenCalledWith('/ws', '#1')
  expect(mustFind('diagram-back').textContent).toBe('返回列表')
})

it('does not open ticket detail when the button is pressed', async () => {
  await enter()
  await click(button('#1'))
  expect(document.querySelector('[data-testid="detail-ref"]')).toBeNull()
})

it('Back returns to the list with scroll and focus on the button', async () => {
  await enter()
  mustFind('ticket-list').scrollTop = 41
  await click(button('#2'))
  await click(mustFind('diagram-back'))
  expect(document.activeElement).toBe(button('#2'))
  expect(mustFind('ticket-list').scrollTop).toBe(41)
})

it('Escape returns to the list with focus on the button', async () => {
  await enter()
  await click(button('#1'))
  await keyDown(window, 'Escape')
  expect(document.activeElement).toBe(button('#1'))
})

it.each([
  ['Enter', 'keydown'],
  ['Space', 'keyup'],
] as const)('opens from the keyboard with %s without opening detail', async (name, phase) => {
  await enter()
  const control = button('#1')
  // A native button turns Enter and Space into a click, so nothing may cancel those keys.
  expect(control.tagName).toBe('BUTTON')
  expect(control.type).toBe('button')
  const key = name === 'Space' ? ' ' : 'Enter'
  control.focus()
  for (const type of ['keydown', 'keyup']) {
    const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true })
    await settleWith(() => {
      control.dispatchEvent(event)
    })
    expect(event.defaultPrevented, `${type} ${name}`).toBe(false)
    if (type === phase) await click(control)
  }
  expect(mustFind('relationship-heading')).toBeTruthy()
  expect(document.querySelector('[data-testid="detail-ref"]')).toBeNull()
  await keyDown(window, 'Escape')
  expect(document.activeElement).toBe(button('#1'))
})

it('round trips through a ticket: detail, diagram, list', async () => {
  await enter()
  mustFind('ticket-list').scrollTop = 17
  await click(button('#1'))
  await click(mustFind('node-#9'))
  expect(mustFind('detail-ref').textContent).toBe('#9')
  await click(mustFind('detail-back'))
  expect(mustFind('relationship-heading')).toBeTruthy()
  expect(document.activeElement).toBe(mustFind('node-#9'))
  expect(mustFind('diagram-back').textContent).toBe('返回列表')
  await settleWith(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
  })
  expect(document.activeElement).toBe(button('#1'))
  expect(mustFind('ticket-list').scrollTop).toBe(17)
})

it('keeps the detail entry and the row click', async () => {
  await enter()
  await click(mustFind('ticket-row'))
  expect(mustFind('relationships')).toBeTruthy()
  await click(mustFind('relationships'))
  expect(mustFind('diagram-back').textContent).toContain('#1')
})
