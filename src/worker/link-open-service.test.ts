import { describe, expect, it } from 'vitest'

import type { CommandRunner } from '../core/ticket.ts'
import { CommandError } from '../core/tracker-error.ts'
import { ERROR_CODES } from '../protocol/tracker.ts'
import { LINK_OPEN_TIMEOUT_MS, createLinkOpenService } from './link-open-service.ts'

const WORKSPACE = '/repo'
const URL = 'https://example.com/issues/18'

interface Call {
  readonly command: string
  readonly args: readonly string[]
  readonly cwd: string | undefined
  readonly timeoutMs: number | undefined
}

function makeService(options: {
  readonly workspaceRoot?: string | null
  readonly platform?: NodeJS.Platform
  readonly version?: string | Error
  readonly tabCreate?: (args: readonly string[]) => string | Error
  readonly open?: (command: string, args: readonly string[]) => void | Error
} = {}): {
  readonly service: ReturnType<typeof createLinkOpenService>
  readonly calls: Call[]
} {
  const calls: Call[] = []
  const run: CommandRunner = async (command, args, settings) => {
    calls.push({ command, args, cwd: settings?.cwd, timeoutMs: settings?.timeoutMs })
    if (args.includes('--version')) {
      const reply = options.version ?? '1.4.312'
      if (reply instanceof Error) throw reply
      return { stdout: reply, stderr: '' }
    }
    if (command === 'orca') {
      const reply = options.tabCreate?.(args) ?? JSON.stringify({
        id: 'op',
        ok: true,
        result: { browserPageId: 'page-1' },
        _meta: {},
      })
      if (reply instanceof Error) throw reply
      return { stdout: reply, stderr: '' }
    }
    const error = options.open?.(command, args)
    if (error instanceof Error) throw error
    return { stdout: '', stderr: '' }
  }
  const service = createLinkOpenService({
    run,
    getWorkspaceRoot: async () => (options.workspaceRoot === undefined ? WORKSPACE : options.workspaceRoot),
    platform: options.platform ?? 'darwin',
    candidates: () => ['orca'],
  })
  return { service, calls }
}

describe('外链打开服务', () => {
  it('destination=orca 用 Orca 命令行在当前工作区新建浏览器标签页并聚焦', async () => {
    const { service, calls } = makeService()

    const result = await service.handle({ url: URL, destination: 'orca' })

    expect(result).toEqual({ ok: true, result: { opened: true, destination: 'orca' } })
    expect(calls.map((call) => [call.command, call.args])).toEqual([
      ['orca', ['--version']],
      [
        'orca',
        [
          'tab',
          'create',
          '--url',
          URL,
          '--worktree',
          `path:${WORKSPACE}`,
          '--focus',
          '--json',
        ],
      ],
    ])
    expect(calls[1]?.cwd).toBe(WORKSPACE)
    expect(calls[1]?.timeoutMs).toBe(LINK_OPEN_TIMEOUT_MS)
  })

  it('认不到工作区时省略 --worktree，由 Orca 使用当前工作区', async () => {
    const { service, calls } = makeService({ workspaceRoot: null })

    const result = await service.handle({ url: URL, destination: 'orca' })

    expect(result.ok).toBe(true)
    expect(calls[1]?.args).toEqual([
      'tab',
      'create',
      '--url',
      URL,
      '--focus',
      '--json',
    ])
    expect(calls[1]?.cwd).toBeUndefined()
  })

  it('Orca 命令行缺失时返回 orca-missing', async () => {
    const { service } = makeService({
      version: new CommandError('not-found', '找不到可执行文件：orca'),
    })

    const result = await service.handle({ url: URL, destination: 'orca' })

    expect(result).toEqual({
      ok: false,
      error: {
        code: ERROR_CODES.orcaMissing,
        message: expect.stringContaining('Orca 命令行'),
        detail: { id: 'error.orca-missing' },
      },
    })
  })

  it('Orca CLI 失败时带上 JSON 错误信封里的诊断', async () => {
    const { service } = makeService({
      tabCreate: () =>
        new CommandError(
          'failed',
          '命令退出码 1',
          '',
          1,
          JSON.stringify({ ok: false, error: { code: 'invalid_argument', message: '未知工作区' } }),
        ),
    })

    const result = await service.handle({ url: URL, destination: 'orca' })

    expect(result).toEqual({
      ok: false,
      error: {
        code: ERROR_CODES.internal,
        message: '在 Orca 中打开链接失败：invalid_argument: 未知工作区',
        detail: {
          id: 'error.linkOrcaFailed',
          params: { detail: 'invalid_argument: 未知工作区' },
        },
      },
    })
  })

  it('Orca 标签页结果形状不对时按失败返回', async () => {
    const { service } = makeService({ tabCreate: () => '{"ok":true,"result":{}}' })

    const result = await service.handle({ url: URL, destination: 'orca' })

    expect(result.ok).toBe(false)
  })

  it('destination=external 在 macOS 调 open 打开默认浏览器', async () => {
    const { service, calls } = makeService({ platform: 'darwin' })

    const result = await service.handle({ url: URL, destination: 'external' })

    expect(result).toEqual({ ok: true, result: { opened: true, destination: 'external' } })
    expect(calls.map((call) => [call.command, call.args])).toEqual([['open', [URL]]])
  })

  it('destination=external 在 Linux 调 xdg-open，mailto 也允许', async () => {
    const { service, calls } = makeService({ platform: 'linux' })

    const result = await service.handle({
      url: 'mailto:dev@example.com',
      destination: 'external',
    })

    expect(result.ok).toBe(true)
    expect(calls.map((call) => [call.command, call.args])).toEqual([
      ['xdg-open', ['mailto:dev@example.com']],
    ])
  })

  it('destination=external 在 Windows 用 rundll32.exe 单独传参打开 http、https 与 mailto，不调 cmd.exe', async () => {
    for (const url of [
      'http://example.com/path',
      'https://example.com/issues/18',
      'mailto:dev@example.com',
    ]) {
      const { service, calls } = makeService({ platform: 'win32' })

      const result = await service.handle({ url, destination: 'external' })

      expect(result).toEqual({ ok: true, result: { opened: true, destination: 'external' } })
      expect(calls.map((call) => [call.command, call.args])).toEqual([
        ['rundll32.exe', ['url.dll,FileProtocolHandler', url]],
      ])
    }
  })

  it('destination=external 在 Windows 对带引号和 & 的 mailto 链接原样作为单个参数传入，不经 cmd.exe', async () => {
    const crafted = 'mailto:x"&calc&"@a.com'
    const { service, calls } = makeService({ platform: 'win32' })

    const result = await service.handle({ url: crafted, destination: 'external' })

    expect(result).toEqual({ ok: true, result: { opened: true, destination: 'external' } })
    expect(calls.map((call) => [call.command, call.args])).toEqual([
      ['rundll32.exe', ['url.dll,FileProtocolHandler', crafted]],
    ])
  })

  it('destination=external 在 Windows 对包含 %PATH% 的链接原样传参，不经 shell 展开', async () => {
    const withEnvRef = 'https://example.com/%PATH%'
    const { service, calls } = makeService({ platform: 'win32' })

    const result = await service.handle({ url: withEnvRef, destination: 'external' })

    expect(result).toEqual({ ok: true, result: { opened: true, destination: 'external' } })
    expect(calls.map((call) => [call.command, call.args])).toEqual([
      ['rundll32.exe', ['url.dll,FileProtocolHandler', withEnvRef]],
    ])
  })

  it('destination=orca 保持与之前一致，将 URL 解析清理后的换行与 DEL 传给 tab create', async () => {
    for (const [raw, normalized] of [
      ['https://example.com/a\nb', 'https://example.com/ab'],
      ['https://example.com/a\u007fb', 'https://example.com/a%7Fb'],
    ] as const) {
      const { service, calls } = makeService()

      const result = await service.handle({ url: raw, destination: 'orca' })

      expect(result).toEqual({ ok: true, result: { opened: true, destination: 'orca' } })
      expect(calls.map((call) => [call.command, call.args])).toEqual([
        ['orca', ['--version']],
        [
          'orca',
          [
            'tab',
            'create',
            '--url',
            normalized,
            '--worktree',
            `path:${WORKSPACE}`,
            '--focus',
            '--json',
          ],
        ],
      ])
    }
  })

  it('拒绝解析后仍含空白或控制字符的外链，各平台均不启动进程', async () => {
    for (const platform of ['darwin', 'linux', 'win32'] as const) {
      const { service, calls } = makeService({ platform })

      for (const url of [
        'mailto:a b@example.com',
        'mailto:first last@example.com?subject=hi',
      ]) {
        const result = await service.handle({ url, destination: 'external' })

        expect(result).toEqual({
          ok: false,
          error: {
            code: ERROR_CODES.invalidParams,
            message: expect.any(String),
            detail: { id: 'error.linkHttpOrMailto' },
          },
        })
      }
      expect(calls).toEqual([])
    }
  })

  it('允许 URL 解析器清理掉空白或控制字符后的正常外链', async () => {
    const { service, calls } = makeService({ platform: 'win32' })

    for (const [raw, normalized] of [
      ['  https://example.com/a b  ', 'https://example.com/a%20b'],
      ['mailto:dev@example.com?subject=hello world', 'mailto:dev@example.com?subject=hello%20world'],
      ['mailto:a\tb@example.com', 'mailto:ab@example.com'],
      ['https://example.com/a\nb', 'https://example.com/ab'],
      ['https://example.com/a\u007fb', 'https://example.com/a%7Fb'],
    ] as const) {
      const result = await service.handle({ url: raw, destination: 'external' })
      expect(result).toEqual({ ok: true, result: { opened: true, destination: 'external' } })
      expect(calls.at(-1)?.command).toBe('rundll32.exe')
      expect(calls.at(-1)?.args).toEqual(['url.dll,FileProtocolHandler', normalized])
    }
  })

  it('拒绝非法 URL 与 mailto 的 Orca 标签页', async () => {
    const { service, calls } = makeService()

    for (const input of [
      { url: 'javascript:alert(1)', destination: 'external' },
      { url: 'file:///etc/passwd', destination: 'orca' },
      { url: 'mailto:dev@example.com', destination: 'orca' },
      { url: 'not a url', destination: 'external' },
      { url: URL, destination: 'unknown' },
    ]) {
      const result = await service.handle(input)
      expect(result.ok).toBe(false)
    }
    expect(calls).toEqual([])
  })
})
