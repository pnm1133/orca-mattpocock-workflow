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

  it('a wayfinder ticket copies the wayfinder skill, also in a harness repo', () => {
    const target = { ref: '#58', skillAction: 'wayfinder' } as const
    expect(ticketPrompt(target, 'claude')).toBe('/wayfinder #58')
    expect(ticketPrompt(target, 'claude', true)).toBe('/wayfinder #58')
    expect(ticketPrompt(target, 'codex', false, ['mattpocock-skills'])).toBe(
      '$mattpocock-skills:wayfinder #58',
    )
  })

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
    const prompt = newFeaturePrompt(t, 'claude')
    expect(prompt.split('\n')[0]).toBe('/mattwf-dev-feature')
    expect(prompt.split('\n')[1]).toBe('')
  })

  it('omp 只展开命令名后紧跟空格的那一条命令', () => {
    const prompt = newBugPrompt(t, 'omp')
    // 名字到第一个空格为止：命令名后必须紧跟一个空格，槽位在它之后。
    expect(prompt.startsWith('/skill:mattwf-dev-bug ')).toBe(true)
    expect(prompt.split(' ')[0]).toBe('/skill:mattwf-dev-bug')
  })

  it('Codex 的入池提示词用 $ 提及', () => {
    expect(newBugPrompt(t, 'codex').split('\n')[0]).toBe('$mattwf-dev-bug')
  })

  it.each([
    ['implement', '/supervise-feature #40'],
    ['diagnose', '/supervise-bug #40'],
  ] as const)('harness repo: %s copies %s', (skillAction, expected) => {
    expect(ticketPrompt({ ref: '#40', skillAction }, 'claude', true)).toBe(expected)
  })

  it.each([
    ['bug', '/supervise-bug #40 triage'],
    ['enhancement', '/supervise-feature #40 triage'],
    [null, '/supervise-intake #40 triage'],
  ] as const)('harness repo: triage of a %s ticket copies %s', (category, expected) => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'triage', category }, 'claude', true)).toBe(
      expected,
    )
  })

  it('harness repo: triage without a category in the target is an intake', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'triage' }, 'claude', true)).toBe(
      '/supervise-intake #40 triage',
    )
  })

  it('harness repo: triage keeps the client prefix and the plugin namespace', () => {
    const target = { ref: '#40', skillAction: 'triage', category: 'bug' } as const
    expect(ticketPrompt(target, 'codex', true)).toBe('$supervise-bug #40 triage')
    expect(ticketPrompt(target, 'omp', true)).toBe('/skill:supervise-bug #40 triage')
    expect(ticketPrompt(target, 'codex', true, ['agent-harness'])).toBe(
      '$agent-harness:supervise-bug #40 triage',
    )
  })

  it('a repository without the harness keeps /triage', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'triage', category: 'bug' }, 'claude')).toBe(
      '/triage #40',
    )
  })

  it('a harness with the feature chain starts supervise-feature for a new feature', () => {
    expect(newFeaturePrompt(t, 'claude', true).split('\n')[0]).toBe('/supervise-feature')
    expect(newFeaturePrompt(t, 'omp', true).startsWith('/skill:supervise-feature ')).toBe(true)
  })

  it('harness repo: keeps the client prefix', () => {
    expect(ticketPrompt({ ref: '#40', skillAction: 'implement' }, 'codex', true)).toBe(
      '$supervise-feature #40',
    )
  })
})

describe('插件命名空间', () => {
  const plugins = ['mattpocock-skills', 'agent-harness']

  it('matt 与 harness 技能各带自己的插件名', () => {
    const ticket = { ref: '#40', skillAction: 'implement' } as const
    expect(ticketPrompt(ticket, 'codex', false, plugins)).toBe('$mattpocock-skills:implement #40')
    expect(ticketPrompt(ticket, 'codex', true, plugins)).toBe(
      '$agent-harness:supervise-feature #40',
    )
    expect(manualSkillPrompt(t, '#40', 'research', 'codex', plugins)).toBe(
      '$mattpocock-skills:research #40',
    )
    expect(manualSkillPrompt(createTranslator('en'), '#40', 'wait-what', 'codex', plugins)).toBe(
      '$mattpocock-skills:wait-what Read ticket #40 and explain it',
    )
    expect(newFeaturePrompt(t, 'codex', true, plugins).split('\n')[0]).toBe(
      '$agent-harness:supervise-feature',
    )
  })

  it('没装成插件的技能保持裸名', () => {
    expect(
      ticketPrompt({ ref: '#40', skillAction: 'triage' }, 'codex', false, ['agent-harness']),
    ).toBe('$triage #40')
    expect(newFeaturePrompt(t, 'codex', false, plugins).split('\n')[0]).toBe('$mattwf-dev-feature')
  })
})
