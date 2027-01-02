import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { AgentKindState } from '../core/skill-command.ts'
import {
  createSkillCommandService,
  hasFeatureChain,
  hasHarnessMarker,
  type SkillCommandHost,
} from './skill-command-service.ts'

/** 假宿主：设置、agent 列表与存储都能换。 */
function fakeHost(overrides: {
  readonly setting?: string | null
  readonly agents?: readonly AgentKindState[]
  readonly remembered?: string | null
  readonly failSetting?: boolean
  readonly failAgents?: boolean
  readonly harnessRoots?: readonly string[]
  readonly featureChainRoots?: readonly string[]
  readonly skills?: readonly string[]
  readonly failSkills?: boolean
  readonly codexPlugins?: readonly string[]
}): SkillCommandHost & { readonly stored: string[] } {
  const stored: string[] = []
  return {
    stored,
    codexPlugins: async () => overrides.codexPlugins ?? [],
    hasHarness: async (root) => overrides.harnessRoots?.includes(root) ?? false,
    hasFeatureChain: async (root) => overrides.featureChainRoots?.includes(root) ?? false,
    hasSkill: async (_root, name) => {
      if (overrides.failSkills === true) throw new Error('unreadable')
      return (overrides.skills ?? ['matt-feature', 'matt-bug']).includes(name)
    },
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

describe('harness repo detection', () => {
  it('marks the resolution when the workspace uses the harness', async () => {
    const service = createSkillCommandService(fakeHost({ harnessRoots: ['/repo'] }))
    await expect(service.resolve('/repo')).resolves.toMatchObject({ harness: true })
  })

  it('does not mark other workspaces or a missing workspace', async () => {
    const service = createSkillCommandService(fakeHost({ harnessRoots: ['/repo'] }))
    await expect(service.resolve('/other')).resolves.not.toHaveProperty('harness')
    await expect(service.resolve()).resolves.not.toHaveProperty('harness')
  })

  it('looks for docs/agents/harness.toml on disk', async () => {
    const root = await mkdtemp(join(tmpdir(), 'mattwf-harness-'))
    try {
      await expect(hasHarnessMarker(root)).resolves.toBe(false)
      await mkdir(join(root, 'docs', 'agents'), { recursive: true })
      await writeFile(join(root, 'docs', 'agents', 'harness.toml'), '')
      await expect(hasHarnessMarker(root)).resolves.toBe(true)
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})

describe('harness feature chain detection', () => {
  it('marks a harness workspace that has the feature chain', async () => {
    const service = createSkillCommandService(
      fakeHost({ harnessRoots: ['/new', '/old'], featureChainRoots: ['/new'] }),
    )
    await expect(service.resolve('/new')).resolves.toMatchObject({ featureChain: true })
    await expect(service.resolve('/old')).resolves.not.toHaveProperty('featureChain')
  })

  const skills = (...names: string[]): string =>
    JSON.stringify({ plugins: { 'agent-harness@agent-harness': { skills: names } } })

  it.each([
    ['lists supervise-feature', skills('supervise-grill', 'supervise-feature'), true],
    ['is from an older harness', skills('supervise-grill'), false],
    ['pins no plugin', '{"version":"0.5.0"}', false],
    ['is not JSON', '{', false],
    ['is missing', null, false],
  ] as const)('reads a manifest that %s', async (_case, manifest, expected) => {
    const root = await mkdtemp(join(tmpdir(), 'mattwf-manifest-'))
    try {
      if (manifest !== null) {
        await mkdir(join(root, 'docs', 'agents'), { recursive: true })
        await writeFile(join(root, 'docs', 'agents', 'harness-manifest.json'), manifest)
      }
      await expect(hasFeatureChain(root)).resolves.toBe(expected)
    } finally {
      await rm(root, { recursive: true, force: true })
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

  it('checks both intake skills in a harness with the feature chain', async () => {
    await expect(
      resolve({ skills: [], harnessRoots: ['/repo'], featureChainRoots: ['/repo'] }),
    ).resolves.toMatchObject({
      harness: true,
      featureChain: true,
      missingIntakeSkills: ['matt-feature', 'matt-bug'],
    })
  })

  it('checks both skills in an older harness, where New feature copies the intake skill', async () => {
    await expect(resolve({ skills: [], harnessRoots: ['/repo'] })).resolves.toMatchObject({
      harness: true,
      missingIntakeSkills: ['matt-feature', 'matt-bug'],
    })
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
