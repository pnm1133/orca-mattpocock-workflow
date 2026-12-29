// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, it } from 'vitest'
import { click, mustFind, render, setupDom, teardownDom } from './dom-test-support.ts'
import { TaskPanel } from './task-panel.tsx'
import { clearDetailCache } from './detail-cache.ts'
import { makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'

beforeEach(() => {
  setupDom()
  clearDetailCache()
})
afterEach(teardownDom)

const rows = () =>
  [...document.querySelectorAll('[data-testid="ticket-row-item"]')].map((row) => row.textContent ?? '')

it('drops a closed ticket from the open list before the follow-up refresh answers', async () => {
  const snapshot = makeSnapshot({
    tickets: [
      makeTicket({ ref: '#1', number: 1, title: 'First' }),
      makeTicket({ ref: '#2', number: 2, title: 'Second' }),
    ],
  })
  const client = {
    get: async () => ok(snapshot),
    getDetail: async (_root: string, ref: string, number: number | null) =>
      ok(
        makeDetail({
          ref,
          number,
          capabilities: { labels: false, assignees: false, state: true, link: false, delete: false },
        }),
      ),
    updateTicket: async () => ok({ applied: true }),
    // The backend is still reading: the list must not wait for it.
    refresh: () => new Promise<never>(() => {}),
  } as unknown as PanelClient
  await render(
    <TaskPanel
      client={client}
      workspaceRoot="/ws"
      copy={{ canCopy: true, copy: async () => ({ outcome: 'copied', reason: null }) }}
    />,
  )
  const first = [...document.querySelectorAll<HTMLElement>('[data-testid="ticket-row"]')].find((row) =>
    row.closest('[data-testid="ticket-row-item"]')?.textContent?.includes('First'),
  )
  await click(first!)

  await click(mustFind('detail-state-toggle'))
  await click(mustFind('detail-back'))

  expect(rows().some((text) => text.includes('First'))).toBe(false)
  expect(rows().some((text) => text.includes('Second'))).toBe(true)
})
