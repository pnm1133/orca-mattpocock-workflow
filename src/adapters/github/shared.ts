/**
 * GitHub 后端共用的小工具：识别 `origin`、执行 `gh`、把命令失败翻译成带错误码的
 * `TrackerError`。列表、详情与变更三处共用一份，错误文案不会各写一遍。
 */
import { GITHUB_HOST } from '../../core/backend.ts'
import { readRemoteAddress } from '../git-remote.ts'
import type { GithubAccounts } from './accounts.ts'
import type { CommandRunner } from '../../core/ticket.ts'
import { CommandError, TrackerError, commandFailureDetail } from '../../core/tracker-error.ts'

/** GitHub 仓库的 owner 与 name。 */
export interface GithubRepository {
  readonly owner: string
  readonly name: string
}

const SEGMENT = /^[A-Za-z0-9_.-]+$/

/**
 * 读取工作区 `origin` 并拆成 owner/name。
 * @param run - 命令执行器。
 * @param workspaceRoot - 工作区根目录。
 * @returns 仓库标识。
 * @throws {TrackerError} git 失败或远端不是 GitHub。
 */
export async function readRepository(
  run: CommandRunner,
  workspaceRoot: string,
): Promise<GithubRepository> {
  const address = await readRemoteAddress(run, workspaceRoot).catch((error: unknown) => {
    throw mapGitError(error)
  })
  if (address?.host !== GITHUB_HOST) {
    throw new TrackerError('fetch-failed', { id: 'error.originNotBackend', params: { backend: 'GitHub' } })
  }

  const segments = address.path.split('/')
  const owner = segments[0]
  const name = segments[1]
  if (segments.length !== 2 || owner === undefined || name === undefined) {
    throw new TrackerError('fetch-failed', { id: 'error.remoteNoOwnerName', params: { backend: 'GitHub' } })
  }
  if (!SEGMENT.test(owner) || !SEGMENT.test(name)) {
    throw new TrackerError('fetch-failed', { id: 'error.remoteNoOwnerName', params: { backend: 'GitHub' } })
  }

  return { owner, name }
}

/** 认出仓库并执行 `gh` 所需的依赖。 */
export interface GithubRepositoryDeps {
  readonly run: CommandRunner
  /** 缺省时所有命令都用活动账号。 */
  readonly accounts?: GithubAccounts | undefined
}

/**
 * 认出工作区的仓库，并给出访问它要用的执行器。
 * @param deps - 命令执行器与账号选择器。
 * @param workspaceRoot - 工作区根目录。
 * @returns 仓库标识，以及按该仓库选账号的执行器。
 * @throws {TrackerError} 同 {@link readRepository}。
 */
export async function openRepository(
  deps: GithubRepositoryDeps,
  workspaceRoot: string,
): Promise<{ readonly repository: GithubRepository; readonly run: CommandRunner }> {
  const repository = await readRepository(deps.run, workspaceRoot)
  return { repository, run: deps.accounts?.runnerFor(repositoryLabel(repository)) ?? deps.run }
}

/**
 * 执行一条 `gh` 命令并返回标准输出。
 * @param run - 命令执行器。
 * @param workspaceRoot - 工作区根目录，作为 cwd。
 * @param args - `gh` 参数。
 * @returns 标准输出。
 * @throws {TrackerError} 失败时按缺 CLI / 未登录 / 其他错误映射。
 */
export async function callGh(
  run: CommandRunner,
  workspaceRoot: string,
  args: readonly string[],
): Promise<string> {
  try {
    return (await run('gh', args, { cwd: workspaceRoot })).stdout
  } catch (error) {
    throw mapGhError(error)
  }
}

/** 仓库显示名：`owner/name`。 */
export function repositoryLabel(repository: GithubRepository): string {
  return `${repository.owner}/${repository.name}`
}

function mapGitError(error: unknown): TrackerError {
  if (error instanceof CommandError) {
    if (error.kind === 'not-found') {
      return new TrackerError('fetch-failed', { id: 'error.gitMissing' }, { cause: error })
    }
    return new TrackerError('fetch-failed', { id: 'error.gitRemoteFailedWith', params: { detail: commandFailureDetail(error) } }, {
      cause: error,
    })
  }
  return new TrackerError('fetch-failed', { id: 'error.gitRemoteFailed' }, { cause: error })
}

/**
 * 把 `gh` 的失败翻译成协议错误码。
 * @param error - 命令执行失败。
 * @returns 带稳定错误码的 `TrackerError`。
 */
export function mapGhError(error: unknown): TrackerError {
  if (error instanceof CommandError) {
    if (error.kind === 'not-found') {
      return new TrackerError(
        'gh-missing',
        { id: 'error.gh-missing' },
        { cause: error },
      )
    }
    if (isAuthenticationFailure(error.stderr)) {
      return new TrackerError('gh-unauthenticated', { id: 'error.gh-unauthenticated' }, {
        cause: error,
      })
    }
    return new TrackerError('fetch-failed', { id: 'error.readFailedWith', params: { backend: 'GitHub', detail: commandFailureDetail(error) } }, {
      cause: error,
    })
  }
  return new TrackerError('fetch-failed', { id: 'error.readFailed', params: { backend: 'GitHub' } }, { cause: error })
}

function isAuthenticationFailure(stderr: string): boolean {
  return /gh auth login|not logged in|authentication failed|bad credentials|HTTP 401|requires authentication/i.test(
    stderr,
  )
}
