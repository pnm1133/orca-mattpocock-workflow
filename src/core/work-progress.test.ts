import { describe, expect, it } from 'vitest'

import type { TicketStatus } from './classify.ts'
import type { LinkedPullRequest } from './ticket.ts'
import { workProgressMap, workProgressOf, type WorkProgressTicket } from './work-progress.ts'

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
  extra: Partial<WorkProgressTicket> = {},
): WorkProgressTicket {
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

  it('factory-claimed with no pull request is in progress', () => {
    expect(workProgressOf(ticket(undefined, { labels: ['factory-claimed'] }), NONE)).toBe('in-progress')
  })

  it('a ready pull request beats factory-claimed', () => {
    expect(workProgressOf(ticket([pr('open', false)], { labels: ['factory-claimed'] }), NONE)).toBe('ready-to-close')
  })

  it('no pull request and no label gives nothing', () => {
    expect(workProgressOf(ticket(), NONE)).toBeUndefined()
    expect(workProgressOf(ticket([]), NONE)).toBeUndefined()
  })

  it('closed and blocked tickets give nothing', () => {
    for (const status of ['closed', 'blocked'] as const) {
      expect(workProgressOf(ticket([pr('open', true)], { status }), NONE)).toBeUndefined()
      expect(workProgressOf(ticket(undefined, { status, labels: ['factory-claimed'] }), NONE)).toBeUndefined()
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
