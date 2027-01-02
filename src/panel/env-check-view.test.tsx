// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { EnvCheckReport } from '../protocol/env-check.ts'
import type { RpcResult, SnapshotCacheInfo } from '../protocol/tracker.ts'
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
import { EnvCheckView } from './env-check-view.tsx'
import { createTranslator } from './i18n.ts'
import type { PromptCopy } from './injection.ts'
import { deferred, fail, ok } from './ticket-detail-test-support.ts'
import type { PanelClient } from './transport.ts'

const COPY: PromptCopy = {
  canCopy: true,
  copy: async () => ({ outcome: 'copied', reason: null }),
}

const CACHE_INFO: SnapshotCacheInfo = {
  location: '~/.orca-mattpocock-workflow-dev/cache',
  entries: 1,
  lastWrittenAt: null,
  cleared: 0,
}

beforeEach(() => {
  setupDom()
})

afterEach(async () => {
  await teardownDom()
})

describe('环境检查视图的检查时刻', () => {
  it('报告落地后显示检查时刻，命中缓存也能看出数据有多旧', async () => {
    const report: EnvCheckReport = {
      checkedAt: Date.now() - 3 * 60 * 1000,
      backend: 'github',
      repository: 'acme/repo',
      items: [
        {
          id: 'home',
          subject: null,
          status: 'pass',
          detail: '/home/me',
          remedy: null,
          blockedBy: null,
        },
      ],
      capabilities: [],
    }
    const client = {
      envCheck: vi.fn<PanelClient['envCheck']>(async () => ok(report)),
      cache: vi.fn<PanelClient['cache']>(
        async (): Promise<RpcResult<SnapshotCacheInfo>> => ok(CACHE_INFO),
      ),
    } as unknown as PanelClient

    await render(
      <EnvCheckView
        client={client}
        workspaceRoot="/ws"
        copy={COPY}
        clientCapabilities={() => []}
      />,
    )

    const checkedAt = find('env-checked-at')
    expect(checkedAt).not.toBeNull()
    expect(checkedAt?.textContent?.length).toBeGreaterThan(0)
  })
})

describe('入池技能的安装入口', () => {
  const show = async (status: 'present' | 'missing'): Promise<void> => {
    const report: EnvCheckReport = {
      checkedAt: Date.now(),
      backend: 'github',
      repository: 'acme/repo',
      items: [],
      capabilities: [{ id: 'skill.matt-bug', category: 'host-service', status }],
    }
    const client = {
      envCheck: async () => ok(report),
      cache: async () => ok(CACHE_INFO),
    } as unknown as PanelClient
    await render(
      <EnvCheckView client={client} workspaceRoot="/ws" copy={COPY} clientCapabilities={() => []} />,
    )
  }

  it('缺入池技能时在能力诊断里给出安装按钮', async () => {
    await show('missing')
    expect(find('env-install-pool-skills')).not.toBeNull()
  })

  it('有技能被保留时说出技能目录而不是单个文件', async () => {
    const request = vi.fn(async () =>
      ok({
        targets: ['/home/me/.claude/skills'],
        installed: [],
        kept: [{ skill: 'matt-bug', directory: '/home/me/.claude/skills' }],
        failed: [],
      }),
    )
    Object.assign(window, { orca: { plugin: { request } } })
    await show('missing')

    await click(mustFind('env-install-pool-skills'))

    const notice = find('env-remedy-install-result')?.textContent
    expect(notice).toContain('/home/me/.claude/skills/matt-bug')
    expect(notice).not.toContain('SKILL.md')
  })

  it('都装好时不显示', async () => {
    await show('present')
    expect(find('env-install-pool-skills')).toBeNull()
  })
})

describe('检查依据的语言', () => {
  const zh = createTranslator('zh-CN')
  const en = createTranslator('en')

  it('同一条依据按界面语言显示', () => {
    expect(zh.text({ id: 'env.detail.loggedIn' })).toBe('已登录')
    expect(en.text({ id: 'env.detail.loggedIn' })).toBe('Signed in')
  })

  it('列表参数按界面语言的分隔符拼接', () => {
    const detail = {
      id: 'env.detail.pluginVersions',
      params: { installs: ['Claude Code 1.3.2', 'Codex 1.3.2'] },
    } as const
    expect(zh.text(detail)).toBe('Claude Code 1.3.2、Codex 1.3.2')
    expect(en.text(detail)).toBe('Claude Code 1.3.2, Codex 1.3.2')
  })

  it('路径等不分语言的内容原样显示', () => {
    expect(en.text('/opt/homebrew/bin/gh')).toBe('/opt/homebrew/bin/gh')
  })
})

describe('环境检查视图的账号提示', () => {
  it('没有账号能访问仓库时列出试过的账号并给出 gh auth login', async () => {
    const report: EnvCheckReport = {
      checkedAt: Date.now(),
      backend: 'github',
      repository: 'acme/repo',
      items: [
        {
          id: 'repository',
          subject: 'github',
          status: 'fail',
          detail: {
            id: 'env.detail.repositoryNoAccount',
            params: { repository: 'acme/repo', accounts: 'home, other' },
          },
          remedy: { code: 'login-other-account', subject: null },
          blockedBy: null,
        },
      ],
      capabilities: [],
    }
    const client = {
      envCheck: vi.fn<PanelClient['envCheck']>(async () => ok(report)),
      cache: vi.fn<PanelClient['cache']>(
        async (): Promise<RpcResult<SnapshotCacheInfo>> => ok(CACHE_INFO),
      ),
    } as unknown as PanelClient

    await render(
      <EnvCheckView client={client} workspaceRoot="/repo" copy={COPY} clientCapabilities={() => []} />,
    )

    const text = document.body.textContent
    expect(text).toContain('home, other')
    expect(text).toContain('gh auth login')
  })
})

describe('the loading state of the environment check', () => {
  const REPORT: EnvCheckReport = {
    checkedAt: Date.now(),
    backend: 'github',
    repository: 'acme/repo',
    items: [],
    capabilities: [],
  }
  const show = async (envCheck: PanelClient['envCheck']): Promise<void> => {
    const client = { envCheck, cache: async () => ok(CACHE_INFO) } as unknown as PanelClient
    await render(
      <EnvCheckView client={client} workspaceRoot="/ws" copy={COPY} clientCapabilities={() => []} />,
    )
  }

  it('shows the icon above the loading text until the report arrives', async () => {
    const reply = deferred<RpcResult<EnvCheckReport>>()
    await show(() => reply.promise)
    expect(mustFind('env-loading').textContent).toBe(createTranslator('zh-CN')('env.loading'))
    expect(loadingIcons()).toHaveLength(1)
    expect(mustFind('env-loading').contains(loadingIcons()[0] ?? null)).toBe(true)

    await settleWith(() => reply.resolve(ok(REPORT)))
    expect(find('env-checked-at')).not.toBeNull()
    expect(find('env-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
  })

  it('leaves only the error when the check fails', async () => {
    const reply = deferred<RpcResult<EnvCheckReport>>()
    await show(() => reply.promise)
    expect(loadingIcons()).toHaveLength(1)

    await settleWith(() => reply.resolve(fail({ code: 'fetch-failed', message: 'down' })))
    expect(document.querySelector('[role="alert"]')).not.toBeNull()
    expect(find('env-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
  })

  it('keeps the report without an icon while a recheck is pending', async () => {
    const envCheck = vi
      .fn<PanelClient['envCheck']>()
      .mockResolvedValueOnce(ok(REPORT))
      .mockReturnValueOnce(deferred<RpcResult<EnvCheckReport>>().promise)
    await show(envCheck)
    await click(button('env-recheck'))

    expect(envCheck).toHaveBeenCalledTimes(2)
    expect(find('env-checked-at')).not.toBeNull()
    expect(find('env-loading')).toBeNull()
    expect(loadingIcons()).toHaveLength(0)
  })
})
