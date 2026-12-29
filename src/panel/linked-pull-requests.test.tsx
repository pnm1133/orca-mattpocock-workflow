// @vitest-environment happy-dom
/**
 * The linked pull request button, seen through the list row and the ticket detail: what it shows,
 * what it opens, and that it never opens the ticket itself.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type { LinkedPullRequest, TicketSnapshot } from '../protocol/tracker.ts'
import { clearDetailCache } from './detail-cache.ts'
import {
  click,
  find,
  keyDown,
  mustFind,
  render,
  setupDom,
  teardownDom,
} from './dom-test-support.ts'
import { TicketDetailView } from './ticket-detail-view.tsx'
import { makeDetail, makeSnapshot, makeTicket, ok } from './ticket-detail-test-support.ts'
import { TicketList } from './ticket-list.tsx'
import { buildTicketRows } from './ticket-tree.ts'
import { createPanelClient, type PanelClient } from './transport.ts'
import { DEFAULT_ROW_FIELDS } from './view-preference.ts'

const ZH = MESSAGES['zh-CN']
const OPEN: LinkedPullRequest = { number: 11, state: 'open', url: 'https://github.com/o/r/pull/11' }
const MERGED: LinkedPullRequest = {
  number: 12,
  state: 'merged',
  url: 'https://github.com/o/r/pull/12',
}
const label = (id: 'pr.openLabel' | 'pr.mergedLabel', number: number) =>
  ZH[id].replace('{number}', String(number))

let request: ReturnType<typeof vi.fn>

beforeEach(() => {
  clearDetailCache()
  setupDom()
  request = vi.fn(async () => ({ ok: true, result: { opened: true, destination: 'orca' } }))
  window.orca = { plugin: { request } } as unknown as NonNullable<Window['orca']>
})

afterEach(async () => {
  delete window.orca
  await teardownDom()
})

function ticketWith(...linkedPullRequests: LinkedPullRequest[]): TicketSnapshot {
  return makeTicket(linkedPullRequests.length === 0 ? {} : { linkedPullRequests })
}

async function renderList(ticket: TicketSnapshot) {
  const onPick = vi.fn()
  await render(
    <TicketList
      rows={buildTicketRows([ticket], 'flat', new Set())}
      layout="flat"
      emptyText=""
      copied={null}
      manualSkills={{
        load: () => new Promise(() => undefined),
        copy: async () => ({ outcome: 'copied', reason: null }),
      }}
      now={Date.parse('2026-12-01T00:00:00Z')}
      rowFields={DEFAULT_ROW_FIELDS}
      backend="github"
      workspaceRoot="/workspace"
      client={createPanelClient(() => Promise.reject(new Error('no request on render')))}
      onOpenEnvCheck={() => undefined}
      onPick={onPick}
      onSkillAction={() => undefined}
      onToggleCollapse={() => undefined}
    />,
  )
  return { onPick }
}

function links(): HTMLAnchorElement[] {
  return [...document.querySelectorAll<HTMLAnchorElement>('[data-testid="linked-pr"]')]
}

const openedIn = (url: string) => ['link.open', { url, destination: 'orca' }, expect.anything()]

describe('linked pull request button in the list row', () => {
  it('opens the one pull request in an Orca tab without opening the ticket', async () => {
    const { onPick } = await renderList(ticketWith(OPEN))

    const link = mustFind('linked-pr')
    expect(link.textContent).toBe(label('pr.openLabel', 11))
    expect(link.getAttribute('aria-label')).toContain(label('pr.openLabel', 11))
    expect(link.getAttribute('data-state')).toBe('open')

    await click(link)

    expect(request).toHaveBeenCalledWith(...openedIn(OPEN.url))
    expect(onPick).not.toHaveBeenCalled()
  })

  it('tells a merged pull request apart by wording and icon, not only color', async () => {
    await renderList(ticketWith(OPEN))
    const openIcon = mustFind('linked-pr').querySelector('svg')?.innerHTML

    await renderList(ticketWith(MERGED))

    const link = mustFind('linked-pr')
    expect(link.textContent).toBe(label('pr.mergedLabel', 12))
    expect(link.querySelector('svg')?.innerHTML).not.toBe(openIcon)
  })

  it('shows the count and opens the chosen pull request', async () => {
    const { onPick } = await renderList(ticketWith(OPEN, MERGED))
    const toggle = mustFind('linked-pr-toggle')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(links()).toEqual([])

    await click(toggle)

    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(links().map((link) => link.textContent)).toEqual([
      label('pr.openLabel', 11),
      label('pr.mergedLabel', 12),
    ])

    await click(links()[1] as HTMLElement)

    expect(request).toHaveBeenCalledWith(...openedIn(MERGED.url))
    expect(onPick).not.toHaveBeenCalled()
  })

  it('says both numbers, in the open color, when some are open and some merged', async () => {
    await renderList(ticketWith(OPEN, { ...OPEN, number: 13, url: `${OPEN.url}3` }, MERGED))

    const toggle = mustFind('linked-pr-toggle')
    const summary = ZH['pr.countMixedLabel'].replace('{open}', '2').replace('{merged}', '1')
    expect(toggle.textContent).toBe(summary)
    expect(toggle.getAttribute('aria-label')).toContain(summary)
    expect(toggle.getAttribute('data-state')).toBe('open')
  })

  it.each([
    ['pr.countOpenLabel', OPEN],
    ['pr.countMergedLabel', MERGED],
  ] as const)('counts pull requests of one state with %s', async (id, one) => {
    await renderList(ticketWith(one, { ...one, number: 13, url: `${one.url}3` }))

    expect(mustFind('linked-pr-toggle').textContent).toBe(ZH[id].replace('{count}', '2'))
  })

  it('closes the choices on Escape and returns focus to the count', async () => {
    await renderList(ticketWith(OPEN, MERGED))
    const toggle = mustFind('linked-pr-toggle')
    await click(toggle)
    const first = links()[0] as HTMLElement
    first.focus()

    await keyDown(first, 'Escape')

    expect(find('linked-pr-list')).toBeNull()
    expect(document.activeElement).toBe(toggle)
  })

  it('leaves a ticket without a pull request as before', async () => {
    await renderList(ticketWith())

    expect(find('linked-prs')).toBeNull()
  })
})

describe('linked pull request button in the ticket detail', () => {
  function detailView(client: PanelClient, ticket: TicketSnapshot) {
    return (
      <TicketDetailView
        client={client}
        workspaceRoot="/ws"
        target={{ ref: ticket.ref, number: ticket.number, ticket }}
        snapshotTickets={[ticket]}
        copy={{ canCopy: true, copy: async () => ({ outcome: 'copied', reason: null }) }}
        backRef={null}
        onBack={() => undefined}
        onOpenBlocker={() => undefined}
        onSnapshot={() => undefined}
        baseline={null}
        onOpenEnvCheck={() => undefined}
      />
    )
  }

  const clientReturning = (getDetail: PanelClient['getDetail']) =>
    ({
      getDetail,
      refresh: async () => ok(makeSnapshot()),
      getOptions: async () => ok({ labels: [], assignees: [] }),
      skillCommand: async () => ok({ style: 'claude', source: 'default' }),
    }) as unknown as PanelClient

  it('opens the pull request from the detail', async () => {
    const client = clientReturning(async () => ok(makeDetail({ linkedPullRequests: [MERGED] })))
    await render(detailView(client, ticketWith(MERGED)))

    expect(mustFind('linked-pr').textContent).toBe(label('pr.mergedLabel', 12))
    await click(mustFind('linked-pr'))

    expect(request).toHaveBeenCalledWith(...openedIn(MERGED.url))
  })

  it('re-reads a cached detail when the list row gains a link without a new updatedAt', async () => {
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(ok(makeDetail()))
      .mockResolvedValue(ok(makeDetail({ linkedPullRequests: [OPEN] })))
    const client = clientReturning(getDetail)
    await render(detailView(client, ticketWith()))
    expect(find('linked-pr')).toBeNull()

    await render(detailView(client, ticketWith(OPEN)))

    expect(getDetail).toHaveBeenCalledTimes(2)
    expect(mustFind('linked-pr').textContent).toBe(label('pr.openLabel', 11))
  })
})

describe('linked pull request colors', () => {
  const css = readFileSync(join(import.meta.dirname, 'theme.css'), 'utf8')

  /** The declarations of one theme block, as `name → hex`. */
  function tokens(selector: ':root' | '.dark'): ReadonlyMap<string, string> {
    const start = css.indexOf(`\n${selector} {`)
    const block = css.slice(start, css.indexOf('}', start))
    return new Map(
      [...block.matchAll(/(--mwf-pr-[\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]),
    )
  }

  function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const c = parseInt(hex.slice(at, at + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }

  it.each([':root', '.dark'] as const)('keeps the button text at 4.5:1 in %s', (selector) => {
    const theme = tokens(selector)
    const text = luminance(theme.get('--mwf-pr-foreground')!)
    for (const name of ['--mwf-pr-open', '--mwf-pr-merged']) {
      const fill = luminance(theme.get(name)!)
      const [light, dark] = text > fill ? [text, fill] : [fill, text]
      expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
