import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import type { AgentKindState } from '../core/skill-command.ts'
import {
  createSkillCommandService,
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
  readonly skills?: readonly string[]
  readonly failSkills?: boolean
}): SkillCommandHost & { readonly stored: string[] } {
  const stored: string[] = []
  return {
    stored,
    hasHarness: async (root) => overrides.harnessRoots?.includes(root) ?? false,
    hasSkill: async (_root, name) => {
      if (overrides.failSkills === true) throw new Error('unreadable')
      return (overrides.skills ?? ['mattwf-feature']).includes(name)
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

describe('feature intake skill detection', () => {
  it('marks the resolution when mattwf-feature is not installed', async () => {
    const service = createSkillCommandService(fakeHost({ skills: [] }))
    await expect(service.resolve('/repo')).resolves.toMatchObject({ featureSkillMissing: true })
  })

  it('does not mark an installed skill', async () => {
    const service = createSkillCommandService(fakeHost({}))
    await expect(service.resolve('/repo')).resolves.not.toHaveProperty('featureSkillMissing')
  })

  it('does not mark a harness workspace, which copies another command', async () => {
    const service = createSkillCommandService(fakeHost({ skills: [], harnessRoots: ['/repo'] }))
    await expect(service.resolve('/repo')).resolves.not.toHaveProperty('featureSkillMissing')
  })

  it('does not warn without a workspace or when the check fails', async () => {
    await expect(createSkillCommandService(fakeHost({ skills: [] })).resolve()).resolves.not.toHaveProperty(
      'featureSkillMissing',
    )
    await expect(
      createSkillCommandService(fakeHost({ failSkills: true })).resolve('/repo'),
    ).resolves.not.toHaveProperty('featureSkillMissing')
  })
})
