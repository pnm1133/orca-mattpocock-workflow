// @vitest-environment happy-dom
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { MANUAL_SKILL_IDS, MANUAL_SKILLS } from '../protocol/flow.ts'
import { MESSAGES } from '../protocol/i18n.ts'
import type { RpcResult, TicketDetail } from '../protocol/tracker.ts'
import {
  button,
  click,
  find,
  loadingIcons,
  mustFind,
  render,
  settleWith,
  setupDom,
  teardownDom,
} from './dom-test-support.ts'
import { clearDetailCache } from './detail-cache.ts'
import type { PromptCopy } from './injection.ts'
import { LocaleProvider } from './i18n.ts'
import { TicketDetailView, type TicketDetailViewProps } from './ticket-detail-view.tsx'
import {
  deferred,
  fail,
  makeDetail,
  makeSnapshot,
  makeTicket,
  ok,
} from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'

const ZH = MESSAGES['zh-CN']
const NOT_FOUND = { code: 'ticket-not-found', message: '没有这张票' } as const
const COPY: PromptCopy = {
  canCopy: true,
  copy: async () => ({ outcome: 'copied', reason: null }),
}

interface DetailClientOptions {
  readonly getDetail?: PanelClient['getDetail']
  readonly refresh?: PanelClient['refresh']
  readonly getOptions?: PanelClient['getOptions']
  readonly updateTicket?: PanelClient['updateTicket']
  readonly deleteTicket?: PanelClient['deleteTicket']
  readonly skillCommand?: PanelClient['skillCommand']
}

/** 只实现详情视图会走到的入口；其余方法不会被调用。 */
function clientWith(options: DetailClientOptions = {}): PanelClient {
  return {
    getDetail: options.getDetail ?? (async () => ok(makeDetail())),
    refresh: options.refresh ?? (async () => ok(makeSnapshot())),
    getOptions: options.getOptions ?? (async () => ok({ labels: [], assignees: [] })),
    updateTicket: options.updateTicket ?? (async () => ok({ applied: true })),
    deleteTicket: options.deleteTicket ?? (async () => ok({ deleted: true })),
    skillCommand:
      options.skillCommand ??
      (async () => ok({ style: 'claude' as const, source: 'default' as const })),
  } as unknown as PanelClient
}

function view(
  client: PanelClient,
  overrides: Partial<TicketDetailViewProps> = {},
): ReactElement {
  const ticket = makeTicket()
  return (
    <TicketDetailView
      client={client}
      workspaceRoot="/ws"
      target={{ ref: ticket.ref, number: ticket.number, ticket }}
      snapshotTickets={[ticket]}
      copy={COPY}
      backRef={null}
      onBack={() => undefined}
      onOpenBlocker={() => undefined}
      onSnapshot={() => undefined}
      baseline={null}
      onOpenEnvCheck={() => undefined}
      {...overrides}
    />
  )
}

beforeEach(() => {
  clearDetailCache()
  setupDom()
})

afterEach(async () => {
  await teardownDom()
})

describe('the loading state of the ticket detail', () => {
  const expectLoading = (): void => {
    expect(mustFind('detail-loading').textContent).toBe(ZH['detail.loading'])
    expect(loadingIcons()).toHaveLength(1)
    expect(mustFind('detail-loading').contains(loadingIcons()[0] ?? null)).toBe(true)
  }

  it('shows the icon above the loading text until the detail arrives', async () => {
    const reply = deferred<RpcResult<TicketDetail>>()
    await render(view(clientWith({ getDetail: () => reply.promise })))
    expectLoading()

    await settleWith(() => reply.resolve(ok(makeDetail())))
    expect(mustFind('detail-title').textContent).toBe('Ticket 18')
    expect(find('detail-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
  })

  it('leaves only the error when loading fails, and shows the icon again on retry', async () => {
    const first = deferred<RpcResult<TicketDetail>>()
    const second = deferred<RpcResult<TicketDetail>>()
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
    await render(view(clientWith({ getDetail })))
    expectLoading()

    await settleWith(() => first.resolve(fail(NOT_FOUND)))
    expect(mustFind('detail-load-error')).toBeTruthy()
    expect(find('detail-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)

    await click(button('detail-retry'))
    expect(getDetail).toHaveBeenCalledTimes(2)
    expect(find('detail-load-error')).toBeNull()
    expectLoading()

    await settleWith(() => second.resolve(ok(makeDetail())))
    expect(find('detail-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
  })
})

describe('工单详情刷新按钮', () => {
  it('详情加载完成后出现刷新按钮，名称与悬停说明是「刷新工单」', async () => {
    await render(view(clientWith()))

    const refresh = button('detail-refresh')
    expect(refresh.getAttribute('aria-label')).toBe(ZH['detail.refresh'])
    expect(refresh.getAttribute('title')).toBe(ZH['detail.refresh'])
    expect(refresh.disabled).toBe(false)
    expect(find('detail-retry')).toBeNull()
    expect(mustFind('detail-title').textContent).toBe('Ticket 18')
  })

  it('刷新按钮紧跟在关闭/重开之后、复制链接之前', async () => {
    const getDetail = vi.fn<PanelClient['getDetail']>(async () =>
      ok(
        makeDetail({
          url: 'https://example.com/issues/18',
          capabilities: { labels: false, assignees: false, state: true, link: true, delete: false },
        }),
      ),
    )
    await render(view(clientWith({ getDetail })))

    const state = button('detail-state-toggle')
    const refresh = button('detail-refresh')
    const copy = button('detail-copy')
    const following = Node.DOCUMENT_POSITION_FOLLOWING
    expect(state.compareDocumentPosition(refresh) & following).not.toBe(0)
    expect(refresh.compareDocumentPosition(copy) & following).not.toBe(0)
  })

  it('首次加载失败时只有「重试」，没有刷新按钮', async () => {
    await render(view(clientWith({ getDetail: async () => fail(NOT_FOUND) })))

    expect(button('detail-retry')).not.toBeNull()
    expect(find('detail-refresh')).toBeNull()
  })

  it('刷新期间保留旧内容、不出现加载占位，按钮禁用并改名', async () => {
    const next = deferred<RpcResult<TicketDetail>>()
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(ok(makeDetail({ title: '旧标题' })))
      .mockReturnValueOnce(next.promise)
    await render(view(clientWith({ getDetail })))

    const refresh = button('detail-refresh')
    // 两次点击在同一轮 act 里发出：第二次发生时按钮还没重渲染成 disabled，
    // 只有 ref 栏杆能拦住它。
    await settleWith(() => {
      refresh.click()
      refresh.click()
    })

    expect(getDetail).toHaveBeenCalledTimes(2)
    expect(find('detail-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
    expect(mustFind('detail-title').textContent).toBe('旧标题')
    expect(refresh.disabled).toBe(true)
    expect(refresh.getAttribute('aria-label')).toBe(ZH['detail.refreshing'])

    await settleWith(() => {
      next.resolve(ok(makeDetail({ title: '新标题' })))
    })
    expect(mustFind('detail-title').textContent).toBe('新标题')
    expect(refresh.disabled).toBe(false)
    expect(refresh.getAttribute('aria-label')).toBe(ZH['detail.refresh'])
  })

  it('刷新失败保留旧内容并说明原因，重试成功后错误消失、内容更新', async () => {
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(ok(makeDetail({ title: '旧标题' })))
      .mockResolvedValueOnce(fail(NOT_FOUND))
      .mockResolvedValueOnce(ok(makeDetail({ title: '新标题' })))
    await render(view(clientWith({ getDetail })))

    await click(button('detail-refresh'))

    const alert = mustFind('detail-refresh-error')
    expect(alert.getAttribute('role')).toBe('alert')
    expect(alert.textContent).toContain(
      ZH['detail.refreshFailed'].replace('{detail}', ZH['error.ticket-not-found']),
    )
    expect(mustFind('detail-title').textContent).toBe('旧标题')
    expect(button('detail-refresh').disabled).toBe(false)

    await click(button('detail-refresh'))

    expect(find('detail-refresh-error')).toBeNull()
    expect(mustFind('detail-title').textContent).toBe('新标题')
  })

  it('刷新进行中禁用关闭/重开与标签、分配人控件', async () => {
    const pending = deferred<RpcResult<TicketDetail>>()
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(
        ok(
          makeDetail({
            capabilities: { labels: true, assignees: true, state: true, link: false, delete: false },
          }),
        ),
      )
      .mockReturnValueOnce(pending.promise)
    await render(view(clientWith({ getDetail })))

    expect(button('detail-state-toggle').disabled).toBe(false)
    await click(button('detail-refresh'))

    expect(button('detail-state-toggle').disabled).toBe(true)
    expect(button('label-edit').disabled).toBe(true)
    expect(button('assignee-edit').disabled).toBe(true)
  })

  it('写操作进行中刷新按钮不可用', async () => {
    const update = deferred<RpcResult<{ readonly applied: true }>>()
    const getDetail = vi.fn<PanelClient['getDetail']>(async () =>
      ok(
        makeDetail({
          capabilities: { labels: false, assignees: false, state: true, link: false, delete: false },
        }),
      ),
    )
    await render(view(clientWith({ getDetail, updateTicket: () => update.promise })))

    await click(button('detail-state-toggle'))

    expect(button('detail-refresh').disabled).toBe(true)

    await settleWith(() => {
      update.resolve(ok({ applied: true }))
    })
  })

  it('删除确认面板打开时刷新按钮不可用', async () => {
    const getDetail = vi.fn<PanelClient['getDetail']>(async () =>
      ok(
        makeDetail({
          capabilities: { labels: false, assignees: false, state: false, link: false, delete: true },
        }),
      ),
    )
    await render(view(clientWith({ getDetail })))

    await click(button('detail-more'))
    await click(button('detail-delete'))

    expect(find('delete-confirm')).not.toBeNull()
    expect(button('detail-refresh').disabled).toBe(true)
  })

  it('刷新不会返回列表，也不会复制提示词', async () => {
    const onBack = vi.fn()
    const copy = vi.fn(async () => ({ outcome: 'copied' as const, reason: null }))
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(ok(makeDetail()))
      .mockResolvedValueOnce(ok(makeDetail({ title: '新标题' })))
    await render(
      view(clientWith({ getDetail }), {
        copy: { canCopy: true, copy },
        onBack,
      }),
    )

    await click(button('detail-refresh'))

    expect(onBack).not.toHaveBeenCalled()
    expect(copy).not.toHaveBeenCalled()
    expect(find('ticket-detail')).not.toBeNull()
  })

  it('切到另一张票后，旧的刷新结果不会落地，按钮也不会卡在刷新中', async () => {
    const stale = deferred<RpcResult<TicketDetail>>()
    const getDetail = vi
      .fn<PanelClient['getDetail']>()
      .mockResolvedValueOnce(ok(makeDetail({ ref: '#18', number: 18, title: '旧票' })))
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValueOnce(ok(makeDetail({ ref: '#19', number: 19, title: '新票' })))
    const client = clientWith({ getDetail })
    const first = makeTicket({ ref: '#18', number: 18, title: '旧票' })
    await render(
      view(client, { target: { ref: first.ref, number: first.number, ticket: first } }),
    )

    await click(button('detail-refresh'))
    const second = makeTicket({ ref: '#19', number: 19, title: '新票' })
    await render(
      view(client, { target: { ref: second.ref, number: second.number, ticket: second } }),
    )
    expect(mustFind('detail-title').textContent).toBe('新票')

    await settleWith(() => {
      stale.resolve(ok(makeDetail({ ref: '#18', number: 18, title: '过期结果' })))
    })

    expect(mustFind('detail-title').textContent).toBe('新票')
    expect(document.body.textContent).not.toContain('过期结果')
    expect(button('detail-refresh').disabled).toBe(false)
  })
})

describe('工单详情的手动技能入口', () => {
  /** 复制端口桩：记录每次复制出去的文本；剪贴板结果可指定。 */
  function copyPort(copied: string[], outcome: 'copied' | 'manual' = 'copied'): PromptCopy {
    return {
      canCopy: true,
      copy: async (text) => {
        copied.push(text)
        return { outcome, reason: null }
      },
    }
  }

  it('在详情头部展开手动技能菜单，点击一项复制带票号的手势', async () => {
    const copied: string[] = []
    await render(
      view(
        clientWith({
          skillCommand: async () => ok({ style: 'omp' as const, source: 'setting' as const }),
        }),
        { copy: copyPort(copied) },
      ),
    )

    expect(button('manual-skills-trigger').getAttribute('aria-expanded')).toBe('false')
    await click(button('manual-skills-trigger'))
    expect(button('manual-skills-trigger').getAttribute('aria-expanded')).toBe('true')
    for (const id of MANUAL_SKILL_IDS) {
      expect(find(`row-manual-skill-${MANUAL_SKILLS[id].name}`), id).not.toBeNull()
    }

    await click(button('row-manual-skill-research'))
    await settleWith(() => copied.length === 1)
    expect(copied).toEqual(['/skill:research #18'])
    expect(button('row-manual-skill-research').getAttribute('data-copied')).toBe('true')
  })

  it.each([
    ['claude', '/research #18'],
    ['omp', '/skill:research #18'],
    ['codex', '$research #18'],
  ] as const)('%s 写法下手动技能手势带票号', async (style, expected) => {
    const copied: string[] = []
    await render(
      view(
        clientWith({ skillCommand: async () => ok({ style, source: 'setting' as const }) }),
        { copy: copyPort(copied) },
      ),
    )

    await click(button('manual-skills-trigger'))
    await click(button('row-manual-skill-research'))
    await settleWith(() => copied.length === 1)
    expect(copied).toEqual([expected])
  })

  it.each([
    ['zh-CN', '$mattpocock-skills:wait-what 阅读工单 #18 并讲解它'],
    ['en', '$mattpocock-skills:wait-what Read ticket #18 and explain it'],
  ] as const)(
    'lists manual skills in workflow order and copies what the hover text shows (%s)',
    async (locale, expected) => {
      window.orca = { locale } as unknown as NonNullable<Window['orca']>
      try {
        const copied: string[] = []
        const client = clientWith({
          skillCommand: async () =>
            ok({
              style: 'codex' as const,
              source: 'setting' as const,
              plugins: ['mattpocock-skills'],
            }),
        })
        await render(<LocaleProvider>{view(client, { copy: copyPort(copied) })}</LocaleProvider>)

        await click(button('manual-skills-trigger'))
        const items = [...document.querySelectorAll('[data-manual-skill-item]')]
        expect(items.map((item) => item.getAttribute('data-testid'))).toEqual([
          'row-manual-skill-wait-what',
          'row-manual-skill-research',
          'row-manual-skill-prototype',
          'row-manual-skill-codebase-design',
        ])
        expect(button('row-manual-skill-wait-what').title).toContain(expected)
        expect(button('row-manual-skill-research').title).toContain(
          '$mattpocock-skills:research #18',
        )

        await click(button('row-manual-skill-wait-what'))
        await settleWith(() => copied.length === 1)
        expect(copied).toEqual([expected])
        expect(button('row-manual-skill-wait-what').title).toContain(expected)
      } finally {
        delete window.orca
      }
    },
  )

  it.each([
    [
      'zh-CN',
      [
        {
          name: 'wait-what',
          prompt: '/wait-what 阅读工单 #18 并讲解它',
          description: '看不懂这张工单（比如 AI 写的）时，让 agent 读完它，用更直白的话讲给你听。',
        },
        {
          name: 'research',
          prompt: '/research #18',
          description:
            '需要外部依据（官方文档、API 行为、同类实现）才能决定做法时，先查证并把带出处的结论整理成仓库里的 Markdown。',
        },
        {
          name: 'prototype',
          prompt: '/prototype #18',
          description:
            '状态模型、业务逻辑或交互外观在纸上定不下来时，先写一个可丢弃的原型，用一个能运行或能看见的答案再讨论。',
        },
        {
          name: 'codebase-design',
          prompt: '/codebase-design #18',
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
          prompt: '/wait-what Read ticket #18 and explain it',
          description:
            'When a ticket is hard to understand (an AI-written one, say), have the agent read it and explain it in plainer words.',
        },
        {
          name: 'research',
          prompt: '/research #18',
          description:
            'When the decision needs outside evidence (official docs, API behavior, a comparable implementation), research first and keep the cited findings as Markdown in the repo.',
        },
        {
          name: 'prototype',
          prompt: '/prototype #18',
          description:
            'When a state model, business logic or UI cannot be settled on paper, build a throwaway prototype for an answer you can run or see.',
        },
        {
          name: 'codebase-design',
          prompt: '/codebase-design #18',
          description:
            'When module placement, interface shape or a seam has to be settled before implementing, design it with the deep-module vocabulary first.',
        },
      ],
    ],
  ] as const)(
    'copies the exact prompt and keeps the description of every manual skill (%s)',
    async (locale, expected) => {
      window.orca = { locale } as unknown as NonNullable<Window['orca']>
      try {
        const copied: string[] = []
        const client = clientWith({
          skillCommand: async () => ok({ style: 'claude' as const, source: 'setting' as const }),
        })
        await render(<LocaleProvider>{view(client, { copy: copyPort(copied) })}</LocaleProvider>)

        await click(button('manual-skills-trigger'))
        for (const [index, skill] of expected.entries()) {
          const item = button(`row-manual-skill-${skill.name}`)
          expect(item.textContent).toBe(`/${skill.name}${skill.description}`)
          await click(item)
          await settleWith(() => copied.length === index + 1)
          expect(copied[index]).toBe(skill.prompt)
        }
      } finally {
        delete window.orca
      }
    },
  )

  it.each([
    [{ style: 'claude' as const }, '/implement #18'],
    [
      {
        style: 'codex' as const,
        plugins: ['mattpocock-skills'],
      },
      '$mattpocock-skills:implement #18',
    ],
  ])(
    'asks about the open workspace and copies the Matt Pocock command for %o',
    async (extra, expected) => {
      const copied: string[] = []
      const asked: (string | undefined)[] = []
      await render(
        view(
          clientWith({
            skillCommand: async (workspaceRoot) => {
              asked.push(workspaceRoot)
              return ok({ source: 'default' as const, ...extra })
            },
          }),
          { copy: copyPort(copied) },
        ),
      )

      await click(button('skill-badge'))
      await settleWith(() => copied.length === 1)
      expect(asked).toEqual(['/ws'])
      expect(copied).toEqual([expected])
    },
  )

  it('剪贴板被拒时不给已复制标记，改由底部复制区给出手选文本', async () => {
    const copied: string[] = []
    await render(
      view(
        clientWith({
          skillCommand: async () => ok({ style: 'claude' as const, source: 'setting' as const }),
        }),
        { copy: copyPort(copied, 'manual') },
      ),
    )

    await click(button('manual-skills-trigger'))
    await click(button('row-manual-skill-research'))
    await settleWith(() => copied.length === 1)
    expect(button('row-manual-skill-research').getAttribute('data-copied')).toBeNull()
    expect(mustFind('copy-notice').textContent).toContain(
      ZH['copy.clipboardUnavailable'],
    )
    expect((mustFind('manual-copy') as HTMLTextAreaElement).value).toBe('/research #18')
  })
})

describe('工单详情里的外链打开', () => {
  afterEach(() => {
    delete window.orca
  })

  function stubLinkOpen(): ReturnType<typeof vi.fn> {
    const request = vi.fn(
      async (_name: string, input: unknown) => {
        const destination = (input as { destination: string }).destination
        return { ok: true, result: { opened: true, destination } }
      },
    )
    window.orca = {
      plugin: { request },
    } as unknown as NonNullable<Window['orca']>
    return request
  }

  async function dispatchClick(target: Element, init: MouseEventInit = {}): Promise<MouseEvent> {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init })
    await settleWith(() => {
      target.dispatchEvent(event)
    })
    await settleWith(() => undefined)
    return event
  }

  it('默认点击头部工单编号由 worker 在 Orca 标签页打开', async () => {
    const request = stubLinkOpen()
    await render(
      view(
        clientWith({
          getDetail: async () =>
            ok(makeDetail({ url: 'https://example.com/issues/18' })),
        }),
      ),
    )

    const ref = mustFind('detail-ref')
    expect(ref.tagName).toBe('A')
    const event = await dispatchClick(ref)

    expect(event.defaultPrevented).toBe(true)
    expect(request).toHaveBeenCalledWith(
      'link.open',
      { url: 'https://example.com/issues/18', destination: 'orca' },
      expect.anything(),
    )
  })

  it('按 Orca 的修饰键点击正文 Markdown 链接时由 worker 在外部打开', async () => {
    const request = stubLinkOpen()
    await render(
      view(
        clientWith({
          getDetail: async () =>
            ok(makeDetail({ body: '看 [文档](https://example.com/doc) 说明' })),
        }),
      ),
    )

    const link = mustFind('detail-body').querySelector('a')
    expect(link).not.toBeNull()
    const event = await dispatchClick(link!, { shiftKey: true, metaKey: true, ctrlKey: true })

    expect(event.defaultPrevented).toBe(true)
    expect(request).toHaveBeenCalledWith(
      'link.open',
      { url: 'https://example.com/doc', destination: 'external' },
      expect.anything(),
    )
  })
})
