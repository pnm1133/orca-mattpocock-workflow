import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type { TicketSnapshot, WorkProgressMap } from '../protocol/tracker.ts'
import { TicketList } from './ticket-list.tsx'
import { buildTicketRows } from './ticket-tree.ts'

const ZH = MESSAGES['zh-CN']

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

function render(
  tickets: readonly TicketSnapshot[],
  workProgress: WorkProgressMap | undefined,
): string {
  return renderToStaticMarkup(
    <TicketList
      rows={buildTicketRows(tickets, 'flat', new Set())}
      layout="flat"
      emptyText="empty"
      copied={null}
      now={Date.parse('2026-06-01T00:00:00Z')}
      workspaceRoot="/workspace"
      onPick={() => undefined}
      onSkillAction={() => undefined}
      onToggleCollapse={() => undefined}
      workProgress={workProgress}
    />,
  )
}

function nextSteps(markup: string): readonly string[] {
  return [...markup.matchAll(/data-testid="next-step"[^>]*>([^<]*)<\/span>/gu)].map(
    (match) => match[1] ?? '',
  )
}

describe('row work progress on ungrouped compact rows', () => {
  const tickets = [
    ticket(1),
    ticket(2, {
      linkedPullRequests: [
        { number: 20, url: 'https://github.com/acme/repo/pull/20', state: 'open', draft: false },
      ],
    }),
    ticket(3),
  ]
  const map: WorkProgressMap = { '#1': 'in-progress', '#2': 'ready-to-close' }

  it('shows the next-step line from work progress or status', () => {
    expect(nextSteps(render(tickets, map))).toEqual([
      ZH['nextStep.worktree'],
      ZH['nextStep.reviewMerge'].replace('{n}', '20'),
      ZH['nextStep.readyForAgent'],
    ])
  })

  it('shows the ticket next-step line when the result had no map', () => {
    expect(nextSteps(render(tickets, undefined))).toEqual(Array(3).fill(ZH['nextStep.readyForAgent']))
  })

  it('keeps Closed above work progress and shows the closed line on ungrouped rows', () => {
    const closed = ticket(2, { status: 'closed', state: 'closed' })

    expect(nextSteps(render([closed], { '#2': 'ready-to-close' }))).toEqual([ZH['status.closed']])
  })

  it.each([
    ['ready-to-close', ZH['nextStep.reviewMerge'].replace('{n}', '20')],
    ['in-progress', ZH['nextStep.worktree']],
    [undefined, ZH['nextStep.blocked'].replace('{n}', '1')],
  ] as const)(
    'a blocked row with progress %s shows "%s" and still offers no command or worktree control',
    (progress, expected) => {
      const blocked = ticket(1, {
        status: 'blocked',
        openBlockers: 1,
        skillAction: 'none',
        skillActionReason: 'blocked',
        ...(progress === 'ready-to-close'
          ? {
              linkedPullRequests: [
                {
                  number: 20,
                  url: 'https://github.com/acme/repo/pull/20',
                  state: 'open',
                  draft: false,
                },
              ],
            }
          : {}),
      })

      const markup = render([blocked], progress === undefined ? {} : { '#1': progress })

      expect(nextSteps(markup)).toEqual([expected])
      expect(markup).not.toContain('data-testid="skill-badge"')
      expect(markup).not.toContain('data-testid="worktree-create"')
    },
  )

  it('removes the command button from a Ready to close row only', () => {
    const markup = render(tickets, map)

    expect(markup.match(/data-testid="skill-badge" data-ref="([^"]+)"/gu)).toEqual([
      'data-testid="skill-badge" data-ref="#1"',
      'data-testid="skill-badge" data-ref="#3"',
    ])
  })

  it('never shows a reason badge on compact rows', () => {
    const reason = ticket(2, { skillAction: 'none', skillActionReason: 'ready-for-human' })

    const markup = render([reason], { '#2': 'ready-to-close' })

    expect(markup).not.toContain('data-testid="action-reason"')
    expect(markup).not.toContain('data-testid="skill-badge"')
  })
})
