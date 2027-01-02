import {
  access,
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  inspectPoolSkills,
  inspectSkillState,
  installPoolSkills,
  removePoolSkill,
  updatePoolSkill,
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

  it('different 状态的条目带两个技能文件的摘要，任一文件内容或存在性变化后摘要随之变化', async () => {
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'version one\n')

    const first = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )
    expect(first?.state).toBe('different')
    expect(first?.digest).toEqual(expect.any(String))
    expect(first?.digest?.length).toBeGreaterThan(0)

    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'version two\n')
    const edited = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )
    expect(edited?.digest).toEqual(expect.any(String))
    expect(edited?.digest).not.toBe(first?.digest)

    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), '')
    const withEmptyYaml = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )
    expect(withEmptyYaml?.digest).toEqual(expect.any(String))
    expect(withEmptyYaml?.digest).not.toBe(edited?.digest)
  })
})

describe('入池技能更新', () => {
  const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!

  it('把 different 状态的技能替换为插件版本（含只缺一个文件的情况），保留目录内其他文件且不留临时文件', async () => {
    // 1. 两个文件都存在但内容不同，同时目录里有用户自己的其他文件
    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'user edited skill\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), 'old: yaml\n')
    await writeFile(join(target, 'matt-bug', 'my-notes.md'), 'keep me\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'custom.yaml'), 'custom: true\n')

    const seen = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    expect(seen.state).toBe('different')

    const result = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: seen.digest! },
      { targets: [target] },
    )

    expect(result.status).toBe('updated')
    expect(result.failed).toEqual([])
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe(renderSkillFile(bug))
    expect(await readFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), 'utf8')).toBe(
      renderOpenAiYaml(bug),
    )
    expect(await readFile(join(target, 'matt-bug', 'my-notes.md'), 'utf8')).toBe('keep me\n')
    expect(await readFile(join(target, 'matt-bug', 'agents', 'custom.yaml'), 'utf8')).toBe(
      'custom: true\n',
    )
    expect((await readdir(join(target, 'matt-bug'))).sort()).toEqual([
      'SKILL.md',
      'agents',
      'my-notes.md',
    ])
    expect((await readdir(join(target, 'matt-bug', 'agents'))).sort()).toEqual([
      'custom.yaml',
      'openai.yaml',
    ])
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
        state: 'missing',
      },
    ])

    // 2. 只存在一个文件（缺少 agents 子目录与 openai.yaml）时同样属于 different 并补齐替换两个文件
    const feature = createWorkflowSkills().find((skill) => skill.name === 'matt-feature')!
    await mkdir(join(target, 'matt-feature'), { recursive: true })
    await writeFile(join(target, 'matt-feature', 'SKILL.md'), renderSkillFile(feature))
    const seenPartial = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-feature',
    )!
    expect(seenPartial.state).toBe('different')

    const partialResult = await updatePoolSkill(
      { skill: 'matt-feature', directory: target, digest: seenPartial.digest! },
      { targets: [target] },
    )
    expect(partialResult.status).toBe('updated')
    expect(partialResult.failed).toEqual([])
    expect(await readFile(join(target, 'matt-feature', 'agents', 'openai.yaml'), 'utf8')).toBe(
      renderOpenAiYaml(feature),
    )
    expect(await readFile(join(target, 'matt-feature', 'SKILL.md'), 'utf8')).toBe(
      renderSkillFile(feature),
    )
  })

  it('不触碰 missing、current 或 managed 状态的技能（含父级链接与各类符号链接）', async () => {
    // 1. missing（含空目录带额外文件，以及不存在的 CLI 目录）
    const missingResult = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: 'stale-digest' },
      { targets: [target] },
    )
    expect(missingResult.status).toBe('not-different')
    expect(missingResult.failed).toEqual([])
    await expect(access(join(target, 'matt-bug'))).rejects.toMatchObject({ code: 'ENOENT' })

    const goneCli = join(target, 'gone-cli', 'skills')
    const goneResult = await updatePoolSkill(
      { skill: 'matt-bug', directory: goneCli, digest: 'stale-digest' },
      { targets: [goneCli] },
    )
    expect(goneResult.status).toBe('not-different')
    await expect(access(goneCli)).rejects.toMatchObject({ code: 'ENOENT' })

    // 2. current（连 inode 都不能变动）
    await installPoolSkills({ targets: [target] })
    const beforeSkillStat = await stat(join(target, 'matt-bug', 'SKILL.md'))
    const beforeYamlStat = await stat(join(target, 'matt-bug', 'agents', 'openai.yaml'))

    const currentResult = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: 'stale-digest' },
      { targets: [target] },
    )
    expect(currentResult.status).toBe('not-different')
    expect(currentResult.failed).toEqual([])
    expect((await stat(join(target, 'matt-bug', 'SKILL.md'))).ino).toBe(beforeSkillStat.ino)
    expect((await stat(join(target, 'matt-bug', 'agents', 'openai.yaml'))).ino).toBe(
      beforeYamlStat.ino,
    )

    // 3. managed：技能目录或文件是符号链接（即使指向内容不同的外部文件也绝不改写）
    const externalSkill = join(target, 'external-edited-bug')
    await mkdir(join(externalSkill, 'agents'), { recursive: true })
    await writeFile(join(externalSkill, 'SKILL.md'), 'external edited\n')
    await writeFile(join(externalSkill, 'agents', 'openai.yaml'), 'external: yaml\n')

    const linkedSkillsDir = join(target, 'cli-with-link')
    await mkdir(linkedSkillsDir, { recursive: true })
    await symlink(externalSkill, join(linkedSkillsDir, 'matt-bug'))

    const managedResult = await updatePoolSkill(
      { skill: 'matt-bug', directory: linkedSkillsDir, digest: 'stale-digest' },
      { targets: [linkedSkillsDir] },
    )
    expect(managedResult.status).toBe('not-different')
    expect(managedResult.failed).toEqual([])
    expect((await lstat(join(linkedSkillsDir, 'matt-bug'))).isSymbolicLink()).toBe(true)
    expect(await readFile(join(externalSkill, 'SKILL.md'), 'utf8')).toBe('external edited\n')
    expect(await readFile(join(externalSkill, 'agents', 'openai.yaml'), 'utf8')).toBe(
      'external: yaml\n',
    )

    // 4. managed：主目录以下的父级目录（~/.claude）是符号链接
    const home = join(target, 'linked-home')
    const externalClaude = join(target, 'external-claude-dir')
    await mkdir(home, { recursive: true })
    await mkdir(join(externalClaude, 'skills', 'matt-bug'), { recursive: true })
    await writeFile(join(externalClaude, 'skills', 'matt-bug', 'SKILL.md'), 'external parent\n')
    await symlink(externalClaude, join(home, '.claude'))

    const linkedParentResult = await updatePoolSkill(
      {
        skill: 'matt-bug',
        directory: join(home, '.claude', 'skills'),
        digest: 'stale-digest',
      },
      { home },
    )
    expect(linkedParentResult.status).toBe('not-different')
    expect(
      await readFile(join(externalClaude, 'skills', 'matt-bug', 'SKILL.md'), 'utf8'),
    ).toBe('external parent\n')
  })

  it('用户看到状态后文件又发生变化时拒绝替换，并返回最新状态与新摘要', async () => {
    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'first edit\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), renderOpenAiYaml(bug))

    const seen = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    expect(seen.state).toBe('different')

    // 用户确认前文件又被改了一次
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'second edit\n')

    const refused = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: seen.digest! },
      { targets: [target] },
    )
    expect(refused.status).toBe('changed')
    expect(refused.failed).toEqual([])
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe('second edit\n')
    const updatedEntry = refused.states.find((entry) => entry.skill === 'matt-bug')!
    expect(updatedEntry.state).toBe('different')
    expect(updatedEntry.digest).toBeTruthy()
    expect(updatedEntry.digest).not.toBe(seen.digest)

    // 用最新返回的新摘要再次确认即可更新成功
    const retried = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: updatedEntry.digest! },
      { targets: [target] },
    )
    expect(retried.status).toBe('updated')
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe(renderSkillFile(bug))

    // 用户看到 different 后文件被删成 missing，也不替换并返回 missing 新状态
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'edited again\n')
    const seenBeforeDelete = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    await rm(join(target, 'matt-bug'), { recursive: true, force: true })

    const afterDelete = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: seenBeforeDelete.digest! },
      { targets: [target] },
    )
    expect(afterDelete.status).toBe('not-different')
    expect(afterDelete.states.find((entry) => entry.skill === 'matt-bug')?.state).toBe('missing')
    await expect(access(join(target, 'matt-bug'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('按 openai.yaml → SKILL.md 顺序写入：写入或改名失败时清理临时文件、不改写后续文件并逐个报告原因', async () => {
    // 1. agents 是普通文件导致 openai.yaml 无法写入：SKILL.md 保持用户原内容，同时报告两个未写入文件
    await mkdir(join(target, 'matt-bug'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'user skill stays\n')
    await writeFile(join(target, 'matt-bug', 'agents'), 'blocker file')

    const seen = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    const firstFail = await updatePoolSkill(
      { skill: 'matt-bug', directory: target, digest: seen.digest! },
      { targets: [target] },
    )
    expect(firstFail.status).toBe('failed')
    expect(firstFail.failed).toHaveLength(2)
    expect(firstFail.failed[0]).toMatchObject({
      skill: 'matt-bug',
      directory: target,
      file: join(target, 'matt-bug', 'agents', 'openai.yaml'),
    })
    expect(firstFail.failed[1]).toEqual({
      skill: 'matt-bug',
      directory: target,
      file: join(target, 'matt-bug', 'SKILL.md'),
      reason: { id: 'error.skillSkippedAfterFailure', params: { file: 'agents/openai.yaml' } },
    })
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe('user skill stays\n')

    // 2. SKILL.md 是目录导致 rename 失败：openai.yaml 先替换成功，临时文件被清理干净，报告 SKILL.md 失败原因
    const secondTarget = join(target, 'second-cli')
    await mkdir(join(secondTarget, 'matt-bug', 'SKILL.md'), { recursive: true })
    await mkdir(join(secondTarget, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(secondTarget, 'matt-bug', 'agents', 'openai.yaml'), 'old: yaml\n')

    const seenDir = (await inspectPoolSkills({ targets: [secondTarget] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    const secondFail = await updatePoolSkill(
      { skill: 'matt-bug', directory: secondTarget, digest: seenDir.digest! },
      { targets: [secondTarget] },
    )
    expect(secondFail.status).toBe('failed')
    expect(secondFail.failed).toHaveLength(1)
    expect(secondFail.failed[0]).toMatchObject({
      skill: 'matt-bug',
      directory: secondTarget,
      file: join(secondTarget, 'matt-bug', 'SKILL.md'),
    })
    expect(firstFail.failed[0]?.reason).toBeTruthy()
    expect(secondFail.failed[0]?.reason).toBeTruthy()
    // openai.yaml 先写，已换成插件版本；目录里不留任何 .tmp 临时文件
    expect(await readFile(join(secondTarget, 'matt-bug', 'agents', 'openai.yaml'), 'utf8')).toBe(
      renderOpenAiYaml(bug),
    )
    expect((await readdir(join(secondTarget, 'matt-bug'))).sort()).toEqual(['SKILL.md', 'agents'])
  })
})

describe('入池技能移除', () => {
  const bug = createWorkflowSkills().find((skill) => skill.name === 'matt-bug')!
  const feature = createWorkflowSkills().find((skill) => skill.name === 'matt-feature')!

  it('移除 current 技能时先删 SKILL.md 再删 openai.yaml，并移除空目录；只缺一文件的 different 技能也可在确认摘要后移除', async () => {
    await installPoolSkills({ targets: [target] })

    const currentRemoved = await removePoolSkill(
      { skill: 'matt-bug', directory: target, state: 'current' },
      { targets: [target] },
    )
    expect(currentRemoved.status).toBe('removed')
    expect(currentRemoved.failed).toEqual([])
    await expect(access(join(target, 'matt-bug'))).rejects.toMatchObject({ code: 'ENOENT' })
    expect(currentRemoved.states).toEqual([
      {
        skill: 'matt-bug',
        directory: target,
        folder: join(target, 'matt-bug'),
        state: 'missing',
      },
      {
        skill: 'matt-feature',
        directory: target,
        folder: join(target, 'matt-feature'),
        state: 'current',
      },
    ])

    // 只剩 SKILL.md 的 different 技能在匹配摘要后也能移除并删掉空目录
    await unlinkFile(join(target, 'matt-feature', 'agents', 'openai.yaml'))
    await removeDir(join(target, 'matt-feature', 'agents'))
    const seenPartial = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-feature',
    )!
    expect(seenPartial.state).toBe('different')

    const partialRemoved = await removePoolSkill(
      { skill: 'matt-feature', directory: target, state: 'different', digest: seenPartial.digest! },
      { targets: [target] },
    )
    expect(partialRemoved.status).toBe('removed')
    expect(partialRemoved.failed).toEqual([])
    await expect(access(join(target, 'matt-feature'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('保留用户在技能目录与 agents 目录里放入的其他文件，只删除两个插件文件', async () => {
    await mkdir(join(target, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'custom skill\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'openai.yaml'), 'custom: true\n')
    await writeFile(join(target, 'matt-bug', 'my-notes.md'), 'keep me\n')
    await writeFile(join(target, 'matt-bug', 'agents', 'custom.yaml'), 'keep: yaml\n')

    const seen = (await inspectPoolSkills({ targets: [target] })).find(
      (entry) => entry.skill === 'matt-bug',
    )!
    expect(seen.state).toBe('different')

    const result = await removePoolSkill(
      { skill: 'matt-bug', directory: target, state: 'different', digest: seen.digest! },
      { targets: [target] },
    )
    expect(result.status).toBe('removed')
    expect(result.failed).toEqual([])
    await expect(access(join(target, 'matt-bug', 'SKILL.md'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    await expect(
      access(join(target, 'matt-bug', 'agents', 'openai.yaml')),
    ).rejects.toMatchObject({ code: 'ENOENT' })
    expect(await readFile(join(target, 'matt-bug', 'my-notes.md'), 'utf8')).toBe('keep me\n')
    expect(await readFile(join(target, 'matt-bug', 'agents', 'custom.yaml'), 'utf8')).toBe(
      'keep: yaml\n',
    )
    expect(result.states.find((entry) => entry.skill === 'matt-bug')?.state).toBe('missing')

    // 只有技能目录里有额外文件、agents 为空时，agents 空目录被移除，技能目录与额外文件保留
    await installPoolSkills({ targets: [target] })
    await writeFile(join(target, 'matt-feature', 'extra.txt'), 'stay\n')
    const featureRemoved = await removePoolSkill(
      { skill: 'matt-feature', directory: target, state: 'current' },
      { targets: [target] },
    )
    expect(featureRemoved.status).toBe('removed')
    await expect(access(join(target, 'matt-feature', 'agents'))).rejects.toMatchObject({
      code: 'ENOENT',
    })
    expect(await readFile(join(target, 'matt-feature', 'extra.txt'), 'utf8')).toBe('stay\n')
  })

  it('文件在检查后发生变化时拒绝移除（current 与 different 均适用），并返回最新状态', async () => {
    // 1. current 技能被用户改过后再点 Remove：不能删除，返回 changed 与 different 新状态
    await installPoolSkills({ targets: [target] })
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'edited after check\n')

    const currentChanged = await removePoolSkill(
      { skill: 'matt-bug', directory: target, state: 'current' },
      { targets: [target] },
    )
    expect(currentChanged.status).toBe('changed')
    expect(currentChanged.failed).toEqual([])
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe(
      'edited after check\n',
    )
    const afterCurrentChange = currentChanged.states.find((entry) => entry.skill === 'matt-bug')!
    expect(afterCurrentChange.state).toBe('different')
    expect(afterCurrentChange.digest).toBeTruthy()

    // 2. different 技能在确认摘要后再次被改动：拒绝删除并返回新摘要
    await writeFile(join(target, 'matt-bug', 'SKILL.md'), 'edited a second time\n')
    const diffChanged = await removePoolSkill(
      {
        skill: 'matt-bug',
        directory: target,
        state: 'different',
        digest: afterCurrentChange.digest!,
      },
      { targets: [target] },
    )
    expect(diffChanged.status).toBe('changed')
    expect(diffChanged.failed).toEqual([])
    expect(await readFile(join(target, 'matt-bug', 'SKILL.md'), 'utf8')).toBe(
      'edited a second time\n',
    )

    // 用最新摘要再次移除即可成功
    const latestDigest = diffChanged.states.find((entry) => entry.skill === 'matt-bug')!.digest!
    const retried = await removePoolSkill(
      { skill: 'matt-bug', directory: target, state: 'different', digest: latestDigest },
      { targets: [target] },
    )
    expect(retried.status).toBe('removed')
    await expect(access(join(target, 'matt-bug'))).rejects.toMatchObject({ code: 'ENOENT' })
  })

  it('拒绝 missing、managed（各级符号链接）、未知技能名与未知目录，并原样保留旧技能', async () => {
    // 1. 同目录里的四个旧技能与用户技能全程不被触碰
    const untouchedSkills = [
      'mattwf-feature',
      'mattwf-bug',
      'mattwf-dev-feature',
      'mattwf-dev-bug',
      'my-custom-skill',
    ]
    for (const oldSkill of untouchedSkills) {
      await mkdir(join(target, oldSkill, 'agents'), { recursive: true })
      await writeFile(join(target, oldSkill, 'SKILL.md'), `keep ${oldSkill}\n`)
      await writeFile(join(target, oldSkill, 'agents', 'openai.yaml'), `name: ${oldSkill}\n`)
    }

    // 2. missing 状态拒绝
    const missingRes = await removePoolSkill(
      { skill: 'matt-bug', directory: target, state: 'current' },
      { targets: [target] },
    )
    expect(missingRes.status).toBe('changed')

    // 3. 未知技能名（含旧技能名）与未知目录拒绝
    for (const oldSkill of untouchedSkills) {
      const unknownSkillRes = await removePoolSkill(
        { skill: oldSkill, directory: target, state: 'current' },
        { targets: [target] },
      )
      expect(unknownSkillRes.status).toBe('not-removable')
      expect(await readFile(join(target, oldSkill, 'SKILL.md'), 'utf8')).toBe(
        `keep ${oldSkill}\n`,
      )
    }
    const unknownDirRes = await removePoolSkill(
      { skill: 'matt-bug', directory: join(target, 'unknown-dir'), state: 'current' },
      { targets: [target] },
    )
    expect(unknownDirRes.status).toBe('not-removable')

    // 4. 各级符号链接（父级 .claude、技能目录、agents 目录、SKILL.md、agents/openai.yaml）一律拒绝且不删链接或目标
    const external = join(target, 'external-real')
    await mkdir(join(external, 'agents'), { recursive: true })
    await writeFile(join(external, 'SKILL.md'), renderSkillFile(bug))
    await writeFile(join(external, 'agents', 'openai.yaml'), renderOpenAiYaml(bug))

    // 4a. 父级 .claude 是符号链接
    const home = join(target, 'home-with-link')
    await mkdir(home, { recursive: true })
    const linkedClaude = join(target, 'linked-claude')
    await mkdir(join(linkedClaude, 'skills', 'matt-bug', 'agents'), { recursive: true })
    await writeFile(join(linkedClaude, 'skills', 'matt-bug', 'SKILL.md'), renderSkillFile(bug))
    await writeFile(
      join(linkedClaude, 'skills', 'matt-bug', 'agents', 'openai.yaml'),
      renderOpenAiYaml(bug),
    )
    await symlink(linkedClaude, join(home, '.claude'))
    expect(
      (
        await removePoolSkill(
          { skill: 'matt-bug', directory: join(home, '.claude', 'skills'), state: 'current' },
          { home },
        )
      ).status,
    ).toBe('changed')
    expect(
      await readFile(join(linkedClaude, 'skills', 'matt-bug', 'SKILL.md'), 'utf8'),
    ).toBe(renderSkillFile(bug))

    // 4b. 技能目录是符号链接
    const cliDir = join(target, 'cli-links')
    await mkdir(cliDir, { recursive: true })
    await symlink(external, join(cliDir, 'matt-bug'))
    expect(
      (
        await removePoolSkill(
          { skill: 'matt-bug', directory: cliDir, state: 'current' },
          { targets: [cliDir] },
        )
      ).status,
    ).toBe('changed')
    expect((await lstat(join(cliDir, 'matt-bug'))).isSymbolicLink()).toBe(true)

    // 4c. agents 目录、SKILL.md、openai.yaml 分别是符号链接
    await mkdir(join(cliDir, 'matt-feature'), { recursive: true })
    await writeFile(join(cliDir, 'matt-feature', 'SKILL.md'), renderSkillFile(feature))
    await symlink(join(external, 'agents'), join(cliDir, 'matt-feature', 'agents'))
    expect(
      (
        await removePoolSkill(
          { skill: 'matt-feature', directory: cliDir, state: 'current' },
          { targets: [cliDir] },
        )
      ).status,
    ).toBe('changed')
    expect(await readFile(join(external, 'agents', 'openai.yaml'), 'utf8')).toBe(
      renderOpenAiYaml(bug),
    )

    const fileLinkDir = join(target, 'cli-file-links')
    await mkdir(join(fileLinkDir, 'matt-bug', 'agents'), { recursive: true })
    await writeFile(
      join(fileLinkDir, 'matt-bug', 'agents', 'openai.yaml'),
      renderOpenAiYaml(bug),
    )
    await symlink(join(external, 'SKILL.md'), join(fileLinkDir, 'matt-bug', 'SKILL.md'))
    expect(
      (
        await removePoolSkill(
          { skill: 'matt-bug', directory: fileLinkDir, state: 'current' },
          { targets: [fileLinkDir] },
        )
      ).status,
    ).toBe('changed')

    await mkdir(join(fileLinkDir, 'matt-feature', 'agents'), { recursive: true })
    await writeFile(join(fileLinkDir, 'matt-feature', 'SKILL.md'), renderSkillFile(feature))
    await symlink(
      join(external, 'agents', 'openai.yaml'),
      join(fileLinkDir, 'matt-feature', 'agents', 'openai.yaml'),
    )
    expect(
      (
        await removePoolSkill(
          { skill: 'matt-feature', directory: fileLinkDir, state: 'current' },
          { targets: [fileLinkDir] },
        )
      ).status,
    ).toBe('changed')
  })

  it('只读目录导致删除 SKILL.md 失败时不删 openai.yaml，并逐个报告未删除文件与原因', async () => {
    await installPoolSkills({ targets: [target] })
    const skillFolder = join(target, 'matt-bug')
    const agentsFolder = join(skillFolder, 'agents')

    await chmod(skillFolder, 0o555)
    try {
      const failed = await removePoolSkill(
        { skill: 'matt-bug', directory: target, state: 'current' },
        { targets: [target] },
      )
      expect(failed.status).toBe('failed')
      expect(failed.failed).toHaveLength(2)
      expect(failed.failed[0]).toMatchObject({
        skill: 'matt-bug',
        directory: target,
        file: join(skillFolder, 'SKILL.md'),
      })
      expect(failed.failed[0]?.reason).toBeTruthy()
      expect(failed.failed[1]).toEqual({
        skill: 'matt-bug',
        directory: target,
        file: join(agentsFolder, 'openai.yaml'),
        reason: { id: 'error.skillDeleteSkippedAfterFailure', params: { file: 'SKILL.md' } },
      })
      // 先删 SKILL.md 失败，openai.yaml 必须留在磁盘上，绝不留下没有 openai.yaml 的半截技能
      expect(await readFile(join(agentsFolder, 'openai.yaml'), 'utf8')).toBe(
        renderOpenAiYaml(bug),
      )
      expect(await readFile(join(skillFolder, 'SKILL.md'), 'utf8')).toBe(renderSkillFile(bug))
    } finally {
      await chmod(skillFolder, 0o755)
    }

    // 若 SKILL.md 删除成功而 agents 只读导致 openai.yaml 删除失败，则只报告 openai.yaml
    await chmod(agentsFolder, 0o555)
    try {
      const yamlFailed = await removePoolSkill(
        { skill: 'matt-bug', directory: target, state: 'current' },
        { targets: [target] },
      )
      expect(yamlFailed.status).toBe('failed')
      expect(yamlFailed.failed).toHaveLength(1)
      expect(yamlFailed.failed[0]).toMatchObject({
        skill: 'matt-bug',
        directory: target,
        file: join(agentsFolder, 'openai.yaml'),
      })
      await expect(access(join(skillFolder, 'SKILL.md'))).rejects.toMatchObject({ code: 'ENOENT' })
      expect(await readFile(join(agentsFolder, 'openai.yaml'), 'utf8')).toBe(
        renderOpenAiYaml(bug),
      )
    } finally {
      await chmod(agentsFolder, 0o755)
    }
  })

  it('两个文件删除后若父级 CLI 技能目录只读导致 rmdir 失败，报告该目录原因并返回最新状态', async () => {
    const cliDir = join(target, 'readonly-cli-skills')
    await mkdir(cliDir, { recursive: true })
    await installPoolSkills({ targets: [cliDir] })

    await chmod(cliDir, 0o555)
    try {
      const result = await removePoolSkill(
        { skill: 'matt-bug', directory: cliDir, state: 'current' },
        { targets: [cliDir] },
      )
      expect(result.status).toBe('failed')
      expect(result.failed).toHaveLength(1)
      expect(result.failed[0]).toMatchObject({
        skill: 'matt-bug',
        directory: cliDir,
        file: join(cliDir, 'matt-bug'),
      })
      expect(String(result.failed[0]?.reason)).toContain('EACCES')
      expect(result.states).toEqual([
        {
          skill: 'matt-bug',
          directory: cliDir,
          folder: join(cliDir, 'matt-bug'),
          state: 'missing',
        },
        {
          skill: 'matt-feature',
          directory: cliDir,
          folder: join(cliDir, 'matt-feature'),
          state: 'current',
        },
      ])
    } finally {
      await chmod(cliDir, 0o755)
    }
  })
})

async function unlinkFile(path: string): Promise<void> {
  const { unlink } = await import('node:fs/promises')
  await unlink(path)
}

async function removeDir(path: string): Promise<void> {
  const { rmdir } = await import('node:fs/promises')
  await rmdir(path)
}
