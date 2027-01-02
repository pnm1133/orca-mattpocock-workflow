import { describe, expect, it } from 'vitest'

import type { TicketStatus } from './classify.ts'
import type { LinkedPullRequest } from './ticket.ts'
import { branchNamesTicket, workProgressMap, workProgressOf, type WorkProgressTicket } from './work-progress.ts'

const NONE: ReadonlySet<string> = new Set()

function pr(state: 'open' | 'merged', draft?: boolean, number = 1): LinkedPullRequest {
  return {
    number,
    url: `https://example.test/pull/${String(number)}`,
    state,
    ...(draft === undefined ? {} : { draft }),
  }
}

function ticket(
  linkedPullRequests?: readonly LinkedPullRequest[],
  extra: Partial<WorkProgressTicket & { readonly labels: readonly string[] }> = {},
): WorkProgressTicket & { readonly labels: readonly string[] } {
  return {
    ref: '#29',
    number: 29,
    status: 'ready' satisfies TicketStatus,
    labels: [],
    ...(linkedPullRequests === undefined ? {} : { linkedPullRequests }),
    ...extra,
  }
}

describe('workProgressOf', () => {
  it('open draft is in progress', () => {
    expect(workProgressOf(ticket([pr('open', true)]), NONE)).toBe('in-progress')
  })

  it('open non-draft is ready to close', () => {
    expect(workProgressOf(ticket([pr('open', false)]), NONE)).toBe('ready-to-close')
  })

  it('merged is ready to close, with or without a draft flag', () => {
    expect(workProgressOf(ticket([pr('merged')]), NONE)).toBe('ready-to-close')
    expect(workProgressOf(ticket([pr('merged', true)]), NONE)).toBe('ready-to-close')
  })

  it('an open link without the draft flag counts as a draft', () => {
    expect(workProgressOf(ticket([pr('open')]), NONE)).toBe('in-progress')
  })

  it('any open draft beats a merged or ready pull request', () => {
    expect(workProgressOf(ticket([pr('open', true, 1), pr('merged', undefined, 2)]), NONE)).toBe('in-progress')
    expect(workProgressOf(ticket([pr('open', false, 1), pr('open', true, 2)]), NONE)).toBe('in-progress')
  })

  it('factory-claimed no longer marks a ticket as in progress', () => {
    expect(workProgressOf(ticket(undefined, { labels: ['factory-claimed'] }), NONE)).toBeUndefined()
    expect(workProgressOf(ticket(undefined, { labels: ['factory', 'factory-claimed'] }), NONE)).toBeUndefined()
    expect(workProgressOf(ticket([pr('open', true)], { labels: ['factory-claimed'] }), NONE)).toBe('in-progress')
    expect(workProgressOf(ticket([pr('open', false)], { labels: ['factory-claimed'] }), NONE)).toBe('ready-to-close')
    expect(workProgressOf(ticket(undefined, { labels: ['factory-claimed'] }), new Set(['feat/29-x']))).toBe('in-progress')
  })

  it('no pull request and no matching branch gives nothing', () => {
    expect(workProgressOf(ticket(), NONE)).toBeUndefined()
    expect(workProgressOf(ticket([]), NONE)).toBeUndefined()
  })

  it('closed and blocked tickets give nothing', () => {
    for (const status of ['closed', 'blocked'] as const) {
      expect(workProgressOf(ticket([pr('open', true)], { status }), NONE)).toBeUndefined()
    }
  })
})

describe('workProgressMap', () => {
  it('maps refs with a value and leaves out the rest', () => {
    const map = workProgressMap(
      [
        ticket([pr('open', true)], { ref: '#1' }),
        ticket([pr('merged')], { ref: '#2' }),
        ticket(undefined, { ref: '#3' }),
      ],
      NONE,
    )
    expect(map).toEqual({ '#1': 'in-progress', '#2': 'ready-to-close' })
    expect(Object.keys(map)).not.toContain('#3')
  })
})

describe('branchNamesTicket', () => {
  it('accepts the four branch shapes', () => {
    expect(branchNamesTicket('feat/29', 29)).toBe(true)
    expect(branchNamesTicket('bugfix/29-fix-x', 29)).toBe(true)
    expect(branchNamesTicket('pnm1133/issue-29', 29)).toBe(true)
    expect(branchNamesTicket('pnm1133/issue-29-loading-spinner', 29)).toBe(true)
  })

  it('accepts ticket-<number> branches, with or without a prefix', () => {
    expect(branchNamesTicket('ticket-29', 29)).toBe(true)
    expect(branchNamesTicket('ticket-29-review-fixes', 29)).toBe(true)
    expect(branchNamesTicket('pnm1133/ticket-29', 29)).toBe(true)
    expect(branchNamesTicket('pnm1133/ticket-29-worktree-signal', 29)).toBe(true)
  })

  it('rejects look-alikes of ticket-<number> branches', () => {
    expect(branchNamesTicket('ticket-29', 2)).toBe(false)
    expect(branchNamesTicket('ticket-290-x', 29)).toBe(false)
    expect(branchNamesTicket('ticket-029', 29)).toBe(false)
    expect(branchNamesTicket('ticket-29x', 29)).toBe(false)
    expect(branchNamesTicket('my-ticket-29', 29)).toBe(false)
    expect(branchNamesTicket('pnm1133/my-ticket-29', 29)).toBe(false)
    expect(branchNamesTicket('ticket-x', 29)).toBe(false)
  })

  it('rejects look-alikes', () => {
    expect(branchNamesTicket('feat/29', 2)).toBe(false)
    expect(branchNamesTicket('feat/290-x', 29)).toBe(false)
    expect(branchNamesTicket('feat/029', 29)).toBe(false)
    expect(branchNamesTicket('feat/29x', 29)).toBe(false)
    expect(branchNamesTicket('issue-29-x', 29)).toBe(false)
    expect(branchNamesTicket('feat/issue-x', 29)).toBe(false)
  })
})

describe('workProgressOf with worktrees', () => {
  const FEAT = new Set(['feat/29-x'])

  it('a matching branch and no pull request is in progress', () => {
    expect(workProgressOf(ticket(), FEAT)).toBe('in-progress')
    expect(workProgressOf(ticket([]), FEAT)).toBe('in-progress')
  })

  it('a ready pull request stays ready to close', () => {
    expect(workProgressOf(ticket([pr('open', false)]), FEAT)).toBe('ready-to-close')
    expect(workProgressOf(ticket([pr('merged')]), FEAT)).toBe('ready-to-close')
  })

  it('closed and blocked tickets give nothing', () => {
    for (const status of ['closed', 'blocked'] as const) {
      expect(workProgressOf(ticket(undefined, { status }), FEAT)).toBeUndefined()
    }
  })

  it('a local markdown ticket never matches', () => {
    expect(workProgressOf(ticket(undefined, { number: null }), new Set(['feat/null', 'feat/0']))).toBeUndefined()
  })

  it('a branch of another ticket gives nothing', () => {
    expect(workProgressOf(ticket(), new Set(['feat/290-x', 'main']))).toBeUndefined()
  })
})
