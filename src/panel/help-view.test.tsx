// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import manifest from '../../orca-plugin.json' with { type: 'json' }
import {
  FLOW_COMMANDS,
  FLOW_DIAGRAMS,
  type FlowCommandId,
  type FlowDiagram,
} from '../protocol/flow.ts'
import { MANUAL_SKILL_IDS, MANUAL_SKILLS } from '../protocol/flow.ts'
import { MESSAGES } from '../protocol/i18n.ts'
import type { SkillCommandResolution } from '../protocol/skill-command.ts'
import {
  click,
  find,
  flush,
  mustFind,
  render as mount,
  setupDom,
  teardownDom,
} from './dom-test-support.ts'
import { HelpView } from './help-view.tsx'
import { LocaleProvider } from './i18n.ts'
import type { PromptCopy } from './injection.ts'
import { TaskPanel } from './task-panel.tsx'
import { makeSnapshot, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'

/** 默认 context 是中文，测试按中文目录断言。 */
const ZH = MESSAGES['zh-CN']

const COPY: PromptCopy = {
  canCopy: true,
  copy: async () => ({ outcome: 'copied', reason: null }),
}

const MANUAL_HINT_KEYS = {
  research: 'manualSkill.research',
  codebaseDesign: 'manualSkill.codebaseDesign',
  prototype: 'manualSkill.prototype',
  waitWhat: 'manualSkill.waitWhat',
} as const

/** 把目录文案嵌进正则，避免中文标点被当成元字符。 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

/** A worker that gives each workspace its own skill command answer. */
function panelClientWith(
  answers: Readonly<
    Record<string, Partial<SkillCommandResolution> & Readonly<Record<string, unknown>>>
  >,
): PanelClient {
  return {
    get: async () => ok(makeSnapshot()),
    refresh: async () => ok({ kind: 'not-modified' }),
    getDetail: async () => {
      throw new Error('unused')
    },
    getOptions: async () => ok({ labels: [], assignees: [] }),
    loadMore: async () => ok(makeSnapshot()),
    resolveBlockers: async () => ok(makeSnapshot()),
    skillCommand: async (root: string | undefined) => ({
      ok: true,
      result: { style: 'claude', source: 'default', ...answers[root ?? ''] },
    }),
  } as unknown as PanelClient
}

function render(initialDiagramId?: string): string {
  const props = {
    onBack: () => undefined,
    ...(initialDiagramId === undefined ? {} : { initialDiagramId }),
  }
  return renderToStaticMarkup(<HelpView {...props} />)
}

/** Commands that the nodes of these diagrams show. */
function shownCommands(diagrams: readonly FlowDiagram[]): readonly FlowCommandId[] {
  return diagrams.flatMap((diagram) =>
    diagram.rows.flatMap((row) =>
      row.nodes
        .map((node) => node.command)
        .filter((command): command is FlowCommandId => command !== null),
    ),
  )
}

function count(markup: string, needle: string): number {
  return markup.split(needle).length - 1
}

function commandNode(markup: string, name: string): string {
  const match = markup.match(new RegExp(`<g[^>]*data-command="${name}"[^>]*>`, 'u'))
  if (match === null) throw new Error(`缺少命令节点 ${name}`)
  return match[0]
}

describe('流程帮助', () => {
  it('默认打开第一张图，页签数量与顺序由流程定义决定', () => {
    const markup = render()
    const first = FLOW_DIAGRAMS[0]
    if (first === undefined) throw new Error('流程定义里没有图')

    expect(count(markup, 'data-testid="flow-tab-')).toBe(FLOW_DIAGRAMS.length)
    expect(markup).toContain(`aria-label="${ZH[first.titleKey]}"`)
    expect(markup).toContain(`data-testid="flow-tab-${first.id}" aria-selected="true"`)
  })

  it('入池流程图与图例使用 matt-bug 与 matt-feature 新名字', () => {
    const markup = render('intake-triage')

    expect(commandNode(markup, 'matt-bug')).toContain('data-owner="plugin"')
    expect(commandNode(markup, 'matt-feature')).toContain('data-owner="plugin"')
    expect(markup).not.toContain('mattwf-dev-')
    expect(MESSAGES['zh-CN']['help.legend.plugin']).toContain('matt-')
    expect(MESSAGES['zh-CN']['help.legend.plugin']).not.toContain('mattwf-dev-')
    expect(MESSAGES['en']['help.legend.plugin']).toContain('matt-')
    expect(MESSAGES['en']['help.legend.plugin']).not.toContain('mattwf-dev-')
  })

  it('一次只渲染一张图，图内没有可点击元素', () => {
    const markup = render()
    const start = markup.indexOf('<svg')
    const end = markup.indexOf('</svg>')
    if (start === -1 || end === -1) throw new Error('没有渲染流程图')

    const svg = markup.slice(start, end)
    expect(count(markup, 'role="img"')).toBe(1)
    expect(svg).not.toContain('<button')
    expect(svg).not.toContain('<a ')
    expect(svg).not.toContain('href=')
  })

  it('「实现之后」不把 code-review 画成 implement 或 implement-spec 后的必经步骤，仅作可选单独运行', () => {
    for (const id of ['feature-chain', 'bug-chain'] as const) {
      expect(render(id)).not.toContain('data-command="code-review"')
    }
    for (const diagram of FLOW_DIAGRAMS) {
      for (let index = 0; index < diagram.rows.length - 1; index += 1) {
        const commands = diagram.rows[index]?.nodes.map((node) => node.command) ?? []
        if (commands.includes('implement') || commands.includes('implementSpec')) {
          const laterCommands = diagram.rows
            .slice(index + 1)
            .flatMap((row) => row.nodes.map((node) => node.command))
          expect(laterCommands).not.toContain('codeReview')
        }
      }
    }

    const markup = render('after-implement')

    const afterImplement = ZH['flow.diagram.after-implement.title']
    const intakeTriage = ZH['flow.diagram.intake-triage.title']
    const reviewed = ZH['flow.node.after-implement.reviewed']
    const merged = ZH['flow.node.after-implement.merged']

    expect(count(markup, 'role="img"')).toBe(1)
    expect(markup).toContain(`aria-label="${afterImplement}"`)
    expect(markup).not.toContain(`aria-label="${intakeTriage}"`)
    expect(markup.indexOf('data-command="code-review"')).toBeLessThan(
      markup.indexOf('data-command="pr"'),
    )
    expect(markup).not.toContain('mattwf-code-review')

    const diagram = FLOW_DIAGRAMS.find((entry) => entry.id === 'after-implement')
    const reviewRow = diagram?.rows.find((row) =>
      row.nodes.some((node) => node.command === 'codeReview'),
    )
    expect(reviewRow?.nodes.length).toBe(2)
    const bypassBranch = reviewRow?.nodes.find((node) => node.command === null)
    const optionalReview = reviewRow?.nodes.find((node) => node.command === 'codeReview')
    expect(bypassBranch?.stops).toBe(false)
    expect(bypassBranch?.noteKey).not.toBeNull()
    expect(optionalReview?.noteKey).not.toBeNull()
    expect(markup).toContain(reviewed)
    if (bypassBranch?.noteKey !== undefined && bypassBranch.noteKey !== null) {
      expect(ZH[bypassBranch.noteKey]).toContain('implement')
      expect(ZH[bypassBranch.noteKey]).toContain('implement-spec')
      expect(MESSAGES.en[bypassBranch.noteKey]).toContain('implement')
      expect(MESSAGES.en[bypassBranch.noteKey]).toContain('implement-spec')
    }
    if (optionalReview?.noteKey !== undefined && optionalReview.noteKey !== null) {
      expect(ZH[optionalReview.noteKey]).toContain('可选')
      expect(MESSAGES.en[optionalReview.noteKey].toLowerCase()).toContain('optional')
    }

    for (const name of ['code-review', 'pr'] as const) {
      const node = commandNode(markup, name)
      expect(node).toContain('data-owner="matt"')
      expect(node).toContain('data-stops="true"')
    }
    expect(count(markup, 'data-testid="flow-stop"')).toBe(2)

    const terminal = markup.match(
      new RegExp(
        `<g[^>]*data-stops="false"[^>]*>(?:(?!</g>)[\\s\\S])*${escapeRegExp(merged)}(?:(?!</g>)[\\s\\S])*</g>`,
        'u',
      ),
    )
    if (terminal === null) throw new Error(`没有渲染「${merged}」终态`)
    expect(terminal[0]).not.toContain('data-testid="flow-stop"')
  })

  it('流程定义里的每条命令都出现在某张图的节点里', () => {
    const shown = new Set(shownCommands(FLOW_DIAGRAMS))

    expect([...shown].sort()).toEqual(Object.keys(FLOW_COMMANDS).sort())
  })

  it('需求链同时展示 implement-spec 与 implement，并写清各自何时使用', () => {
    const markup = render('feature-chain')

    const specNode = commandNode(markup, 'implement-spec')
    const ticketNode = commandNode(markup, 'implement')
    expect(specNode).toContain('data-owner="matt"')
    expect(specNode).toContain('data-stops="true"')
    expect(ticketNode).toContain('data-owner="matt"')
    expect(ticketNode).toContain('data-stops="true"')

    const diagram = FLOW_DIAGRAMS.find((entry) => entry.id === 'feature-chain')
    const buildRow = diagram?.rows.at(-2)
    expect(buildRow?.nodes.map((node) => node.command)).toEqual(['implementSpec', 'implement'])
    for (const node of buildRow?.nodes ?? []) {
      expect(node.noteKey).not.toBeNull()
      if (node.noteKey !== null) {
        expect(markup).toContain(ZH[node.noteKey])
        expect(MESSAGES.en[node.noteKey].length).toBeGreaterThan(0)
      }
    }
  })

  it('需求链的访谈步骤仍是 grill-with-docs', () => {
    const markup = render('feature-chain')

    expect(commandNode(markup, 'grill-with-docs')).toContain('data-owner="matt"')
  })

  it('缺陷链把 diagnosing-bugs 与 implement 画成并列的两种修法，并写清根因是否清楚', () => {
    const markup = render('bug-chain')

    expect(count(markup, 'data-command="diagnosing-bugs"')).toBe(1)
    expect(count(markup, 'data-command="implement"')).toBe(1)

    const diagnoseNode = commandNode(markup, 'diagnosing-bugs')
    const implementNode = commandNode(markup, 'implement')
    expect(diagnoseNode).toContain('data-owner="matt"')
    expect(diagnoseNode).toContain('data-stops="true"')
    expect(implementNode).toContain('data-owner="matt"')
    expect(implementNode).toContain('data-stops="true"')

    const diagram = FLOW_DIAGRAMS.find((entry) => entry.id === 'bug-chain')
    const fixRow = diagram?.rows.at(-2)
    expect(fixRow?.nodes.map((node) => node.command)).toEqual(['diagnosingBugs', 'implement'])
    for (const node of fixRow?.nodes ?? []) {
      expect(node.noteKey).not.toBeNull()
      if (node.noteKey !== null) {
        expect(markup).toContain(ZH[node.noteKey])
        expect(MESSAGES.en[node.noteKey].length).toBeGreaterThan(0)
      }
    }
    expect(MESSAGES.en['flow.node.bug-chain.diagnose'].toLowerCase()).toContain('not clear')
    expect(MESSAGES.en['flow.node.bug-chain.implement'].toLowerCase()).toContain('clear')
    expect(MESSAGES.en['flow.node.bug-chain.implement'].toLowerCase()).not.toContain('not clear')
  })

  it('ends every flow that builds something with retro, and no other flow (#104)', () => {
    const withRetro = FLOW_DIAGRAMS.filter((diagram) =>
      shownCommands([diagram]).includes('retro'),
    ).map((diagram) => diagram.id)
    expect(withRetro).toEqual(['feature-chain', 'bug-chain', 'after-implement'])

    for (const id of withRetro) {
      const lastRow = FLOW_DIAGRAMS.find((diagram) => diagram.id === id)?.rows.at(-1)
      expect(lastRow?.nodes.map((node) => node.command)).toEqual(['retro'])

      const markup = render(id)
      expect(count(markup, 'data-command="retro"')).toBe(1)
      const node = commandNode(markup, 'retro')
      expect(node).toContain('data-owner="matt"')
      // The flow ends here, so no further command is expected.
      expect(node).toContain('data-stops="false"')
      // `/retro` reads the current session, so the help says to run it before clearing.
      expect(markup).toContain(ZH['flow.node.retro'])
    }
    expect(MESSAGES.en['flow.node.retro'].toLowerCase()).toContain('before')
  })

  it('旧的 harness 页签 id 回落到第一张存在的图', () => {
    const first = FLOW_DIAGRAMS[0]
    if (first === undefined) throw new Error('流程定义里没有图')

    for (const staleId of [
      'harness-intake',
      'harness-interview',
      'harness-feature',
      'harness-bug',
    ]) {
      const markup = render(staleId)
      expect(markup).toContain(`aria-label="${ZH[first.titleKey]}"`)
      expect(markup).toContain(`data-testid="flow-tab-${first.id}" aria-selected="true"`)
    }
  })

  it('四张 harness 流程图与两套语言里的 harness 文案都已删除', () => {
    expect(FLOW_DIAGRAMS.some((diagram) => diagram.id.startsWith('harness-'))).toBe(false)
    expect(Object.values(FLOW_COMMANDS).some((cmd) => cmd.name.startsWith('supervise-'))).toBe(
      false,
    )
    for (const catalog of [MESSAGES['zh-CN'], MESSAGES.en]) {
      const keys = Object.keys(catalog)
      expect(keys.filter((key) => key.includes('harness'))).toEqual([])
    }
  })

  it('流程图下方列出手动技能目录与场景说明', () => {
    const markup = render()

    expect(markup).toContain('data-testid="manual-skills-help"')
    expect(markup).toContain(ZH['manualSkill.title'])
    expect(markup).toContain(ZH['manualSkill.help.intro'])

    for (const id of MANUAL_SKILL_IDS) {
      expect(markup).toContain(`data-manual-skill="${MANUAL_SKILLS[id].name}"`)
      expect(markup).toContain(`/${MANUAL_SKILLS[id].name}`)
      expect(markup).toContain(ZH[MANUAL_HINT_KEYS[id]])
    }
  })
})

describe('plugin version', () => {
  it('shows the manifest version in the header', () => {
    expect(render()).toMatch(
      new RegExp(`data-testid="plugin-version"[^>]*>v${escapeRegExp(manifest.version)}<`, 'u'),
    )
  })
})

describe('Workflow help shows one set of flows in every repository', () => {
  const HARNESS = { harness: true, featureChain: true } as const
  const MATT_TABS = [
    'intake-triage',
    'feature-chain',
    'bug-chain',
    'choose-interview',
    'after-implement',
  ]
  const PLUGIN_COMMANDS = new Set(['matt-bug', 'matt-feature'])

  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
  })

  function tabs(): readonly string[] {
    return [...mustFind('help-view').querySelectorAll('[role="tab"]')].map((tab) =>
      tab.id.replace('flow-tab-', ''),
    )
  }

  /** Reads every tab's command names, owners, and node labels from the rendered HelpView. */
  async function readAllTabs(): Promise<
    readonly {
      readonly id: string
      readonly nodes: readonly {
        readonly command: string | null
        readonly owner: string | null
        readonly lines: readonly (string | null)[]
      }[]
    }[]
  > {
    const result = []
    for (const id of tabs()) {
      await click(mustFind(`flow-tab-${id}`))
      const nodes = [...mustFind('flow-diagrams').querySelectorAll('g[data-stops]')].map(
        (node) => ({
          command: node.getAttribute('data-command'),
          owner: node.getAttribute('data-owner'),
          lines: [...node.querySelectorAll('text')].map((text) => text.textContent),
        }),
      )
      result.push({ id, nodes })
    }
    return result
  }

  it('shows the same tabs and steps in a repository with harness files as in one without them', async () => {
    const client = panelClientWith({ '/harness': HARNESS })

    await mount(<TaskPanel client={client} workspaceRoot="/repo" copy={COPY} />)
    await flush()
    await click(mustFind('tips'))
    await flush()
    const withoutHarnessTabs = tabs()
    const withoutHarnessSteps = await readAllTabs()
    const withoutHarnessManual = mustFind('manual-skills-help').outerHTML

    await mount(<TaskPanel client={client} workspaceRoot="/harness" copy={COPY} />)
    await flush()
    const withHarnessTabs = tabs()
    const withHarnessSteps = await readAllTabs()
    const withHarnessManual = mustFind('manual-skills-help').outerHTML

    expect(withoutHarnessTabs).toEqual(MATT_TABS)
    expect(withHarnessTabs).toEqual(withoutHarnessTabs)
    expect(withHarnessSteps).toEqual(withoutHarnessSteps)
    expect(withHarnessManual).toBe(withoutHarnessManual)
    expect(mustFind('help-view').textContent).toContain(ZH['help.intro'])
    expect(mustFind('legend-plugin').textContent).toBe(ZH['help.legend.plugin'])
    expect(mustFind('legend-matt').textContent).toBe(ZH['help.legend.matt'])
    expect(find('legend-harness')).toBeNull()
  })

  it('marks every command step as belonging to this plugin or to Matt Pocock, and keeps text inside nodes', async () => {
    await mount(<HelpView onBack={() => undefined} />)
    await flush()

    for (const diagram of FLOW_DIAGRAMS) {
      await click(mustFind(`flow-tab-${diagram.id}`))
      const commandNodes = [...mustFind('flow-diagrams').querySelectorAll('g[data-command]')]
      expect(commandNodes.length).toBeGreaterThan(0)
      for (const node of commandNodes) {
        const command = node.getAttribute('data-command')
        const expectedOwner = command !== null && PLUGIN_COMMANDS.has(command) ? 'plugin' : 'matt'
        expect(node.getAttribute('data-owner')).toBe(expectedOwner)
      }

      for (const node of mustFind('flow-diagrams').querySelectorAll('g[data-stops]')) {
        const rect = node.querySelector('rect')
        const top = Number(rect?.getAttribute('y'))
        const bottom = top + Number(rect?.getAttribute('height'))
        const baselines = [...node.querySelectorAll('text')].map((text) =>
          Number(text.getAttribute('y')),
        )
        expect(baselines).toEqual([...new Set(baselines)].sort((a, b) => a - b))
        expect(Math.min(...baselines)).toBeGreaterThan(top)
        expect(Math.max(...baselines)).toBeLessThan(bottom)
      }
    }
  })

  it.each([
    [
      'zh-CN',
      [
        {
          name: 'wait-what',
          description: '看不懂这张工单（比如 AI 写的）时，让 agent 读完它，用更直白的话讲给你听。',
        },
        {
          name: 'research',
          description:
            '需要外部依据（官方文档、API 行为、同类实现）才能决定做法时，先查证并把带出处的结论整理成仓库里的 Markdown。',
        },
        {
          name: 'prototype',
          description:
            '状态模型、业务逻辑或交互外观在纸上定不下来时，先写一个可丢弃的原型，用一个能运行或能看见的答案再讨论。',
        },
        {
          name: 'codebase-design',
          description:
            '实现前要定模块落点、接口形状或 seam 时，先用深模块词汇把设计讲清楚，再动手。',
        },
      ],
    ],
    [
      'en',
      [
        {
          name: 'wait-what',
          description:
            'When a ticket is hard to understand (an AI-written one, say), have the agent read it and explain it in plainer words.',
        },
        {
          name: 'research',
          description:
            'When the decision needs outside evidence (official docs, API behavior, a comparable implementation), research first and keep the cited findings as Markdown in the repo.',
        },
        {
          name: 'prototype',
          description:
            'When a state model, business logic or UI cannot be settled on paper, build a throwaway prototype for an answer you can run or see.',
        },
        {
          name: 'codebase-design',
          description:
            'When module placement, interface shape or a seam has to be settled before implementing, design it with the deep-module vocabulary first.',
        },
      ],
    ],
  ] as const)(
    'lists manual skills in workflow order with unchanged descriptions (%s)',
    async (locale, expected) => {
      window.orca = { locale } as unknown as NonNullable<Window['orca']>
      try {
        await mount(
          <LocaleProvider>
            <HelpView onBack={() => undefined} />
          </LocaleProvider>,
        )
        await flush()

        const items = [...mustFind('manual-skills-help').querySelectorAll('[data-manual-skill]')]
        expect(items.map((item) => item.getAttribute('data-manual-skill'))).toEqual([
          'wait-what',
          'research',
          'prototype',
          'codebase-design',
        ])
        expect(
          items.map((item) => ({
            name: item.getAttribute('data-manual-skill'),
            command: item.querySelector('code')?.textContent,
            description: item.querySelector('span')?.textContent,
          })),
        ).toEqual(
          expected.map((skill) => ({
            name: skill.name,
            command: `/${skill.name}`,
            description: skill.description,
          })),
        )
      } finally {
        delete window.orca
      }
    },
  )
})
