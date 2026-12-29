import { describe, expect, it } from 'vitest'

import { CommandError, TrackerError } from '../../core/tracker-error.ts'
import { createFakeGh, fakeToken, type FakeGhOptions } from './account-test-support.ts'
import { createGithubAccounts } from './accounts.ts'
import { createGithubTracker } from './tracker.ts'

const WORK = { login: 'work', repositories: ['acme/app'] }
const HOME = { login: 'home', repositories: ['me/blog'] }

function setup(options: Partial<FakeGhOptions> = {}, env: Record<string, string> = {}) {
  const gh = createFakeGh({
    accounts: [HOME, WORK],
    workspaces: { '/app': 'acme/app', '/blog': 'me/blog' },
    ...options,
  })
  const accounts = createGithubAccounts({ run: gh.run, env })
  const tracker = createGithubTracker({ run: gh.run, accounts, now: () => 0 })
  return { gh, accounts, tracker }
}

describe('多个 gh 账号', () => {
  it('活动账号看不到仓库时改用能看到它的账号', async () => {
    const { tracker, accounts } = setup()

    const snapshot = await tracker.fetchSnapshot('/app')

    expect(snapshot.loaded).toBeGreaterThan(0)
    expect(accounts.lookup('acme/app').account).toBe('work')
  })

  it('活动账号能看见仓库时不多发任何 gh 命令', async () => {
    const { tracker, gh, accounts } = setup()

    await tracker.fetchSnapshot('/blog')

    expect(gh.calls.map((call) => call.args[0])).toEqual(['api'])
    expect(accounts.lookup('me/blog').account).toBeUndefined()
  })

  it('选定账号后列表、详情读取与写入都直接用它', async () => {
    const { tracker, gh } = setup()
    await tracker.fetchSnapshot('/app')
    gh.calls.length = 0

    await tracker.fetchChanges?.('/app', 0)
    await tracker.fetchDetail?.('/app', { ref: '#1', number: 1 }).catch(() => undefined)
    await tracker.updateTicket?.('/app', { ref: '#1', number: 1 }, { labels: ['bug'] }).catch(() => undefined)
    await tracker.fetchOptions?.('/app').catch(() => undefined)
    await tracker.canDeleteTickets?.('/app').catch(() => undefined)
    await tracker.deleteTicket?.('/app', { ref: '#1', number: 1 })
    await tracker.fetchRelationships?.('/app', 1).catch(() => undefined)

    expect(gh.calls.length).toBeGreaterThanOrEqual(7)
    expect(new Set(gh.calls.map((call) => call.as))).toEqual(new Set(['work']))
    expect(gh.calls.every((call) => call.args[0] !== 'auth')).toBe(true)
  })

  it('两个仓库各用各的账号，互不串用', async () => {
    const { tracker, gh } = setup()

    await tracker.fetchSnapshot('/app')
    gh.calls.length = 0
    await tracker.fetchSnapshot('/blog')
    await tracker.fetchSnapshot('/app')

    expect(gh.calls.map((call) => call.as)).toEqual(['home', 'work'])
  })

  it('同时失败的多条命令只解析一次账号', async () => {
    const { tracker, gh } = setup()

    await tracker.fetchOptions?.('/app').catch(() => undefined)

    expect(gh.calls.filter((call) => call.args[1] === 'status')).toHaveLength(1)
  })

  it('没有账号能看见时照旧报错，并记下试过的账号', async () => {
    const { tracker, accounts } = setup({ accounts: [HOME, { login: 'other', repositories: [] }] })

    await expect(tracker.fetchSnapshot('/app')).rejects.toBeInstanceOf(TrackerError)

    expect(accounts.lookup('acme/app')).toEqual({ account: undefined, tried: ['home', 'other'] })
  })

  it.each([
    'dial tcp: i/o timeout',
    'gh: API rate limit exceeded for user ID 1. (HTTP 403)',
    'gh: You have exceeded a secondary rate limit (HTTP 429)',
    'gh: Bad credentials (HTTP 401)',
  ])('活动账号上的其他失败不换账号：%s', async (stderr) => {
    const { tracker, gh } = setup({ fail: () => stderr })

    await expect(tracker.fetchSnapshot('/app')).rejects.toBeInstanceOf(TrackerError)

    expect(gh.calls).toHaveLength(1)
  })

  it('试账号途中网络失败时停下，不再试下一个账号', async () => {
    const { tracker, gh } = setup({
      accounts: [HOME, WORK, { login: 'third', repositories: ['acme/app'] }],
      fail: (call) => (call.as === 'work' ? 'dial tcp: i/o timeout' : undefined),
    })

    await expect(tracker.fetchSnapshot('/app')).rejects.toThrow('dial tcp')

    expect(gh.calls.some((call) => call.as === 'third')).toBe(false)
  })

  it('能读不能写时保留当前账号', async () => {
    const { tracker, gh } = setup({
      fail: (call) =>
        call.args[0] === 'issue'
          ? 'GraphQL: work does not have the correct permissions to execute `CloseIssue`'
          : undefined,
    })
    await tracker.fetchSnapshot('/blog')
    gh.calls.length = 0

    await expect(tracker.deleteTicket?.('/blog', { ref: '#1', number: 1 })).rejects.toBeInstanceOf(TrackerError)

    expect(gh.calls).toHaveLength(1)
  })

  it('选中的账号后来失去访问权时从头解析', async () => {
    let revoked = false
    const { tracker, accounts } = setup({
      accounts: [HOME, WORK, { login: 'third', repositories: ['acme/app'] }],
      fail: (call) => (revoked && call.as === 'work' ? 'gh: Not Found (HTTP 404)' : undefined),
    })
    await tracker.fetchSnapshot('/app')
    revoked = true

    await tracker.fetchSnapshot('/app')

    expect(accounts.lookup('acme/app').account).toBe('third')
  })

  it.each(['GH_TOKEN', 'GITHUB_TOKEN'])('用户设了 %s 时不换账号', async (name) => {
    const { tracker, gh } = setup({}, { [name]: 'fake-user-token' })

    await expect(tracker.fetchSnapshot('/app')).rejects.toBeInstanceOf(TrackerError)

    expect(gh.calls).toHaveLength(1)
  })

  it.each([
    { status: 'github.com\n  ✓ Logged in to github.com as home (keyring)' },
    { noTokenPerAccount: true },
  ])('旧版 gh 保持原行为', async (old) => {
    const { tracker, accounts } = setup(old)

    await expect(tracker.fetchSnapshot('/app')).rejects.toThrow('Could not resolve to a Repository')

    expect(accounts.lookup('acme/app')).toEqual({ account: undefined, tried: [] })
  })

  it('从不改 gh 的全局状态，令牌只进环境变量', async () => {
    const { tracker, gh } = setup()

    await tracker.fetchSnapshot('/app')

    const authCommands = gh.calls.filter((call) => call.args[0] === 'auth').map((call) => call.args[1])
    expect(authCommands).toEqual(['status', 'token'])
    expect(JSON.stringify(gh.calls)).not.toContain(fakeToken('work'))
  })

  it('命令输出里带了令牌时，错误里抹掉它', async () => {
    const token = fakeToken('work')
    const { tracker, accounts } = setup({
      fail: (call) =>
        call.as === 'work' && call.args[1] === 'graphql' ? `gh: boom ${token}` : undefined,
    })

    const error: unknown = await tracker.fetchSnapshot('/app').catch((failure: unknown) => failure)

    expect(error).toBeInstanceOf(TrackerError)
    if (!(error instanceof TrackerError)) return
    const cause = error.cause as CommandError
    expect([error.message, JSON.stringify(error.detail), cause.message, cause.stderr, cause.stdout].join())
      .not.toContain(token)
    expect(JSON.stringify(accounts.lookup('acme/app'))).not.toContain(token)
  })
})
