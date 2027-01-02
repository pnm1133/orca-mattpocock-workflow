import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

import { createWorkflowSkills, renderOpenAiYaml, renderSkillFile } from './workflow-skills.ts'

const skillsRoot = resolve(import.meta.dirname, '../../skills')

describe('入池技能文件', () => {
  it('仓库里的 SKILL.md 与生成的正文一致', async () => {
    for (const skill of createWorkflowSkills()) {
      const file = join(skillsRoot, skill.name, 'SKILL.md')
      await expect(readFile(file, 'utf8')).resolves.toBe(renderSkillFile(skill))
    }
  })

  it('仓库里的 agents/openai.yaml 与生成的配置一致', async () => {
    for (const skill of createWorkflowSkills()) {
      const file = join(skillsRoot, skill.name, 'agents', 'openai.yaml')
      await expect(readFile(file, 'utf8')).resolves.toBe(renderOpenAiYaml(skill))
    }
  })

  it('runs only when the user types the command', () => {
    for (const skill of createWorkflowSkills()) {
      expect(renderSkillFile(skill).split('---')[1]).toContain('\ndisable-model-invocation: true\n')
    }
  })

  it('disables implicit invocation in agents/openai.yaml for Codex', () => {
    for (const skill of createWorkflowSkills()) {
      const yaml = renderOpenAiYaml(skill)
      expect(yaml).toContain('display_name: "')
      expect(yaml).toContain('short_description: "')
      expect(yaml).toContain('allow_implicit_invocation: false\n')
    }
  })

  it('tells the agent to strip secrets from the ticket text', () => {
    for (const skill of createWorkflowSkills()) {
      expect(skill.content).toContain('Remove secrets, tokens and personal data from the title and body')
    }
  })

  it('两个入池技能各有一份 SKILL.md', async () => {
    const names = createWorkflowSkills().map((skill) => skill.name)
    expect(names).toEqual(['matt-bug', 'matt-feature'])
  })
})
