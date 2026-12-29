import { describe, expect, it } from 'vitest'

import { GH_ISSUES_OUTPUT } from '../adapters/github/fixtures.ts'
import type { CommandRunner } from '../core/ticket.ts'
import { createBackendResolver } from './backend-resolver.ts'

const NOW = 1_700_000_000_000
const MAIN = '/repo'
const ATTACHED = '/repo-feature'

/** `git remote -v` 的一段正常输出：GitHub 远端不需要探测 glab。 */
const GITHUB_REMOTE = [
  'origin\tgit@github.com:cnzgray/repo.git (fetch)',
  'origin\tgit@github.com:cnzgray/repo.git (push)',
  '',
].join('\n')

describe('后端解析缓存', () => {
  it('同一仓库的多个 worktree 共用一次命令行探测', async () => {
    const commands: string[] = []
    const run: CommandRunner = (command, args) => {
      commands.push(`${command} ${args.join(' ')}`)
      return Promise.resolve({ stdout: GITHUB_REMOTE, stderr: '' })
    }
    const resolve = createBackendResolver({
      run,
      now: () => NOW,
      scope: (workspaceRoot) => Promise.resolve(workspaceRoot === ATTACHED ? MAIN : workspaceRoot),
    })

    const first = await resolve(MAIN)
    const second = await resolve(ATTACHED)

    expect(first.kind).toBe('github')
    expect(second.kind).toBe('github')
    expect(commands).toEqual(['git remote -v'])
    // 复用同一份解析结果：两个 worktree 看到同一个远端地址。
    expect(second.address).toEqual(first.address)
  })

  it('不同仓库各探测一次', async () => {
    const commands: string[] = []
    const run: CommandRunner = (command, args) => {
      commands.push(`${command} ${args.join(' ')}`)
      return Promise.resolve({ stdout: GITHUB_REMOTE, stderr: '' })
    }
    const resolve = createBackendResolver({ run, now: () => NOW })

    await resolve('/repo-a')
    await resolve('/repo-b')

    expect(commands).toEqual(['git remote -v', 'git remote -v'])
  })
})

describe('GitHub SSH aliases', () => {
  it.each(['git@personal:team/repo.git', 'ssh://git@personal:2222/team/repo.git'])(
    'uses GitHub for backend checks and snapshot reads with %s',
    async (url) => {
      const commands: string[] = []
      const run: CommandRunner = async (command, args) => {
        commands.push([command, ...args].join(' '))
        const stdout = command === 'git' ? `origin\t${url} (fetch)`
          : command === 'ssh' ? 'user git\nhostname GitHub.com\n'
          : GH_ISSUES_OUTPUT
        return { stdout, stderr: '' }
      }
      const backend = await createBackendResolver({ run, now: () => NOW, cache: false })(MAIN)
      expect(backend.kind).toBe('github')
      expect(backend.address).toEqual({ host: 'github.com', path: 'team/repo' })
      expect(backend.candidate).toBeUndefined()
      const snapshot = await backend.tracker.fetchSnapshot(MAIN)
      expect(snapshot.repository).toBe('team/repo')
      expect(snapshot.loaded).toBeGreaterThan(0)
      expect(commands).toContain('ssh -G -- personal')
      expect(commands.some(command => command.startsWith('gh api '))).toBe(true)
    },
  )

  it.each([
    ['https://github-personal/team/repo.git', 'hostname github.com', false],
    ['git@github-personal:team/repo.git', 'hostname git.example.org', true],
    ['git@github-personal:team/repo.git', null, true],
  ] as const)('preserves fallback for %s with SSH result %s', async (url, config, probe) => {
    let queried = false
    const run: CommandRunner = async command => {
      if (command === 'ssh') {
        queried = true
        if (config === null) throw new Error('ssh unavailable')
        return { stdout: config, stderr: '' }
      }
      return { stdout: command === 'git' ? `origin\t${url} (fetch)` : '', stderr: '' }
    }
    const backend = await createBackendResolver({ run, now: () => NOW })(MAIN)
    expect(backend.kind).toBe('markdown')
    expect(backend.address?.host).toBe('github-personal')
    expect(queried).toBe(probe)
  })
})
