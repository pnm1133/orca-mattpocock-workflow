// @vitest-environment happy-dom
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type {
  AgentStateMap,
  TicketSnapshot,
  WorkProgressMap,
  WorkspaceSnapshot,
} from '../protocol/tracker.ts'
import { button, click, flush, mustFind, render as mount, setupDom, teardownDom } from './dom-test-support.ts'
import { LocaleProvider } from './i18n.ts'
import type { SnapshotRequestState } from './snapshot-request.ts'
import { makeSnapshot, makeTicket } from './ticket-detail-test-support.ts'
import { TicketList } from './ticket-list.tsx'
import { buildTicketRows } from './ticket-tree.ts'
import { TicketsView } from './tickets-view.tsx'
import { createPanelClient } from './transport.ts'

const NOW = Date.parse('2026-06-01T12:00:00Z')
const TWO_HOURS_AGO = NOW - 2 * 60 * 60 * 1000
const FIVE_MINUTES_AGO = NOW - 5 * 60 * 1000

function makeView(options: {
  readonly tickets: readonly TicketSnapshot[]
  readonly workProgress?: WorkProgressMap
  readonly agentState?: AgentStateMap
  readonly hierarchy?: WorkspaceSnapshot['hierarchy']
  readonly locale?: 'en' | 'zh-CN'
}) {
  const snapshot = makeSnapshot({
    tickets: options.tickets,
    ...(options.workProgress === undefined ? {} : { workProgress: options.workProgress }),
    ...(options.agentState === undefined ? {} : { agentState: options.agentState }),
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
  } else {
    Reflect.deleteProperty(window, 'orca')
  }
  const content = (
    <TicketsView
      client={createPanelClient(() => Promise.reject(new Error('no request')))}
      workspaceRoot="/workspace"
      copy={{ canCopy: true, copy: () => Promise.resolve({ outcome: 'copied', reason: null }) }}
      now={() => NOW}
      request={request}
      onOpenEnvCheck={() => undefined}
      onOpenTicket={() => undefined}
    />
  )
  return <LocaleProvider>{content}</LocaleProvider>
}

function rowOf(ref: string): Element | undefined {
  return [...document.querySelectorAll('[data-testid="ticket-row-item"]')].find(
    (item) => item.querySelector(`[data-testid="ticket-row"][data-ref="${ref}"]`) !== null,
  )
}

beforeEach(() => {
  setupDom()
})

afterEach(async () => {
  await teardownDom()
  Reflect.deleteProperty(window, 'orca')
})

describe('agent state in ticket list', () => {
  it('shows all three states with relative time and omits time when lastActivityAt is null, in English', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1, title: 'Waiting ticket' }),
      makeTicket({ ref: '#2', number: 2, title: 'Working ticket' }),
      makeTicket({ ref: '#3', number: 3, title: 'Stopped ticket with null time' }),
    ]
    const workProgress: WorkProgressMap = {
      '#1': 'in-progress',
      '#2': 'in-progress',
      '#3': 'in-progress',
    }
    const agentState: AgentStateMap = {
      '#1': { state: 'waiting', lastActivityAt: TWO_HOURS_AGO },
      '#2': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
      '#3': { state: 'stopped', lastActivityAt: null },
    }

    await mount(makeView({ tickets, workProgress, agentState, locale: 'en' }))

    const waiting = rowOf('#1')?.querySelector('[data-testid="agent-state"]')
    const working = rowOf('#2')?.querySelector('[data-testid="agent-state"]')
    const stopped = rowOf('#3')?.querySelector('[data-testid="agent-state"]')

    expect(waiting?.getAttribute('data-agent-state')).toBe('waiting')
    expect(waiting?.querySelector('[data-testid="agent-state-label"]')?.textContent).toBe('Waiting for you')
    expect(waiting?.querySelector('[data-testid="agent-state-time"]')?.textContent).toBe('2 hours ago')
    expect(working?.getAttribute('data-agent-state')).toBe('working')
    expect(working?.textContent).toBe('Working · 5 minutes ago')
    expect(stopped?.getAttribute('data-agent-state')).toBe('stopped')
    expect(stopped?.textContent).toBe('Stopped')
    expect(stopped?.querySelector('[data-testid="agent-state-time"]')).toBeNull()
  })

  it('renders localized Chinese texts and has matching glossary keys in both catalogs', async () => {
    expect(MESSAGES.en['agentState.working']).toBe('Working')
    expect(MESSAGES.en['agentState.waiting']).toBe('Waiting for you')
    expect(MESSAGES.en['agentState.stopped']).toBe('Stopped')
    expect(MESSAGES['zh-CN']['agentState.working'].length).toBeGreaterThan(0)
    expect(MESSAGES['zh-CN']['agentState.waiting'].length).toBeGreaterThan(0)
    expect(MESSAGES['zh-CN']['agentState.stopped'].length).toBeGreaterThan(0)

    const tickets = [
      makeTicket({ ref: '#1', number: 1 }),
      makeTicket({ ref: '#2', number: 2 }),
      makeTicket({ ref: '#3', number: 3 }),
    ]
    await mount(
      makeView({
        tickets,
        workProgress: { '#1': 'in-progress', '#2': 'in-progress', '#3': 'in-progress' },
        agentState: {
          '#1': { state: 'waiting', lastActivityAt: TWO_HOURS_AGO },
          '#2': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
          '#3': { state: 'stopped', lastActivityAt: null },
        },
        locale: 'zh-CN',
      }),
    )

    expect(rowOf('#1')?.querySelector('[data-testid="agent-state-label"]')?.textContent).toBe(
      MESSAGES['zh-CN']['agentState.waiting'],
    )
    expect(rowOf('#1')?.querySelector('[data-testid="agent-state-time"]')?.textContent).toBe(
      '2 小时前',
    )
    expect(rowOf('#2')?.querySelector('[data-testid="agent-state"]')?.textContent).toBe(
      `${MESSAGES['zh-CN']['agentState.working']} · 5 分钟前`,
    )
    expect(rowOf('#3')?.querySelector('[data-testid="agent-state"]')?.textContent).toBe(
      MESSAGES['zh-CN']['agentState.stopped'],
    )
  })

  it('makes Waiting for you stand out and distinguishes all three states with distinct icons, not color alone', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1 }),
      makeTicket({ ref: '#2', number: 2 }),
      makeTicket({ ref: '#3', number: 3 }),
    ]
    await mount(
      makeView({
        tickets,
        workProgress: { '#1': 'in-progress', '#2': 'in-progress', '#3': 'in-progress' },
        agentState: {
          '#1': { state: 'waiting', lastActivityAt: TWO_HOURS_AGO },
          '#2': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
          '#3': { state: 'stopped', lastActivityAt: FIVE_MINUTES_AGO },
        },
        locale: 'en',
      }),
    )

    const waiting = rowOf('#1')?.querySelector('[data-testid="agent-state-label"]') as HTMLElement | null
    const working = rowOf('#2')?.querySelector('[data-testid="agent-state-label"]') as HTMLElement | null
    const stopped = rowOf('#3')?.querySelector('[data-testid="agent-state-label"]') as HTMLElement | null

    // Waiting for you stands out with a bordered, tinted pill and bold font weight.
    expect(waiting?.style.fontWeight).toBe('600')
    expect(waiting?.style.borderStyle).toBe('solid')
    expect(working?.style.borderStyle).not.toBe('solid')
    expect(stopped?.style.borderStyle).not.toBe('solid')

    // Each state has its own distinct icon markup.
    const icons = [waiting, working, stopped].map((el) => el?.querySelector('svg')?.innerHTML ?? '')
    expect(icons.every((svg) => svg.length > 0)).toBe(true)
    expect(new Set(icons).size).toBe(3)
  })

  it('never shows an agent state on tickets that are not In progress, in both grouped and ungrouped lists', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1, status: 'ready' }),
      makeTicket({ ref: '#2', number: 2, status: 'ready' }),
      makeTicket({
        ref: '#3',
        number: 3,
        status: 'blocked',
        openBlockers: 1,
        skillAction: 'none',
        skillActionReason: 'blocked',
      }),
      makeTicket({
        ref: '#4',
        number: 4,
        state: 'closed',
        status: 'closed',
        skillAction: 'none',
        skillActionReason: 'closed',
      }),
      makeTicket({ ref: '#5', number: 5, status: 'open', skillActionReason: 'needs-triage' }),
    ]
    const workProgress: WorkProgressMap = {
      '#1': 'in-progress',
      '#2': 'ready-to-close',
      // #4 is closed, even if workProgress somehow said in-progress, Closed wins.
      '#4': 'in-progress',
    }
    const agentState: AgentStateMap = {
      '#1': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
      '#2': { state: 'waiting', lastActivityAt: FIVE_MINUTES_AGO },
      '#3': { state: 'waiting', lastActivityAt: FIVE_MINUTES_AGO },
      '#4': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
      '#5': { state: 'stopped', lastActivityAt: FIVE_MINUTES_AGO },
    }

    // Compact grouped list
    await mount(makeView({ tickets, workProgress, agentState, locale: 'en' }))
    await click(button('filter-all'))

    expect(rowOf('#1')?.querySelector('[data-testid="agent-state"]')).not.toBeNull()
    for (const ref of ['#2', '#3', '#4', '#5']) {
      expect(rowOf(ref)?.querySelector('[data-testid="agent-state"]')).toBeNull()
    }

    // Ungrouped list
    await teardownDom()
    setupDom()
    ;(window as unknown as { orca?: unknown }).orca = { locale: 'en' }
    await mount(
      <LocaleProvider>
        <TicketList
          rows={buildTicketRows(tickets, 'flat', new Set())}
          layout="flat"
          emptyText="empty"
          copied={null}
          now={NOW}
          workspaceRoot="/workspace"
          onPick={() => undefined}
          onSkillAction={() => undefined}
          onToggleCollapse={() => undefined}
          workProgress={workProgress}
          agentState={agentState}
        />
      </LocaleProvider>,
    )

    expect(rowOf('#1')?.querySelector('[data-testid="agent-state"]')?.textContent).toBe(
      'Working · 5 minutes ago',
    )
    for (const ref of ['#2', '#3', '#4', '#5']) {
      expect(rowOf(ref)?.querySelector('[data-testid="agent-state"]')).toBeNull()
    }
  })

  it('keeps Action group, order, filters and counts unchanged even when an agent is Waiting for you', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1, title: 'Needs triage', status: 'open', skillActionReason: 'needs-triage' }),
      makeTicket({ ref: '#2', number: 2, title: 'In progress waiting' }),
      makeTicket({ ref: '#3', number: 3, title: 'In progress working' }),
      makeTicket({ ref: '#4', number: 4, title: 'Ready ticket' }),
    ]
    const workProgress: WorkProgressMap = { '#2': 'in-progress', '#3': 'in-progress' }

    const snapshotGroups = async (agentState?: AgentStateMap) => {
      await mount(makeView({ tickets, workProgress, ...(agentState === undefined ? {} : { agentState }), locale: 'en' }))
      const result = {
        groups: [...document.querySelectorAll('[data-testid="action-group"]')].map((g) => ({
          group: g.getAttribute('data-group'),
          count: g.querySelector('[data-testid="action-group-count"]')?.textContent,
          refs: [...g.querySelectorAll('[data-testid="ticket-row"]')].map((r) => r.getAttribute('data-ref')),
        })),
        filterCounts: ['open', 'blocked', 'ready', 'closed', 'all'].map(
          (f) => document.querySelector(`[data-testid="filter-${f}"]`)?.textContent,
        ),
      }
      await teardownDom()
      setupDom()
      return result
    }

    const withoutAgent = await snapshotGroups(undefined)
    const withWaiting = await snapshotGroups({
      '#2': { state: 'waiting', lastActivityAt: TWO_HOURS_AGO },
      '#3': { state: 'working', lastActivityAt: FIVE_MINUTES_AGO },
    })

    expect(withWaiting).toEqual(withoutAgent)
    expect(withWaiting.groups.find((g) => g.group === 'in-progress')?.refs).toEqual(['#2', '#3'])
  })

  it('uses singular English units for 1 minute, 1 hour and 1 day ago on agent state rows', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1 }),
      makeTicket({ ref: '#2', number: 2 }),
      makeTicket({ ref: '#3', number: 3 }),
    ]
    await mount(
      makeView({
        tickets,
        workProgress: { '#1': 'in-progress', '#2': 'in-progress', '#3': 'in-progress' },
        agentState: {
          '#1': { state: 'waiting', lastActivityAt: NOW - 60 * 60 * 1000 },
          '#2': { state: 'working', lastActivityAt: NOW - 60 * 1000 },
          '#3': { state: 'stopped', lastActivityAt: NOW - 24 * 60 * 60 * 1000 },
        },
        locale: 'en',
      }),
    )

    expect(rowOf('#1')?.querySelector('[data-testid="agent-state-time"]')?.textContent).toBe('1 hour ago')
    expect(rowOf('#2')?.querySelector('[data-testid="agent-state"]')?.textContent).toBe(
      'Working · 1 minute ago',
    )
    expect(rowOf('#3')?.querySelector('[data-testid="agent-state"]')?.textContent).toBe(
      'Stopped · 1 day ago',
    )
  })

  it('shows the agent state badge on compact rows in tree layout and with another sort', async () => {
    const tickets = [
      makeTicket({ ref: '#1', number: 1, title: 'Parent' }),
      makeTicket({ ref: '#2', number: 2, title: 'In progress child', parent: '#1' }),
    ]
    const workProgress: WorkProgressMap = { '#2': 'in-progress' }
    const agentState: AgentStateMap = {
      '#2': { state: 'waiting', lastActivityAt: TWO_HOURS_AGO },
    }
    await mount(makeView({ tickets, workProgress, agentState, hierarchy: 'native', locale: 'en' }))

    await click(button('layout-hierarchy'))
    expect(rowOf('#2')?.getAttribute('data-compact')).toBe('true')
    const treeBadge = rowOf('#2')?.querySelector('[data-testid="agent-state"]')
    expect(treeBadge?.getAttribute('data-agent-state')).toBe('waiting')
    expect(treeBadge?.querySelector('[data-testid="agent-state-label"]')?.textContent).toBe(
      'Waiting for you',
    )
    expect(treeBadge?.querySelector('[data-testid="agent-state-time"]')?.textContent).toBe(
      '2 hours ago',
    )

    await click(button('layout-flat'))
    const select = mustFind('sort-key') as HTMLSelectElement
    const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set
    await act(async () => {
      setValue?.call(select, 'updated')
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await flush()

    expect(rowOf('#2')?.getAttribute('data-compact')).toBe('true')
    const flatBadge = rowOf('#2')?.querySelector('[data-testid="agent-state"]')
    expect(flatBadge?.getAttribute('data-agent-state')).toBe('waiting')
    expect(flatBadge?.querySelector('[data-testid="agent-state-label"]')?.textContent).toBe(
      'Waiting for you',
    )
    expect(flatBadge?.querySelector('[data-testid="agent-state-time"]')?.textContent).toBe(
      '2 hours ago',
    )
  })
})
