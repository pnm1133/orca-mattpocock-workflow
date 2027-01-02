import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type { TicketSnapshot, WorkProgressMap } from '../protocol/tracker.ts'
import { ROW_BADGE_LABEL_KEYS } from './ticket-visuals.tsx'
import { TicketList } from './ticket-list.tsx'
import { buildTicketRows } from './ticket-tree.ts'
import { createPanelClient } from './transport.ts'
import { DEFAULT_ROW_FIELDS } from './view-preference.ts'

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
        manualSkills={{
          load: () => new Promise(() => undefined),
          copy: async () => ({ outcome: 'copied', reason: null }),
        }}
        now={Date.parse('2026-06-01T00:00:00Z')}
        backend="github"
        workspaceRoot="/workspace"
        rowFields={DEFAULT_ROW_FIELDS}
        client={createPanelClient(() => Promise.reject(new Error('no request while rendering')))}
        onOpenEnvCheck={() => undefined}
        onPick={() => undefined}
        onSkillAction={() => undefined}
        onToggleCollapse={() => undefined}
        workProgress={workProgress}
      />
  )
}

function badges(markup: string): readonly string[] {
  return [...markup.matchAll(/data-testid="row-badge"[^>]*>.*?<\/span>([^<]*)<\/span>/gu)].map(
    (match) => match[1] ?? '',
  )
}

describe('row work progress badge', () => {
  const tickets = [ticket(1), ticket(2), ticket(3)]
  const map: WorkProgressMap = { '#1': 'in-progress', '#2': 'ready-to-close' }

  // The panel renders Simplified Chinese until the host language arrives.
  it('shows both badge texts in Simplified Chinese', () => {
    expect(badges(render(tickets, map))).toEqual(['进行中', '待关闭', MESSAGES['zh-CN']['status.ready']])
  })

  it('has both badge texts in English and Simplified Chinese, from the glossary terms', () => {
    expect(MESSAGES.en[ROW_BADGE_LABEL_KEYS['in-progress']]).toBe('In progress')
    expect(MESSAGES.en[ROW_BADGE_LABEL_KEYS['ready-to-close']]).toBe('Ready to close')
    expect(MESSAGES['zh-CN'][ROW_BADGE_LABEL_KEYS['in-progress']]).toBe('进行中')
    expect(MESSAGES['zh-CN'][ROW_BADGE_LABEL_KEYS['ready-to-close']]).toBe('待关闭')
  })

  it('shows the ticket status on every row when the result had no map', () => {
    expect(badges(render(tickets, undefined))).toEqual(Array(3).fill(MESSAGES['zh-CN']['status.ready']))
  })

  it('keeps Closed above work progress', () => {
    const closed = ticket(2, { status: 'closed', state: 'closed' })

    expect(badges(render([closed], { '#2': 'ready-to-close' }))).toEqual([MESSAGES['zh-CN']['status.closed']])
  })

  it.each([
    ['ready-to-close', '待关闭'],
    ['in-progress', '进行中'],
    [undefined, '阻塞'],
  ] as const)('a blocked row with progress %s reads %s and still cannot start work', (progress, badge) => {
    const blocked = ticket(1, {
      status: 'blocked',
      openBlockers: 1,
      skillAction: 'none',
      skillActionReason: 'blocked',
    })

    const markup = render([blocked], progress === undefined ? {} : { '#1': progress })

    expect(badges(markup)).toEqual([badge])
    expect(markup).not.toContain('data-testid="skill-badge"')
    expect(markup).toMatch(/<button[^>]*data-testid="worktree-create"[^>]* disabled=""/u)
  })

  it('removes the command button from a Ready to close row only', () => {
    const markup = render(tickets, map)

    expect(markup.match(/data-testid="skill-badge" data-ref="([^"]+)"/gu)).toEqual([
      'data-testid="skill-badge" data-ref="#1"',
      'data-testid="skill-badge" data-ref="#3"',
    ])
  })

  it('still shows a reason badge on a Ready to close row', () => {
    const reason = ticket(2, { skillAction: 'none', skillActionReason: 'ready-for-human' })

    const markup = render([reason], { '#2': 'ready-to-close' })

    expect(markup).toContain('data-testid="action-reason"')
    expect(markup).not.toContain('data-testid="skill-badge"')
  })
})
