import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createNodeSnapshotStore } from '../adapters/fs/snapshot-store.ts'
import { createFakeGh, fakeToken } from '../adapters/github/account-test-support.ts'
import { createGithubAccounts } from '../adapters/github/accounts.ts'
import { createGithubEnvProbe } from '../adapters/github/env.ts'
import type { EnvCommandProbe } from '../core/env-check.ts'
import { TRACKER_LABELS } from '../protocol/labels.ts'
import { RPC_METHODS } from '../protocol/tracker.ts'
import { createBackendResolver } from './backend-resolver.ts'
import { createEnvCheckService } from './env-check-service.ts'
import { createSnapshotService } from './snapshot-service.ts'

let directory: string

beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), 'mattwf-accounts-'))
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

describe('仓库属于非活动 gh 账号', () => {
  it('环境检查与列表都通过，令牌不进日志、缓存和面板数据', async () => {
    const work = fakeToken('work')
    const gh = createFakeGh({
      accounts: [
        { login: 'home', repositories: [] },
        { login: 'work', repositories: ['acme/app'] },
      ],
      workspaces: { '/app': 'acme/app' },
      // 模拟 gh 把令牌回显到错误里：任何出口都不能带出去。
      fail: (call) => (call.args[0] === 'label' ? `gh: boom ${work}` : undefined),
    })
    const githubAccounts = createGithubAccounts({ run: gh.run, env: {} })
    const logs: unknown[] = []
    const log = (...entry: unknown[]): void => {
      logs.push(entry)
    }
    const resolve = createBackendResolver({ run: gh.run, githubAccounts, now: () => 0 })
    const snapshot = createSnapshotService({
      resolve,
      scope: async (root) => root,
      now: () => 0,
      labels: TRACKER_LABELS,
      log,
      store: createNodeSnapshotStore({ root: directory }),
    })
    const idle: EnvCommandProbe = {
      kind: 'gitlab',
      cli: async () => ({ status: 'pass', detail: '' }),
      auth: async () => ({ status: 'pass', detail: '' }),
      repository: async () => ({ status: 'pass', detail: '' }),
    }
    const envCheck = createEnvCheckService({
      resolve,
      github: createGithubEnvProbe({ run: gh.run, accounts: githubAccounts }),
      gitlab: idle,
      gitea: idle,
      files: { homeDirectory: () => '/home/me', isFile: async () => true },
      localIssues: async () => ({ status: 'no-scratch' }),
      skills: { locate: async () => '/skills' },
      plugins: { find: async () => [] },
      run: gh.run,
      resolveExecutable: async (command) => command,
      now: () => 0,
      deadline: async (task) => ({ ok: true, value: await task }),
      log,
    })

    const report = await envCheck.handle(RPC_METHODS.envCheck, { workspaceRoot: '/app' })
    const list = await snapshot.handle(RPC_METHODS.snapshotRefresh, { workspaceRoot: '/app', full: true })
    const options = await resolve('/app').then(({ tracker }) =>
      tracker.fetchOptions?.('/app').catch((error: unknown) => String(error)),
    )

    expect(report.ok && report.result.items.find((item) => item.id === 'repository')).toMatchObject({
      status: 'pass',
      detail: { params: { account: 'work' } },
    })
    expect(list.ok).toBe(true)
    expect(options).toContain('TrackerError')
    const files = await readdir(directory, { recursive: true, withFileTypes: true })
    const stored = await Promise.all(
      files.filter((file) => file.isFile()).map((file) => readFile(join(file.parentPath, file.name), 'utf8')),
    )
    expect(stored.length).toBeGreaterThan(0)
    expect(JSON.stringify([report, list, options, logs, stored])).not.toContain(work)
  })
})
