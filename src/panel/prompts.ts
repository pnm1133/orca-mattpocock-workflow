/**
 * 面板预设提示词。面板只把它们复制到剪贴板，由用户粘到会话里。
 *
 * 「+ 新建需求」「+ bug」复制插件自带的入池命令加槽位：第一行是
 * `/mattwf-dev-feature` 或 `/mattwf-dev-bug`，会话按用户消息里空白边界的
 * `/技能名` 词元把命令正文接进这一轮。提示词不写阶段说明、边界和跟踪器行，
 * 这些都在命令正文里维护；槽位只是引导，用户删掉直接写一段话也可以。
 *
 * 技能徽标按工单的技能动作组装，只给技能手势和工单引用（`/implement #40`）。
 * 步骤由技能正文负责：会话发送时按手势加载技能，`implement` 会自己取票、复述标题、
 * 按 tdd 实现、跑检查、过 code-review 再提交。面板再写一遍是第二份规则，
 * 技能升级后就会和正文分叉。
 *
 * `wait-what` 是唯一的例外：它的正文只会重讲 agent 的上一条消息，新会话里没有
 * 上一条消息，所以工单引用要包在一句“读这张工单并讲解”的请求里，随面板语言。
 *
 * 手势的写法随客户端而不同：Claude Code 认 `/技能名`，omp 只展开
 * `/skill:技能名`，Codex 认 `$技能名`。写法由 worker 解析后传进来，
 * 这里只负责按写法拼出命令。
 */
import { MATT_PLUGIN, PANEL_SKILLS, SKILL_ACTION_SKILLS } from '../protocol/env-check.ts'
import {
  FLOW_COMMANDS,
  INTAKE_COMMANDS,
  MANUAL_SKILL_IDS,
  MANUAL_SKILLS,
  type IntakeCommandDefinition,
  type ManualSkillId,
} from '../protocol/flow.ts'
import type { TicketSkillAction } from '../protocol/labels.ts'
import type { TicketCategory } from '../protocol/tracker.ts'
import {
  HARNESS_PLUGIN,
  HARNESS_SKILLS,
  SKILL_COMMAND_PREFIX,
  type SkillCommandStyle,
} from '../protocol/skill-command.ts'
import type { Translate } from './i18n.ts'

/** 技能名到所在插件；入池技能不在插件里，查不到。 */
const SKILL_PLUGINS: ReadonlyMap<string, string> = new Map([
  ...Object.values(PANEL_SKILLS).map((skill) => [skill, MATT_PLUGIN] as const),
  ...Object.values(HARNESS_SKILLS).map((skill) => [skill, HARNESS_PLUGIN] as const),
])

/** The harness skill for a ticket action. The skill reads the ticket and picks the step itself. */
const HARNESS_ACTION_SKILLS: Readonly<Partial<Record<TicketSkillAction, string>>> = {
  implement: HARNESS_SKILLS.feature,
  diagnose: HARNESS_SKILLS.bug,
}

/**
 * The harness skill that triages a ticket, by its category (ADR 0002). `bug` wins over
 * `enhancement` before it gets here; a ticket with no category goes to the intake chain.
 */
const HARNESS_TRIAGE_SKILLS = {
  bug: HARNESS_SKILLS.bug,
  enhancement: HARNESS_SKILLS.feature,
  none: HARNESS_SKILLS.intake,
} as const

/** 技能手势：前缀按客户端写法，所在插件要求命名空间时写成 `插件:技能`。 */
function skillGesture(skill: string, style: SkillCommandStyle, plugins: readonly string[]): string {
  const plugin = SKILL_PLUGINS.get(skill)
  const name = plugin !== undefined && plugins.includes(plugin) ? `${plugin}:${skill}` : skill
  return `${SKILL_COMMAND_PREFIX[style]}${name}`
}

/** 生成某张票的提示词所需的最小信息。 */
export interface TicketPromptTarget {
  /** 工单引用：远端后端是 `#15`，本地 Markdown 是相对工作区的文件路径。 */
  readonly ref: string
  readonly skillAction: TicketSkillAction
  /** The ticket category; a harness triage picks its supervise skill from it. Missing means none. */
  readonly category?: TicketCategory
}

/**
 * 按工单的技能动作生成提示词。
 *
 * 技能必须写成客户端认的手势：Claude Code 只扫描用户消息里空白包围的 `/name`，
 * omp 只展开消息开头的 `/skill:name <参数>`，Codex 认 `$name`。
 * 写成“使用 X 技能”只是普通文字，技能不会被加载。
 * 手势后面只跟工单引用，工作流由技能正文提供——`implement` 取票并复述标题，
 * `diagnosing-bugs` 先建反馈回路，`triage` 按状态机评估并在缺信息时追问。
 * @param ticket - 工单引用与技能动作。
 * @param style - 当前客户端认的技能命令写法。
 * @param harness - the workspace uses agent-harness: implement, diagnose and triage go to its supervise skills.
 * @param plugins - 技能名前必须带命名空间的插件。
 * @returns 可复制的提示词；不可开工的票返回 null。
 */
export function ticketPrompt(
  ticket: TicketPromptTarget,
  style: SkillCommandStyle,
  harness = false,
  plugins: readonly string[] = [],
): string | null {
  if (ticket.skillAction === 'none') return null
  if (harness && ticket.skillAction === 'triage') {
    // The trailing `triage` is required: without a step, a ticket with no state label is only reported.
    const skill = HARNESS_TRIAGE_SKILLS[ticket.category ?? 'none']
    return skillPrompt(`${ticket.ref} triage`, skill, style, plugins)
  }
  const harnessSkill = harness ? HARNESS_ACTION_SKILLS[ticket.skillAction] : undefined
  const skill = harnessSkill ?? SKILL_ACTION_SKILLS[ticket.skillAction]
  return skillPrompt(ticket.ref, skill, style, plugins)
}

/** 手势后面跟参数；参数通常就是工单引用。 */
function skillPrompt(
  args: string,
  skill: string,
  style: SkillCommandStyle,
  plugins: readonly string[],
): string {
  return `${skillGesture(skill, style, plugins)} ${args}`
}

/**
 * 从一张票出发，拼出手动技能的提示词。
 *
 * 手动技能与自动推荐的技能走同一套写法：前缀来自 {@link SKILL_COMMAND_PREFIX}，
 * 后面只跟工单引用。技能正文负责后续步骤，面板不再重复一遍规则。
 * `wait-what` 例外：引用包在一句请求里，让没有上文的会话知道要讲解什么。
 * @param t - 当前语言的翻译函数。
 * @param ref - 工单引用（远端是 `#15`，本地是相对路径）。
 * @param command - 技能命令名。
 * @param style - 当前客户端认的技能命令写法。
 * @param plugins - 技能名前必须带命名空间的插件。
 * @returns 可复制的提示词。
 */
export function manualSkillPrompt(
  t: Translate,
  ref: string,
  command: string,
  style: SkillCommandStyle,
  plugins: readonly string[] = [],
): string {
  const args =
    command === PANEL_SKILLS.waitWhat ? t('manualSkill.waitWhat.request', { ref }) : ref
  return skillPrompt(args, command, style, plugins)
}

/** 一张票上各手动技能复制出去的提示词。 */
export type ManualSkillPrompts = Readonly<Record<ManualSkillId, string>>

/**
 * 拼出一张票上全部手动技能的提示词。
 * @param t - 当前语言的翻译函数。
 * @param ref - 工单引用（远端是 `#15`，本地是相对路径）。
 * @param style - 当前客户端认的技能命令写法。
 * @param plugins - 技能名前必须带命名空间的插件。
 * @returns 按手动技能 id 取用的提示词。
 */
export function manualSkillPrompts(
  t: Translate,
  ref: string,
  style: SkillCommandStyle,
  plugins: readonly string[] = [],
): ManualSkillPrompts {
  return Object.fromEntries(
    MANUAL_SKILL_IDS.map((id) => [
      id,
      manualSkillPrompt(t, ref, MANUAL_SKILLS[id].name, style, plugins),
    ]),
  ) as ManualSkillPrompts
}

/**
 * 「+ 新建需求」的开场提示词：进入需求入池。
 * @param t - 当前语言的翻译函数。
 * @param style - 当前客户端认的技能命令写法。
 * @param featureChain - the harness has the feature chain: its first step files the ticket. Every
 * other repo, also one with an older harness, copies the intake skill.
 * @param plugins - 技能名前必须带命名空间的插件。
 * @returns 以技能手势开头、后面是槽位的提示词。
 */
export function newFeaturePrompt(
  t: Translate,
  style: SkillCommandStyle,
  featureChain = false,
  plugins: readonly string[] = [],
): string {
  const { command, slots } = INTAKE_COMMANDS.feature
  const skill = featureChain ? HARNESS_SKILLS.feature : FLOW_COMMANDS[command].name
  return intakePrompt(skillGesture(skill, style, plugins), slots, t, style)
}

/**
 * 「+ bug」填入的开场提示词：进入缺陷入池。
 * @param t - 当前语言的翻译函数。
 * @param style - 当前客户端认的技能命令写法。
 * @returns 以 mattwf-dev-bug 手势开头、后面是槽位的提示词。
 */
export function newBugPrompt(t: Translate, style: SkillCommandStyle): string {
  const { command, slots } = INTAKE_COMMANDS.bug
  return intakePrompt(skillGesture(FLOW_COMMANDS[command].name, style, []), slots, t, style)
}

function intakePrompt(
  command: string,
  slotIds: IntakeCommandDefinition['slots'],
  t: Translate,
  style: SkillCommandStyle,
): string {
  const slots = slotIds.map((slot) => t(slot))
  // omp 只展开消息开头、命令名后紧跟一个空格的那一条：`/skill:名字 <参数>`。
  // 空格必须紧贴命令名，槽位在它之后换行展开。
  if (style === 'omp') return [command + ' ', ...slots].join('\n')
  return [command, '', ...slots].join('\n')
}
