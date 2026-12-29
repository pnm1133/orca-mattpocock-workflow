/**
 * 面板侧的技能命令写法。
 *
 * 复制手势前问一次 worker：要复制出去的 `/技能名` 必须和用户当前客户端一致，
 * 否则技能不会被加载。worker 不可用或返回不认识的值时回落到默认写法，
 * 复制提示词不能因为拿不到写法就失败。
 */
import * as React from 'react'

import { DEFAULT_SKILL_COMMAND_STYLE, type SkillCommandStyle } from '../protocol/skill-command.ts'
import type { PanelClient } from './transport.ts'

/** The part of the panel client that answers the skill command question. */
export type SkillCommandClient = Pick<PanelClient, 'skillCommand'>

/** What the panel needs to know to build a command. */
export interface SkillCommandContext {
  readonly style: SkillCommandStyle
  readonly harness: boolean
  /** The harness has the feature chain. */
  readonly featureChain: boolean
  readonly missingIntakeSkills: readonly string[]
  /** 技能名前必须带命名空间的插件。 */
  readonly plugins: readonly string[]
}

/**
 * 读取当前生效的技能命令写法。
 * @param client - 面板客户端。
 * @param workspaceRoot - the open workspace, checked for agent-harness.
 * @returns 生效的写法；读不到时是默认写法。
 */
export async function resolveSkillCommandContext(
  client: SkillCommandClient,
  workspaceRoot: string | undefined,
): Promise<SkillCommandContext> {
  const fallback = {
    style: DEFAULT_SKILL_COMMAND_STYLE,
    harness: false,
    featureChain: false,
    missingIntakeSkills: [],
    plugins: [],
  }
  try {
    const result = await client.skillCommand(workspaceRoot)
    if (!result.ok) return fallback
    return {
      style: result.result.style,
      harness: result.result.harness === true,
      featureChain: result.result.featureChain === true,
      missingIntakeSkills: result.result.missingIntakeSkills ?? [],
      plugins: result.result.plugins ?? [],
    }
  } catch {
    return fallback
  }
}

const NONE_MISSING: readonly string[] = []

/**
 * The skill command context of the open workspace.
 * @param client - panel client.
 * @param workspaceRoot - the open workspace.
 * @param refreshKey - ask again when this changes.
 * @returns null until the worker answers for this workspace.
 */
function useSkillCommandContext(
  client: SkillCommandClient,
  workspaceRoot: string | undefined,
  refreshKey?: unknown,
): SkillCommandContext | null {
  const [answer, setAnswer] = React.useState<{
    readonly root: string | undefined
    readonly context: SkillCommandContext
  } | null>(null)
  React.useEffect(() => {
    let active = true
    void resolveSkillCommandContext(client, workspaceRoot).then((context) => {
      if (active) setAnswer({ root: workspaceRoot, context })
    })
    return () => {
      active = false
    }
  }, [client, workspaceRoot, refreshKey])
  // An answer for the previous workspace must not show on this one.
  return answer !== null && answer.root === workspaceRoot ? answer.context : null
}

/**
 * Intake skills that the two intake buttons would copy but are not installed.
 * @param client - panel client.
 * @param workspaceRoot - the open workspace.
 * @param refreshKey - ask again when this changes, so a refresh clears the warning after an install.
 * @returns empty until the worker names a missing skill.
 */
export function useMissingIntakeSkills(
  client: SkillCommandClient,
  workspaceRoot: string | undefined,
  refreshKey: unknown,
): readonly string[] {
  return (
    useSkillCommandContext(client, workspaceRoot, refreshKey)?.missingIntakeSkills ?? NONE_MISSING
  )
}

/**
 * Whether the harness of the open workspace has the feature chain.
 * @param client - panel client.
 * @param workspaceRoot - the open workspace.
 * @returns false until the worker says so for this workspace.
 */
export function useFeatureChain(
  client: SkillCommandClient,
  workspaceRoot: string | undefined,
): boolean {
  return useSkillCommandContext(client, workspaceRoot)?.featureChain ?? false
}
