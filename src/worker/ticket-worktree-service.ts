/**
 * 工单 worktree 服务：读工单详情拿真实链接，按仓库约定推导分支，
 * 再通过 Orca 命令行创建 Orca 托管的 worktree。
 *
 * 与工单服务并列，沿用 `handle(method, params)` 接缝。幂等判断放在建之前：
 * 先列当前仓库的 worktree，同分支已存在就返回它并标记「已存在」，
 * 不再调用创建命令。
 */
import { categorize } from '../core/classify.ts'
import { isRecord } from '../core/json.ts'
import type { CommandRunner, TicketReference } from '../core/ticket.ts'
import { CommandError, TrackerError, commandFailureDetail, diagnosticText, errorBody } from '../core/tracker-error.ts'
import {
  WORKTREE_CREATE_TIMEOUT_MS,
  type CurrentWorktree,
  type WorktreeRecord,
  findWorktreeByBranch,
  normalizeBranch,
  parseWorktreeCreateOutput,
  parseWorktreeCurrentOutput,
  parseWorktreeListOutput,
  planWorktree,
  worktreeCreateArgs,
  worktreeCurrentArgs,
  worktreeListArgs,
} from '../core/worktree.ts'
import { backendName, type BackendKind } from '../protocol/backend.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { LOG_EVENTS, TICKET_ACTIONS } from '../protocol/log-events.ts'
import {
  ERROR_CODES,
  RPC_METHODS,
  type ErrorCode,
  type RpcResult,
  type TicketWorktreeResult,
  type RpcErrorBody,
} from '../protocol/tracker.ts'
import type { BackendResolver } from './backend-resolver.ts'
import type { LogSink } from './log.ts'
import type { OrcaCli } from './orca-cli.ts'
import { resolveOrcaCli } from './orca-cli.ts'
import { readTicketParams, type TicketParams } from './rpc-params.ts'
import type { DisplayText, MessageRef } from '../protocol/message.ts'

/** worktree 服务依赖。 */
export interface TicketWorktreeServiceDeps {
  /** 按工作区解析后端；解析结果由宿主自己缓存。 */
  readonly resolve: BackendResolver
  /** 命令执行器；Orca 命令行与 git 命令共用。 */
  readonly run: CommandRunner
  readonly now: () => number
  readonly log: LogSink
  /** Orca 命令行候选；测试注入固定候选，正式代码按环境推导。 */
  readonly candidates?: (() => readonly string[]) | undefined
}

/** 宿主对界面的 worktree RPC 入口。 */
export interface TicketWorktreeService {
  /**
   * 处理一个 worktree 方法。
   * @param method - 只支持 `ticket.worktree`。
   * @param params - 工作区与工单定位参数。
   * @returns 新建或既有的 worktree，或带错误码的失败。
   */
  handle(method: string, params: unknown): Promise<RpcResult<TicketWorktreeResult>>
}

/**
 * 创建工单 worktree 服务。
 * @param deps - 后端解析器、命令执行器、时钟与日志出口。
 * @returns worktree 服务。
 */
export function createTicketWorktreeService(
  deps: TicketWorktreeServiceDeps,
): TicketWorktreeService {
  return {
    handle(method, params) {
      if (method !== RPC_METHODS.ticketWorktree) {
        return Promise.resolve(failure(ERROR_CODES.unknownMethod, { id: 'error.unknownMethod', params: { method } }))
      }
      return createWorktree(deps, params)
    },
  }
}

async function createWorktree(
  deps: TicketWorktreeServiceDeps,
  params: unknown,
): Promise<RpcResult<TicketWorktreeResult>> {
  const target = readTicketParams(params)
  if (target === undefined) {
    return failure(ERROR_CODES.invalidParams, { id: 'error.missingParams', params: { params: ['workspaceRoot', 'ref', 'number'] } })
  }

  const startedAt = deps.now()
  let kind: BackendKind | undefined
  try {
    const resolved = await deps.resolve(target.workspaceRoot)
    kind = resolved.kind
    const fetchDetail = resolved.tracker.fetchDetail
    if (kind === 'markdown' || fetchDetail === undefined) {
      return unsupported(kind, { id: 'error.action.createWorktree' })
    }

    const detail = await fetchDetail(target.workspaceRoot, referenceOf(target))
    if (detail.url === null) {
      return failure(
        ERROR_CODES.capabilityUnsupported,
        { id: 'error.worktreeNoUrl', params: { backend: backendName(kind) } },
      )
    }
    if (detail.number === null) {
      return failure(ERROR_CODES.capabilityUnsupported, { id: 'error.worktreeNoNumber' })
    }

    const cli = await resolveOrcaCli(deps.run, {
      ...(deps.candidates === undefined ? {} : { candidates: deps.candidates() }),
      cwd: target.workspaceRoot,
    })
    if (cli === undefined) {
      const code = ERROR_CODES.orcaMissing
      logResult(deps, 'warn', kind, 'worktree', startedAt, code)
      return failure(
        code,
        { id: 'error.orca-missing' },
      )
    }

    const plan = planWorktree({
      kind,
      number: detail.number,
      title: detail.title,
      category: categorize(detail.labels, TRACKER_LABELS),
      reference: detail.url,
    })

    const current = await readCurrentWorktree(deps, cli, target.workspaceRoot)
    if (current === undefined) {
      const code = ERROR_CODES.worktreeCreateFailed
      logResult(deps, 'warn', kind, 'worktree', startedAt, code)
      return failure(code, { id: 'error.worktreeNoRepo' })
    }

    const existing = await listExisting(deps, cli, target.workspaceRoot, current.repoId, plan.branch)
    if (existing !== undefined) {
      logResult(deps, 'info', kind, 'worktree', startedAt)
      return { ok: true, result: worktreeResultOf(existing, detail.url, plan.name, false) }
    }

    const output = await deps.run(cli.command, worktreeCreateArgs(plan), {
      cwd: target.workspaceRoot,
      timeoutMs: WORKTREE_CREATE_TIMEOUT_MS,
    })
    const created = parseWorktreeCreateOutput(output.stdout)
    if (created === undefined) {
      const code = ERROR_CODES.worktreeCreateFailed
      logResult(deps, 'warn', kind, 'worktree', startedAt, code)
      return failure(code, { id: 'error.worktreeBadResult' })
    }

    logResult(deps, 'info', kind, 'worktree', startedAt)
    return { ok: true, result: worktreeResultOf(created, detail.url, plan.name, true) }
  } catch (error) {
    const mapped = mapError(error)
    logResult(deps, 'warn', kind, 'worktree', startedAt, mapped.code)
    return { ok: false, error: mapped }
  }
}

/**
 * 按当前目录读出工作区与它所属的仓库 id。
 *
 * `worktree list --repo path:<工作区>` 只认仓库根目录，不认 worktree 路径；
 * 所以先问 Orca「当前目录是哪个工作区」，再用它给出的仓库 id 列同一仓库的 worktree。
 * @param deps - 服务依赖。
 * @param cli - 已确认的 Orca 命令行。
 * @param workspaceRoot - 工作区根目录。
 * @returns 当前工作区；无法识别时是 undefined。
 */
async function readCurrentWorktree(
  deps: TicketWorktreeServiceDeps,
  cli: OrcaCli,
  workspaceRoot: string,
): Promise<CurrentWorktree | undefined> {
  const output = await deps.run(cli.command, worktreeCurrentArgs(), {
    cwd: workspaceRoot,
    timeoutMs: WORKTREE_CREATE_TIMEOUT_MS,
  })
  return parseWorktreeCurrentOutput(output.stdout)
}

/**
 * 列同一仓库的 worktree 并找同分支记录。
 * @param deps - 服务依赖。
 * @param cli - 已确认的 Orca 命令行。
 * @param workspaceRoot - 工作区根目录。
 * @param repoId - 当前工作区所属的仓库 id。
 * @param branch - 目标分支名。
 * @returns 既有记录；没有时是 undefined。
 */
async function listExisting(
  deps: TicketWorktreeServiceDeps,
  cli: OrcaCli,
  workspaceRoot: string,
  repoId: string,
  branch: string,
): Promise<WorktreeRecord | undefined> {
  const output = await deps.run(cli.command, worktreeListArgs(repoId), {
    cwd: workspaceRoot,
    timeoutMs: WORKTREE_CREATE_TIMEOUT_MS,
  })
  const records = parseWorktreeListOutput(output.stdout)
  if (records === undefined) {
    throw new OrcaOutputError({ id: 'error.worktreeBadList' })
  }
  return findWorktreeByBranch(records, branch)
}

/**
 * 把 Orca 记录整理成协议结果。显示名缺失时退回本次计划的工作区名，分支去掉 `refs/heads/`。
 * @param record - Orca 返回的 worktree。
 * @param reference - 后端详情里的工单链接。
 * @param fallbackName - 显示名缺失时退回的工作区名（与分支名同值）。
 * @param created - 本次是否新建。
 * @returns 协议结果。
 */
function worktreeResultOf(
  record: WorktreeRecord,
  reference: string,
  fallbackName: string,
  created: boolean,
): TicketWorktreeResult {
  return {
    id: record.id,
    path: record.path,
    branch: normalizeBranch(record.branch),
    name: record.displayName.length > 0 ? record.displayName : fallbackName,
    reference,
    created,
  }
}

/** Orca 拒绝链接时的原始诊断；命中后换成可操作的中文说明。 */
const UNSUPPORTED_REFERENCE = /Unsupported reference URL/i

/**
 * 命令行的可操作诊断。带 `--json` 的 Orca 把错误信封写在标准输出上；
 * 优先从那里读出错误码与消息，其次才是标准错误的一行。
 * @param error - 命令执行失败。
 * @returns 截断后的诊断。
 */
function commandDiagnostic(error: CommandError): DisplayText {
  const parsed = parseErrorEnvelope(error.stdout)
  if (parsed !== undefined) return parsed
  return commandFailureDetail(error)
}

function parseErrorEnvelope(stdout: string): string | undefined {
  try {
    const value: unknown = JSON.parse(stdout)
    if (!isRecord(value) || !isRecord(value['error'])) return undefined
    const error = value['error']
    const code = typeof error['code'] === 'string' ? error['code'] : null
    const message = typeof error['message'] === 'string' ? error['message'] : null
    if (message === null) return undefined
    const text = code === null ? message : `${code}: ${message}`
    return text.length > 200 ? `${text.slice(0, 200)}…` : text
  } catch {
    return undefined
  }
}

/** 输出形状不符合预期；由外层映射成创建失败。 */
class OrcaOutputError extends Error {
  readonly detail: MessageRef

  constructor(detail: MessageRef) {
    super(diagnosticText(detail))
    this.detail = detail
    this.name = 'OrcaOutputError'
  }
}

function referenceOf(target: TicketParams): TicketReference {
  return { ref: target.ref, number: target.number }
}

function unsupported<T>(kind: BackendKind, action: MessageRef): RpcResult<T> {
  if (kind === 'markdown') {
    return failure(
      ERROR_CODES.capabilityUnsupported,
      { id: 'error.worktreeLocalTicket' },
    )
  }
  return failure(
    ERROR_CODES.capabilityUnsupported,
    { id: 'error.unsupported', params: { backend: backendName(kind), action } },
  )
}

function mapError(error: unknown): RpcErrorBody {
  if (error instanceof TrackerError) {
    return errorBody(error.code, error.detail ?? error.message)
  }
  if (error instanceof CommandError) {
    if (error.kind === 'not-found') {
      return errorBody(ERROR_CODES.orcaMissing, { id: 'error.orca-missing' })
    }
    const detail = commandDiagnostic(error)
    if (error.kind !== 'timeout' && UNSUPPORTED_REFERENCE.test(diagnosticText(detail))) {
      return errorBody(ERROR_CODES.worktreeCreateFailed, { id: 'error.worktreeBadLink' })
    }
    return errorBody(ERROR_CODES.worktreeCreateFailed, {
      id: error.kind === 'timeout' ? 'error.worktreeTimeout' : 'error.worktreeFailed',
      params: { detail },
    })
  }
  if (error instanceof OrcaOutputError) {
    return errorBody(ERROR_CODES.worktreeCreateFailed, error.detail)
  }
  return errorBody(ERROR_CODES.internal, { id: 'error.unexpected.worktree' })
}

function logResult(
  deps: TicketWorktreeServiceDeps,
  level: 'info' | 'warn',
  kind: BackendKind | undefined,
  action: keyof typeof TICKET_ACTIONS,
  startedAt: number,
  code?: ErrorCode,
): void {
  deps.log(level, LOG_EVENTS.ticket, {
    result: code === undefined ? 'ok' : 'error',
    action: TICKET_ACTIONS[action],
    ...(kind === undefined ? {} : { backend: kind }),
    ...(code === undefined ? {} : { code }),
    durationMs: Math.max(0, deps.now() - startedAt),
  })
}

function failure<T>(code: ErrorCode, message: DisplayText): RpcResult<T> {
  return { ok: false, error: errorBody(code, message) }
}
