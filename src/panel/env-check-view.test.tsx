// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { EnvCheckReport, InstalledSkillEntry } from '../protocol/env-check.ts'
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

function findAll(testId: string): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)]
}
import { EnvCheckView } from './env-check-view.tsx'
import { createTranslator, LocaleProvider } from './i18n.ts'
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
      installedSkills: [],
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
      installedSkills: [
        {
          skill: 'matt-bug',
          directory: '/home/me/.claude/skills',
          folder: '/home/me/.claude/skills/matt-bug',
          state: status === 'missing' ? 'missing' : 'current',
        },
      ],
    }
    const client = {
      envCheck: async () => ok(report),
      cache: async () => ok(CACHE_INFO),
    } as unknown as PanelClient
    await render(
      <EnvCheckView client={client} workspaceRoot="/ws" copy={COPY} clientCapabilities={() => []} />,
    )
  }

  it('缺入池技能时给出安装按钮', async () => {
    await show('missing')
    expect(find('env-install-pool-skills')).not.toBeNull()
  })

  it('有技能被保留时说出技能目录而不是单个文件', async () => {
    const request = vi.fn(async () =>
      ok({
        targets: ['/home/me/.claude/skills'],
        installed: [],
        kept: [{ skill: 'matt-bug', directory: '/home/me/.claude/skills' }],
        managed: [],
        failed: [],
        states: [
          {
            skill: 'matt-bug',
            directory: '/home/me/.claude/skills',
            folder: '/home/me/.claude/skills/matt-bug',
            state: 'different',
          },
        ],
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
      installedSkills: [],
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
    installedSkills: [],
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

describe('入池技能的状态展示与失败上报', () => {
  const showSkills = async (
    installedSkills: readonly InstalledSkillEntry[],
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ): Promise<void> => {
    const report: EnvCheckReport = {
      checkedAt: Date.now(),
      backend: 'github',
      repository: 'acme/repo',
      items: [],
      capabilities: [],
      installedSkills,
    }
    const client = {
      envCheck: async () => ok(report),
      cache: async () => ok(CACHE_INFO),
    } as unknown as PanelClient
    const existingOrca = (window as unknown as { orca?: Record<string, unknown> }).orca
    Object.assign(window, { orca: { ...existingOrca, locale } })
    await render(
      <LocaleProvider>
        <EnvCheckView
          client={client}
          workspaceRoot="/ws"
          copy={COPY}
          clientCapabilities={() => []}
        />
      </LocaleProvider>,
    )
  }

  it('逐条展示每个技能的状态与确切目录（中英文均准确）', async () => {
    const skills: readonly InstalledSkillEntry[] = [
      {
        skill: 'matt-bug',
        directory: '/home/me/.claude/skills',
        folder: '/home/me/.claude/skills/matt-bug',
        state: 'missing',
      },
      {
        skill: 'matt-feature',
        directory: '/home/me/.claude/skills',
        folder: '/home/me/.claude/skills/matt-feature',
        state: 'current',
      },
      {
        skill: 'matt-bug',
        directory: '/home/me/.codex/skills',
        folder: '/home/me/.codex/skills/matt-bug',
        state: 'different',
      },
      {
        skill: 'matt-feature',
        directory: '/home/me/.codex/skills',
        folder: '/home/me/.codex/skills/matt-feature',
        state: 'managed',
      },
    ]

    await showSkills(skills, 'en')

    const rows = findAll('env-skill-row')
    expect(rows).toHaveLength(4)
    expect(rows.map((row) => row.getAttribute('data-state'))).toEqual([
      'missing',
      'current',
      'different',
      'managed',
    ])
    const text = mustFind('env-skills').textContent ?? ''
    expect(text).toContain('/home/me/.claude/skills/matt-bug')
    expect(text).toContain('/home/me/.claude/skills/matt-feature')
    expect(text).toContain('/home/me/.codex/skills/matt-bug')
    expect(text).toContain('/home/me/.codex/skills/matt-feature')
    expect(text).toContain('Missing')
    expect(text).toContain('Current')
    expect(text).toContain('Different')
    expect(text).toContain('Managed by another tool')
    expect(find('env-install-pool-skills')).not.toBeNull()

    await showSkills(skills, 'zh-CN')
    const zhText = mustFind('env-skills').textContent ?? ''
    expect(zhText).toContain('缺失')
    expect(zhText).toContain('已是最新')
    expect(zhText).toContain('与插件版本不同')
    expect(zhText).toContain('由其他工具管理')
  })

  it('没有缺失技能时不显示安装按钮，没有已存在目录时说明不会新建目录', async () => {
    await showSkills([
      {
        skill: 'matt-bug',
        directory: '/home/me/.claude/skills',
        folder: '/home/me/.claude/skills/matt-bug',
        state: 'current',
      },
      {
        skill: 'matt-feature',
        directory: '/home/me/.claude/skills',
        folder: '/home/me/.claude/skills/matt-feature',
        state: 'managed',
      },
    ])
    expect(find('env-install-pool-skills')).toBeNull()

    await showSkills([])
    expect(find('env-skills-empty')).not.toBeNull()
    expect(find('env-install-pool-skills')).toBeNull()
  })

  it('写入失败时逐个报告每个未能写入的文件与原因，并保留安装结果区', async () => {
    const request = vi.fn(async () =>
      ok({
        targets: ['/home/me/.claude/skills'],
        installed: [],
        kept: [],
        managed: [],
        failed: [
          {
            skill: 'matt-bug',
            directory: '/home/me/.claude/skills',
            file: '/home/me/.claude/skills/matt-bug/agents/openai.yaml',
            reason: 'EACCES: permission denied (bug)',
          },
          {
            skill: 'matt-feature',
            directory: '/home/me/.claude/skills',
            file: '/home/me/.claude/skills/matt-feature/SKILL.md',
            reason: 'EROFS: read-only file system',
          },
        ],
        states: [
          {
            skill: 'matt-bug',
            directory: '/home/me/.claude/skills',
            folder: '/home/me/.claude/skills/matt-bug',
            state: 'missing',
          },
          {
            skill: 'matt-feature',
            directory: '/home/me/.claude/skills',
            folder: '/home/me/.claude/skills/matt-feature',
            state: 'different',
          },
        ],
      }),
    )
    Object.assign(window, { orca: { plugin: { request } } })

    await showSkills(
      [
        {
          skill: 'matt-bug',
          directory: '/home/me/.claude/skills',
          folder: '/home/me/.claude/skills/matt-bug',
          state: 'missing',
        },
        {
          skill: 'matt-feature',
          directory: '/home/me/.claude/skills',
          folder: '/home/me/.claude/skills/matt-feature',
          state: 'missing',
        },
      ],
      'en',
    )

    await click(mustFind('env-install-pool-skills'))

    const items = findAll('env-install-failure')
    expect(items).toHaveLength(2)
    expect(items[0]?.textContent).toContain('/home/me/.claude/skills/matt-bug/agents/openai.yaml')
    expect(items[0]?.textContent).toContain('EACCES: permission denied (bug)')
    expect(items[1]?.textContent).toContain('/home/me/.claude/skills/matt-feature/SKILL.md')
    expect(items[1]?.textContent).toContain('EROFS: read-only file system')
  })

  it('安装成功后用返回的最新状态更新列表，并保留安装结果提示', async () => {
    const request = vi.fn(async () =>
      ok({
        targets: ['/home/me/.claude/skills'],
        installed: [
          { skill: 'matt-bug', directory: '/home/me/.claude/skills' },
          { skill: 'matt-feature', directory: '/home/me/.claude/skills' },
        ],
        kept: [],
        managed: [],
        failed: [],
        states: [
          {
            skill: 'matt-bug',
            directory: '/home/me/.claude/skills',
            folder: '/home/me/.claude/skills/matt-bug',
            state: 'current',
          },
          {
            skill: 'matt-feature',
            directory: '/home/me/.claude/skills',
            folder: '/home/me/.claude/skills/matt-feature',
            state: 'current',
          },
        ],
      }),
    )
    Object.assign(window, { orca: { plugin: { request } } })

    await showSkills(
      [
        {
          skill: 'matt-bug',
          directory: '/home/me/.claude/skills',
          folder: '/home/me/.claude/skills/matt-bug',
          state: 'missing',
        },
        {
          skill: 'matt-feature',
          directory: '/home/me/.claude/skills',
          folder: '/home/me/.claude/skills/matt-feature',
          state: 'missing',
        },
      ],
      'en',
    )

    await click(mustFind('env-install-pool-skills'))

    expect(findAll('env-skill-row').map((row) => row.getAttribute('data-state'))).toEqual([
      'current',
      'current',
    ])
    expect(find('env-install-pool-skills')).toBeNull()
    expect(find('env-remedy-install-result')?.textContent).toContain('Installed 2 skills.')
  })
})
