// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import manifest from '../../orca-plugin.json' with { type: 'json' }
import {
  FLOW_COMMANDS,
  FLOW_DIAGRAMS,
  HARNESS_FLOW_DIAGRAMS,
  type FlowCommand,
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
  settleWith,
  setupDom,
  teardownDom,
} from './dom-test-support.ts'
import { HelpView, type HelpViewProps } from './help-view.tsx'

/** 默认 context 是中文，测试按中文目录断言。 */
const ZH = MESSAGES['zh-CN']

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

type HelpClient = HelpViewProps['client']

/** A worker that gives each workspace its own answer. */
function clientWith(answers: Readonly<Record<string, Partial<SkillCommandResolution>>>): HelpClient {
  return {
    skillCommand: async (root) => ({
      ok: true,
      result: { style: 'claude', source: 'default', ...answers[root ?? ''] },
    }),
  }
}

function render(initialDiagramId?: string): string {
  const props = {
    client: clientWith({}),
    workspaceRoot: '/repo',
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

  it('「实现之后」先评审再写 PR，两个命令都停，终态不停', () => {
    const markup = render('after-implement')

    const afterImplement = ZH['flow.diagram.after-implement.title']
    const intakeTriage = ZH['flow.diagram.intake-triage.title']
    const merged = ZH['flow.node.after-implement.merged']

    expect(count(markup, 'role="img"')).toBe(1)
    expect(markup).toContain(`aria-label="${afterImplement}"`)
    expect(markup).not.toContain(`aria-label="${intakeTriage}"`)
    expect(markup.indexOf('data-command="code-review"')).toBeLessThan(
      markup.indexOf('data-command="pr"'),
    )
    expect(markup).not.toContain('mattwf-code-review')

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
    const shown = new Set(shownCommands([...FLOW_DIAGRAMS, ...HARNESS_FLOW_DIAGRAMS]))

    expect([...shown].sort()).toEqual(Object.keys(FLOW_COMMANDS).sort())
  })

  it('需求链同时展示 implement-spec 与 implement，并写清各自何时使用', () => {
    const markup = render('feature-chain')

    const specNode = commandNode(markup, 'implement-spec')
    const ticketNode = commandNode(markup, 'implement')
    expect(specNode).toContain('data-owner="matt"')
    expect(specNode).toContain('data-stops="false"')
    expect(ticketNode).toContain('data-owner="matt"')
    expect(ticketNode).toContain('data-stops="false"')

    const diagram = FLOW_DIAGRAMS.find((entry) => entry.id === 'feature-chain')
    const lastRow = diagram?.rows.at(-1)
    expect(lastRow?.nodes.map((node) => node.command)).toEqual(['implementSpec', 'implement'])
    for (const node of lastRow?.nodes ?? []) {
      expect(node.noteKey).not.toBeNull()
      if (node.noteKey !== null) {
        expect(markup).toContain(ZH[node.noteKey])
        expect(MESSAGES.en[node.noteKey].length).toBeGreaterThan(0)
      }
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
    expect(render()).toMatch(new RegExp(`data-testid="plugin-version"[^>]*>v${escapeRegExp(manifest.version)}<`, 'u'))
  })
})

describe('Workflow help follows the harness of the workspace', () => {
  const HARNESS = { harness: true, featureChain: true } as const
  const MATT_TABS = [
    'intake-triage',
    'feature-chain',
    'bug-chain',
    'choose-interview',
    'after-implement',
  ]
  const HARNESS_TABS = ['harness-intake', 'harness-interview', 'harness-feature', 'harness-bug']

  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
  })

  function view(client: HelpClient, workspaceRoot: string | undefined) {
    return <HelpView client={client} workspaceRoot={workspaceRoot} onBack={() => undefined} />
  }

  function tabs(): readonly string[] {
    return [...mustFind('help-view').querySelectorAll('[role="tab"]')].map((tab) =>
      tab.id.replace('flow-tab-', ''),
    )
  }

  /** Each row of a harness diagram, with `skill step` for a command and the label for a state. */
  function outline(id: string): readonly (readonly string[])[] {
    const diagram = HARNESS_FLOW_DIAGRAMS.find((entry) => entry.id === id)
    if (diagram === undefined) throw new Error(`missing diagram ${id}`)
    return diagram.rows.map((row) =>
      row.nodes.map((node) => {
        if (node.command !== null) {
          const command: FlowCommand = FLOW_COMMANDS[node.command]
          return `${command.name} ${command.step ?? ''}`
        }
        if (node.state === null) return ''
        return 'label' in node.state ? node.state.label : node.state.key
      }),
    )
  }

  it('shows exactly the four harness flows with the feature chain', async () => {
    await mount(view(clientWith({ '/harness': HARNESS }), '/harness'))
    await flush()

    expect(tabs()).toEqual(HARNESS_TABS)
    expect(mustFind('help-view').textContent).toContain(ZH['help.harness.intro'])
    expect(mustFind('help-view').textContent).not.toContain(ZH['help.intro'])
    expect(mustFind('legend-harness').textContent).toBe(ZH['help.legend.harness'])
    expect(find('legend-plugin')).toBeNull()
    expect(find('legend-matt')).toBeNull()
  })

  it('has the steps of the four agent-harness skills', () => {
    expect(outline('harness-intake')).toEqual([
      ['supervise-intake file'],
      ['needs-triage'],
      ['supervise-intake triage'],
      ['ready-for-agent', 'ready-for-human', 'needs-info', 'wontfix'],
    ])
    expect(outline('harness-interview')).toEqual([
      ['flow.node.choose-interview.state'],
      ['supervise-interview grill', 'supervise-interview wayfinder'],
      ['supervise-interview to-spec'],
    ])
    expect(outline('harness-feature')).toEqual([
      ['supervise-feature file'],
      ['needs-triage'],
      [
        'supervise-feature triage',
        'supervise-feature grill',
        'supervise-feature wayfinder',
        'supervise-feature to-spec',
      ],
      ['supervise-feature to-spec'],
      ['supervise-feature to-tickets'],
      ['supervise-feature implement'],
      ['flow.node.harness.pullRequest'],
    ])
    expect(outline('harness-bug')).toEqual([
      ['supervise-bug file'],
      ['needs-triage'],
      ['supervise-bug triage'],
      ['supervise-bug diagnose', 'supervise-bug implement'],
      ['supervise-bug implement'],
      ['flow.node.harness.pullRequest'],
    ])
  })

  it('shows the skill and the step on every command node, and every one stops', async () => {
    await mount(view(clientWith({ '/harness': HARNESS }), '/harness'))
    await flush()

    for (const diagram of HARNESS_FLOW_DIAGRAMS) {
      await click(mustFind(`flow-tab-${diagram.id}`))
      const nodes = [...mustFind('flow-diagrams').querySelectorAll('g[data-command]')]
      const expected = shownCommands([diagram]).map((id): FlowCommand => FLOW_COMMANDS[id])

      expect(nodes).toHaveLength(expected.length)
      nodes.forEach((node, index) => {
        const lines = [...node.querySelectorAll('text')].map((text) => text.textContent)
        expect(lines.slice(0, 2)).toEqual([expected[index]?.name, expected[index]?.step])
        expect(node.getAttribute('data-owner')).toBe('harness')
        expect(node.getAttribute('data-stops')).toBe('true')
      })
    }
  })

  it('keeps every text line inside its node', async () => {
    await mount(view(clientWith({ '/harness': HARNESS }), '/harness'))
    await flush()

    for (const diagram of HARNESS_FLOW_DIAGRAMS) {
      await click(mustFind(`flow-tab-${diagram.id}`))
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

  it.each<[string, HelpClient, string | undefined]>([
    ['no harness', clientWith({}), '/repo'],
    [
      'an older harness or an unreadable manifest',
      clientWith({ '/repo': { harness: true } }),
      '/repo',
    ],
    ['an unknown workspace', clientWith({}), undefined],
    [
      'a failed worker call',
      { skillCommand: async () => ({ ok: false, error: { code: 'internal', message: 'down' } }) },
      '/repo',
    ],
    [
      'an unavailable worker',
      {
        skillCommand: async () => {
          throw new Error('no worker')
        },
      },
      '/repo',
    ],
  ])('keeps the matt flows for %s', async (_case, client, root) => {
    await mount(view(client, root))
    await flush()

    expect(tabs()).toEqual(MATT_TABS)
    expect(mustFind('help-view').textContent).toContain(ZH['help.intro'])
    expect(find('legend-plugin')).not.toBeNull()
    expect(find('legend-matt')).not.toBeNull()
    expect(find('legend-harness')).toBeNull()
  })

  it('shows the matching set after each workspace change', async () => {
    const client = clientWith({ '/harness': HARNESS })
    for (const [root, expected] of [
      ['/harness', HARNESS_TABS],
      ['/repo', MATT_TABS],
      ['/harness', HARNESS_TABS],
    ] as const) {
      await mount(view(client, root))
      await flush()
      expect(tabs()).toEqual(expected)
    }
  })

  it('never shows the answer of the previous workspace', async () => {
    const pending = new Map<string, () => void>()
    const client: HelpClient = {
      skillCommand: (root) =>
        new Promise((resolve) => {
          pending.set(root ?? '', () => {
            resolve({
              ok: true,
              result: {
                style: 'claude',
                source: 'default',
                ...(root === '/harness' ? HARNESS : {}),
              },
            })
          })
        }),
    }
    const answer = (root: string) =>
      settleWith(() => {
        pending.get(root)?.()
      })

    await mount(view(client, '/harness'))
    await answer('/harness')
    await flush()
    expect(tabs()).toEqual(HARNESS_TABS)

    // The new workspace has not answered yet.
    await mount(view(client, '/repo'))
    expect(tabs()).toEqual(MATT_TABS)

    // A late answer for the workspace that is no longer open.
    await mount(view(client, '/harness'))
    await mount(view(client, '/other'))
    await answer('/harness')
    await flush()
    expect(tabs()).toEqual(MATT_TABS)
  })

  it('keeps the manual skills section the same', async () => {
    const client = clientWith({ '/harness': HARNESS })
    await mount(view(client, '/repo'))
    await flush()
    const matt = mustFind('manual-skills-help').outerHTML

    await mount(view(client, '/harness'))
    await flush()
    expect(tabs()).toEqual(HARNESS_TABS)
    expect(mustFind('manual-skills-help').outerHTML).toBe(matt)
  })
})
