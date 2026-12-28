import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createAgentPluginCatalog } from './agent-plugins.ts'

const NAME = 'mattpocock-skills'
const ID = `${NAME}@mattpocock`

let home = ''
let workspace = ''

beforeEach(async () => {
  home = await mkdtemp(join(tmpdir(), 'mattwf-home-'))
  workspace = await mkdtemp(join(tmpdir(), 'mattwf-ws-'))
})

afterEach(async () => {
  await rm(home, { recursive: true, force: true })
  await rm(workspace, { recursive: true, force: true })
})

async function write(path: string, content: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, typeof content === 'string' ? content : JSON.stringify(content))
}

/** 放一份插件文件：`triage` 在清单里，`draft` 只在磁盘上。 */
async function writePlugin(root: string): Promise<void> {
  await write(join(root, '.claude-plugin/plugin.json'), { skills: ['./skills/engineering/triage'] })
  await write(join(root, 'skills/engineering/triage/SKILL.md'), '')
  await write(join(root, 'skills/in-progress/draft/SKILL.md'), '')
}

async function installClaude(entry: Record<string, unknown>, enabled?: boolean): Promise<void> {
  const root = join(home, 'claude-plugin')
  await writePlugin(root)
  await write(join(home, '.claude/plugins/installed_plugins.json'), {
    version: 2,
    plugins: { [ID]: [{ installPath: root, version: '1.3.2', ...entry }] },
  })
  if (enabled !== undefined) {
    await write(join(home, '.claude/settings.json'), { enabledPlugins: { [ID]: enabled } })
  }
}

async function installCodex(config: string, versions: readonly string[]): Promise<void> {
  await write(join(home, '.codex/config.toml'), config)
  for (const version of versions) {
    await writePlugin(join(home, '.codex/plugins/cache/mattpocock', NAME, version))
  }
}

const find = () => createAgentPluginCatalog(home).find(workspace, NAME)

describe('agent 插件清单', () => {
  it('什么都没装时是空列表', async () => {
    await expect(find()).resolves.toEqual([])
  })

  it('读出 Claude Code 的用户级插件，技能以清单为准', async () => {
    await installClaude({ scope: 'user' }, true)
    await expect(find()).resolves.toEqual([
      { agent: 'claude', version: '1.3.2', skills: ['triage'] },
    ])
  })

  it('停用的插件不算；工作区的开关覆盖用户的', async () => {
    await installClaude({ scope: 'user' }, false)
    await expect(find()).resolves.toEqual([])

    await write(join(workspace, '.claude/settings.json'), { enabledPlugins: { [ID]: true } })
    await expect(find()).resolves.toHaveLength(1)
  })

  it('项目级插件只对它自己的工作区有效', async () => {
    await installClaude({ scope: 'project', projectPath: '/elsewhere' })
    await expect(find()).resolves.toEqual([])

    await installClaude({ scope: 'project', projectPath: workspace })
    await expect(find()).resolves.toHaveLength(1)
  })

  it('安装记录还在但文件没了，不算已安装', async () => {
    await installClaude({ scope: 'user', installPath: join(home, 'gone') })
    await expect(find()).resolves.toEqual([])
  })

  it('读出 Codex 插件，多个版本时取最新', async () => {
    await installCodex(`[plugins."${ID}"]\nenabled = true\n`, ['1.9.0', '1.10.0'])
    await expect(find()).resolves.toEqual([
      { agent: 'codex', version: '1.10.0', skills: ['triage'] },
    ])
  })

  it('Codex 里停用的插件不算，别的段里的 enabled 不串', async () => {
    await installCodex(
      `[plugins."${ID}"]\nenabled = false\n\n[plugins."other@x"]\nenabled = true\n`,
      ['1.3.2'],
    )
    await expect(find()).resolves.toEqual([])
  })

  it('安装记录不是合法 JSON 时按没装处理', async () => {
    await write(join(home, '.claude/plugins/installed_plugins.json'), '{')
    await expect(find()).resolves.toEqual([])
  })
})
