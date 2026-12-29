/**
 * 工单的技能动作状态：列表行与详情头部的技能徽标共用。
 * 点击工单行只打开详情；复制提示词只由技能徽标与手动技能菜单触发，
 * 这里记录最近一次复制成功的票，供界面区分「已复制」。
 *
 * 手动技能菜单与技能徽标共用同一条复制通道：按当前客户端写法拼出手势，
 * 交给剪贴板；复制失败时由视图底部的复制区给出手选文本。
 */
import * as React from 'react'

import { MANUAL_SKILL_IDS, MANUAL_SKILLS } from '../protocol/flow.ts'
import type { SkillCommandStyle } from '../protocol/skill-command.ts'
import type { TicketSnapshot } from '../protocol/tracker.ts'
import {
  usePromptCopy,
  type CopyResult,
  type PromptCopyState,
  type PromptCopy,
} from './injection.ts'
import { useMessages } from './i18n.ts'
import type { ManualSkillPrompts, ManualSkillsPort } from './manual-skills.tsx'
import { manualSkillPrompt, ticketPrompt } from './prompts.ts'
import { resolveSkillCommandContext } from './skill-command.ts'
import type { PanelClient } from './transport.ts'

/** 列表与详情视图需要的动作状态与回调。 */
export interface TicketActionsState {
  /** 最近一次复制成功的工单 `ref`。 */
  readonly copied: string | null
  /** 复制反馈与手动复制区。 */
  readonly copyState: PromptCopyState
  /** 复制一段提示词。 */
  readonly copy: (text: string) => Promise<CopyResult>
  /** 清掉复制反馈。 */
  readonly dismiss: () => void
  /** 复制这张票的提示词。 */
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  /** 手动技能菜单的端口：拼提示词、复制。 */
  readonly manualSkills: ManualSkillsPort
  /**
   * 按当前生效的写法复制一段提示词。
   * 写法在点击时解析：用户刚开起别的客户端时，复制到手势也跟着变。
   */
  readonly copyPrompt: (
    build: (style: SkillCommandStyle, harness: boolean, plugins: readonly string[]) => string,
  ) => Promise<void>
}

/**
…
 * @param workspaceRoot - 工作区变化时清空复制标记。
 * @param port - 面板的复制端口。
 * @param client - 面板客户端：读当前生效的技能命令写法。
 * @returns 状态与回调。
 */
export function useTicketActions(
  workspaceRoot: string | undefined,
  port: PromptCopy,
  client: PanelClient,
): TicketActionsState {
  const t = useMessages()
  const [copied, setCopied] = React.useState<string | null>(null)
  const { state, copy, dismiss } = usePromptCopy(port)

  React.useEffect(() => {
    setCopied(null)
  }, [workspaceRoot])

  const copyPrompt = async (
    build: (style: SkillCommandStyle, harness: boolean, plugins: readonly string[]) => string,
  ): Promise<void> => {
    const { style, harness, plugins } = await resolveSkillCommandContext(client, workspaceRoot)
    await copy(build(style, harness, plugins))
  }

  const onSkillAction = (ticket: TicketSnapshot): void => {
    void (async () => {
      const { style, harness, plugins } = await resolveSkillCommandContext(client, workspaceRoot)
      const prompt = ticketPrompt(ticket, style, harness, plugins)
      if (prompt === null) return
      const result = await copy(prompt)
      setCopied(result.outcome === 'copied' ? ticket.ref : null)
    })()
  }

  const loadManualPrompts = async (ref: string): Promise<ManualSkillPrompts> => {
    const { style, plugins } = await resolveSkillCommandContext(client, workspaceRoot)
    return Object.fromEntries(
      MANUAL_SKILL_IDS.map((id) => [
        id,
        manualSkillPrompt(t, ref, MANUAL_SKILLS[id].name, style, plugins),
      ]),
    ) as ManualSkillPrompts
  }

  return {
    copied,
    copyState: state,
    copy,
    dismiss,
    onSkillAction,
    manualSkills: { load: loadManualPrompts, copy },
    copyPrompt,
  }
}
