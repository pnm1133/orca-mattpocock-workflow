import { describe, expect, it } from 'vitest'

import { decideSkillAction, withSkillActions } from './skill-action.ts'
import type { Ticket, TicketLabelNames } from './ticket.ts'

const NAMES: TicketLabelNames = {
  readyForAgent: 'ready-for-agent',
  needsTriage: 'needs-triage',
  needsInfo: 'needs-info',
  readyForHuman: 'ready-for-human',
  wontfix: 'wontfix',
  bug: 'bug',
  enhancement: 'enhancement',
}

function ticket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    ref: '#1',
    number: 1,
    title: '一张票',
    state: 'open',
    labels: [],
    author: null,
    assignees: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    openBlockers: 0,
    ...overrides,
  }
}

describe('技能动作判定', () => {
  it('已关闭的票不提供注入，即使带可接标签或 wontfix', () => {
    expect(
      decideSkillAction(
        ticket({ state: 'closed', labels: ['ready-for-agent', 'enhancement'] }),
        NAMES,
      ),
    ).toEqual({ skillAction: 'none', skillActionReason: 'closed' })
  })

  it('有未关闭阻塞的票不提供注入，阻塞优先于状态标签', () => {
    expect(
      decideSkillAction(
        ticket({
          labels: ['ready-for-agent', 'enhancement'],
          openBlockers: 2,
        }),
        NAMES,
      ),
    ).toEqual({ skillAction: 'none', skillActionReason: 'blocked' })
  })

  it('wontfix 优先于可接与分类标签', () => {
    expect(
      decideSkillAction(ticket({ labels: ['wontfix', 'ready-for-agent', 'bug'] }), NAMES),
    ).toEqual({ skillAction: 'none', skillActionReason: 'wontfix' })
  })

  it('ready-for-human 优先于可接与分类标签', () => {
    expect(
      decideSkillAction(
        ticket({ labels: ['ready-for-human', 'ready-for-agent', 'enhancement'] }),
        NAMES,
      ),
    ).toEqual({ skillAction: 'none', skillActionReason: 'ready-for-human' })
  })

  it('needs-triage 指向 triage，优先于 needs-info', () => {
    expect(decideSkillAction(ticket({ labels: ['needs-info', 'needs-triage'] }), NAMES)).toEqual({
      skillAction: 'triage',
      skillActionReason: 'needs-triage',
    })
  })

  it('needs-info 指向 triage', () => {
    expect(decideSkillAction(ticket({ labels: ['needs-info'] }), NAMES)).toEqual({
      skillAction: 'triage',
      skillActionReason: 'needs-info',
    })
  })

  it('可接的缺陷指向先诊断，bug 与 enhancement 同时出现时按 bug', () => {
    expect(
      decideSkillAction(ticket({ labels: ['ready-for-agent', 'enhancement', 'bug'] }), NAMES),
    ).toEqual({ skillAction: 'diagnose', skillActionReason: 'bug' })
  })

  it('可接的需求指向按规格实现', () => {
    expect(
      decideSkillAction(ticket({ labels: ['ready-for-agent', 'enhancement'] }), NAMES),
    ).toEqual({ skillAction: 'implement', skillActionReason: 'ready-for-agent' })
  })

  it('可接但没有分类标签时仍然指向实现', () => {
    expect(decideSkillAction(ticket({ labels: ['ready-for-agent'] }), NAMES)).toEqual({
      skillAction: 'implement',
      skillActionReason: 'ready-for-agent',
    })
  })

  it('没有 triage 标签的开放票落到先分流，例如本地 Markdown 工单', () => {
    expect(decideSkillAction(ticket({ labels: ['Blocked by: #1'] }), NAMES)).toEqual({
      skillAction: 'triage',
      skillActionReason: 'untriaged',
    })
  })

  it.each(['map', 'research', 'prototype', 'grilling', 'task'])(
    'a wayfinder:%s ticket goes to wayfinder, not triage',
    (type) => {
      expect(decideSkillAction(ticket({ labels: [`wayfinder:${type}`] }), NAMES)).toEqual({
        skillAction: 'wayfinder',
        skillActionReason: 'wayfinder',
      })
    },
  )

  it('closed, blocked and explicit triage labels win over a wayfinder label', () => {
    const reason = (overrides: Partial<Ticket>) =>
      decideSkillAction(ticket({ labels: ['wayfinder:grilling'], ...overrides }), NAMES)
        .skillActionReason
    expect(reason({ state: 'closed' })).toBe('closed')
    expect(reason({ openBlockers: 1 })).toBe('blocked')
    expect(reason({ labels: ['wayfinder:grilling', 'needs-triage'] })).toBe('needs-triage')
    expect(reason({ labels: ['wayfinder:task', 'ready-for-agent'] })).toBe('ready-for-agent')
  })

  it('批量附加动作时保持输入顺序', () => {
    const result = withSkillActions(
      [
        ticket({ number: 2, labels: ['ready-for-agent', 'bug'] }),
        ticket({ number: 1, state: 'closed', labels: [] }),
      ],
      NAMES,
    )

    expect(result.map((item) => [item.number, item.skillAction, item.skillActionReason])).toEqual([
      [2, 'diagnose', 'bug'],
      [1, 'none', 'closed'],
    ])
  })

  it('带 subIssueCount > 0 的可接需求指向 implement-spec，为 0 或缺失时仍是 implement', () => {
    expect(
      decideSkillAction(
        ticket({ labels: ['ready-for-agent', 'enhancement'], subIssueCount: 2 }),
        NAMES,
      ),
    ).toEqual({ skillAction: 'implement-spec', skillActionReason: 'ready-for-agent' })

    expect(
      decideSkillAction(
        ticket({ labels: ['ready-for-agent', 'enhancement'], subIssueCount: 0 }),
        NAMES,
      ),
    ).toEqual({ skillAction: 'implement', skillActionReason: 'ready-for-agent' })
  })

  it('批量判定时，有子工单（含已关闭子工单）的可接票指向 implement-spec，无子工单仍指向 implement', () => {
    const result = withSkillActions(
      [
        ticket({ ref: '#10', number: 10, labels: ['ready-for-agent', 'enhancement'] }),
        ticket({ ref: '#11', number: 11, parent: '#10', labels: ['ready-for-agent'] }),
        ticket({ ref: '#20', number: 20, labels: ['ready-for-agent'] }),
        ticket({ ref: '#21', number: 21, state: 'closed', parent: '#20', labels: [] }),
        ticket({ ref: '#30', number: 30, parent: '#30', labels: ['ready-for-agent'] }),
        ticket({ ref: '#40', number: 40, labels: ['ready-for-agent'], subIssueCount: 3 }),
      ],
      NAMES,
    )

    expect(result.map((item) => [item.ref, item.skillAction, item.skillActionReason])).toEqual([
      ['#10', 'implement-spec', 'ready-for-agent'],
      ['#11', 'implement', 'ready-for-agent'],
      ['#20', 'implement-spec', 'ready-for-agent'],
      ['#21', 'none', 'closed'],
      ['#30', 'implement', 'ready-for-agent'],
      ['#40', 'implement-spec', 'ready-for-agent'],
    ])
  })

  it('有子工单的本地 Markdown 规格票同样指向 implement-spec', () => {
    const spec = '.scratch/auth/issues/01-spec.md'
    const child = '.scratch/auth/issues/02-task.md'
    const result = withSkillActions(
      [
        ticket({ ref: spec, number: null, labels: ['ready-for-agent'] }),
        ticket({ ref: child, number: null, parent: spec, labels: ['ready-for-agent'] }),
      ],
      NAMES,
    )

    expect(result.map((item) => [item.ref, item.skillAction])).toEqual([
      [spec, 'implement-spec'],
      [child, 'implement'],
    ])
  })

  it('缺陷、阻塞、已关闭或非可接票即使有子工单也不改判为 implement-spec', () => {
    const result = withSkillActions(
      [
        ticket({ ref: '#1', number: 1, labels: ['ready-for-agent', 'bug'], subIssueCount: 2 }),
        ticket({ ref: '#2', number: 2, labels: ['ready-for-agent'], openBlockers: 1, subIssueCount: 2 }),
        ticket({ ref: '#3', number: 3, state: 'closed', labels: ['ready-for-agent'], subIssueCount: 2 }),
        ticket({ ref: '#4', number: 4, labels: ['needs-triage'], subIssueCount: 2 }),
        ticket({ ref: '#5', number: 5, labels: ['wayfinder:map'], subIssueCount: 2 }),
      ],
      NAMES,
    )

    expect(result.map((item) => [item.ref, item.skillAction, item.skillActionReason])).toEqual([
      ['#1', 'diagnose', 'bug'],
      ['#2', 'none', 'blocked'],
      ['#3', 'none', 'closed'],
      ['#4', 'triage', 'needs-triage'],
      ['#5', 'wayfinder', 'wayfinder'],
    ])
  })
})

describe('Factory labels are ignored', () => {
  const decide = (labels: string[], overrides: Partial<Ticket> = {}) =>
    decideSkillAction(ticket({ labels, ...overrides }), NAMES)

  it('a ticket with factory or factory-claimed gets the same decision as one without it', () => {
    for (const extra of [['factory'], ['factory-claimed'], ['factory', 'factory-claimed']]) {
      expect(decide([...extra, 'ready-for-agent', 'enhancement'])).toEqual(
        decide(['ready-for-agent', 'enhancement']),
      )
      expect(decide([...extra, 'ready-for-agent', 'bug'])).toEqual(
        decide(['ready-for-agent', 'bug']),
      )
      expect(decide([...extra, 'needs-triage'])).toEqual(decide(['needs-triage']))
      expect(decide([...extra, 'ready-for-human'])).toEqual(decide(['ready-for-human']))
      expect(decide(extra, { state: 'closed' })).toEqual(decide([], { state: 'closed' }))
      expect(decide([...extra, 'ready-for-agent'], { openBlockers: 1 })).toEqual(
        decide(['ready-for-agent'], { openBlockers: 1 }),
      )
    }
  })
})
