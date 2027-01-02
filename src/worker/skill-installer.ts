/**
 * 入池技能的状态判定与安全安装。
 *
 * Orca 插件不能注册运行时技能，只能把技能写成文件放进 agent 会扫描的目录。
 * 本模块不依赖 Orca API：状态判定规则由 Install、Update 与 Remove 共用。
 */
import { createHash, randomBytes } from 'node:crypto'
import { constants, copyFile, lstat, mkdir, readFile, rename, rmdir, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

import type {
  InstalledSkillEntry,
  InstalledSkillState,
  SkillInstallTarget,
  SkillRemoveParams,
  SkillsInstallResult,
  SkillsRemoveResult,
  SkillUpdateParams,
  SkillsUpdateResult,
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

/** 单个入池技能在目标目录里的状态与文件摘要（仅 `different` 状态带摘要）。 */
export interface SkillStateSnapshot {
  readonly state: InstalledSkillState
  readonly digest?: string
}

/**
 * 判定一个入池技能在某个技能目录里的状态，并在 `different` 时计算两个技能文件的摘要。
 *
 * Update 与 Remove 用同一份摘要核对用户在面板看到状态之后文件是否又被改动。
 */
export async function inspectSkillSnapshot(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
  home?: string,
): Promise<SkillStateSnapshot> {
  if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) return { state: 'managed' }

  let existingCount = 0
  let currentCount = 0
  const hash = createHash('sha256')
  for (const relFile of WORKFLOW_SKILL_FILES) {
    const outcome = await inspectSingleFile(
      relFile,
      join(sourceDirectory, skill, relFile),
      join(targetDirectory, skill, relFile),
    )
    if (outcome.status === 'managed') return { state: 'managed' }
    if (outcome.status !== 'missing') existingCount += 1
    if (outcome.status === 'current') currentCount += 1
    hash.update(outcome.piece)
  }
  if (existingCount === 0) return { state: 'missing' }
  if (currentCount === WORKFLOW_SKILL_FILES.length) return { state: 'current' }
  return { state: 'different', digest: hash.digest('hex') }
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
  return (await inspectSkillSnapshot(sourceDirectory, skill, targetDirectory, home)).state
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

/**
 * 把单个状态为 `different` 且文件摘要未变化的入池技能替换为插件自带版本。
 *
 * - 只处理 `different` 状态（含缺少其中一个文件）；`missing`、`current` 与 `managed` 一律不碰；
 * - 若磁盘上的文件在用户看到状态后又发生了变化（摘要不再匹配），拒绝替换并返回最新状态；
 * - 按 `agents/openai.yaml` → `SKILL.md` 顺序替换，先写同目录临时文件再原子改名，不留半写文件；
 * - 技能目录里的其他文件保持原样。
 */
export async function updatePoolSkill(
  request: SkillUpdateParams,
  options: SkillInstallOptions = {},
): Promise<SkillsUpdateResult> {
  const { home, targets, source } = await resolveInstallContext(options)
  if (source === undefined) {
    const failed: SkillWriteFailure[] = WORKFLOW_SKILL_FILES.map((relFile) => ({
      skill: request.skill,
      directory: request.directory,
      file: join(request.directory, request.skill, relFile),
      reason: { id: 'error.skillSourceMissing' },
    }))
    return skillActionResult(request, 'failed', [], failed)
  }

  const matchedDirectory = matchPoolTarget(request.skill, request.directory, targets)
  if (matchedDirectory === undefined) {
    return skillActionResult(request, 'not-different', () => inspectEntries(source, targets, home))
  }

  const snapshot = await inspectSkillSnapshot(source, request.skill, matchedDirectory, home)
  if (snapshot.state !== 'different') {
    return skillActionResult(request, 'not-different', () => inspectEntries(source, targets, home))
  }
  if (request.digest.length === 0 || snapshot.digest !== request.digest) {
    return skillActionResult(request, 'changed', () => inspectEntries(source, targets, home))
  }

  const failed = await replaceSkillFiles(source, request.skill, matchedDirectory, home)
  return skillActionResult(
    request,
    failed.length > 0 ? 'failed' : 'updated',
    () => inspectEntries(source, targets, home),
    failed,
  )
}

/**
 * 移除单个已知目录里的单个入池技能（仅删除插件自带的两个文件，并移除变空的目录）。
 *
 * - 只接受插件的两个技能名与已知的 CLI 技能目录；
 * - 只允许移除用户看到为 `current` 或 `different` 的技能；`missing`、`managed` 或写入后发生变化的一律拒绝；
 * - 按 `SKILL.md` → `agents/openai.yaml` 顺序删除（先删 `SKILL.md`，避免只剩 `SKILL.md` 时脱离 `openai.yaml` 策略被隐式触发）；
 * - 随后仅用非递归 `rmdir` 清理变空的 `agents` 与技能目录；目录里若有用户自己的其他文件则原样保留。
 */
export async function removePoolSkill(
  request: SkillRemoveParams,
  options: SkillInstallOptions = {},
): Promise<SkillsRemoveResult> {
  const { home, targets, source } = await resolveInstallContext(options)
  if (source === undefined) {
    const failed: SkillWriteFailure[] = WORKFLOW_SKILL_DELETE_FILES.map((relFile) => ({
      skill: request.skill,
      directory: request.directory,
      file: join(request.directory, request.skill, relFile),
      reason: { id: 'error.skillSourceMissing' },
    }))
    return skillActionResult(request, 'failed', [], failed)
  }

  const matchedDirectory = matchPoolTarget(request.skill, request.directory, targets)
  if (
    matchedDirectory === undefined ||
    (request.state !== 'current' && request.state !== 'different')
  ) {
    return skillActionResult(request, 'not-removable', () => inspectEntries(source, targets, home))
  }

  const snapshot = await inspectSkillSnapshot(source, request.skill, matchedDirectory, home)
  if (
    snapshot.state === 'missing' ||
    snapshot.state === 'managed' ||
    snapshot.state !== request.state ||
    (request.state === 'different' &&
      (typeof request.digest !== 'string' ||
        request.digest.length === 0 ||
        snapshot.digest !== request.digest))
  ) {
    return skillActionResult(request, 'changed', () => inspectEntries(source, targets, home))
  }

  const failed = await deleteSkillFiles(request.skill, matchedDirectory, home)
  return skillActionResult(
    request,
    failed.length > 0 ? 'failed' : 'removed',
    () => inspectEntries(source, targets, home),
    failed,
  )
}

async function skillActionResult<TStatus extends string>(
  request: SkillInstallTarget,
  status: TStatus,
  states: readonly InstalledSkillEntry[] | (() => Promise<readonly InstalledSkillEntry[]>),
  failed: readonly SkillWriteFailure[] = [],
): Promise<{
  readonly skill: string
  readonly directory: string
  readonly status: TStatus
  readonly failed: readonly SkillWriteFailure[]
  readonly states: readonly InstalledSkillEntry[]
}> {
  return {
    skill: request.skill,
    directory: request.directory,
    status,
    failed,
    states: typeof states === 'function' ? await states() : states,
  }
}

function matchPoolTarget(
  skill: string,
  directory: string,
  targets: readonly string[],
): string | undefined {
  return isPoolSkillName(skill)
    ? targets.find((dir) => resolve(dir) === resolve(directory))
    : undefined
}

function isPoolSkillName(name: string): boolean {
  return (POOL_SKILL_NAMES as readonly string[]).includes(name)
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
      const snapshot = await inspectSkillSnapshot(source, skill, directory, home)
      entries.push({
        skill,
        directory,
        folder: join(directory, skill),
        state: snapshot.state,
        ...(snapshot.digest === undefined ? {} : { digest: snapshot.digest }),
      })
    }
  }
  return entries
}

type SingleFileOutcome =
  | { readonly status: 'managed' }
  | { readonly status: 'missing' | 'current' | 'different'; readonly piece: Buffer }

/** 检查单个技能文件与插件版本是否一致，并生成用于变更检测的摘要片段；用 lstat 识别符号链接与非普通文件。 */
async function inspectSingleFile(
  relFile: string,
  sourceFile: string,
  targetFile: string,
): Promise<SingleFileOutcome> {
  let info
  try {
    info = await lstat(targetFile)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return { status: 'missing', piece: Buffer.from(`missing:${relFile}\0`) }
    }
    return {
      status: 'different',
      piece: Buffer.from(`lstat-error:${relFile}:${String(code ?? '')}\0`),
    }
  }
  if (info.isSymbolicLink()) return { status: 'managed' }
  if (!info.isFile()) {
    return {
      status: 'different',
      piece: Buffer.from(
        `other:${relFile}:${String(info.mode)}:${String(info.size)}:${String(info.ctimeMs)}\0`,
      ),
    }
  }
  let actual: Buffer
  try {
    actual = await readFile(targetFile)
  } catch {
    return {
      status: 'different',
      piece: Buffer.from(
        `unreadable:${relFile}:${String(info.mode)}:${String(info.size)}:${String(info.mtimeMs)}:${String(info.ctimeMs)}\0`,
      ),
    }
  }
  const piece = Buffer.concat([
    Buffer.from(`file:${relFile}:${String(actual.byteLength)}\0`),
    actual,
  ])
  try {
    const expected = await readFile(sourceFile)
    return { status: expected.equals(actual) ? 'current' : 'different', piece }
  } catch {
    return { status: 'different', piece }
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
      await ensureSkillDirectories(folder, relFile)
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

/** 按固定顺序用同目录临时文件 + rename 原子替换技能的两个文件；失败时清理临时文件并报告全部未写入文件。 */
async function replaceSkillFiles(
  sourceDirectory: string,
  skill: string,
  targetDirectory: string,
  home?: string,
): Promise<readonly SkillWriteFailure[]> {
  const folder = join(targetDirectory, skill)
  for (let index = 0; index < WORKFLOW_SKILL_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_FILES[index]!
    let tempFile: string | undefined
    try {
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return reportFailedAndSkipped(skill, targetDirectory, index, {
          id: 'error.skillWriteSymlink',
        })
      }
      await ensureSkillDirectories(folder, relFile)
      const destFile = join(folder, relFile)
      const content = await readFile(join(sourceDirectory, skill, relFile))
      const parts = relFile.split('/')
      tempFile = join(
        dirname(destFile),
        `.${parts[parts.length - 1]!}.${String(process.pid)}.${randomBytes(6).toString('hex')}.tmp`,
      )
      await writeFile(tempFile, content, { flag: 'wx' })
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        await unlink(tempFile).catch(() => undefined)
        tempFile = undefined
        return reportFailedAndSkipped(skill, targetDirectory, index, {
          id: 'error.skillWriteSymlink',
        })
      }
      await rename(tempFile, destFile)
      tempFile = undefined
    } catch (error) {
      if (tempFile !== undefined) {
        await unlink(tempFile).catch(() => undefined)
      }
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

/** 按技能目录与相对路径逐级创建非递归目录，确保目标父目录存在且不穿透符号链接。 */
async function ensureSkillDirectories(folder: string, relFile: string): Promise<void> {
  await ensureDirectory(folder)
  const parts = relFile.split('/')
  let current = folder
  for (let i = 0; i < parts.length - 1; i += 1) {
    current = join(current, parts[i]!)
    await ensureDirectory(current)
  }
}

/** 删除顺序与写入相反：先删 `SKILL.md` 再删 `agents/openai.yaml`。 */
const WORKFLOW_SKILL_DELETE_FILES = [...WORKFLOW_SKILL_FILES].reverse()

/** 按固定顺序删除两个技能文件，并在为空时用非递归 `rmdir` 清理 `agents` 与技能目录。 */
async function deleteSkillFiles(
  skill: string,
  targetDirectory: string,
  home?: string,
): Promise<readonly SkillWriteFailure[]> {
  const folder = join(targetDirectory, skill)
  for (let index = 0; index < WORKFLOW_SKILL_DELETE_FILES.length; index += 1) {
    const relFile = WORKFLOW_SKILL_DELETE_FILES[index]!
    const targetFile = join(folder, relFile)
    try {
      if (await hasSymbolicLinkInSkill(targetDirectory, skill, home)) {
        return await reportDeleteFailedAndSkipped(skill, targetDirectory, index, {
          id: 'error.skillWriteSymlink',
        })
      }
      await unlink(targetFile)
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'ENOENT' || code === 'ENOTDIR') continue
      return await reportDeleteFailedAndSkipped(
        skill,
        targetDirectory,
        index,
        error instanceof Error ? error.message : String(error),
      )
    }
  }
  const failures: SkillWriteFailure[] = []
  const agentsFailure = await removeEmptyDirectory(
    requestSkillFolderFailure(skill, targetDirectory, join(folder, 'agents')),
  )
  if (agentsFailure !== undefined) failures.push(agentsFailure)
  const folderFailure = await removeEmptyDirectory(
    requestSkillFolderFailure(skill, targetDirectory, folder),
  )
  if (folderFailure !== undefined) failures.push(folderFailure)
  return failures
}

function requestSkillFolderFailure(
  skill: string,
  directory: string,
  path: string,
): { readonly skill: string; readonly directory: string; readonly path: string } {
  return { skill, directory, path }
}

async function reportDeleteFailedAndSkipped(
  skill: string,
  directory: string,
  failedIndex: number,
  reason: SkillWriteFailure['reason'],
): Promise<readonly SkillWriteFailure[]> {
  const failedRel = WORKFLOW_SKILL_DELETE_FILES[failedIndex]!
  const failures: SkillWriteFailure[] = [
    {
      skill,
      directory,
      file: join(directory, skill, failedRel),
      reason,
    },
  ]
  for (let i = failedIndex + 1; i < WORKFLOW_SKILL_DELETE_FILES.length; i += 1) {
    const relFile = WORKFLOW_SKILL_DELETE_FILES[i]!
    const filePath = join(directory, skill, relFile)
    if (await pathExists(filePath)) {
      failures.push({
        skill,
        directory,
        file: filePath,
        reason: { id: 'error.skillDeleteSkippedAfterFailure', params: { file: failedRel } },
      })
    }
  }
  return failures
}

/** 非递归移除空目录：不存在或非空时静默保留；其他失败返回待报告条目，不抛错。 */
async function removeEmptyDirectory(target: {
  readonly skill: string
  readonly directory: string
  readonly path: string
}): Promise<SkillWriteFailure | undefined> {
  try {
    await rmdir(target.path)
    return undefined
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === 'ENOENT' || code === 'ENOTDIR' || code === 'ENOTEMPTY' || code === 'EEXIST') {
      return undefined
    }
    return {
      skill: target.skill,
      directory: target.directory,
      file: target.path,
      reason: error instanceof Error ? error.message : String(error),
    }
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return true
  } catch {
    return false
  }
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