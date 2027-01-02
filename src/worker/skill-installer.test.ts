import { access, chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  inspectPoolSkills,
  inspectSkillState,
  installPoolSkills,
} from './skill-installer.ts'
import { createWorkflowSkills, renderOpenAiYaml, renderSkillFile } from './workflow-skills.ts'

const pluginSkills = resolve(import.meta.dirname, '../../skills')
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
    await expect(access(join(target, 'matt-bug', 'agents', 'openai.yaml'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    expect(result.kept).toEqual([{ skill: 'matt-bug', directory: target }])
    expect(result.installed).toEqual([{ skill: 'matt-feature', directory: target }])
    expect(result.failed).toEqual([])
  })

  it('只存在当前版本的 SKILL.md 时状态为 different，安装跳过且不补写 agents/openai.yaml', async () => {
    const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))

    const result = await installPoolSkills({ targets: [target] })

    await expect(access(join(target, 'matt-bug', 'agents', 'openai.yaml'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    expect(result.kept).toEqual([{ skill: 'matt-bug', directory: target }])
    expect(result.installed).toEqual([{ skill: 'matt-feature', directory: target }])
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

  it('agents/openai.yaml 写失败时不留下 SKILL.md，并同时报告两个未写入的文件', async () => {
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'agents'), 'not a directory')

    const result = await installPoolSkills({ targets: [target] })

    expect(result.failed).toHaveLength(2)
    expect(result.failed[0]).toMatchObject({
      skill: 'matt-bug',
      directory: target,
      file: join(target, 'matt-bug', 'agents', 'openai.yaml'),
    })
    expect(result.failed[0]?.reason).toBeTruthy()
    expect(result.failed[1]).toEqual({
      skill: 'matt-bug',
      directory: target,
      file: join(target, 'matt-bug', 'SKILL.md'),
      reason: { id: 'error.skillSkippedAfterFailure', params: { file: 'agents/openai.yaml' } },
    })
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
    expect(result.failed).toHaveLength(4)
    expect(result.failed[0]?.reason).toBeTruthy()
  })

  it('只写入已存在的技能目录；CLI 技能目录缺失时不创建它并报告错误', async () => {
    const home = join(target, 'home')
    const claudeSkills = join(home, '.claude', 'skills')
    const codexSkills = join(home, '.codex', 'skills')
    const agentsSkills = join(home, '.agents', 'skills')
    await mkdir(claudeSkills, { recursive: true })

    const result = await installPoolSkills({ home })

    expect(result.targets).toEqual([claudeSkills])
    expect(result.installed).toEqual([
      { skill: 'matt-bug', directory: claudeSkills },
      { skill: 'matt-feature', directory: claudeSkills },
    ])
    expect(result.failed).toEqual([])
    await expect(access(codexSkills)).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(access(agentsSkills)).rejects.toMatchObject({ code: 'ENOENT' })

    // 显式传入已消失的 CLI 技能目录：绝不用递归 mkdir 重建它，而是报错并列出未写入的文件
    const goneCliDir = join(target, 'gone-cli', 'skills')
    const missingResult = await installPoolSkills({ targets: [goneCliDir] })
    expect(missingResult.installed).toEqual([])
    expect(missingResult.failed).toHaveLength(4)
    expect(missingResult.failed.map((entry) => entry.file)).toEqual([
      join(goneCliDir, 'matt-bug', 'agents', 'openai.yaml'),
      join(goneCliDir, 'matt-bug', 'SKILL.md'),
      join(goneCliDir, 'matt-feature', 'agents', 'openai.yaml'),
      join(goneCliDir, 'matt-feature', 'SKILL.md'),
    ])
    await expect(access(goneCliDir)).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('主目录以下的父级目录（如 ~/.claude）是符号链接时判为 managed 且绝不写入', async () => {
    const home = join(target, 'linked-parent-home')
    const externalClaude = join(target, 'external-claude')
    await mkdir(home, { recursive: true })
    await mkdir(join(externalClaude, 'skills'), { recursive: true })
    await symlink(externalClaude, join(home, '.claude'))

    const claudeSkills = join(home, '.claude', 'skills')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', claudeSkills, home)).toBe('managed')

    const states = await inspectPoolSkills({ home })
    expect(states).toEqual([
      {
        skill: 'matt-bug',
        directory: claudeSkills,
        folder: join(claudeSkills, 'matt-bug'),
        state: 'managed',
      },
      {
        skill: 'matt-feature',
        directory: claudeSkills,
        folder: join(claudeSkills, 'matt-feature'),
        state: 'managed',
      },
    ])

    const result = await installPoolSkills({ home })
    expect(result.installed).toEqual([])
    expect(result.managed).toEqual([
      { skill: 'matt-bug', directory: claudeSkills },
      { skill: 'matt-feature', directory: claudeSkills },
    ])
    expect(result.failed).toEqual([])
    await expect(access(join(externalClaude, 'skills', 'matt-bug'))).rejects.toMatchObject({
      code: 'ENOENT',
    })

    // 主目录之上的符号链接（类似 macOS 的 /var）不算 managed
    const realRoot = join(target, 'real-root')
    await mkdir(join(realRoot, 'home', '.claude', 'skills'), { recursive: true })
    const linkedRoot = join(target, 'linked-root')
    await symlink(realRoot, linkedRoot)
    const homeUnderLink = join(linkedRoot, 'home')
    expect(
      await inspectSkillState(
        pluginSkills,
        'matt-bug',
        join(homeUnderLink, '.claude', 'skills'),
        homeUnderLink,
      ),
    ).toBe('missing')
  })

  it('绝不通过任何符号链接写入（含 CLI 目录、技能目录、agents 目录与单个文件及悬空链接）', async () => {
    const realExternal = join(target, 'external-dir')
    await mkdir(realExternal, { recursive: true })

    // 1. CLI 整个技能目录是符号链接（指向真实目录）
    const linkedCliDir = join(target, 'linked-cli-skills')
    await symlink(realExternal, linkedCliDir)
    const cliResult = await installPoolSkills({ targets: [linkedCliDir] })
    expect(cliResult.installed).toEqual([])
    expect(cliResult.managed).toEqual([
      { skill: 'matt-bug', directory: linkedCliDir },
      { skill: 'matt-feature', directory: linkedCliDir },
    ])
    expect(cliResult.failed).toEqual([])
    await expect(access(join(realExternal, 'matt-bug'))).rejects.toMatchObject({ code: 'ENOENT' })

    // 2. CLI 整个技能目录是悬空符号链接
    const brokenCliDir = join(target, 'broken-cli-skills')
    await symlink(join(target, 'nowhere-cli'), brokenCliDir)
    const brokenCliResult = await installPoolSkills({ targets: [brokenCliDir] })
    expect(brokenCliResult.installed).toEqual([])
    expect(brokenCliResult.managed).toEqual([
      { skill: 'matt-bug', directory: brokenCliDir },
      { skill: 'matt-feature', directory: brokenCliDir },
    ])
    expect(brokenCliResult.failed).toEqual([])

    // 3. 单个技能目录是符号链接（另一个缺失技能仍正常安装）
    const dirWithSkillLink = join(target, 'with-skill-link')
    await mkdir(dirWithSkillLink, { recursive: true })
    const externalSkill = join(target, 'external-bug')
    await mkdir(externalSkill, { recursive: true })
    await symlink(externalSkill, join(dirWithSkillLink, 'matt-bug'))
    const skillLinkResult = await installPoolSkills({ targets: [dirWithSkillLink] })
    expect(skillLinkResult.managed).toEqual([{ skill: 'matt-bug', directory: dirWithSkillLink }])
    expect(skillLinkResult.installed).toEqual([
      { skill: 'matt-feature', directory: dirWithSkillLink },
    ])
    await expect(access(join(externalSkill, 'SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(access(join(externalSkill, 'agents', 'openai.yaml'))).rejects.toMatchObject({
      code: 'ENOENT',
    })

    // 4. agents 目录是符号链接（即使两个文件都缺失也不写）
    const dirWithAgentsLink = join(target, 'with-agents-link')
    const externalAgents = join(target, 'external-agents')
    await mkdir(join(dirWithAgentsLink, 'matt-bug'), { recursive: true })
    await mkdir(externalAgents, { recursive: true })
    await symlink(externalAgents, join(dirWithAgentsLink, 'matt-bug', 'agents'))
    const agentsLinkResult = await installPoolSkills({ targets: [dirWithAgentsLink] })
    expect(agentsLinkResult.managed).toEqual([{ skill: 'matt-bug', directory: dirWithAgentsLink }])
    await expect(access(join(externalAgents, 'openai.yaml'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    await expect(access(join(dirWithAgentsLink, 'matt-bug', 'SKILL.md'))).rejects.toMatchObject({
      code: 'ENOENT',
    })

    // 5. 单个文件是悬空符号链接（既不写该文件也不写同技能另一文件）
    const dirWithFileLink = join(target, 'with-file-link')
    await mkdir(join(dirWithFileLink, 'matt-bug', 'agents'), { recursive: true })
    await symlink(join(target, 'missing-target.yaml'), join(dirWithFileLink, 'matt-bug', 'agents', 'openai.yaml'))
    const fileLinkResult = await installPoolSkills({ targets: [dirWithFileLink] })
    expect(fileLinkResult.managed).toEqual([{ skill: 'matt-bug', directory: dirWithFileLink }])
    await expect(access(join(target, 'missing-target.yaml'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    await expect(access(join(dirWithFileLink, 'matt-bug', 'SKILL.md'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
  })

  it('每个写入失败的文件都附带确切文件路径与原因，并返回更新后的状态', async () => {
    const readOnlyDir = join(target, 'readonly-skills')
    await mkdir(readOnlyDir, { recursive: true })
    await chmod(readOnlyDir, 0o555)
    try {
      const result = await installPoolSkills({ targets: [readOnlyDir] })

      expect(result.installed).toEqual([])
      expect(result.failed).toHaveLength(4)
      expect(result.failed.map((entry) => entry.file)).toEqual([
        join(readOnlyDir, 'matt-bug', 'agents', 'openai.yaml'),
        join(readOnlyDir, 'matt-bug', 'SKILL.md'),
        join(readOnlyDir, 'matt-feature', 'agents', 'openai.yaml'),
        join(readOnlyDir, 'matt-feature', 'SKILL.md'),
      ])
      for (const entry of result.failed) {
        expect(entry.reason).toBeTruthy()
      }
      expect(result.states).toEqual([
        {
          skill: 'matt-bug',
          directory: readOnlyDir,
          folder: join(readOnlyDir, 'matt-bug'),
          state: 'missing',
        },
        {
          skill: 'matt-feature',
          directory: readOnlyDir,
          folder: join(readOnlyDir, 'matt-feature'),
          state: 'missing',
        },
      ])
    } finally {
      await chmod(readOnlyDir, 0o755)
    }
  })

  it('安装完成后返回每个技能的最新状态', async () => {
    const result = await installPoolSkills({ targets: [target] })
    expect(result.states).toEqual([
      {
        skill: 'matt-bug',
        directory: target,
        folder: join(target, 'matt-bug'),
        state: 'current',
      },
      {
        skill: 'matt-feature',
        directory: target,
        folder: join(target, 'matt-feature'),
        state: 'current',
      },
    ])
  })
})

describe('入池技能状态判定', () => {
  const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!

  async function writeCurrentSkill(directory: string, name: string): Promise<void> {
    const skill = createWorkflowSkills().find((entry) => entry.name === name)!
    await mkdir(join(directory, name, 'agents'), { recursive: true })
    await writeFile(join(directory, name, 'SKILL.md'), renderSkillFile(skill))
    await writeFile(join(directory, name, 'agents', 'openai.yaml'), renderOpenAiYaml(skill))
  }

  it('两个文件都不存在时是 missing；目录里其他文件不改变状态', async () => {
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('missing')

    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'notes.md'), 'extra file\n')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('missing')
  })

  it('两个文件都与插件一致时是 current；目录里其他文件不改变状态', async () => {
    await writeCurrentSkill(target, 'matt-bug')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('current')

    await writeFile(join(target, 'matt-bug', 'notes.md'), 'extra file\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'extra.yaml'), 'ok: true\n')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('current')
  })

  it('至少一个文件存在但不是 current 时是 different（含改动或只缺一个文件）', async () => {
    // 只有 SKILL.md 且内容与插件一致，缺 agents/openai.yaml
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('different')

    // 只有 agents/openai.yaml 且内容与插件一致，缺 SKILL.md
    await rm(join(target, 'matt-bug', 'SKILL.md'))
    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), renderOpenAiYaml(bug))
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('different')

    // 两个文件都存在，但 SKILL.md 内容不同
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'edited\n')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('different')

    // 两个文件都存在，但 agents/openai.yaml 内容不同
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), 'edited: true\n')
    expect(await inspectSkillState(pluginSkills, 'matt-bug', target)).toBe('different')

    // SKILL.md 是目录而不是普通文件时也是 different
    const dirAsFile = join(target, 'dir-as-file')
    await mkdir(join(dirAsFile, 'matt-bug', 'SKILL.md'), { recursive: true })
    expect(await inspectSkillState(pluginSkills, 'matt-bug', dirAsFile)).toBe('different')
  })

  it('CLI 技能目录、技能目录、agents 目录或任一技能文件是符号链接（含悬空链接）时是 managed', async () => {
    // 1. CLI 技能目录是链接（指向真实目录 / 悬空）
    const realCli = join(target, 'real-cli')
    await mkdir(realCli, { recursive: true })
    const linkedCli = join(target, 'linked-cli')
    await symlink(realCli, linkedCli)
    expect(await inspectSkillState(pluginSkills, 'matt-bug', linkedCli)).toBe('managed')

    const brokenCli = join(target, 'broken-cli')
    await symlink(join(target, 'missing-cli'), brokenCli)
    expect(await inspectSkillState(pluginSkills, 'matt-bug', brokenCli)).toBe('managed')

    // 2. 技能目录是链接（指向真实目录 / 悬空）
    const skillLinkParent = join(target, 'skill-link-parent')
    await mkdir(skillLinkParent, { recursive: true })
    const realSkill = join(target, 'real-skill')
    await writeCurrentSkill(realSkill, 'matt-bug')
    await symlink(join(realSkill, 'matt-bug'), join(skillLinkParent, 'matt-bug'))
    expect(await inspectSkillState(pluginSkills, 'matt-bug', skillLinkParent)).toBe('managed')

    await symlink(join(target, 'missing-skill'), join(skillLinkParent, 'matt-feature'))
    expect(await inspectSkillState(pluginSkills, 'matt-feature', skillLinkParent)).toBe('managed')

    // 3. agents 目录是链接（真实 / 悬空）
    const agentsLinkParent = join(target, 'agents-link-parent')
    await mkdir(join(agentsLinkParent, 'matt-bug'), { recursive: true })
    await symlink(join(target, 'missing-agents'), join(agentsLinkParent, 'matt-bug', 'agents'))
    expect(await inspectSkillState(pluginSkills, 'matt-bug', agentsLinkParent)).toBe('managed')

    const realAgents = join(target, 'real-agents')
    await mkdir(realAgents, { recursive: true })
    await writeFile(join(realAgents, 'openai.yaml'), renderOpenAiYaml(bug))
    await mkdir(join(agentsLinkParent, 'matt-feature'), { recursive: true })
    await symlink(realAgents, join(agentsLinkParent, 'matt-feature', 'agents'))
    expect(await inspectSkillState(pluginSkills, 'matt-feature', agentsLinkParent)).toBe('managed')

    // 4. SKILL.md 是链接（真实 / 悬空）
    const skillMdLinkParent = join(target, 'skillmd-link-parent')
    await mkdir(join(skillMdLinkParent, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(skillMdLinkParent, 'matt-bug', 'agents', 'openai.yaml'), renderOpenAiYaml(bug))
    await symlink(join(target, 'missing-skill.md'), join(skillMdLinkParent, 'matt-bug', 'SKILL.md'))
    expect(await inspectSkillState(pluginSkills, 'matt-bug', skillMdLinkParent)).toBe('managed')

    const realSkillMd = join(target, 'real-skill.md')
    await writeFile(realSkillMd, renderSkillFile(bug))
    await mkdir(join(skillMdLinkParent, 'matt-feature'), { recursive: true })
    await symlink(realSkillMd, join(skillMdLinkParent, 'matt-feature', 'SKILL.md'))
    expect(await inspectSkillState(pluginSkills, 'matt-feature', skillMdLinkParent)).toBe('managed')

    // 5. agents/openai.yaml 是链接（真实 / 悬空）
    const yamlLinkParent = join(target, 'yaml-link-parent')
    await mkdir(join(yamlLinkParent, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(yamlLinkParent, 'matt-bug', 'SKILL.md'), renderSkillFile(bug))
    await symlink(
      join(target, 'missing-openai.yaml'),
      join(yamlLinkParent, 'matt-bug', 'agents', 'openai.yaml'),
    )
    expect(await inspectSkillState(pluginSkills, 'matt-bug', yamlLinkParent)).toBe('managed')

    const realYaml = join(target, 'real-openai.yaml')
    await writeFile(realYaml, renderOpenAiYaml(bug))
    await mkdir(join(yamlLinkParent, 'matt-feature', 'agents'), { recursive: true })
    await symlink(realYaml, join(yamlLinkParent, 'matt-feature', 'agents', 'openai.yaml'))
    expect(await inspectSkillState(pluginSkills, 'matt-feature', yamlLinkParent)).toBe('managed')
  })

  it('inspectPoolSkills 只扫描已存在的 CLI 技能目录并返回每个技能的状态与确切目录', async () => {
    const home = join(target, 'fake-home')
    const claudeSkills = join(home, '.claude', 'skills')
    const codexSkills = join(home, '.codex', 'skills')
    await mkdir(claudeSkills, { recursive: true })
    await writeCurrentSkill(claudeSkills, 'matt-bug')
    // .codex/skills 是悬空符号链接，也应识别为 managed
    await mkdir(join(home, '.codex'), { recursive: true })
    await symlink(join(target, 'external-codex-skills'), codexSkills)
    // .agents/skills 不存在，不应出现在结果里

    const states = await inspectPoolSkills({ home })

    expect(states).toEqual([
      {
        skill: 'matt-bug',
        directory: claudeSkills,
        folder: join(claudeSkills, 'matt-bug'),
        state: 'current',
      },
      {
        skill: 'matt-feature',
        directory: claudeSkills,
        folder: join(claudeSkills, 'matt-feature'),
        state: 'missing',
      },
      {
        skill: 'matt-bug',
        directory: codexSkills,
        folder: join(codexSkills, 'matt-bug'),
        state: 'managed',
      },
      {
        skill: 'matt-feature',
        directory: codexSkills,
        folder: join(codexSkills, 'matt-feature'),
        state: 'managed',
      },
    ])
  })
})
