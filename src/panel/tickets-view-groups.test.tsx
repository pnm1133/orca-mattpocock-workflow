// @vitest-environment happy-dom
/**
 * The grouped default list (#42): which sort and layout show it, the group headers and
 * counts, the compact row, and the behaviours the grouped list shares with the full rows.
 */
import { act, type ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type {
  LinkedPullRequest,
  TicketSnapshot,
  WorkProgressMap,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'
import {
  button,
  click,
  find,
  flush,
  mustFind,
  render as mount,
  setupDom,
  teardownDom,
  typeInto,
} from './dom-test-support.ts'
import { LocaleProvider } from './i18n.ts'
import type { SnapshotRequestState } from './snapshot-request.ts'
import { makeSnapshot, makeTicket } from './ticket-detail-test-support.ts'
import { TicketsView } from './tickets-view.tsx'
import { createPanelClient } from './transport.ts'

const ZH = MESSAGES['zh-CN']
const NOW = Date.parse('2026-06-01T00:00:00Z')

function pr(number: number, state: 'open' | 'merged', draft?: boolean): LinkedPullRequest {
  return {
    number,
    url: `https://github.com/acme/repo/pull/${String(number)}`,
    state,
    ...(draft === undefined ? {} : { draft }),
  }
}

/** One ticket per group, plus a second Needs you ticket that is merged-only. */
function tickets(): readonly TicketSnapshot[] {
  return [
    makeTicket({
      ref: '#1',
      number: 1,
      title: 'Closed one',
      state: 'closed',
      status: 'closed',
      skillAction: 'none',
      skillActionReason: 'closed',
    }),
    makeTicket({
      ref: '#2',
      number: 2,
      title: 'Blocked one',
      status: 'blocked',
      skillAction: 'none',
      skillActionReason: 'blocked',
      openBlockers: 3,
    }),
    makeTicket({
      ref: '#3',
      number: 3,
      title: 'Ready one',
      url: 'https://github.com/acme/repo/issues/3',
    }),
    makeTicket({
      ref: '#4',
      number: 4,
      title: 'Draft one',
      linkedPullRequests: [pr(40, 'open', true)],
    }),
    makeTicket({
      ref: '#5',
      number: 5,
      title: 'Review one',
      linkedPullRequests: [pr(50, 'open', false)],
    }),
    makeTicket({
      ref: '#6',
      number: 6,
      title: 'Merged one',
      linkedPullRequests: [pr(60, 'merged')],
    }),
    makeTicket({
      ref: '#7',
      number: 7,
      title: 'Human one',
      skillAction: 'none',
      skillActionReason: 'ready-for-human',
    }),
  ]
}

const MAP: WorkProgressMap = { '#4': 'in-progress', '#5': 'ready-to-close', '#6': 'ready-to-close' }

function view(
  options: {
    readonly tickets?: readonly TicketSnapshot[]
    readonly map?: WorkProgressMap
    readonly hierarchy?: WorkspaceSnapshot['hierarchy']
    readonly locale?: 'en' | 'zh-CN'
    readonly focusRef?: string | null
    readonly onOpenTicket?: (ticket: TicketSnapshot) => void
  } = {},
) {
  const snapshot = makeSnapshot({
    tickets: options.tickets ?? tickets(),
    workProgress: options.map ?? MAP,
    ...(options.hierarchy === undefined ? {} : { hierarchy: options.hierarchy }),
  })
  const request: SnapshotRequestState = {
    snapshot,
    error: null,
    refreshError: null,
    phase: 'ready',
    refresh: () => undefined,
    refreshFull: () => undefined,
    applyRefresh: () => undefined,
    applyWrite: () => undefined,
    appending: false,
    loadMore: () => undefined,
  }
  if (options.locale !== undefined) {
    ;(window as unknown as { orca?: unknown }).orca = { locale: options.locale }
  }
  const content = (
    <TicketsView
      client={createPanelClient(() => Promise.reject(new Error('no request in this test')))}
      workspaceRoot="/workspace"
      copy={{
        canCopy: true,
        copy: () => Promise.resolve({ outcome: 'copied', reason: null }),
      }}
      now={() => NOW}
      request={request}
      focusRef={options.focusRef}
      onOpenEnvCheck={() => undefined}
      onOpenTicket={options.onOpenTicket ?? (() => undefined)}
    />
  )
  return options.locale === undefined ? content : <LocaleProvider>{content}</LocaleProvider>
}

/** Mounts the view with the "all" filter, since the default "open" hides closed tickets. */
async function mountAll(element: ReactElement): Promise<void> {
  await mount(element)
  await click(button('filter-all'))
}

async function chooseSort(key: string): Promise<void> {
  const select = mustFind('sort-key') as HTMLSelectElement
  const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set
  await act(async () => {
    setValue?.call(select, key)
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await flush()
}

function groups(): readonly { name: string; count: string; refs: readonly string[] }[] {
  return [...document.querySelectorAll('[data-testid="action-group"]')].map((group) => ({
    name: group.querySelector('[data-testid="action-group-header"] span')?.textContent ?? '',
    count: group.querySelector('[data-testid="action-group-count"]')?.textContent ?? '',
    refs: [...group.querySelectorAll('[data-testid="ticket-row"]')].map(
      (row) => row.getAttribute('data-ref') ?? '',
    ),
  }))
}

beforeEach(() => {
  setupDom()
})

afterEach(async () => {
  await teardownDom()
  Reflect.deleteProperty(window, 'orca')
  Reflect.deleteProperty(navigator, 'clipboard')
  vi.restoreAllMocks()
})

describe('grouped list', () => {
  it('groups by who acts next, in screen order, with counts', async () => {
    await mountAll(view())

    expect(groups()).toEqual([
      { name: ZH['actionGroup.needsYou'], count: '3', refs: ['#5', '#6', '#7'] },
      { name: ZH['actionGroup.inProgress'], count: '1', refs: ['#4'] },
      { name: ZH['actionGroup.ready'], count: '1', refs: ['#3'] },
      { name: ZH['actionGroup.blocked'], count: '1', refs: ['#2'] },
      { name: ZH['actionGroup.closed'], count: '1', refs: ['#1'] },
    ])
  })

  it('reverses the groups and the numbers inside when the direction flips', async () => {
    await mountAll(view())

    await click(button('sort-direction'))

    expect(groups().map((g) => g.name)).toEqual([
      ZH['actionGroup.closed'],
      ZH['actionGroup.blocked'],
      ZH['actionGroup.ready'],
      ZH['actionGroup.inProgress'],
      ZH['actionGroup.needsYou'],
    ])
    expect(groups()[4]?.refs).toEqual(['#7', '#6', '#5'])
  })

  it('hides empty groups and counts after the status filter', async () => {
    await mountAll(view())

    await click(button('filter-closed'))

    expect(groups()).toEqual([
      { name: ZH['actionGroup.closed'], count: '1', refs: ['#1'] },
    ])
  })

  it('counts after the keyword filter', async () => {
    await mountAll(view())
    await click(button('ticket-search-trigger'))

    await typeInto(mustFind('ticket-search') as HTMLInputElement, 'one')
    await typeInto(mustFind('ticket-search') as HTMLInputElement, 'Review')

    expect(groups()).toEqual([{ name: ZH['actionGroup.needsYou'], count: '1', refs: ['#5'] }])
  })

  it.each(['updated', 'created', 'number', 'title'])(
    'shows compact rows with no group headings, Manual skills or Create worktree when sorted by %s',
    async (key) => {
      await mountAll(view())

      await chooseSort(key)

      expect(find('action-group')).toBeNull()
      expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(7)
      expect(document.querySelectorAll('[data-testid="row-badge"]')).toHaveLength(0)
      expect(document.querySelectorAll('[data-testid="manual-skills-trigger"]')).toHaveLength(0)
      expect(document.querySelectorAll('[data-testid="worktree-create"]')).toHaveLength(0)
      const lines = new Map(
        [...document.querySelectorAll('[data-testid="ticket-row-item"]')].map((item) => [
          item.querySelector('[data-testid="ticket-row"]')?.getAttribute('data-ref'),
          item.querySelector('[data-testid="next-step"]')?.textContent ?? null,
        ]),
      )
      expect(lines.get('#4')).toBe('草稿 PR #40')
      expect(lines.get('#5')).toBe('审查并合并 PR #50')
      expect(lines.get('#1')).toBe(ZH['status.closed'])
    },
  )

  it('shows compact rows in the tree layout with Status sort and with another sort, without Manual skills or Create worktree', async () => {
    await mountAll(view({ hierarchy: 'native' }))

    await click(button('layout-hierarchy'))

    expect(find('action-group')).toBeNull()
    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(7)
    expect(document.querySelectorAll('[data-testid="row-badge"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-testid="manual-skills-trigger"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-testid="worktree-create"]')).toHaveLength(0)
    const order = [...document.querySelectorAll('[data-testid="ticket-row"]')].map((row) =>
      row.getAttribute('data-ref'),
    )
    // STATUS_RANK: ready, blocked, open, closed — numbers inside.
    expect(order).toEqual(['#3', '#4', '#5', '#6', '#7', '#2', '#1'])

    await chooseSort('updated')

    expect(find('action-group')).toBeNull()
    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(7)
    expect(document.querySelectorAll('[data-testid="row-badge"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-testid="manual-skills-trigger"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-testid="worktree-create"]')).toHaveLength(0)
  })

  it.each([
    ['en', 'Closed'],
    ['zh-CN', MESSAGES['zh-CN']['status.closed']],
  ] as const)(
    'shows "%s" closed line in tree layout and other sorts, but not under the Closed group heading',
    async (locale, closedText) => {
      await mountAll(view({ hierarchy: 'native', locale }))

      const closedLine = (): string | null => {
        const item = [...document.querySelectorAll('[data-testid="ticket-row-item"]')].find(
          (node) => node.querySelector('[data-ref="#1"]') !== null,
        )
        return item?.querySelector('[data-testid="next-step"]')?.textContent ?? null
      }

      // Grouped view (flat + Status): no line under the Closed group heading.
      expect(closedLine()).toBeNull()

      // Tree layout (Status sort): shows Closed.
      await click(button('layout-hierarchy'))
      expect(closedLine()).toBe(closedText)

      // Flat layout with another sort: shows Closed.
      await click(button('layout-flat'))
      await chooseSort('updated')
      expect(closedLine()).toBe(closedText)
    },
  )

  it('keeps tree structure on compact rows and clicking collapse does not open the detail', async () => {
    const onOpenTicket = vi.fn()
    const treeTickets = [
      makeTicket({ ref: '#10', number: 10, title: 'Parent ticket' }),
      makeTicket({ ref: '#11', number: 11, title: 'Child ticket', parent: '#10' }),
      makeTicket({ ref: '#12', number: 12, title: 'Grandchild ticket', parent: '#11' }),
      makeTicket({ ref: '#13', number: 13, title: 'Orphan ticket', parent: 'acme/other#99' }),
    ]
    await mountAll(view({ tickets: treeTickets, hierarchy: 'native', onOpenTicket }))

    await click(button('layout-hierarchy'))

    const items = [...document.querySelectorAll<HTMLElement>('[data-testid="ticket-row-item"]')]
    expect(items).toHaveLength(4)
    expect(items.every((item) => item.getAttribute('data-compact') === 'true')).toBe(true)
    expect(items.map((item) => item.getAttribute('data-depth'))).toEqual(['0', '1', '2', '0'])
    expect(items[1]?.style.paddingLeft).toBe('12px')
    expect(items[2]?.style.paddingLeft).toBe('24px')
    expect(items[0]?.querySelector('[data-testid="ticket-children"]')?.textContent).toBe(
      ZH['tickets.childCount'].replace('{count}', '2'),
    )
    expect(items[3]?.getAttribute('data-parent-outside')).toBe('true')
    expect(items[3]?.querySelector('[data-testid="ticket-parent"]')?.textContent).toBe(
      ZH['tickets.parentOutside'].replace('{parent}', 'acme/other#99'),
    )

    const collapse = document.querySelector<HTMLButtonElement>(
      '[data-testid="ticket-collapse"][data-ref="#10"]',
    )
    if (collapse === null) throw new Error('missing collapse button for #10')
    await click(collapse)

    expect(onOpenTicket).not.toHaveBeenCalled()
    expect(collapse.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelectorAll('[data-testid="ticket-row-item"]')).toHaveLength(2)

    await click(collapse)
    expect(onOpenTicket).not.toHaveBeenCalled()
    expect(collapse.getAttribute('aria-expanded')).toBe('true')
    expect(document.querySelectorAll('[data-testid="ticket-row-item"]')).toHaveLength(4)
  })

  it('expands collapsed ancestors and highlights the ticket on an overview jump in tree layout', async () => {
    const treeTickets = [
      makeTicket({ ref: '#10', number: 10, title: 'Parent ticket' }),
      makeTicket({ ref: '#11', number: 11, title: 'Child ticket', parent: '#10' }),
    ]
    await mountAll(view({ tickets: treeTickets, hierarchy: 'native' }))
    await click(button('layout-hierarchy'))
    await click(
      document.querySelector('[data-testid="ticket-collapse"][data-ref="#10"]') as HTMLElement,
    )
    expect(document.querySelector('[data-testid="ticket-row"][data-ref="#11"]')).toBeNull()

    await mount(view({ tickets: treeTickets, hierarchy: 'native', focusRef: '#11' }))

    const child = document.querySelector('[data-testid="ticket-row"][data-ref="#11"]')
    expect(child).not.toBeNull()
    expect(child?.getAttribute('data-focused')).toBe('true')
    expect(child?.closest('[data-testid="ticket-row-item"]')?.getAttribute('data-compact')).toBe(
      'true',
    )
  })
})

describe('compact row', () => {
  it('has exactly the allowed controls and no status, category, label, people or time', async () => {
    const withMeta = tickets().map((ticket) =>
      ticket.ref === '#5'
        ? makeTicket({
            ...ticket,
            category: 'bug',
            labels: ['bug', 'ready-for-agent'],
            author: { login: 'alice', displayName: 'Alice', avatarUrl: null },
            assignees: [{ login: 'bob', displayName: null, avatarUrl: null }],
            url: 'https://github.com/acme/repo/issues/5',
            skillAction: 'none',
            skillActionReason: 'ready-for-human',
          })
        : ticket,
    )
    await mountAll(view({ tickets: withMeta, onOpenTicket: () => undefined }))
    const item = [...document.querySelectorAll('[data-testid="ticket-row-item"]')].find(
      (node) => node.querySelector('[data-ref="#5"]') !== null,
    )
    if (item === undefined) throw new Error('row #5 missing')

    const testIds = [...item.querySelectorAll('[data-testid]')].map((node) =>
      node.getAttribute('data-testid'),
    )

    expect(testIds).toEqual([
      'ticket-row-content',
      'ticket-ref',
      'ticket-ref-copied',
      'ticket-row',
      'next-step',
      'linked-prs',
      'linked-pr',
    ])
    for (const absent of [
      'action-reason',
      'row-badge',
      'ticket-label',
      'ticket-author-group',
      'ticket-assignees',
      'ticket-age',
      'manual-skills',
      'worktree-create',
    ]) {
      expect(testIds).not.toContain(absent)
    }
    expect(item.textContent).not.toContain('bug')
    expect(item.textContent).not.toContain('Alice')
  })

  it('never shows the reason badge in a compact row, even when the ticket offers no command', async () => {
    const reasons = ['ready-for-human', 'wontfix', 'blocked', 'closed'] as const
    const none = reasons.map((reason, index) =>
      makeTicket({
        ref: `#${String(10 + index)}`,
        number: 10 + index,
        title: `No command ${reason}`,
        state: reason === 'closed' ? 'closed' : 'open',
        status: reason === 'blocked' || reason === 'closed' ? reason : 'ready',
        skillAction: 'none',
        skillActionReason: reason,
      }),
    )
    await mountAll(view({ tickets: [...tickets(), ...none] }))

    expect(document.querySelectorAll('[data-testid="action-reason"]')).toHaveLength(0)
    expect(document.querySelectorAll('[data-compact="true"]')).toHaveLength(tickets().length + none.length)
  })

  it('a blocked row follows its work progress and still offers no command', async () => {
    const blocked = (number: number): TicketSnapshot =>
      makeTicket({
        ref: `#${String(number)}`,
        number,
        status: 'blocked',
        openBlockers: 1,
        skillAction: 'none',
        skillActionReason: 'blocked',
        ...(number === 47 ? { linkedPullRequests: [pr(50, 'open', false)] } : {}),
      })
    await mountAll(
      view({
        tickets: [blocked(47), blocked(48), blocked(49)],
        map: { '#47': 'ready-to-close', '#48': 'in-progress' },
      }),
    )

    const rows = [...document.querySelectorAll('[data-testid="action-group"]')].map((group) => [
      group.getAttribute('data-group'),
      group.querySelector('[data-testid="ticket-row"]')?.getAttribute('data-ref'),
      group.querySelector('[data-testid="next-step"]')?.textContent,
    ])
    expect(rows).toEqual([
      ['needs-you', '#47', '审查并合并 PR #50'],
      ['in-progress', '#48', ZH['nextStep.worktree']],
      ['blocked', '#49', '被 1 张工单阻塞'],
    ])
    expect(document.querySelector('[data-testid="skill-badge"]')).toBeNull()
  })

  it('shows the next-step line, and the review line on every Ready to close row', async () => {
    await mountAll(view())

    const lines = new Map(
      [...document.querySelectorAll('[data-testid="ticket-row-item"]')].map((item) => [
        item.querySelector('[data-testid="ticket-row"]')?.getAttribute('data-ref'),
        item.querySelector('[data-testid="next-step"]')?.textContent ?? null,
      ]),
    )

    expect(lines.get('#5')).toBe('审查并合并 PR #50')
    expect(lines.get('#6')).toBe('PR #60 已合并，请关闭工单')
    expect(lines.get('#4')).toBe('草稿 PR #40')
    expect(lines.get('#3')).toBe('可交给 agent')
    expect(lines.get('#2')).toBe('被 3 张工单阻塞')
    expect(lines.get('#1')).toBeNull()
  })

  it('removes the command button on Ready to close rows only', async () => {
    await mountAll(view())

    const refs = [...document.querySelectorAll('[data-testid="skill-badge"]')].map((node) =>
      node.getAttribute('data-ref'),
    )

    expect(refs).toContain('#3')
    expect(refs).toContain('#4')
    expect(refs).not.toContain('#5')
    expect(refs).not.toContain('#6')
  })

  it('the title opens the detail and the number copies the link without opening it', async () => {
    const onOpenTicket = vi.fn()
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    await mountAll(view({ onOpenTicket }))

    await click(document.querySelector('[data-testid="ticket-ref"][data-ref="#3"]') as HTMLElement)
    expect(writeText).toHaveBeenCalledWith('https://github.com/acme/repo/issues/3')
    expect(onOpenTicket).not.toHaveBeenCalled()

    await click(document.querySelector('[data-testid="ticket-row"][data-ref="#3"]') as HTMLElement)
    expect(onOpenTicket).toHaveBeenCalledTimes(1)
  })

  it('renders group names and lines in English too', async () => {
    const en = MESSAGES.en
    expect(en['actionGroup.needsYou']).toBe('Needs you')
    expect(en['nextStep.reviewMerge'].replace('{n}', '50')).toBe('Review and merge PR #50')
    expect(en['nextStep.mergedClose'].replace('{n}', '60')).toBe('PR #60 merged, close the ticket')
  })
})
