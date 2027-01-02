/**
 * 入池技能的状态判定与安全安装。
 *
 * Orca 插件不能注册运行时技能，只能把技能写成文件放进 agent 会扫描的目录。
 * 本模块不依赖 Orca API：状态判定规则由 Install、Update 与 Remove 共用。
 */
import { constants, copyFile, lstat, mkdir, readFile, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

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
const POOL_SKILL_NAMES = [
  FLOW_COMMANDS.intakeBug.name,
  FLOW_COMMANDS.intakeFeature.name,
] as const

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

/** 单个技能文件的检查结果。 */
type SkillFileState = 'missing' | 'current' | 'different'

/** 一个技能在目标目录里的完整检查事实（内部复用，不暴露给外部）。 */
interface SkillInspection {
  readonly state: InstalledSkillState
  readonly fileStates: ReadonlyMap<string, SkillFileState>
  /** 是否存在内容不同或非普通文件的已有技能文件。 */
  readonly hasChangedFile: boolean
}

/**
 * 判定一个入池技能在某个技能目录里的状态。
 *
 * - `managed`：CLI 技能目录、技能目录、`agents` 子目录或两个技能文件之一是符号链接（含悬空链接）；
 * - `missing`：两个技能文件都不存在（目录里的其他文件不影响状态）；
 * - `current`：两个技能文件都存在且字节与插件自带版本一致；
 * - `different`：至少存在一个技能文件但不是 `current`（含内容不同或缺少其中一个文件）。
 *
 * 不依赖 Orca API；Install、Update 与 Remove 共用这一处判定。
 * @param sourceDirectory - 插件自带的 `skills` 根目录。
 * @param skill - 技能名。
 * @param targetDirectory - CLI 技能目录（如 `~/.claude/skills`）。
 * @returns 该技能在此目录里的状态。
 */
export async function inspectSkillState(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
): Promise<InstalledSkillState> {
  return (await inspectSkillFiles(sourceDirectory, skill, targetDirectory)).state
}

/**
 * 读取全部已存在 CLI 技能目录里两个入池技能的状态与确切目录。
 * @param options - 目标目录、主目录或源目录覆盖。
 * @returns 每个已存在目录里每个入池技能的状态条目。
 */
export async function inspectPoolSkills(
  options: SkillInstallOptions = {},
): Promise<readonly InstalledSkillEntry[]> {
  const targets = await resolveTargetDirectories(options)
  const source = options.source ?? (await locatePluginSkillsDirectory())
  if (source === undefined) return []

  const entries: InstalledSkillEntry[] = []
  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const state = await inspectSkillState(source, skill, directory)
      entries.push({
        skill,
        directory,
        folder: join(directory, skill),
        state,
      })
    }
  }
  return entries
}

/**
 * 把缺失的入池技能复制进已存在的 provider 技能目录。
 *
 * - 只写已存在的技能目录，不凭空创建不存在的 CLI 目录；
 * - 绝不覆盖内容不同的已有文件，也不往包含已改文件的技能里补写其他文件；
 * - 绝不通过符号链接写入（CLI 目录、技能目录、`agents` 目录或技能文件任一是链接都跳过）；
 * - 只存在部分未改动文件（另一文件缺失）时，沿用现有行为补写缺失文件；
 * - 每个未能写入的文件都单独报告路径与原因。
 * @param options - 目标目录、主目录或源目录覆盖。
 * @returns 安装结果与最新状态。
 */
export async function installPoolSkills(
  options: SkillInstallOptions = {},
): Promise<SkillInstallResult> {
  const targets = await resolveTargetDirectories(options)
  const source = options.source ?? (await locatePluginSkillsDirectory())
  const installed: SkillInstallTarget[] = []
  const kept: SkillInstallTarget[] = []
  const managed: SkillInstallTarget[] = []
  const failed: SkillWriteFailure[] = []

  if (source === undefined) {
    for (const directory of targets) {
      for (const skill of POOL_SKILL_NAMES) {
        failed.push({
          skill,
          directory,
          file: join(directory, skill, WORKFLOW_SKILL_FILES[0]),
          reason: { id: 'error.skillSourceMissing' },
        })
      }
    }
    return { targets, installed, kept, managed, failed, states: [] }
  }

  for (const directory of targets) {
    for (const skill of POOL_SKILL_NAMES) {
      const inspection = await inspectSkillFiles(source, skill, directory)
      if (inspection.state === 'managed') {
        managed.push({ skill, directory })
        continue
      }
      if (inspection.state === 'current') {
        installed.push({ skill, directory })
        continue
      }
      if (inspection.state === 'different' && inspection.hasChangedFile) {
        kept.push({ skill, directory })
        continue
      }

      const failure = await writeMissingSkillFiles(source, skill, directory, inspection.fileStates)
      if (failure !== undefined) {
        failed.push(failure)
      } else {
        installed.push({ skill, directory })
      }
    }
  }

  const states = await inspectPoolSkills({ targets, source })
  return { targets, installed, kept, managed, failed, states }
}

/** 逐文件检查一个技能的链接与内容。 */
async function inspectSkillFiles(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
): Promise<SkillInspection> {
  const fileStates = new Map<string, SkillFileState>()
  if (await hasSymbolicLinkInSkill(targetDirectory, skill)) {
    return { state: 'managed', fileStates, hasChangedFile: false }
  }

  let existingCount = 0
  let currentCount = 0
  let hasChangedFile = false

  for (const relFile of WORKFLOW_SKILL_FILES) {
    const targetFile = join(targetDirectory, skill, relFile)
    const sourceFile = join(sourceDirectory, skill, relFile)
    const status = await inspectSingleFile(sourceFile, targetFile)
    if (status === 'managed') {
      return { state: 'managed', fileStates: new Map(), hasChangedFile: false }
    }
    fileStates.set(relFile, status)
    if (status !== 'missing') existingCount += 1
    if (status === 'current') currentCount += 1
    if (status === 'different') hasChangedFile = true
  }

  const state: InstalledSkillState =
    existingCount === 0
      ? 'missing'
      : currentCount === WORKFLOW_SKILL_FILES.length
        ? 'current'
        : 'different'

  return { state, fileStates, hasChangedFile }
}

/** 检查单个技能文件与插件版本是否一致；用 lstat 识别符号链接与非普通文件。 */
async function inspectSingleFile(
  sourceFile: string,
  targetFile: string,
): Promise<SkillFileState | 'managed'> {
  let info
  try {
    info = await lstat(targetFile)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') return 'missing'
    // 读不到元数据但不是不存在：保守当作 different，不覆盖。
    return 'different'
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

/**
 * 列出一个技能需要用 lstat 检查链接的全部路径：
 * CLI 技能目录、技能目录、所有中间子目录（如 `agents`）以及两个技能文件本身。
 */
function skillLinkCheckPaths(targetDirectory: string, skill: string): readonly string[] {
  const folder = join(targetDirectory, skill)
  const paths = new Set<string>([targetDirectory, folder])
  for (const relFile of WORKFLOW_SKILL_FILES) {
    const parts = relFile.split('/')
    let current = folder
    for (const part of parts) {
      current = join(current, part)
      paths.add(current)
    }
  }
  return [...paths]
}

/** 只要任一技能相关路径是符号链接（包括悬空链接）就返回 true。 */
async function hasSymbolicLinkInSkill(targetDirectory: string, skill: string): Promise<boolean> {
  for (const path of skillLinkCheckPaths(targetDirectory, skill)) {
    if (await isSymbolicLink(path)) return true
  }
  return false
}

/**
 * 按固定顺序写入缺失的技能文件。
 * 先写 `agents/openai.yaml` 再写 `SKILL.md`；前者写失败时立刻停下，不留下单独的 `SKILL.md`。
 */
async function writeMissingSkillFiles(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
  fileStates: ReadonlyMap<string, SkillFileState>,
): Promise<SkillWriteFailure | undefined> {
  for (const relFile of WORKFLOW_SKILL_FILES) {
    if (fileStates.get(relFile) === 'current') continue
    const from = join(sourceDirectory, skill, relFile)
    const to = join(targetDirectory, skill, relFile)
    try {
      // 写入前再复核一次链接，避免检查与写入之间出现符号链接。
      if (await hasSymbolicLinkInSkill(targetDirectory, skill)) {
        return {
          skill,
          directory: targetDirectory,
          file: to,
          reason: { id: 'error.skillWriteSymlink' },
        }
      }
      await mkdir(dirname(to), { recursive: true })
      await copyFile(from, to, constants.COPYFILE_EXCL)
    } catch (error) {
      return {
        skill,
        directory: targetDirectory,
        file: to,
        reason: error instanceof Error ? error.message : String(error),
      }
    }
  }
  return undefined
}

/** 解析目标技能目录：未显式指定时取已存在的 provider 目录；显式指定时跳过不存在（ENOENT）的目录。 */
async function resolveTargetDirectories(
  options: SkillInstallOptions,
): Promise<readonly string[]> {
  if (options.targets === undefined) {
    return await existingProviderDirectories(options.home)
  }
  const existing: string[] = []
  for (const directory of options.targets) {
    if (!(await isMissingPath(directory))) existing.push(directory)
  }
  return existing
}

/** 已经存在的 provider 技能目录（包括符号链接与悬空链接，以便标为 managed）。 */
async function existingProviderDirectories(homeOverride?: string): Promise<readonly string[]> {
  let home = homeOverride
  if (home === undefined) {
    try {
      home = homedir()
    } catch {
      return []
    }
  }
  if (home.length === 0) return []

  const existing: string[] = []
  for (const directory of providerSkillDirectories(home)) {
    if (await isDirectoryOrLink(directory)) existing.push(directory)
  }
  return existing
}

/** 路径存在且是目录或符号链接（含悬空链接）时为 true。 */
async function isDirectoryOrLink(path: string): Promise<boolean> {
  try {
    const info = await lstat(path)
    return info.isDirectory() || info.isSymbolicLink()
  } catch {
    return false
  }
}

/** 路径本身不存在（ENOENT）时为 true；ENOTDIR / EACCES 等错误返回 false 以便报告失败。 */
async function isMissingPath(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return false
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT'
  }
}

/** 路径是符号链接（含悬空链接）时为 true。 */
async function isSymbolicLink(path: string): Promise<boolean> {
  try {
    return (await lstat(path)).isSymbolicLink()
  } catch {
    return false
  }
}

/** 路径存在且是普通文件时为 true。 */
async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  } catch {
    return false
  }
}

/**
 * 找到插件自带的 `skills` 目录。
 *
 * worker 打包后位于 `<插件根>/dist/worker`，源文件位于 `<插件根>/src/worker`，
 * 两种情况下 `skills` 都在上两级；这里向上多找几层，兼容不同的安装布局。
 * @returns 目录路径；找不到时是 undefined。
 */
async function locatePluginSkillsDirectory(): Promise<string | undefined> {
  let current = resolve(import.meta.dirname)
  for (let depth = 0; depth < 6; depth += 1) {
    const candidate = join(current, 'skills')
    const hasAllFiles = await Promise.all(
      WORKFLOW_SKILL_FILES.map((file) => isFile(join(candidate, POOL_SKILL_NAMES[0], file))),
    )
    if (hasAllFiles.every(Boolean)) {
      return candidate
    }
    const parent = dirname(current)
    if (parent === current) break
    current = parent
  }
  return undefined
}