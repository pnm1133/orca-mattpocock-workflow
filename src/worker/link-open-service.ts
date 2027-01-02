/**
 * 外链打开服务：面板点击链接后，由 worker 负责真正打开。
 *
 * 两条路分开走，互不依赖 Orca 的“链接默认在站内打开”设置：
 * - `orca`：调 Orca 命令行 `tab create` 在当前工作区建浏览器标签页并聚焦；
 * - `external`：调系统默认打开命令（macOS `open`、Linux `xdg-open`、Windows `rundll32.exe`）。
 */
import { isRecord } from '../core/json.ts'
import type { CommandRunner } from '../core/ticket.ts'
import { CommandError, commandFailureDetail, errorBody } from '../core/tracker-error.ts'
import type {
  LinkOpenDestination,
  LinkOpenResult,
} from '../protocol/link-open.ts'
import { ERROR_CODES, type ErrorCode, type RpcResult } from '../protocol/tracker.ts'
import { resolveOrcaCli } from './orca-cli.ts'
import type { DisplayText } from '../protocol/message.ts'

/** 打开一个链接最多等这么久；命令行异常或浏览器卡住时不让面板一直转圈。 */
export const LINK_OPEN_TIMEOUT_MS = 15_000

/** 链接长度上限，与 Orca host 的 shell.openExternal 校验保持一致。 */
const MAX_URL_LENGTH = 8192

/** ASCII 与 Unicode 控制字符（C0、DEL、C1），不允许出现在链接正文里。 */
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/

/** 解析后仍不得残留的空白或控制字符（例如 `mailto:` 不透明路径中的空格）。 */
const UNSAFE_URL_CHARS = /[\u0000-\u001f\u007f-\u009f\s]/

/** 外链打开服务依赖。 */
export interface LinkOpenServiceDeps {
  /** 命令执行器；Orca 命令行与系统打开命令共用。 */
  readonly run: CommandRunner
  /** 读取当前工作区根目录；认不到时返回 null，标签页交给 Orca 的当前工作区。 */
  readonly getWorkspaceRoot: () => Promise<string | null>
  /** 平台覆盖；测试注入，正式代码用 `process.platform`。 */
  readonly platform?: NodeJS.Platform | undefined
  /** Orca 命令行候选；测试注入固定候选。 */
  readonly candidates?: (() => readonly string[]) | undefined
}

/** 面板外链打开入口。 */
export interface LinkOpenService {
  /**
   * 处理一次 `link.open` 请求。
   * @param input - `{ url, destination }`。
   * @returns 是否已交给目标打开；失败时带可直接显示的诊断。
   */
  handle(input: unknown): Promise<RpcResult<LinkOpenResult>>
}

/**
 * 创建外链打开服务。
 * @param deps - 命令执行器、工作区与平台。
 * @returns 链接打开服务。
 */
export function createLinkOpenService(deps: LinkOpenServiceDeps): LinkOpenService {
  return {
    handle(input) {
      return openLink(deps, input)
    },
  }
}

async function openLink(
  deps: LinkOpenServiceDeps,
  input: unknown,
): Promise<RpcResult<LinkOpenResult>> {
  if (!isRecord(input)) {
    return failure(ERROR_CODES.invalidParams, { id: 'error.linkParams' })
  }
  const destination = input['destination']
  if (destination !== 'orca' && destination !== 'external') {
    return failure(ERROR_CODES.invalidParams, { id: 'error.linkDestination' })
  }
  const url = normalizeUrl(input['url'], destination)
  if (url === undefined) {
    return failure(
      ERROR_CODES.invalidParams,
      destination === 'orca' ? { id: 'error.linkHttpOnly' } : { id: 'error.linkHttpOrMailto' },
    )
  }
  return destination === 'orca' ? await openInOrca(deps, url) : await openExternal(deps, url)
}

/**
 * 校验并归一化链接地址。
 * @param raw - 面板传来的原始地址。
 * @param destination - 打开目标；Orca 标签页只接受 http(s)。
 * @returns 规范化后的 URL；不合法时是 undefined。
 */
function normalizeUrl(raw: unknown, destination: LinkOpenDestination): string | undefined {
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_URL_LENGTH) return undefined
  if (CONTROL_CHARS.test(trimmed)) return undefined
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return undefined
  }
  if (UNSAFE_URL_CHARS.test(parsed.href)) return undefined
  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return parsed.href
  if (destination === 'external' && parsed.protocol === 'mailto:') return parsed.href
  return undefined
}

/** 在 Orca 当前工作区新建浏览器标签页。 */
async function openInOrca(
  deps: LinkOpenServiceDeps,
  url: string,
): Promise<RpcResult<LinkOpenResult>> {
  const workspaceRoot = await deps.getWorkspaceRoot().catch(() => null)
  const cli = await resolveOrcaCli(deps.run, {
    ...(deps.candidates === undefined ? {} : { candidates: deps.candidates() }),
    ...(workspaceRoot === null ? {} : { cwd: workspaceRoot }),
  })
  if (cli === undefined) {
    return failure(
      ERROR_CODES.orcaMissing,
      { id: 'error.orca-missing' },
    )
  }
  const args = [
    'tab',
    'create',
    '--url',
    url,
    ...(workspaceRoot === null ? [] : ['--worktree', `path:${workspaceRoot}`]),
    '--focus',
    '--json',
  ]
  try {
    const output = await deps.run(cli.command, args, {
      ...(workspaceRoot === null ? {} : { cwd: workspaceRoot }),
      timeoutMs: LINK_OPEN_TIMEOUT_MS,
    })
    if (!tabCreated(output.stdout)) {
      return failure(ERROR_CODES.internal, { id: 'error.linkTabResult' })
    }
    return { ok: true, result: { opened: true, destination: 'orca' } }
  } catch (error) {
    return failure(ERROR_CODES.internal, { id: 'error.linkOrcaFailed', params: { detail: cliFailureDetail(error) } })
  }
}

/** 用系统默认浏览器/邮件客户端打开链接。 */
async function openExternal(
  deps: LinkOpenServiceDeps,
  url: string,
): Promise<RpcResult<LinkOpenResult>> {
  const platform = deps.platform ?? process.platform
  const [command, args] = externalOpenCommand(url, platform)
  try {
    await deps.run(command, args, { timeoutMs: LINK_OPEN_TIMEOUT_MS })
    return { ok: true, result: { opened: true, destination: 'external' } }
  } catch (error) {
    return failure(ERROR_CODES.internal, { id: 'error.linkExternalFailed', params: { detail: cliFailureDetail(error) } })
  }
}

/**
 * 各平台的“用默认应用打开 URL”命令。
 * @param url - 已归一化的链接。
 * @param platform - 平台标识。
 * @returns 命令名与参数；直接传参给子进程，不经过 shell 拼接。
 */
function externalOpenCommand(
  url: string,
  platform: NodeJS.Platform,
): readonly [string, readonly string[]] {
  if (platform === 'darwin') return ['open', [url]]
  if (platform === 'win32') return ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
  return ['xdg-open', [url]]
}

/** `orca tab create --json` 成功时带一个 browserPageId。 */
function tabCreated(stdout: string): boolean {
  try {
    const value: unknown = JSON.parse(stdout)
    if (!isRecord(value) || value['ok'] !== true) return false
    const result = value['result']
    return (
      isRecord(result) &&
      typeof result['browserPageId'] === 'string' &&
      result['browserPageId'].length > 0
    )
  } catch {
    return false
  }
}

/** 命令失败诊断：优先 Orca 的 JSON 错误信封，其次标准错误第一行。 */
function cliFailureDetail(error: unknown): DisplayText {
  if (error instanceof CommandError) {
    const envelope = parseErrorEnvelope(error.stdout)
    return envelope ?? commandFailureDetail(error)
  }
  return error instanceof Error ? error.message : String(error)
}

function parseErrorEnvelope(stdout: string): string | undefined {
  try {
    const value: unknown = JSON.parse(stdout)
    if (!isRecord(value) || !isRecord(value['error'])) return undefined
    const message = value['error']['message']
    if (typeof message !== 'string' || message.length === 0) return undefined
    const code = value['error']['code']
    const text = typeof code === 'string' && code.length > 0 ? `${code}: ${message}` : message
    return text.length > 200 ? `${text.slice(0, 200)}…` : text
  } catch {
    return undefined
  }
}

function failure<T>(code: ErrorCode, message: DisplayText): RpcResult<T> {
  return { ok: false, error: errorBody(code, message) }
}
