/**
 * 环境检查的 RPC 契约：检查项 id、解决码、能力诊断 id 与必需技能。
 * 只放类型和常量；判定规则在 core，探测在 adapters，组装在 host，
 * 解决码对应的文案与动作类型只在界面维护。
 */
import type { BackendKind } from './backend.ts'
import type { InjectableSkillAction } from './labels.ts'
import type { DisplayText } from './message.ts'

/** 检查项的稳定 id。标题文案由界面按 id、后端和 subject 渲染。 */
export const ENV_CHECK_IDS = {
  /** 用户主目录可解析。 */
  home: 'home',
  /** 已选择工单后端。 */
  backend: 'backend',
  /** 后端对应的命令行工具已安装。 */
  cli: 'cli',
  /** 命令行工具已登录。 */
  auth: 'auth',
  /** 当前仓库可通过后端接口访问。 */
  repository: 'repository',
  /** Orca 自己的命令行可用；面板的一键建 worktree 依赖它。 */
  orca: 'orca',
  /** 工作区已用 `setup-matt-pocock-skills` 初始化。 */
  workspace: 'workspace',
  /** 工作区里的本地工单目录可读；只在本地 Markdown 后端或后端未判定时检查。 */
  localIssues: 'local-issues',
  /** 带齐必需技能的 agent 插件已安装；subject 是插件名。 */
  plugin: 'plugin',
} as const

/** 检查项 id 的联合类型。 */
export type EnvCheckId = (typeof ENV_CHECK_IDS)[keyof typeof ENV_CHECK_IDS]

/** 检查项的三种状态。 */
export type EnvCheckStatus = 'pass' | 'fail' | 'skipped'

/** 有命令行工具的后端；安装与登录的解决按它选对应命令。 */
export type EnvCliBackend = Exclude<BackendKind, 'markdown'>

/**
 * 失败项的解决码。每个码在界面有唯一的文案和动作类型
 * （会话动作 / 命令 / 重试），有的还带一个次要链接。
 */
export const ENV_REMEDY_CODES = {
  /** 安装后端对应的命令行工具。 */
  installCli: 'install-cli',
  /** 登录后端对应的命令行工具。 */
  loginCli: 'login-cli',
  /** 安装 Orca 或设置 `ORCA_CLI_COMMAND` 指向可用的 Orca 命令行。 */
  installOrca: 'install-orca',
  /** 本地工单目录缺失或不可读；按 `docs/local-issues.md` 放好工单文件。 */
  placeLocalIssues: 'place-local-issues',
  /** 安装 agent 插件；subject 是插件名。 */
  installPlugin: 'install-plugin',
  /** 用初始化技能初始化当前工作区。 */
  initWorkspace: 'init-workspace',
  /** 核对当前账号对仓库的访问权限。 */
  checkRepositoryAccess: 'check-repository-access',
  /** 登录一个能访问当前仓库的账号。 */
  loginOtherAccount: 'login-other-account',
  /** 核对 `origin` 的远端地址。 */
  checkRemoteAddress: 'check-remote-address',
  /** 检查网络与代理设置。 */
  checkNetwork: 'check-network',
  /** 检查并设置宿主进程的主目录。 */
  checkHome: 'check-home',
  /** 查看宿主日志。 */
  checkLogs: 'check-logs',
  /** 修复后端选择：远端地址或 CLI 登录。 */
  fixBackend: 'fix-backend',
  /** 重新检查一次。 */
  retry: 'retry',
} as const

/** 解决码的联合类型。 */
export type EnvRemedyCode = (typeof ENV_REMEDY_CODES)[keyof typeof ENV_REMEDY_CODES]

/**
 * 一条解决：怎么修，而不是一句建议。
 * 只包含解决码与对象，不含文案、命令和链接——那些都在界面。
 */
export interface EnvRemedy {
  readonly code: EnvRemedyCode
  /** 解决针对的对象：插件名或后端名；null 时沿用检查项自己的 subject。 */
  readonly subject: string | null
}

/** 指向一个具体检查项：id 加区分同一类的 subject（后端名或插件名）。 */
export interface EnvCheckRef {
  readonly id: EnvCheckId
  readonly subject: string | null
}

/** 一项检查的结果。 */
export interface EnvCheckItem extends EnvCheckRef {
  readonly status: EnvCheckStatus
  /** 判定依据：主目录路径、可执行文件路径、来源等；文案由界面翻译。 */
  readonly detail: DisplayText
  /** 失败时的解决方式；通过项与跳过项为 null。 */
  readonly remedy: EnvRemedy | null
  /** 跳过时挡住它的根因项；其余情况为 null。 */
  readonly blockedBy: EnvCheckRef | null
}

/** 能力诊断的类别。 */
export type CapabilityCategory = 'host-service' | 'ui-extension'

/** 能力是否可用。 */
export type CapabilityState = 'present' | 'missing'

/** 一项能力诊断。 */
export interface CapabilityDiagnostic {
  readonly id: string
  readonly category: CapabilityCategory
  readonly status: CapabilityState
}

/** 一次环境检查的结果。 */
export interface EnvCheckReport {
  /** 检查时间（毫秒时间戳）。 */
  readonly checkedAt: number
  /** 判定出的后端；后端判定失败时为 null。 */
  readonly backend: BackendKind | null
  /**
   * 判定出的仓库标识：GitHub `owner/name`，GitLab 含嵌套 group 的完整项目路径；
   * 本地 Markdown 或后端判定失败时为 null。解决里的命令靠它点名具体仓库。
   */
  readonly repository: string | null
  /** 固定顺序的检查项。 */
  readonly items: readonly EnvCheckItem[]
  /** 宿主侧能力诊断；界面会再合并自己探测到的扩展点。 */
  readonly capabilities: readonly CapabilityDiagnostic[]
  /** 已存在的 CLI 技能目录里两个入池技能的状态与确切目录。 */
  readonly installedSkills: readonly InstalledSkillEntry[]
}

/** 一个入池技能在某个技能目录里的全部可能状态。 */
export const INSTALLED_SKILL_STATES = ['missing', 'current', 'different', 'managed'] as const

/** 一个入池技能在某个技能目录里的状态。 */
export type InstalledSkillState = (typeof INSTALLED_SKILL_STATES)[number]

/** 某个已存在 CLI 技能目录里一个入池技能的状态。 */
export interface InstalledSkillEntry {
  /** 技能名（如 `matt-bug`、`matt-feature`）。 */
  readonly skill: string
  /** CLI 技能目录（如 `~/.claude/skills`）。 */
  readonly directory: string
  /** 该技能的确切目录（如 `~/.claude/skills/matt-bug`）。 */
  readonly folder: string
  /** 当前状态：缺失、已是最新、与插件版本不同，或由其他工具管理。 */
  readonly state: InstalledSkillState
  /** 状态为 `different` 时两个技能文件的摘要，用于更新或移除前核对文件是否被改动。 */
  readonly digest?: string
}

/** 一次入池技能安装里某个技能与目录的记录。 */
export interface SkillInstallTarget {
  readonly skill: string
  readonly directory: string
}

/** `skills.update` 的参数：指定要替换的技能目录，以及用户看到状态时的文件摘要。 */
export interface SkillUpdateParams extends SkillInstallTarget {
  readonly digest: string
}

/** 一次入池技能更新的结果状态。 */
export const SKILL_UPDATE_STATUSES = ['updated', 'changed', 'not-different', 'failed'] as const

/** 一次入池技能更新的结果状态类型。 */
export type SkillUpdateStatus = (typeof SKILL_UPDATE_STATUSES)[number]

/** 一次入池技能更新的结果。 */
export interface SkillsUpdateResult extends SkillInstallTarget {
  /** 本次更新的结果：已替换、检查后文件已变化、当前不是 `different`，或写入失败。 */
  readonly status: SkillUpdateStatus
  /** 未能写入的文件与原因；每个未写入的文件一条。 */
  readonly failed: readonly SkillWriteFailure[]
  /** 更新操作后各已存在目录里入池技能的最新状态。 */
  readonly states: readonly InstalledSkillEntry[]
}

/** `skills.remove` 的参数：指定要移除的技能目录，以及用户看到的状态与（`different` 时的）文件摘要。 */
export interface SkillRemoveParams extends SkillInstallTarget {
  readonly state: Extract<InstalledSkillState, 'current' | 'different'>
  readonly digest?: string
}

/** 一次入池技能移除的结果状态。 */
export const SKILL_REMOVE_STATUSES = ['removed', 'changed', 'not-removable', 'failed'] as const

/** 一次入池技能移除的结果状态类型。 */
export type SkillRemoveStatus = (typeof SKILL_REMOVE_STATUSES)[number]

/** 一次入池技能移除的结果。 */
export interface SkillsRemoveResult extends SkillInstallTarget {
  /** 本次移除的结果：已删除、检查后文件已变化、当前不可移除（缺失或由其他工具管理），或删除失败。 */
  readonly status: SkillRemoveStatus
  /** 未能删除的文件与原因；每个未删除的文件一条。 */
  readonly failed: readonly SkillWriteFailure[]
  /** 移除操作后各已存在目录里入池技能的最新状态。 */
  readonly states: readonly InstalledSkillEntry[]
}

/** 写入失败的单个技能文件与原因。 */
export interface SkillWriteFailure extends SkillInstallTarget {
  /** 未能写入的具体文件路径。 */
  readonly file: string
  readonly reason: DisplayText
}

/** 一次入池技能安装的结果。 */
export interface SkillsInstallResult {
  /** 检测到的目标目录：已存在的 CLI 技能目录。 */
  readonly targets: readonly string[]
  /** 写入成功，或已经是同样内容的技能与目录。 */
  readonly installed: readonly SkillInstallTarget[]
  /** 已有内容不同的技能文件、因此原样保留的技能与目录。 */
  readonly kept: readonly SkillInstallTarget[]
  /** 由其他工具通过符号链接管理、因此原样跳过的技能与目录。 */
  readonly managed: readonly SkillInstallTarget[]
  /** 未能写入的文件与原因；每个未写入的文件一条。 */
  readonly failed: readonly SkillWriteFailure[]
  /** 安装完成后各已存在目录里入池技能的最新状态。 */
  readonly states: readonly InstalledSkillEntry[]
}

/** `env.check` 的参数。 */
export interface EnvCheckParams {
  /** 当前工作区根目录。 */
  readonly workspaceRoot: string
  /**
   * 为 true 时绕过成功缓存与失败退避，立即重新探测。
   * 用户手动点「重新检查」时用它；自动打开视图不传，由退避挡掉探测风暴。
   */
  readonly force?: boolean
}

/** matt 技能所在的 agent 插件；Claude Code 与 Codex 里同名。 */
export const MATT_PLUGIN = 'mattpocock-skills'

/**
 * 面板用到的 mattpocock/skills 技能名。提示词模板、流程定义和必需技能清单都从这里取，
 * 不会写错名字。`REQUIRED_SKILLS` 覆盖处理阶段的前提以及面板会复制出去的每一个
 * Matt Pocock 技能；`pr` 与 `retro` 只出现在帮助页，从不由面板复制，不参与环境检查。
 */
export const PANEL_SKILLS = {
  setup: 'setup-matt-pocock-skills',
  grillWithDocs: 'grill-with-docs',
  toSpec: 'to-spec',
  toTickets: 'to-tickets',
  triage: 'triage',
  diagnosingBugs: 'diagnosing-bugs',
  wayfinder: 'wayfinder',
  implement: 'implement',
  implementSpec: 'implement-spec',
  codeReview: 'code-review',
  pr: 'pr',
  retro: 'retro',
  research: 'research',
  codebaseDesign: 'codebase-design',
  prototype: 'prototype',
  waitWhat: 'wait-what',
} as const

/** 面板用到的技能名之一。提示词模板用它，写错技能名会在类型检查时失败。 */
export type PanelSkill = (typeof PANEL_SKILLS)[keyof typeof PANEL_SKILLS]

/**
 * 插件必须带齐的技能，顺序按工作流：先初始化工作区，再是需求链
 * （访谈 → 规格 → 拆票）、缺陷链（定性 → 决策 → 诊断）、实现（单票与整份规格）、
 * 评审，以及面板手动技能菜单会复制的技能。
 */
export const REQUIRED_SKILLS = [
  PANEL_SKILLS.setup,
  PANEL_SKILLS.grillWithDocs,
  PANEL_SKILLS.toSpec,
  PANEL_SKILLS.toTickets,
  PANEL_SKILLS.triage,
  PANEL_SKILLS.wayfinder,
  PANEL_SKILLS.diagnosingBugs,
  PANEL_SKILLS.implement,
  PANEL_SKILLS.implementSpec,
  PANEL_SKILLS.codeReview,
  PANEL_SKILLS.research,
  PANEL_SKILLS.codebaseDesign,
  PANEL_SKILLS.prototype,
  PANEL_SKILLS.waitWhat,
] as const

/**
 * 技能动作到面板技能名的映射。只列可注入的动作，`none` 没有对应技能。
 * core 判定的动作 id 必须都能在这里查到（宿主层有一致性测试）。
 */
export const SKILL_ACTION_SKILLS = {
  implement: PANEL_SKILLS.implement,
  'implement-spec': PANEL_SKILLS.implementSpec,
  diagnose: PANEL_SKILLS.diagnosingBugs,
  triage: PANEL_SKILLS.triage,
  wayfinder: PANEL_SKILLS.wayfinder,
} as const satisfies Record<InjectableSkillAction, string>
