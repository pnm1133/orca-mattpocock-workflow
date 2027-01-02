import { describe, expect, it } from 'vitest'

import type { TicketActionReason } from '../protocol/labels.ts'
import type {
  LinkedPullRequest,
  TicketSnapshot,
  TicketStatus,
  WorkProgress,
  WorkProgressMap,
} from '../protocol/tracker.ts'
import { ACTION_GROUP_ORDER, actionGroupOf, groupTickets } from './action-group.ts'
import { nextStepOf } from './next-step-text.ts'

function ticket(number: number, overrides: Partial<TicketSnapshot> = {}): TicketSnapshot {
  return {
    ref: `#${String(number)}`,
    number,
    title: `Ticket ${String(number)}`,
    state: 'open',
    category: null,
    status: 'ready',
    labels: [],
    author: null,
    assignees: [],
    skillAction: 'implement',
    skillActionReason: 'ready-for-agent',
    createdAt: '2026-05-01T00:00:00Z',
    updatedAt: '2026-05-02T00:00:00Z',
    openBlockers: 0,
    ...overrides,
  }
}

function withReason(reason: TicketActionReason, status: TicketStatus = 'open'): TicketSnapshot {
  return ticket(1, { skillActionReason: reason, status })
}

function pr(number: number, state: 'open' | 'merged', draft?: boolean): LinkedPullRequest {
  return {
    number,
    url: `https://example.test/pull/${String(number)}`,
    state,
    ...(draft === undefined ? {} : { draft }),
  }
}

describe('actionGroupOf', () => {
  it('puts closed first, whatever the progress says', () => {
    expect(actionGroupOf(ticket(1, { status: 'closed', state: 'closed' }), 'ready-to-close')).toBe('closed')
  })

  it('lets work progress beat blocked, and blocked beat the reason', () => {
    expect(actionGroupOf(withReason('blocked', 'blocked'), 'ready-to-close')).toBe('needs-you')
    expect(actionGroupOf(withReason('blocked', 'blocked'), 'in-progress')).toBe('in-progress')
    expect(actionGroupOf(withReason('needs-triage', 'blocked'), undefined)).toBe('blocked')
  })

  it('maps work progress', () => {
    expect(actionGroupOf(ticket(1), 'ready-to-close')).toBe('needs-you')
    expect(actionGroupOf(ticket(1), 'in-progress')).toBe('in-progress')
  })

  it.each<[TicketActionReason, string]>([
    ['wontfix', 'needs-you'],
    ['ready-for-human', 'needs-you'],
    ['needs-triage', 'needs-you'],
    ['needs-info', 'needs-you'],
    ['untriaged', 'needs-you'],
    ['wayfinder', 'needs-you'],
    ['ready-for-agent', 'ready'],
    ['bug', 'ready'],
  ])('maps reason %s to %s when there is no progress', (reason, group) => {
    expect(actionGroupOf(withReason(reason), undefined)).toBe(group)
  })

  it('lets a triage reason beat ready-for-agent', () => {
    expect(actionGroupOf(withReason('needs-triage'), undefined)).toBe('needs-you')
  })
})

describe('groupTickets', () => {
  const tickets = [
    ticket(1, { status: 'closed', state: 'closed', skillActionReason: 'closed' }),
    ticket(2),
    ticket(3, { status: 'blocked', skillActionReason: 'blocked' }),
    ticket(4, { skillActionReason: 'ready-for-human' }),
    ticket(5),
    ticket(6, { skillActionReason: 'bug' }),
  ]
  const map: WorkProgressMap = { '#2': 'in-progress', '#5': 'ready-to-close' }

  it('orders groups, orders by number inside, and leaves empty groups out', () => {
    const groups = groupTickets(tickets, map, 'asc')

    expect(groups.map((g) => [g.group, g.tickets.map((x) => x.ref)])).toEqual([
      ['needs-you', ['#4', '#5']],
      ['in-progress', ['#2']],
      ['ready', ['#6']],
      ['blocked', ['#3']],
      ['closed', ['#1']],
    ])
    expect(groupTickets([ticket(9)], undefined, 'asc').map((g) => g.group)).toEqual(['ready'])
  })

  it('reverses both the groups and the numbers inside when descending', () => {
    const groups = groupTickets(tickets, map, 'desc')

    expect(groups.map((g) => g.group)).toEqual(['closed', 'blocked', 'ready', 'in-progress', 'needs-you'])
    expect(groups[4]?.tickets.map((x) => x.ref)).toEqual(['#5', '#4'])
  })

  it('exports the screen order', () => {
    expect(ACTION_GROUP_ORDER).toEqual(['needs-you', 'in-progress', 'ready', 'blocked', 'closed'])
  })
})

describe('nextStepOf', () => {
  const step = (t: TicketSnapshot, p?: WorkProgress) => nextStepOf(t, p)

  it('has no line on a closed ticket', () => {
    expect(step(ticket(1, { status: 'closed', state: 'closed' }))).toBeNull()
  })

  it('names the open blockers on a blocked ticket', () => {
    expect(step(ticket(1, { status: 'blocked', openBlockers: 2 }))).toEqual({
      id: 'nextStep.blocked',
      params: { n: 2 },
    })
  })

  it('follows work progress on a blocked ticket', () => {
    const done = ticket(1, { status: 'blocked', openBlockers: 1, linkedPullRequests: [pr(50, 'open', false)] })
    expect(step(done, 'ready-to-close')).toEqual({ id: 'nextStep.reviewMerge', params: { n: 50 } })
    const started = ticket(1, { status: 'blocked', openBlockers: 1 })
    expect(step(started, 'in-progress')).toEqual({ id: 'nextStep.worktree' })
  })

  it('asks for review on an open PR, taking the first open one', () => {
    const t = ticket(1, { linkedPullRequests: [pr(7, 'merged'), pr(9, 'open', false), pr(8, 'open', false)] })
    expect(step(t, 'ready-to-close')).toEqual({ id: 'nextStep.reviewMerge', params: { n: 9 } })
  })

  it('asks to close when only merged PRs exist, naming the first', () => {
    const t = ticket(1, { linkedPullRequests: [pr(4, 'merged'), pr(3, 'merged')] })
    expect(step(t, 'ready-to-close')).toEqual({ id: 'nextStep.mergedClose', params: { n: 4 } })
  })

  it('names the first draft PR on an in-progress ticket, a missing flag counting as draft', () => {
    const t = ticket(1, { linkedPullRequests: [pr(5, 'open', false), pr(6, 'open'), pr(2, 'open', true)] })
    expect(step(t, 'in-progress')).toEqual({ id: 'nextStep.draftPr', params: { n: 6 } })
  })

  it('maps an in-progress ticket without a draft PR to worktree, even with factory-claimed', () => {
    expect(step(ticket(1, { labels: ['factory-claimed'] }), 'in-progress')).toEqual({ id: 'nextStep.worktree' })
    expect(step(ticket(1), 'in-progress')).toEqual({ id: 'nextStep.worktree' })
  })

  it.each<[TicketActionReason, string]>([
    ['wontfix', 'nextStep.wontfix'],
    ['ready-for-human', 'nextStep.byHand'],
    ['needs-triage', 'nextStep.triage'],
    ['untriaged', 'nextStep.triage'],
    ['wayfinder', 'nextStep.wayfinder'],
    ['needs-info', 'nextStep.needsInfo'],
    ['ready-for-agent', 'nextStep.readyForAgent'],
    ['bug', 'nextStep.readyForAgent'],
  ])('maps reason %s to %s without progress', (reason, id) => {
    expect(step(withReason(reason))).toEqual({ id })
  })
})
