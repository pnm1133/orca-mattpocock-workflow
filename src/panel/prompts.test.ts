import { describe, expect, it } from 'vitest'

import {
  manualSkillPrompt,
  manualSkillPrompts,
  newBugPrompt,
  newFeaturePrompt,
  ticketPrompt,
} from './prompts.ts'
import { createTranslator, type Translate } from './i18n.ts'

/** 只关心命令行的测试：把槽位原样回显成键名。 */
const t = ((id: string) => id) as unknown as Translate

describe('面板提示词', () => {
  it('Claude Code 写法是斜杠命令加工单引用', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'claude')).toBe('/implement #40')
  })

  it('omp 写法是 /skill: 命令加工单引用', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'omp')).toBe(
      '/skill:implement #40',
    )
  })

  it('Codex 写法是 $ 提及加工单引用', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'codex')).toBe('$implement #40')
  })

  it('a wayfinder ticket copies the wayfinder skill', () => {
    const target = { ref: '#58', skillAction: 'wayfinder' } as const
    expect(ticketPrompt(target, 'claude')).toBe('/wayfinder #58')
    expect(ticketPrompt(target, 'codex', ['mattpocock-skills'])).toBe(
      '$mattpocock-skills:wayfinder #58',
    )
  })

  it.each([
    ['implement', '/implement #40', '/skill:implement #40', '$implement #40'],
    [
      'implement-spec',
      '/implement-spec #40',
      '/skill:implement-spec #40',
      '$implement-spec #40',
    ],
    ['diagnose', '/diagnosing-bugs #40', '/skill:diagnosing-bugs #40', '$diagnosing-bugs #40'],
    ['triage', '/triage #40', '/skill:triage #40', '$triage #40'],
  ] as const)(
    '%s copies the Matt Pocock command for every client style',
    (skillAction, claude, omp, codex) => {
      const target = { ref: '#40', skillAction } as const
      expect(ticketPrompt(target, 'claude')).toBe(claude)
      expect(ticketPrompt(target, 'omp')).toBe(omp)
      expect(ticketPrompt(target, 'codex')).toBe(codex)
    },
  )

  it('不可开工的票没有提示词', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'none' }, 'omp')).toBeNull()
  })

  it.each([
    ['claude', '/research #40'],
    ['omp', '/skill:research #40'],
    ['codex', '$research #40'],
  ] as const)('%s 写法的手动技能手势带票号', (style, expected) => {
    expect(manualSkillPrompt(t, '#40', 'research', style)).toBe(expected)
  })

  it.each(['codebase-design', 'prototype'])('%s keeps the gesture plus reference only', (skill) => {
    expect(manualSkillPrompt(createTranslator('en'), '#40', skill, 'claude')).toBe(`/${skill} #40`)
  })

  it.each([
    ['en', 'claude', '#13', '/wait-what Read ticket #13 and explain it'],
    ['en', 'omp', '#13', '/skill:wait-what Read ticket #13 and explain it'],
    ['zh-CN', 'codex', '#13', '$wait-what 阅读工单 #13 并讲解它'],
    ['en', 'claude', 'docs/tickets/a.md', '/wait-what Read ticket docs/tickets/a.md and explain it'],
  ] as const)('wait-what in %s with %s asks to explain %s', (locale, style, ref, expected) => {
    expect(manualSkillPrompt(createTranslator(locale), ref, 'wait-what', style)).toBe(expected)
  })

  it('builds the prompt of every manual skill for one ticket, keyed by skill id', () => {
    const en = createTranslator('en')
    expect(manualSkillPrompts(en, '#40', 'codex', ['mattpocock-skills'])).toEqual({
      research: '$mattpocock-skills:research #40',
      codebaseDesign: '$mattpocock-skills:codebase-design #40',
      prototype: '$mattpocock-skills:prototype #40',
      waitWhat: '$mattpocock-skills:wait-what Read ticket #40 and explain it',
    })
  })

  it('入池提示词在 Claude Code 下是命令加槽位', () => {
    const feature = newFeaturePrompt(t, 'claude')
    expect(feature.split('\n')[0]).toBe('/matt-feature')
    expect(feature.split('\n')[1]).toBe('')
    const bug = newBugPrompt(t, 'claude')
    expect(bug.split('\n')[0]).toBe('/matt-bug')
    expect(bug.split('\n')[1]).toBe('')
  })

  it('omp 只展开命令名后紧跟空格的那一条命令', () => {
    const bug = newBugPrompt(t, 'omp')
    // 名字到第一个空格为止：命令名后必须紧跟一个空格，槽位在它之后。
    expect(bug.startsWith('/skill:matt-bug ')).toBe(true)
    expect(bug.split(' ')[0]).toBe('/skill:matt-bug')
    const feature = newFeaturePrompt(t, 'omp')
    expect(feature.startsWith('/skill:matt-feature ')).toBe(true)
    expect(feature.split(' ')[0]).toBe('/skill:matt-feature')
  })

  it('Codex 的入池提示词用 $ 提及', () => {
    expect(newFeaturePrompt(t, 'codex').split('\n')[0]).toBe('$matt-feature')
    expect(newBugPrompt(t, 'codex').split('\n')[0]).toBe('$matt-bug')
  })
})

describe('插件命名空间', () => {
  const plugins = ['mattpocock-skills', 'agent-harness']

  it('matt 技能带 mattpocock-skills 插件名，不带 agent-harness 前缀', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'codex', plugins)).toBe(
      '$mattpocock-skills:implement #40',
    )
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement-spec' }, 'codex', plugins)).toBe(
      '$mattpocock-skills:implement-spec #40',
    )
    expect(ticketPrompt({ ref: '#40', skillAction: 'diagnose' }, 'codex', plugins)).toBe(
      '$mattpocock-skills:diagnosing-bugs #40',
    )
    expect(ticketPrompt({ ref: '#40', skillAction: 'triage' }, 'codex', plugins)).toBe(
      '$mattpocock-skills:triage #40',
    )
    expect(manualSkillPrompt(t, '#40', 'research', 'codex', plugins)).toBe(
      '$mattpocock-skills:research #40',
    )
    expect(manualSkillPrompt(createTranslator('en'), '#40', 'wait-what', 'codex', plugins)).toBe(
      '$mattpocock-skills:wait-what Read ticket #40 and explain it',
    )
  })

  it('没装成插件的技能保持裸名', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'triage' }, 'codex', ['agent-harness'])).toBe(
      '$triage #40',
    )
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'codex', ['agent-harness'])).toBe(
      '$implement #40',
    )
    expect(
      ticketPrompt({ ref: '#40', skillAction: 'implement-spec' }, 'codex', ['agent-harness']),
    ).toBe('$implement-spec #40')
    expect(ticketPrompt({ ref: '#40', skillAction: 'diagnose' }, 'codex', ['agent-harness'])).toBe(
      '$diagnosing-bugs #40',
    )
  })
})
