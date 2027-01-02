import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { installPoolSkills } from './skill-installer.ts'
import { createWorkflowSkills, renderOpenAiYaml, renderSkillFile } from './workflow-skills.ts'

let target = ''

beforeEach(async () => {
  target = await mkdtemp(join(tmpdir(), 'mattwf-skills-'))
})

afterEach(async () => {
  await rm(target, { recursive: true, force: true })
})

describe('入池技能安装', () => {
  it('把两个入池技能复制进目标目录', async () => {
    const result = await installPoolSkills({ targets: [target] })

    expect(result.failed).toEqual([])
    expect(result.installed.map((entry) => entry.skill).sort()).toEqual([
      'matt-bug',
      'matt-feature',
    ])
    for (const skill of createWorkflowSkills()) {
      const copied = await readFile(join(target, skill.name, 'SKILL.md'), 'utf8')
      expect(copied).toBe(renderSkillFile(skill))
      const yaml = await readFile(join(target, skill.name, 'agents', 'openai.yaml'), 'utf8')
      expect(yaml).toBe(renderOpenAiYaml(skill))
    }
  })

  it('用户改过的 SKILL.md 保持原样，并报告为保留', async () => {
    const edited = join(target, 'matt-bug', 'SKILL.md')
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(edited, 'my own notes\n')

    const result = await installPoolSkills({ targets: [target] })

    expect(await readFile(edited, 'utf8')).toBe('my own notes\n')
    expect(result.kept).toEqual([{ skill: 'matt-bug', directory: target }])
    expect(result.installed).toEqual([{ skill: 'matt-feature', directory: target }])
    expect(result.failed).toEqual([])
  })

  it('只存在当前版本的 SKILL.md 时补写 agents/openai.yaml', async () => {
    const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))

    const result = await installPoolSkills({ targets: [target] })

    const yaml = await readFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), 'utf8')
    expect(yaml).toBe(renderOpenAiYaml(bug))
    expect(result.installed.map((entry) => entry.skill).sort()).toEqual([
      'matt-bug',
      'matt-feature',
    ])
    expect(result.kept).toEqual([])
    expect(result.failed).toEqual([])
  })

  it('用户改过的 agents/openai.yaml 保持原样，并报告为保留', async () => {
    const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!
    const edited = join(target, 'matt-bug', 'agents', 'openai.yaml')
    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))
    await writeFile(edited, 'policy:\n  allow_implicit_invocation: true\n')

    const result = await installPoolSkills({ targets: [target] })

    expect(await readFile(edited, 'utf8')).toBe('policy:\n  allow_implicit_invocation: true\n')
    expect(result.kept).toEqual([{ skill: 'matt-bug', directory: target }])
    expect(result.installed).toEqual([{ skill: 'matt-feature', directory: target }])
    expect(result.failed).toEqual([])
  })

  it('重复安装时，内容相同的文件仍算已安装', async () => {
    await installPoolSkills({ targets: [target] })

    const result = await installPoolSkills({ targets: [target] })

    expect(result.installed).toHaveLength(2)
    expect(result.kept).toEqual([])
    expect(result.failed).toEqual([])
  })

  it('不碰旧的 mattwf-dev-* 目录，仍把新名字装进目标目录', async () => {
    const legacy = join(target, 'mattwf-dev-bug', 'SKILL.md')
    await mkdir(join(target, 'mattwf-dev-bug'), { recursive: true })
    await writeFile(legacy, 'legacy\n')

    const result = await installPoolSkills({ targets: [target] })

    expect(await readFile(legacy, 'utf8')).toBe('legacy\n')
    expect(result.installed.map((entry) => entry.skill).sort()).toEqual([
      'matt-bug',
      'matt-feature',
    ])
    expect(result.kept).toEqual([])
    expect(result.failed).toEqual([])
  })

  it('agents/openai.yaml 写失败时不留下 SKILL.md', async () => {
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'agents'), 'not a directory')

    const result = await installPoolSkills({ targets: [target] })

    expect(result.failed).toHaveLength(1)
    expect(result.failed[0]).toMatchObject({ skill: 'matt-bug', directory: target })
    expect(result.installed).toEqual([{ skill: 'matt-feature', directory: target }])
    await expect(access(join(target, 'matt-bug', 'SKILL.md'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
  })

  it('目标目录写不进去时报告失败而不是抛错', async () => {
    const blocker = join(target, 'blocker')
    await writeFile(blocker, 'not a directory')

    const result = await installPoolSkills({ targets: [join(blocker, 'skills')] })

    expect(result.installed).toEqual([])
    expect(result.failed).toHaveLength(2)
    expect(result.failed[0]?.reason).toBeTruthy()
  })
})
