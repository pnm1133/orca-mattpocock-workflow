/**
 * 入池技能的状态判定与安全安装。
 *
 * Orca 插件不能注册运行时技能，只能把技能写成文件放进 agent 会扫描的目录。
 * 本模块不依赖 Orca API：状态判定规则由 Install、Update 与 Remove 共用。
 */
import { constants, copyFile, lstat, mkdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

import type {
  InstalledSkillEntry,
  InstalledSkillState,
  SkillInstallTarget,
  SkillsInstallResult,
  SkillWriteFailure,
} from '../protocol/env-check.ts'
import { FLOW_COMMANDS } from '../protocol/flow.ts'
import { providerSkillDirectories } from './skill-catalog.ts'
import { WORKFLOW_SKILL_FILES } from './workflow-skills.ts'

/** 入池技能的名字；与协议里的命令名一致。 */
const POOL_SKILL_NAMES = [FLOW_COMMANDS.intakeBug.name, FLOW_COMMANDS.intakeFeature.name] as const

/** 一次安装的结果；与协议共享同一类型。 */
export type SkillInstallResult = SkillsInstallResult

/** 安装与状态检查的选项。 */
export interface SkillInstallOptions {
  /** 目标目录；不给时用检测到的已存在 provider 技能目录。测试用它指定临时目录。 */
  readonly targets?: readonly string[]
  /** 用户主目录覆盖；不给时用 `os.homedir()`。测试用它避免触碰本机真实主目录。 */
  readonly home?: string
  /** 插件自带 `skills` 目录覆盖；不给时自动查找。 */
  readonly source?: string
}

/**
 * 判定一个入池技能在某个技能目录里的状态。
 *
 * - `managed`：主目录以下的父级目录（如 `.claude`）、CLI 技能目录、技能目录、`agents` 子目录
 *   或两个技能文件之一是符号链接（含悬空链接）；
 * - `missing`：两个技能文件都不存在（目录里的其他文件不影响状态）；
 * - `current`：两个技能文件都存在且字节与插件自带版本一致；
 * - `different`：至少存在一个技能文件但不是 `current`（含内容不同或缺少其中一个文件）。
 *
 * 不依赖 Orca API；Install、Update 与 Remove 共用这一处判定。
 */
export async function inspectSkillState(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
  home?: string,
): Promise<InstalledSkillState> {
  if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) return 'managed'

  let existingCount = 0
  let currentCount = 0
  for (const relFile of WORKFLOW_SKILL_FILES) {
    const status = await inspectSingleFile(
      join(sourceDirectory, skill, relFile),
      join(targetDirectory, skill, relFile),
    )
    if (status === 'managed') return 'managed'
    if (status !== 'missing') existingCount += 1
    if (status === 'current') currentCount += 1
  }
  if (existingCount === 0) return 'missing'
  return currentCount === WORKFLOW_SKILL_FILES.length ? 'current' : 'different'
}

/** 读取全部已存在 CLI 技能目录里两个入池技能的状态与确切目录。 */
export async function inspectPoolSkills(
  options: SkillInstallOptions = {},
): Promise<readonly InstalledSkillEntry[]> {
  const { home, targets, source } = await resolveInstallContext(options)
  return source === undefined ? [] : await inspectEntries(source, targets, home)
}

/**
 * 把状态为 `missing` 的入池技能复制进已存在的 provider 技能目录。
 *
 * - 只写状态为 `missing` 的技能；`different`（含只缺一个文件）留给 Update 处理；
 * - 绝不通过符号链接写入（包括主目录以下的父级链接，如 `~/.claude`）；
 * - 不使用递归 `mkdir`，不创建缺失的 CLI 技能目录；
 * - 按 `agents/openai.yaml` → `SKILL.md` 顺序写入，前者失败时不写后者，但两个未写入的文件都会报告。
 */
export async function installPoolSkills(
  options: SkillInstallOptions = {},
): Promise<SkillInstallResult> {
  const { home, targets, source } = await resolveInstallContext(options)
  const installed: SkillInstallTarget[] = []
  const kept: SkillInstallTarget[] = []
  const managed: SkillInstallTarget[] = []
  const failed: SkillWriteFailure[] = []

  if (source === undefined) {
    for (const directory of targets) {
      for (const skill of POOL_SKILL_NAMES) {
        for (const relFile of WORKFLOW_SKILL_FILES) {
          failed.push({
            skill,
            directory,
            file: join(directory, skill, relFile),
            reason: { id: 'error.skillSourceMissing' },
          })
        }
      }
    }
    return { targets, installed, kept, managed, failed, states: [] }
  }

  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const state = await inspectSkillState(source, skill, directory, home)
      if (state === 'managed') managed.push({ skill, directory })
      else if (state === 'current') installed.push({ skill, directory })
      else if (state === 'different') kept.push({ skill, directory })
      else {
        const failures = await writeSkillFiles(source, skill, directory, home)
        if (failures.length > 0) failed.push(...failures)
        else installed.push({ skill, directory })
      }
    }
  }

  const states = await inspectEntries(source, targets, home)
  return { targets, installed, kept, managed, failed, states }
}

async function resolveInstallContext(options: SkillInstallOptions): Promise<{
  readonly home: string | undefined
  readonly targets: readonly string[]
  readonly source: string | undefined
}> {
  const home = resolveHome(options.home)
  const targets =
    options.targets === undefined ? await existingProviderDirectories(home) : options.targets
  const source = options.source ?? (await locatePluginSkillsDirectory())
  return { home, targets, source }
}

async function inspectEntries(
  source: string,
  targets: readonly string[],
  home: string | undefined,
): Promise<readonly InstalledSkillEntry[]> {
  const entries: InstalledSkillEntry[] = []
  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const state = await inspectSkillState(source, skill, directory, home)
      entries.push({ skill, directory, folder: join(directory, skill), state })
    }
  }
  return entries
}

/** 检查单个技能文件与插件版本是否一致；用 lstat 识别符号链接与非普通文件。 */
async function inspectSingleFile(
  sourceFile: string,
  targetFile: string,
): Promise<'missing' | 'current' | 'different' | 'managed'> {
  let info
  try {
    info = await lstat(targetFile)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    return code === 'ENOENT' || code === 'ENOTDIR' ? 'missing' : 'different'
  }
  if (info.isSymbolicLink()) return 'managed'
  if (!info.isFile()) return 'different'
  try {
    const [expected, actual] = await Promise.all([readFile(sourceFile), readFile(targetFile)])
    return expected.equals(actual) ? 'current' : 'different'
  } catch {
    return 'different'
  }
}

/** 检查主目录以下到技能文件的每一段路径是否包含符号链接（含悬空链接）。 */
async function hasSymbolicLinkInSkill(
  targetDirectory: string,
  skill: string,
  home?: string,
): Promise<boolean> {
  const paths = new Set<string>()
  if (home !== undefined && home.length > 0) {
    const resolvedHome = resolve(home)
    const rel = relative(resolvedHome, resolve(targetDirectory))
    if (rel.length > 0 && !rel.startsWith('..') && !isAbsolute(rel)) {
      let current = resolvedHome
      for (const part of rel.split(sep)) {
        current = join(current, part)
        paths.add(current)
      }
    }
  }
  const folder = join(targetDirectory, skill)
  paths.add(targetDirectory)
  paths.add(folder)
  for (const relFile of WORKFLOW_SKILL_FILES) {
    let current = folder
    for (const part of relFile.split('/')) {
      current = join(current, part)
      paths.add(current)
    }
  }
  for (const path of paths) {
    if (await isSymbolicLink(path)) return true
  }
  return false
}

/** 按固定顺序写入缺失技能的全部文件；非递归创建目录，任一文件失败时报告全部未写入文件。 */
async function writeSkillFiles(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
  home?: string,
): Promise<readonly SkillWriteFailure[]> {
  const folder = join(targetDirectory, skill)
  for (let index = 0; index < WORKFLOW_SKILL_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_FILES[index]!
    try {
      // 写入前再复核一次链接，避免检查与写入之间出现符号链接。
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return reportFailedAndSkipped(skill, targetDirectory, index, { id: 'error.skillWriteSymlink' })
      }
      await ensureDirectory(folder)
      const parts = relFile.split('/')
      let current = folder
      for (let i = 0; i < parts.length - 1; i += 1) {
        current = join(current, parts[i]!)
        await ensureDirectory(current)
      }
      await copyFile(join(sourceDirectory, skill, relFile), join(folder, relFile), constants.COPYFILE_EXCL)
    } catch (error) {
      return reportFailedAndSkipped(
        skill,
        targetDirectory,
        index,
        error instanceof Error ? error.message : String(error),
      )
    }
  }
  return []
}

function reportFailedAndSkipped(
  skill: string,
  directory: string,
  failedIndex: number,
  reason: SkillWriteFailure['reason'],
): readonly SkillWriteFailure[] {
  const failedRel = WORKFLOW_SKILL_FILES[failedIndex]!
  return WORKFLOW_SKILL_FILES.slice(failedIndex).map((relFile, offset) => ({
    skill,
    directory,
    file: join(directory, skill, relFile),
    reason:
      offset === 0 ? reason : { id: 'error.skillSkippedAfterFailure', params: { file: failedRel } },
  }))
}

/** 创建单层目录（不递归）：目标已是普通目录时放行，父目录不存在则抛 ENOENT。 */
async function ensureDirectory(path: string): Promise<void> {
  try {
    await mkdir(path)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    if (!(await lstat(path)).isDirectory()) throw error
  }
}

function resolveHome(homeOverride?: string): string | undefined {
  if (homeOverride !== undefined) return homeOverride.length > 0 ? homeOverride : undefined
  try {
    const home = homedir()
    return home.length > 0 ? home : undefined
  } catch {
    return undefined
  }
}

/** 已经存在的 provider 技能目录（包括符号链接与悬空链接，以便标为 managed）。 */
async function existingProviderDirectories(home: string | undefined): Promise<readonly string[]> {
  if (home === undefined) return []
  const existing: string[] = []
  for (const directory of providerSkillDirectories(home)) {
    if (await isDirectoryOrLink(directory)) existing.push(directory)
  }
  return existing
}

async function isDirectoryOrLink(path: string): Promise<boolean> {
  try {
    const info = await lstat(path)
    return info.isDirectory() || info.isSymbolicLink()
  } catch {
    return false
  }
}

async function isSymbolicLink(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isSymbolicLink()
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

/** 找到插件自带的 `skills` 目录（兼容 `src/worker` 与打包后的 `dist/worker`）。 */
async function locatePluginSkillsDirectory(): Promise<string | undefined> {
  let current = resolve(import.meta.dirname)
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = join(current, 'skills')
    const hasAllFiles = await Promise.all(
      WORKFLOW_SKILL_FILES.map((file) => isFile(join(candidate, POOL_SKILL_NAMES[0], file))),
    )
    if (hasAllFiles.every(Boolean)) return candidate
    const parent = dirname(current)
    if (parent === current) break
    current = parent
  }
  return undefined
}