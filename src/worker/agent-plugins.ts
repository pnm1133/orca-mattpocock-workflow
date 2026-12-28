/**
 * agent 插件清单：读 Claude Code 与 Codex 各自的安装记录，找出某个插件装在哪、带哪些技能。
 *
 * 只读文件，不调用 `claude` / `codex` 命令：环境检查每次都跑，起两个 CLI 太慢。
 * 文件缺失或格式不认识时都按「没装」处理。
 */
import type { Dirent } from 'node:fs'
import { readdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join } from 'node:path'

import { listSkillNames } from './skill-catalog.ts'

/** 能装插件的 agent。 */
export type PluginAgent = 'claude' | 'codex'

/** 一个已安装且启用的插件。 */
export interface AgentPlugin {
  readonly agent: PluginAgent
  readonly version: string
  /** 插件带的技能名。 */
  readonly skills: readonly string[]
}

/** agent 插件的读取能力。 */
export interface AgentPluginCatalog {
  /** 某个插件在各 agent 里的安装；没装或被停用时不出现。 */
  find(workspaceRoot: string, name: string): Promise<readonly AgentPlugin[]>
}

/**
 * 创建基于文件系统的插件清单。
 * @param home - 用户主目录；测试用它指定临时目录。
 * @returns 插件清单。
 */
export function createAgentPluginCatalog(home: string = homedir()): AgentPluginCatalog {
  return {
    async find(workspaceRoot, name) {
      const found = await Promise.all([
        findClaudePlugin(home, workspaceRoot, name),
        findCodexPlugin(home, name),
      ])
      return found.filter((plugin) => plugin !== undefined)
    },
  }
}

/**
 * Claude Code：`installed_plugins.json` 记录安装位置，`enabledPlugins` 记录开关。
 * 项目级安装只对它自己的项目有效；开关按用户、项目、本地的顺序，后者覆盖前者。
 */
async function findClaudePlugin(
  home: string,
  workspaceRoot: string,
  name: string,
): Promise<AgentPlugin | undefined> {
  const [installed, ...settings] = await Promise.all([
    readJson(join(home, '.claude/plugins/installed_plugins.json')),
    readJson(join(home, '.claude/settings.json')),
    readJson(join(workspaceRoot, '.claude/settings.json')),
    readJson(join(workspaceRoot, '.claude/settings.local.json')),
  ])

  for (const [id, entries] of Object.entries(asRecord(asRecord(installed)['plugins']))) {
    if (pluginName(id) !== name || !Array.isArray(entries)) continue
    const enabled = settings
      .map((file) => asRecord(asRecord(file)['enabledPlugins'])[id])
      .findLast((value) => value !== undefined)
    if (enabled === false) continue

    for (const entry of entries.map(asRecord)) {
      const root = entry['installPath']
      const version = entry['version']
      const visible = entry['scope'] === 'user' || entry['projectPath'] === workspaceRoot
      if (!visible || typeof root !== 'string' || !(await isDirectory(root))) continue
      return {
        agent: 'claude',
        version: typeof version === 'string' ? version : basename(root),
        skills: await pluginSkills(root),
      }
    }
  }
  return undefined
}

/** Codex：`config.toml` 记录开关，文件在 `plugins/cache/<marketplace>/<插件>/<版本>`。 */
async function findCodexPlugin(home: string, name: string): Promise<AgentPlugin | undefined> {
  const config = await readText(join(home, '.codex/config.toml'))
  for (const id of enabledCodexPlugins(config ?? '')) {
    if (pluginName(id) !== name) continue
    const cache = join(home, '.codex/plugins/cache', id.slice(name.length + 1), name)
    const version = (await directoriesIn(cache))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
      .at(-1)
    if (version === undefined) continue
    return { agent: 'codex', version, skills: await pluginSkills(join(cache, version)) }
  }
  return undefined
}

/** 只认 `[plugins."<id>"]` 段和段里的 `enabled`，用不着为此引入 TOML 解析器。 */
function enabledCodexPlugins(toml: string): readonly string[] {
  const states = new Map<string, boolean>()
  let current: string | undefined
  for (const line of toml.split('\n')) {
    const header = /^\s*\[(.+)\]\s*(?:#.*)?$/.exec(line)?.[1]
    if (header !== undefined) {
      current = /^\s*plugins\s*\.\s*["']([^"']+)["']\s*$/.exec(header)?.[1]
      if (current !== undefined) states.set(current, true)
      continue
    }
    const enabled = /^\s*enabled\s*=\s*(true|false)\b/.exec(line)?.[1]
    if (current !== undefined && enabled !== undefined) states.set(current, enabled === 'true')
  }
  return [...states].filter(([, enabled]) => enabled).map(([id]) => id)
}

/** 插件带的技能：清单里的 `skills` 路径（技能目录或它们的上级），没写时看 `skills/`。 */
async function pluginSkills(root: string): Promise<readonly string[]> {
  const declared = asRecord(await readJson(join(root, '.claude-plugin/plugin.json')))['skills']
  const paths = (Array.isArray(declared) ? declared : [declared ?? 'skills']).filter(
    (path) => typeof path === 'string',
  )
  const names = await Promise.all(
    paths.map(async (path) => {
      const directory = join(root, path)
      return (await isFile(join(directory, 'SKILL.md')))
        ? [basename(directory)]
        : await listSkillNames([directory])
    }),
  )
  return [...new Set(names.flat())]
}

/** `插件@marketplace` 里的插件名。 */
function pluginName(id: string): string {
  return id.split('@')[0] ?? id
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

async function readText(path: string): Promise<string | undefined> {
  try {
    return await readFile(path, 'utf8')
  } catch {
    return undefined
  }
}

async function readJson(path: string): Promise<unknown> {
  try {
    return JSON.parse((await readText(path)) ?? 'null')
  } catch {
    return undefined
  }
}

async function directoriesIn(path: string): Promise<string[]> {
  let entries: Dirent[]
  try {
    entries = await readdir(path, { withFileTypes: true })
  } catch {
    return []
  }
  return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  } catch {
    return false
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}
