/**
 * 一台机器上登录了多个 `gh` 账号时，为每个仓库挑一个能看见它的账号。
 *
 * 先用活动账号；只有它看不见仓库（找不到或无权访问）时才依次试其他账号。
 * 选中账号的令牌只进子进程环境变量，只存在内存里；从不改 `gh` 的全局状态。
 * 见 `docs/adr/0004-github-account-fallback.md`。
 */
import { GITHUB_HOST } from '../../core/backend.ts'
import type { CommandRunOptions, CommandRunner } from '../../core/ticket.ts'
import { CommandError, isNetworkFailure } from '../../core/tracker-error.ts'

/** 依赖。 */
export interface GithubAccountsDeps {
  readonly run: CommandRunner
  /** 插件进程的环境变量；用户在这里设了令牌就完全照用，不换账号。 */
  readonly env: Readonly<Record<string, string | undefined>>
}

/** 一个仓库当前的账号选择。 */
export interface GithubAccountLookup {
  /** 正在使用的非活动账号；用活动账号时缺省。 */
  readonly account: string | undefined
  /** 上一次解析没找到可用账号时试过的账号；无法列出账号时为空。 */
  readonly tried: readonly string[]
}

/** 按仓库挑选 `gh` 账号。 */
export interface GithubAccounts {
  /**
   * @param repository - `owner/name`。
   * @returns 执行器：其中的 `gh` 命令使用能看见该仓库的账号，其他命令原样执行。
   */
  runnerFor(repository: string): CommandRunner
  /** 丢掉一个仓库的选择，下一次从活动账号重新解析。 */
  forget(repository: string): void
  /** 读一个仓库当前的选择。 */
  lookup(repository: string): GithubAccountLookup
}

/** `gh auth status` 里的一个账号。 */
export interface GithubLogin {
  readonly login: string
  readonly loggedIn: boolean
  readonly active: boolean
}

interface Choice {
  readonly login: string
  readonly token: string
}

interface State {
  choice: Choice | undefined
  tried: readonly string[]
  resolving: Promise<void> | undefined
}

const ACCOUNT_LINE = /(Logged in|log in) to (\S+) account (\S+)/i
const ACTIVE_LINE = /Active account:\s*true/i

const ACCESS_DENIED =
  /HTTP 40[34]|could not resolve to a repository|repository not found|resource not accessible|SAML enforcement|OAuth App access restrictions/i
const AUTH_REJECTED = /HTTP 401|bad credentials|requires authentication/i
const RATE_LIMIT = /rate limit|HTTP 429|abuse detection/i

/**
 * 判断失败是否表示「这个账号看不见这个仓库」。网络、超时与限流不算。
 * @param stderr - `gh` 的标准错误。
 * @returns 找不到仓库或无权访问时为 true。
 */
export function isRepositoryAccessFailure(stderr: string): boolean {
  return !RATE_LIMIT.test(stderr) && !isNetworkFailure(stderr) && ACCESS_DENIED.test(stderr)
}

/**
 * 解析 `gh auth status`。`gh` 2.40 之前不输出 `account`，这时返回空列表。
 * @param output - 标准输出与标准错误的合并内容。
 * @returns github.com 上的账号。
 */
export function parseGithubLogins(output: string): readonly GithubLogin[] {
  const logins: { login: string; loggedIn: boolean; active: boolean }[] = []
  let current: (typeof logins)[number] | undefined
  for (const line of output.split('\n')) {
    const match = ACCOUNT_LINE.exec(line)
    if (match !== null) {
      current = undefined
      const [, verb, host, login] = match
      if (host !== GITHUB_HOST || login === undefined) continue
      current = { login, loggedIn: verb?.toLowerCase() === 'logged in', active: false }
      logins.push(current)
    } else if (current !== undefined && ACTIVE_LINE.test(line)) {
      current.active = true
    }
  }
  return logins
}

/**
 * 创建账号选择器。整个 worker 共用一个实例。
 * @param deps - 命令执行器与插件进程环境。
 * @returns 按仓库隔离的账号选择器。
 */
export function createGithubAccounts(deps: GithubAccountsDeps): GithubAccounts {
  const states = new Map<string, State>()

  const stateOf = (repository: string): State => {
    const key = repository.toLowerCase()
    let state = states.get(key)
    if (state === undefined) {
      state = { choice: undefined, tried: [], resolving: undefined }
      states.set(key, state)
    }
    return state
  }

  async function runAs(
    choice: Choice | undefined,
    args: readonly string[],
    options: CommandRunOptions | undefined,
  ) {
    if (choice === undefined) return await deps.run('gh', args, options)
    try {
      return await deps.run('gh', args, { ...options, env: { ...options?.env, GH_TOKEN: choice.token } })
    } catch (error) {
      throw withoutToken(error, choice.token)
    }
  }

  /** 网络、超时与限流失败原样抛出：它们说明不了账号能不能看见仓库。 */
  async function sees(
    choice: Choice | undefined,
    repository: string,
    options: CommandRunOptions | undefined,
  ): Promise<boolean> {
    try {
      await runAs(choice, ['api', `repos/${repository}`], options)
      return true
    } catch (error) {
      if (isSwitchable(error, true)) return false
      throw error
    }
  }

  async function listLogins(options: CommandRunOptions | undefined): Promise<readonly GithubLogin[]> {
    try {
      const output = await deps.run('gh', ['auth', 'status', '--hostname', GITHUB_HOST], options)
      return parseGithubLogins(`${output.stdout}\n${output.stderr}`)
    } catch (error) {
      // 任一账号的令牌失效都会让退出码非零，其余账号仍列在输出里。
      return error instanceof CommandError ? parseGithubLogins(`${error.stdout}\n${error.stderr}`) : []
    }
  }

  async function tokenOf(login: string, options: CommandRunOptions | undefined): Promise<string | undefined> {
    try {
      const output = await deps.run('gh', ['auth', 'token', '--hostname', GITHUB_HOST, '--user', login], options)
      return output.stdout.trim() || undefined
    } catch {
      // 失败的输出可能带着令牌，不向外抛。
      return undefined
    }
  }

  async function resolve(state: State, repository: string, options: CommandRunOptions | undefined): Promise<void> {
    if (await sees(undefined, repository, options)) {
      state.choice = undefined
      state.tried = []
      return
    }
    const logins = await listLogins(options)
    const others = logins.filter((entry) => entry.loggedIn && !entry.active)
    const tried: string[] = []
    for (const { login } of others) {
      const token = await tokenOf(login, options)
      if (token === undefined) continue
      tried.push(login)
      if (await sees({ login, token }, repository, options)) {
        state.choice = { login, token }
        state.tried = []
        return
      }
    }
    state.choice = undefined
    const active = logins.find((entry) => entry.active)
    // 有别的账号却一个令牌都拿不到，说明这版 `gh` 不支持按账号取令牌：按单账号处理。
    const supported = others.length === 0 || tried.length > 0
    state.tried = active !== undefined && supported ? [active.login, ...tried] : []
  }

  return {
    runnerFor(repository) {
      return async (command, args, options) => {
        if (command !== 'gh' || deps.env['GH_TOKEN'] || deps.env['GITHUB_TOKEN']) {
          return await deps.run(command, args, options)
        }
        const state = stateOf(repository)
        const used = state.choice
        try {
          return await runAs(used, args, options)
        } catch (error) {
          // 选中的账号连身份都被拒时也重新解析；活动账号的登录失效照常报告。
          if (!isSwitchable(error, used !== undefined)) throw error
          // 同时失败的多条命令共用一次解析。
          if (state.choice === used) {
            state.resolving ??= resolve(state, repository, options).finally(() => {
              state.resolving = undefined
            })
            await state.resolving
          }
          if (state.choice?.token === used?.token) throw error
          return await runAs(state.choice, args, options)
        }
      }
    },
    forget(repository) {
      states.delete(repository.toLowerCase())
    },
    lookup(repository) {
      const state = states.get(repository.toLowerCase())
      return { account: state?.choice?.login, tried: state?.tried ?? [] }
    },
  }
}

function isSwitchable(error: unknown, includeRejectedLogin: boolean): boolean {
  if (!(error instanceof CommandError) || error.kind !== 'failed') return false
  return isRepositoryAccessFailure(error.stderr) || (includeRejectedLogin && AUTH_REJECTED.test(error.stderr))
}

/** `gh` 不会回显令牌；这里仍然抹掉，保证错误对象带不出去。 */
function withoutToken(error: unknown, token: string): unknown {
  if (!(error instanceof CommandError)) return error
  if (!error.stderr.includes(token) && !error.stdout.includes(token)) return error
  return new CommandError(
    error.kind,
    error.detail ?? error.message.replaceAll(token, '***'),
    error.stderr.replaceAll(token, '***'),
    error.exitCode,
    error.stdout.replaceAll(token, '***'),
  )
}
