import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { AgentKindState } from '../core/skill-command.ts'
import { findSkillFile } from './skill-catalog.ts'
import {
  createSkillCommandService,
  SKILL_COMMAND_STORAGE_KEY,
  type SkillCommandHost,
} from './skill-command-service.ts'

/** 假宿主：设置、agent 列表与存储都能换。 */
function fakeHost(overrides: {
  readonly setting?: string | null
  readonly agents?: readonly AgentKindState[]
  readonly remembered?: string | null
  readonly failSetting?: boolean
  readonly failAgents?: boolean
  readonly skills?: readonly string[]
  readonly failSkills?: boolean
  readonly codexPlugins?: readonly string[]
  readonly hasSkill?: (workspaceRoot: string, name: string) => Promise<boolean>
}): SkillCommandHost & { readonly stored: string[] } {
  const stored: string[] = []
  return {
    stored,
    codexPlugins: async () => overrides.codexPlugins ?? [],
    hasSkill:
      overrides.hasSkill ??
      (async (_root, name) => {
        if (overrides.failSkills === true) throw new Error('unreadable')
        return (overrides.skills ?? ['matt-feature', 'matt-bug']).includes(name)
      }),
    getSetting: async () => {
      if (overrides.failSetting === true) throw new Error('没有 settings:own')
      return overrides.setting ?? null
    },
    listAgents: async () => {
      if (overrides.failAgents === true) throw new Error('没有 agent:read')
      return overrides.agents ?? []
    },
    readRemembered: async () => overrides.remembered ?? null,
    writeRemembered: async (style) => {
      stored.push(style)
    },
  }
}

describe('技能命令写法解析', () => {
  it('手动设置压过探测结果', async () => {
    const service = createSkillCommandService(
      fakeHost({ setting: 'omp', agents: [{ kind: 'codex', state: 'working' }] }),
    )
    await expect(service.resolve()).resolves.toEqual({ style: 'omp', source: 'setting' })
  })

  it('探测到在跑的 agent 时用它并记住', async () => {
    const host = fakeHost({ agents: [{ kind: 'omp', state: 'working' }] })
    const service = createSkillCommandService(host)
    await expect(service.resolve()).resolves.toEqual({ style: 'omp', source: 'detected' })
    expect(host.stored).toEqual(['omp'])
  })

  it('没有 agent 在跑时用记住的值', async () => {
    expect(SKILL_COMMAND_STORAGE_KEY).toBe('skillCommand.style')
    const service = createSkillCommandService(fakeHost({ remembered: 'codex' }))
    await expect(service.resolve()).resolves.toEqual({ style: 'codex', source: 'remembered' })
  })

  it('探测不到也读不到设置时用默认写法', async () => {
    const service = createSkillCommandService(
      fakeHost({ failSetting: true, failAgents: true }),
    )
    await expect(service.resolve()).resolves.toEqual({ style: 'claude', source: 'default' })
  })

  it('设置与探测都失败时不抛错', async () => {
    const service = createSkillCommandService(fakeHost({ failSetting: true, failAgents: true }))
    await expect(service.resolve()).resolves.toMatchObject({ style: 'claude' })
  })
})

describe('Codex 插件命名空间', () => {
  it('Codex 写法带上已启用的插件', async () => {
    const service = createSkillCommandService(
      fakeHost({ setting: 'codex', codexPlugins: ['mattpocock-skills'] }),
    )
    await expect(service.resolve()).resolves.toMatchObject({ plugins: ['mattpocock-skills'] })
  })

  it('别的写法认裸名，不带插件', async () => {
    const service = createSkillCommandService(
      fakeHost({ setting: 'claude', codexPlugins: ['mattpocock-skills'] }),
    )
    await expect(service.resolve()).resolves.not.toHaveProperty('plugins')
  })
})

describe('repositories with harness files', () => {
  it('returns the same answer for a repository with harness files as for one without them', async () => {
    const withHarnessRoot = await mkdtemp(join(tmpdir(), 'mattwf-with-harness-'))
    const plainRoot = await mkdtemp(join(tmpdir(), 'mattwf-plain-'))
    try {
      await mkdir(join(withHarnessRoot, 'docs', 'agents'), { recursive: true })
      await writeFile(join(withHarnessRoot, 'docs', 'agents', 'harness.toml'), '[boundaries]\n')
      await writeFile(
        join(withHarnessRoot, 'docs', 'agents', 'harness-manifest.json'),
        JSON.stringify({
          plugins: {
            'agent-harness@agent-harness': { skills: ['supervise-feature', 'supervise-bug'] },
          },
        }),
      )
      for (const root of [withHarnessRoot, plainRoot]) {
        for (const name of ['matt-feature', 'matt-bug']) {
          await mkdir(join(root, '.agents', 'skills', name), { recursive: true })
          await writeFile(join(root, '.agents', 'skills', name, 'SKILL.md'), '# skill\n')
        }
      }

      const service = createSkillCommandService(
        fakeHost({
          hasSkill: async (workspaceRoot, name) =>
            (await findSkillFile([join(workspaceRoot, '.agents', 'skills')], name)) !== undefined,
        }),
      )

      const withHarness = await service.resolve(withHarnessRoot)
      const withoutHarness = await service.resolve(plainRoot)

      expect(withHarness).toEqual(withoutHarness)
      expect(withHarness).toEqual({ style: 'claude', source: 'default' })
      expect(Object.keys(withHarness)).not.toContain('harness')
      expect(Object.keys(withHarness)).not.toContain('featureChain')
    } finally {
      await rm(withHarnessRoot, { recursive: true, force: true })
      await rm(plainRoot, { recursive: true, force: true })
    }
  })
})

describe('intake skill detection', () => {
  const resolve = (overrides: Parameters<typeof fakeHost>[0], root: string | undefined = '/repo') =>
    createSkillCommandService(fakeHost(overrides)).resolve(root)

  it('names every intake skill that is not installed', async () => {
    await expect(resolve({ skills: [] })).resolves.toMatchObject({
      missingIntakeSkills: ['matt-feature', 'matt-bug'],
    })
    await expect(resolve({ skills: ['matt-feature'] })).resolves.toMatchObject({
      missingIntakeSkills: ['matt-bug'],
    })
  })

  it('adds nothing when both are installed', async () => {
    await expect(resolve({})).resolves.not.toHaveProperty('missingIntakeSkills')
  })

  it('does not treat old mattwf-dev-* folders as installed', async () => {
    await expect(
      resolve({ skills: ['mattwf-dev-feature', 'mattwf-dev-bug'] }),
    ).resolves.toMatchObject({
      missingIntakeSkills: ['matt-feature', 'matt-bug'],
    })
  })

  it('does not warn without a workspace or when the check fails', async () => {
    await expect(
      createSkillCommandService(fakeHost({ skills: [] })).resolve(),
    ).resolves.not.toHaveProperty('missingIntakeSkills')
    await expect(resolve({ failSkills: true })).resolves.not.toHaveProperty('missingIntakeSkills')
  })
})
