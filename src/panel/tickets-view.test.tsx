// @vitest-environment happy-dom
import { renderToStaticMarkup } from 'react-dom/server'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MESSAGES } from '../protocol/i18n.ts'
import type { TicketSnapshot, WorkspaceSnapshot } from '../protocol/tracker.ts'
import type { SnapshotRequestState } from './snapshot-request.ts'
import { PeopleFilterRow, TicketsView } from './tickets-view.tsx'
import {
  button,
  click,
  find,
  flush,
  keyDown,
  mustFind,
  pointerDown,
  render as mount,
  setupDom,
  teardownDom,
  typeInto,
} from './dom-test-support.ts'
import { makeSnapshot, makeTicket } from './ticket-detail-test-support.ts'
import { createPanelClient } from './transport.ts'

const ZH = MESSAGES['zh-CN']
const NOW = Date.parse('2026-06-01T00:00:00Z')

function render(
  people: { readonly assignedToMe: boolean; readonly createdByMe: boolean },
  viewer: string | null = 'cnzgray',
): string {
  return renderToStaticMarkup(
    <PeopleFilterRow
      viewer={viewer}
      people={people}
      counts={{ assignedToMe: 3, createdByMe: 2 }}
      onToggle={() => undefined}
      onClear={() => undefined}
    />,
  )
}

describe('人员筛选行', () => {
  it('当前用户为 null 时整行不渲染', () => {
    expect(render({ assignedToMe: false, createdByMe: false }, null)).toBe('')
  })

  it('渲染两个带计数的开关与当前身份', () => {
    const markup = render({ assignedToMe: false, createdByMe: false })

    expect(markup).toContain(`aria-label="${ZH['tickets.people.group']}"`)
    expect(markup).toContain(`data-testid="people-assigned"`)
    expect(markup).toContain(`data-testid="people-created"`)
    expect(markup).toContain(ZH['tickets.people.assigned'])
    expect(markup).toContain(ZH['tickets.people.created'])
    expect(markup).toContain('@cnzgray')
    expect(markup.split('aria-pressed="false"').length - 1).toBe(2)
    expect(markup).toContain('>3<')
    expect(markup).toContain('>2<')
  })

  it('两个开关都关时不显示「清除」', () => {
    const markup = render({ assignedToMe: false, createdByMe: false })

    expect(markup).not.toContain('data-testid="people-clear"')
    expect(markup).not.toContain(ZH['tickets.people.clear'])
  })

  it('任一开关打开时显示「清除」，并标记对应的按下状态', () => {
    const markup = render({ assignedToMe: true, createdByMe: false })

    expect(markup).toContain('data-testid="people-clear"')
    expect(markup).toContain(ZH['tickets.people.clear'])
    expect(markup).toMatch(/data-testid="people-assigned"[^>]*aria-pressed="true"/u)
    expect(markup).toMatch(/data-testid="people-created"[^>]*aria-pressed="false"/u)
  })

  it('两个都开时两个开关都按下，清除仍然只出现一次', () => {
    const markup = render({ assignedToMe: true, createdByMe: true })

    expect(markup.split('aria-pressed="true"').length - 1).toBe(2)
    expect(markup.split('data-testid="people-clear"').length - 1).toBe(1)
  })

  it('悬停说明写清计数按当前状态筛选统计', () => {
    const markup = render({ assignedToMe: false, createdByMe: false })

    expect(markup).toContain(`title="${ZH['tickets.people.assignedHint']}"`)
    expect(markup).toContain(`title="${ZH['tickets.people.createdHint']}"`)
    expect(ZH['tickets.people.assignedHint']).toContain('状态筛选')
  })

  it('身份说明带完整登录名', () => {
    const markup = render({ assignedToMe: false, createdByMe: false })

    expect(markup).toContain(`title="${ZH['tickets.people.viewerHint'].replace('{login}', 'cnzgray')}"`)
  })
})

/** 菜单测试的默认工单：有创建人和更新时间，便于同时验证四个开关。 */
function menuTicket(overrides: Partial<TicketSnapshot> = {}): TicketSnapshot {
  return makeTicket({
    assignees: [{ login: 'alice', displayName: null, avatarUrl: null }],
    author: { login: 'alice', displayName: 'Alice', avatarUrl: null },
    createdAt: '2026-05-01T00:00:00Z',
    updatedAt: '2026-05-02T00:00:00Z',
    ...overrides,
  })
}

function view(
  options: {
    readonly backend?: WorkspaceSnapshot['backend']
    readonly hierarchy?: WorkspaceSnapshot['hierarchy']
    readonly tickets?: readonly TicketSnapshot[]
    readonly onOpenTicket?: (ticket: TicketSnapshot) => void
    readonly request?: (name: string, input: unknown) => Promise<unknown>
    readonly workspaceRoot?: string
    readonly onOpenEnvCheck?: () => void
    readonly onCopy?: (text: string) => void
  } = {},
) {
  const snapshot = makeSnapshot({
    tickets: options.tickets ?? [menuTicket()],
    ...(options.backend === undefined ? {} : { backend: options.backend }),
    ...(options.hierarchy === undefined ? {} : { hierarchy: options.hierarchy }),
  })
  const request: SnapshotRequestState = {
    snapshot,
    error: null,
    refreshError: null,
    phase: 'ready',
    refresh: () => undefined,
    refreshFull: () => undefined,
    applyRefresh: () => undefined,
    applyWrite: () => undefined,
    appending: false,
    loadMore: () => undefined,
  }
  return (
    <TicketsView
      client={createPanelClient(
        options.request ?? (() => Promise.reject(new Error('菜单测试不应发请求'))),
      )}
      workspaceRoot={options.workspaceRoot ?? '/workspace'}
      copy={{
        canCopy: true,
        copy: (text) => {
          options.onCopy?.(text)
          return Promise.resolve({ outcome: 'copied', reason: null })
        },
      }}
      now={() => NOW}
      request={request}
      onOpenEnvCheck={options.onOpenEnvCheck ?? (() => undefined)}
      onOpenTicket={options.onOpenTicket ?? (() => undefined)}
    />
  )
}

describe('布局切换与移除行内显示按钮', () => {
  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
    Reflect.deleteProperty(window, 'orca')
  })

  it('不再渲染行内显示按钮，平铺与父子布局按钮仍在同一分组且可切换', async () => {
    await mount(
      view({
        hierarchy: 'native',
        tickets: [
          menuTicket({ ref: '#1', number: 1, title: 'Parent' }),
          menuTicket({ ref: '#2', number: 2, title: 'Child', parent: '#1' }),
        ],
      }),
    )

    expect(find('display-settings')).toBeNull()
    expect(find('display-menu')).toBeNull()

    const flat = button('layout-flat')
    const tree = button('layout-hierarchy')
    const group = flat.closest('[role="group"]')
    if (group === null) throw new Error('layout toggle is not inside a group')
    expect(group.getAttribute('aria-label')).toBe(ZH['tickets.layoutGroup'])
    expect(
      [...group.querySelectorAll('button')].map((item) => item.getAttribute('data-testid')),
    ).toEqual(['layout-flat', 'layout-hierarchy'])
    expect(mustFind('loaded-total').parentElement?.contains(flat)).toBe(true)
    expect(mustFind('sort-key').parentElement?.contains(flat)).toBe(false)

    expect(flat.getAttribute('aria-pressed')).toBe('true')
    expect(tree.getAttribute('aria-pressed')).toBe('false')

    await click(tree)
    expect(flat.getAttribute('aria-pressed')).toBe('false')
    expect(tree.getAttribute('aria-pressed')).toBe('true')
    expect(find('ticket-collapse')).not.toBeNull()

    await click(flat)
    expect(flat.getAttribute('aria-pressed')).toBe('true')
    expect(tree.getAttribute('aria-pressed')).toBe('false')
    expect(find('ticket-collapse')).toBeNull()
  })
})

describe('关键词搜索', () => {
  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
    Reflect.deleteProperty(window, 'orca')
  })

  const SEARCH_TICKETS: readonly TicketSnapshot[] = [
    menuTicket({ ref: '#1', number: 1, title: 'Gitea 登录' }),
    menuTicket({ ref: '#2', number: 2, title: 'GitLab 附件' }),
    menuTicket({ ref: '#3', number: 3, title: '快照缓存', labels: ['panel'] }),
  ]

  function rowRefs(): readonly (string | null)[] {
    return [...document.querySelectorAll('[data-testid="ticket-row"]')].map((row) =>
      row.getAttribute('data-ref'),
    )
  }

  function searchBox(): HTMLInputElement {
    const input = mustFind('ticket-search')
    if (!(input instanceof HTMLInputElement)) throw new Error('ticket-search is not an input')
    return input
  }

  async function openSearch(): Promise<void> {
    await click(button('ticket-search-trigger'))
  }

  it('搜索框默认收起，点放大镜进入搜索模式并聚焦', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))

    expect(find('ticket-search')).toBeNull()
    expect(button('ticket-search-trigger')).not.toBeNull()

    await openSearch()

    expect(find('ticket-search-trigger')).toBeNull()
    // 控件组整体换成输入壳，行高不变、列表不移动。
    expect(find('layout-flat')).toBeNull()
    expect(document.activeElement).toBe(searchBox())
    expect(searchBox().getAttribute('aria-label')).toBe(ZH['tickets.search.label'])
    expect(searchBox().getAttribute('placeholder')).toBe(ZH['tickets.search.placeholder'])
  })

  it('输入后只保留命中的行', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))
    await openSearch()

    expect(rowRefs()).toEqual(['#1', '#2', '#3'])

    await typeInto(searchBox(), 'gitea')

    expect(searchBox().value).toBe('gitea')
    expect(rowRefs()).toEqual(['#1'])
  })

  it('无命中显示带关键词的空态，清除按钮恢复列表并保留输入壳', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))
    await openSearch()
    await typeInto(searchBox(), 'nope')

    expect(rowRefs()).toEqual([])
    expect(mustFind('empty').textContent).toBe(
      ZH['tickets.emptySearch'].replace('{keyword}', 'nope'),
    )

    await click(button('ticket-search-clear'))

    expect(searchBox().value).toBe('')
    expect(rowRefs()).toEqual(['#1', '#2', '#3'])
    expect(find('ticket-search')).not.toBeNull()
  })

  it('Esc 退出搜索模式并清空关键词，焦点回到放大镜', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))
    await openSearch()
    await typeInto(searchBox(), 'gitea')
    expect(rowRefs()).toEqual(['#1'])

    await keyDown(searchBox(), 'Escape')

    expect(find('ticket-search')).toBeNull()
    expect(document.activeElement).toBe(button('ticket-search-trigger'))
    expect(find('layout-flat')).not.toBeNull()
    expect(rowRefs()).toEqual(['#1', '#2', '#3'])

    await openSearch()
    expect(searchBox().value).toBe('')
  })

  it('点搜索模式外收起并清空关键词', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))
    await openSearch()
    await typeInto(searchBox(), 'gitea')

    await pointerDown(document.body)

    expect(find('ticket-search')).toBeNull()
    expect(find('layout-flat')).not.toBeNull()
    expect(rowRefs()).toEqual(['#1', '#2', '#3'])
  })

  it('⌘F 打开搜索并聚焦输入框', async () => {
    await mount(view({ tickets: SEARCH_TICKETS }))

    await keyDown(window, 'f', { metaKey: true })

    expect(find('ticket-search')).not.toBeNull()
    expect(document.activeElement).toBe(searchBox())
  })

  it('切换工作区清空关键词并恢复列表', async () => {
    await mount(view({ tickets: SEARCH_TICKETS, workspaceRoot: '/first' }))
    await openSearch()
    await typeInto(searchBox(), 'gitea')
    expect(rowRefs()).toEqual(['#1'])

    await mount(view({ tickets: SEARCH_TICKETS, workspaceRoot: '/second' }))

    expect(find('ticket-search')).toBeNull()
    expect(rowRefs()).toEqual(['#1', '#2', '#3'])
  })

  it('搜索不改变已加载计数，也不发起请求', async () => {
    const request = vi.fn(() => Promise.reject(new Error('搜索不应发请求')))
    await mount(view({ tickets: SEARCH_TICKETS, request }))
    const loaded = mustFind('loaded-total').textContent
    // Mounting asks for the skill state once; only the search itself must stay local.
    request.mockClear()

    await openSearch()
    await typeInto(searchBox(), 'gitea')

    expect(request).not.toHaveBeenCalled()
    expect(mustFind('loaded-total').textContent).toBe(loaded)
  })
})

const resolution = (extra: object) => async () => ({
  ok: true,
  result: { style: 'claude', source: 'default', ...extra },
})

describe('intake skill warning', () => {
  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
    Reflect.deleteProperty(window, 'orca')
  })

  it('names the missing skills and opens the environment check', async () => {
    const onOpenEnvCheck = vi.fn()
    await mount(view({ request: resolution({ missingIntakeSkills: ['matt-feature', 'matt-bug'] }), onOpenEnvCheck }))
    await flush()

    const warning = button('intake-skill-missing')
    expect(warning.textContent).toContain(ZH['tickets.skillMissing'])
    expect(warning.title).toBe(
      ZH['tickets.skillMissingHint'].replace('{skills}', 'matt-feature, matt-bug'),
    )
    await click(warning)
    expect(onOpenEnvCheck).toHaveBeenCalledOnce()
  })

  it.each([
    [{}, '/matt-feature', '/matt-bug'],
    [{ style: 'codex' }, '$matt-feature', '$matt-bug'],
    [{ style: 'codex', plugins: ['mattpocock-skills'] }, '$matt-feature', '$matt-bug'],
  ])('intake buttons with %o copy %s and %s', async (extra, featureCommand, bugCommand) => {
    const copied: string[] = []
    await mount(view({ request: resolution(extra), onCopy: (text) => copied.push(text) }))
    await click(button('new-feature'))
    await click(button('new-bug'))
    await flush()

    expect(copied.map((text) => text.split('\n')[0])).toEqual([featureCommand, bugCommand])
  })

  it('stays quiet when the skills are installed', async () => {
    await mount(view({ request: resolution({}) }))
    await flush()

    expect(find('new-feature')).not.toBeNull()
    expect(find('intake-skill-missing')).toBeNull()
  })
})

describe('ticket badge commands', () => {
  beforeEach(() => {
    setupDom()
  })

  afterEach(async () => {
    await teardownDom()
    Reflect.deleteProperty(window, 'orca')
  })

  const BADGE_TICKETS: readonly TicketSnapshot[] = [
    menuTicket({
      ref: '#1',
      number: 1,
      category: 'enhancement',
      skillAction: 'implement',
      skillActionReason: 'ready-for-agent',
    }),
    menuTicket({
      ref: '#6',
      number: 6,
      category: 'enhancement',
      skillAction: 'implement-spec',
      skillActionReason: 'ready-for-agent',
    }),
    menuTicket({
      ref: '#2',
      number: 2,
      category: 'bug',
      skillAction: 'diagnose',
      skillActionReason: 'bug',
    }),
    menuTicket({
      ref: '#3',
      number: 3,
      category: 'bug',
      skillAction: 'triage',
      skillActionReason: 'needs-triage',
    }),
    menuTicket({
      ref: '#4',
      number: 4,
      category: 'enhancement',
      skillAction: 'triage',
      skillActionReason: 'needs-triage',
    }),
    menuTicket({
      ref: '#5',
      number: 5,
      category: null,
      skillAction: 'triage',
      skillActionReason: 'untriaged',
    }),
  ]

  function badgeOf(ref: string): HTMLButtonElement {
    const node = document.querySelector(`[data-testid="skill-badge"][data-ref="${ref}"]`)
    if (!(node instanceof HTMLButtonElement)) {
      throw new Error(`expected skill badge for ${ref}`)
    }
    return node
  }

  async function copyAllBadges(extra: object): Promise<string[]> {
    const copied: string[] = []
    await mount(
      view({
        tickets: BADGE_TICKETS,
        request: resolution(extra),
        onCopy: (text) => copied.push(text),
      }),
    )
    for (const ticket of BADGE_TICKETS) {
      await click(badgeOf(ticket.ref))
    }
    await flush()
    return copied
  }

  it('copies the same Matt Pocock commands in a harness repo as in one without it', async () => {
    const plain = await copyAllBadges({})
    const withHarness = await copyAllBadges({ harness: true, featureChain: true })

    expect(plain).toEqual([
      '/implement #1',
      '/implement-spec #6',
      '/diagnosing-bugs #2',
      '/triage #3',
      '/triage #4',
      '/triage #5',
    ])
    expect(badgeOf('#6').textContent).toContain('implement-spec')
    expect(badgeOf('#1').textContent).toContain('implement')
    expect(badgeOf('#1').textContent).not.toContain('implement-spec')
    expect(withHarness).toEqual(plain)
    for (const command of withHarness) {
      expect(command).not.toContain('supervise-')
    }
  })

  it.each([
    [
      {
        style: 'codex',
        plugins: ['mattpocock-skills'],
      },
      [
        '$mattpocock-skills:implement #1',
        '$mattpocock-skills:implement-spec #6',
        '$mattpocock-skills:diagnosing-bugs #2',
        '$mattpocock-skills:triage #3',
        '$mattpocock-skills:triage #4',
        '$mattpocock-skills:triage #5',
      ],
    ],
    [
      { style: 'codex', plugins: [] },
      [
        '$implement #1',
        '$implement-spec #6',
        '$diagnosing-bugs #2',
        '$triage #3',
        '$triage #4',
        '$triage #5',
      ],
    ],
  ])('keeps the Codex prefix and plugin namespace for %o', async (extra, expected) => {
    expect(await copyAllBadges(extra)).toEqual(expected)
  })
})
