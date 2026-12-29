/**
 * GitHub 的环境探测：`gh` 是否安装、是否登录、当前仓库能否通过接口访问。
 * 只发起只读命令，不安装、不登录、不改任何文件；原始输出不进入结论。
 */
import { GITHUB_HOST, parseLoggedInHosts } from '../../core/backend.ts'
import type { EnvCommandProbe, ProbeOutcome } from '../../core/env-check.ts'
import { normalizeHost, repositorySlug } from '../../core/remote.ts'
import type { CommandRunner } from '../../core/ticket.ts'
import { CommandError, isCommandNotFound, isNetworkFailure } from '../../core/tracker-error.ts'
import { isRepositoryAccessFailure, parseGithubLogins, type GithubAccounts } from './accounts.ts'

const AUTH_FAILURE =
  /gh auth login|not logged in|authentication failed|bad credentials|HTTP 401|requires authentication|token.*(?:expired|invalid)/i

/** 仓库不存在（GitHub 对无权限的私有仓库也返回 404）。 */
const NOT_FOUND = /HTTP 404|Not Found|could not resolve to a repository|repository not found/i

/** GitHub 环境探测依赖。 */
export interface GithubEnvProbeDeps {
  readonly run: CommandRunner
  /** 缺省时只用活动账号。 */
  readonly accounts?: GithubAccounts | undefined
}

/**
 * 创建 GitHub 环境探测。
 * @param deps - 命令执行器。
 * @returns 满足 core `EnvCommandProbe` 的探测。
 */
export function createGithubEnvProbe(deps: GithubEnvProbeDeps): EnvCommandProbe {
  // 登录探测顺带记下活动账号名，仓库项就不必为了显示它再发命令。
  let activeLogin: string | undefined
  const remember = (output: string): void => {
    activeLogin = parseGithubLogins(output).find((entry) => entry.active && entry.loggedIn)?.login
  }

  return {
    kind: 'github',
    async cli(workspaceRoot) {
      try {
        const output = await deps.run('gh', ['--version'], { cwd: workspaceRoot })
        return { status: 'pass', detail: output.executable ?? 'gh' }
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: 'fail', detail: { id: 'env.detail.commandMissing', params: { command: 'gh' } }, reason: 'cli-missing' }
        }
        // 版本命令失败但可执行文件存在，仍算已安装。
        return { status: 'pass', detail: 'gh' }
      }
    },
    async auth(workspaceRoot, remote) {
      // 只核对当前远端对应的主机：其他主机未登录时 gh 也可能非零退出。
      const host = normalizeHost(remote?.host ?? GITHUB_HOST)
      try {
        const output = await deps.run('gh', ['auth', 'status'], { cwd: workspaceRoot })
        remember(`${output.stdout}\n${output.stderr}`)
        const hosts = parseLoggedInHosts(`${output.stdout}\n${output.stderr}`)
        // 退出码为 0 且没有可识别行时按已登录处理：旧版本的提示语可能不同。
        if (hosts.length === 0 || hosts.includes(host)) {
          return { status: 'pass', detail: { id: 'env.detail.loggedIn' } }
        }
        return { status: 'fail', detail: { id: 'env.detail.notLoggedInHost', params: { host } }, reason: 'cli-unauthenticated' }
      } catch (error) {
        if (isCommandNotFound(error)) {
          return { status: 'fail', detail: { id: 'env.detail.commandMissing', params: { command: 'gh' } }, reason: 'cli-missing' }
        }
        remember(error instanceof CommandError ? `${error.stdout}\n${error.stderr}` : '')
        const hosts = error instanceof CommandError ? parseLoggedInHosts(error.stderr) : []
        if (hosts.includes(host)) return { status: 'pass', detail: { id: 'env.detail.loggedIn' } }
        if (error instanceof CommandError && AUTH_FAILURE.test(error.stderr)) {
          return { status: 'fail', detail: { id: 'env.detail.loginInvalid' }, reason: 'cli-unauthenticated' }
        }
        return { status: 'fail', detail: { id: 'env.detail.loginUnknown' }, reason: 'cli-unauthenticated' }
      }
    },
    async repository(workspaceRoot, remote) {
      const repository = repositorySlug(remote)
      if (repository === undefined) {
        return {
          status: 'fail',
          detail: { id: 'env.detail.notGithub' },
          reason: 'repository-forbidden',
        }
      }

      // 每次检查都从活动账号重新解析，「重新检查」才能看到刚做的登录或授权。
      deps.accounts?.forget(repository)
      const run = deps.accounts?.runnerFor(repository) ?? deps.run
      try {
        await run('gh', ['api', `repos/${repository}`], { cwd: workspaceRoot })
        const account = deps.accounts?.lookup(repository).account ?? activeLogin
        return {
          status: 'pass',
          detail: account === undefined
            ? { id: 'env.detail.repositoryAccessible', params: { repository } }
            : { id: 'env.detail.repositoryAccessibleAs', params: { repository, account } },
        }
      } catch (error) {
        const tried = deps.accounts?.lookup(repository).tried ?? []
        if (tried.length > 0 && error instanceof CommandError && isRepositoryAccessFailure(error.stderr)) {
          return {
            status: 'fail',
            detail: { id: 'env.detail.repositoryNoAccount', params: { repository, accounts: tried.join(', ') } },
            reason: 'repository-no-account',
          }
        }
        return repositoryFailure(error)
      }
    },
  }
}

function repositoryFailure(error: unknown): ProbeOutcome {
  if (isCommandNotFound(error)) {
    return { status: 'fail', detail: { id: 'env.detail.commandMissing', params: { command: 'gh' } }, reason: 'cli-missing' }
  }
  if (error instanceof CommandError) {
    if (isNetworkFailure(error.stderr)) {
      return { status: 'fail', detail: { id: 'env.detail.network' }, reason: 'repository-network' }
    }
    if (NOT_FOUND.test(error.stderr)) {
      return {
        status: 'fail',
        detail: { id: 'env.detail.repositoryNotFound' },
        reason: 'repository-not-found',
      }
    }
    if (AUTH_FAILURE.test(error.stderr)) {
      return { status: 'fail', detail: { id: 'env.detail.tokenInvalid' }, reason: 'cli-unauthenticated' }
    }
  }
  return { status: 'fail', detail: { id: 'env.detail.forbiddenOrMissing' }, reason: 'repository-forbidden' }
}
