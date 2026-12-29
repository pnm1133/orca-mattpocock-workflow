/**
 * 多账号 `gh` 的假实现：每个账号有自己能看见的仓库，`GH_TOKEN` 决定本次命令用谁。
 * 只给测试用；令牌都是假的。
 */
import type { CommandRunOptions, CommandRunner } from '../../core/ticket.ts'
import { CommandError } from '../../core/tracker-error.ts'
import { GH_ISSUES_OUTPUT } from './fixtures.ts'

export interface FakeAccount {
  readonly login: string
  readonly repositories: readonly string[]
}

export interface FakeCall {
  readonly args: readonly string[]
  /** 实际生效的账号；`auth` 子命令不经过账号选择。 */
  readonly as: string
}

export interface FakeGhOptions {
  /** 第一个是 `gh` 的活动账号。 */
  readonly accounts: readonly FakeAccount[]
  /** 工作区到 `owner/name`。 */
  readonly workspaces: Readonly<Record<string, string>>
  /** 返回错误文本即让这条命令失败。 */
  readonly fail?: (call: FakeCall) => string | undefined
  /** `gh auth status` 的自定义输出，用来模拟旧版本。 */
  readonly status?: string
  /** 为 true 时模拟没有 `gh auth token --user` 的版本。 */
  readonly noTokenPerAccount?: boolean
}

export function fakeToken(login: string): string {
  return `fake-token-${login}`
}

export function createFakeGh(options: FakeGhOptions) {
  const calls: FakeCall[] = []
  const active = options.accounts[0]?.login ?? ''

  const run: CommandRunner = async (command, args, runOptions?: CommandRunOptions) => {
    const slug = options.workspaces[runOptions?.cwd ?? '']
    if (command === 'git') {
      return { stdout: `origin\tgit@github.com:${slug ?? ''}.git (fetch)\n`, stderr: '' }
    }
    await Promise.resolve()

    if (args[0] === 'auth') {
      calls.push({ args, as: active })
      if (args[1] === 'status') {
        return { stdout: options.status ?? statusText(options.accounts), stderr: '' }
      }
      if (options.noTokenPerAccount === true) throw failed('unknown flag: --user')
      return { stdout: `${fakeToken(args.at(-1) ?? '')}\n`, stderr: '' }
    }

    const token = runOptions?.env?.['GH_TOKEN']
    const account = token === undefined
      ? options.accounts[0]
      : options.accounts.find((entry) => fakeToken(entry.login) === token)
    const call: FakeCall = { args, as: account?.login ?? '' }
    calls.push(call)

    const forced = options.fail?.(call)
    if (forced !== undefined) throw failed(forced)

    const repository = repositoryOf(args) ?? slug ?? ''
    if (account?.repositories.includes(repository) !== true) {
      throw failed(
        args[0] === 'api' && args[1] !== 'graphql'
          ? 'gh: Not Found (HTTP 404)'
          : `gh: Could not resolve to a Repository with the name '${repository}'.`,
      )
    }
    return { stdout: args[1] === 'graphql' ? GH_ISSUES_OUTPUT : '{}', stderr: '' }
  }

  return { run, calls }
}

function failed(stderr: string): CommandError {
  return new CommandError('failed', 'gh exit 1', stderr, 1)
}

function statusText(accounts: readonly FakeAccount[]): string {
  return [
    'github.com',
    ...accounts.flatMap((account, index) => [
      `  ✓ Logged in to github.com account ${account.login} (keyring)`,
      `  - Active account: ${String(index === 0)}`,
    ]),
  ].join('\n')
}

function repositoryOf(args: readonly string[]): string | undefined {
  const owner = args.find((arg) => arg.startsWith('owner='))?.slice(6)
  const name = args.find((arg) => arg.startsWith('name='))?.slice(5)
  if (owner !== undefined && name !== undefined) return `${owner}/${name}`
  const flag = args.indexOf('--repo')
  if (flag >= 0) return args[flag + 1]
  const api = args.find((arg) => arg.startsWith('repos/'))
  if (api !== undefined) return api.split('/').slice(1, 3).join('/')
  return args[0] === 'repo' ? args[2] : undefined
}
