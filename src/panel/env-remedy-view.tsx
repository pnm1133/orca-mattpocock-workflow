/**
 * 解决区：失败项依据下面的一段可执行做法。
 * 按动作类型渲染可复制的提示词、可复制命令或重试按钮；文案来自 env-remedy-text。
 */
import * as React from 'react'

import type { EnvCheckItem, EnvCheckReport } from '../protocol/env-check.ts'
import type { RpcResult } from '../protocol/tracker.ts'
import { copyText } from './clipboard.ts'
import {
  ENV_COMMAND_STYLE,
  ENV_DETAIL_STYLE,
  ENV_INSTALL_FAILURE_ITEM_STYLE,
  ENV_INSTALL_FAILURES_STYLE,
  ENV_INSTALL_WRAP_STYLE,
  ENV_REMEDY_ACTIONS_STYLE,
  ENV_REMEDY_COMMAND_WRAP_STYLE,
  ENV_REMEDY_LINK_STYLE,
  ENV_REMEDY_NOTICE_STYLE,
  ENV_REMEDY_STYLE,
  ENV_SKILL_CONFIRM_ACTIONS_STYLE,
  ENV_SKILL_CONFIRM_STYLE,
  ENV_SKILL_CONFIRM_TEXT_STYLE,
  ENV_SKILL_CONFIRM_TITLE_STYLE,
} from './env-check-styles.ts'
import { envCheckTitle } from './env-check-text.ts'
import { errorText } from './error-text.ts'
import { ExternalLink } from './external-link.tsx'
import { useMessages, type Translate } from './i18n.ts'
import { usePromptCopy, type PromptCopy } from './injection.ts'
import { PromptCopyArea } from './prompt-copy.tsx'
import { remedyContent, type RemedyAction } from './env-remedy-text.ts'
import {
  installSkills,
  type SkillsInstallResult,
  type SkillsRemoveResult,
  type SkillsUpdateResult,
} from './transport.ts'
import { BUTTON_STYLE } from './task-panel-styles.ts'

/** 解决动作需要的界面能力与回调。 */
export interface RemedyHandlers {
  /** 面板的提示词复制端口。 */
  readonly copy: PromptCopy
  readonly busy: boolean
  readonly onRetry: () => void
}

/**
 * 失败项的解决区；没有解决时不渲染。
 * @param props - 失败项、报告上下文与动作回调。
 * @returns 摘要、动作与可选链接。
 */
export function RemedySection(props: {
  readonly item: EnvCheckItem
  readonly report: EnvCheckReport
  readonly handlers: RemedyHandlers
}): React.ReactElement | null {
  const t = useMessages()
  const remedy = props.item.remedy
  if (remedy === null) return null

  const content = remedyContent(
    remedy.code,
    {
      backend: props.report.backend,
      repository: props.report.repository,
      subject: remedy.subject ?? props.item.subject,
      title: envCheckTitle(props.item, t),
      detail: t.text(props.item.detail),
    },
    t,
  )

  return (
    <div data-testid="env-remedy" data-code={remedy.code} style={ENV_REMEDY_STYLE}>
      <div data-testid="env-remedy-summary" style={ENV_DETAIL_STYLE}>
        {content.summary}
      </div>
      <RemedyActionView action={content.action} handlers={props.handlers} />
      {content.link === undefined ? null : (
        <ExternalLink
          data-testid="env-remedy-link"
          href={content.link.href}
          style={ENV_REMEDY_LINK_STYLE}
        >
          {content.link.label}
        </ExternalLink>
      )}
    </div>
  )
}

function RemedyActionView(props: {
  readonly action: RemedyAction
  readonly handlers: RemedyHandlers
}): React.ReactElement {
  const t = useMessages()
  switch (props.action.kind) {
    case 'command':
      return (
        <div style={ENV_REMEDY_COMMAND_WRAP_STYLE}>
          <pre data-testid="env-remedy-command" tabIndex={0} style={ENV_COMMAND_STYLE}>
            <code>{props.action.command}</code>
          </pre>
          <CopyButton
            text={props.action.command}
            label={t('env.remedy.copyCommand')}
            noun={t('env.remedy.commandNoun')}
            testId="env-remedy-copy-command"
          />
        </div>
      )
    case 'prompt':
      return <PromptAction prompt={props.action.prompt} copy={props.handlers.copy} />
    case 'retry':
      return (
        <button
          type="button"
          data-testid="env-remedy-retry"
          disabled={props.handlers.busy}
          onClick={props.handlers.onRetry}
          style={BUTTON_STYLE}
        >
          {props.handlers.busy ? t('common.recheckBusy') : t('common.recheck')}
        </button>
      )
  }
}

/** 安装入池技能：交给 worker 装到 agent 扫描的技能目录，并逐文件报告结果与失败原因。 */
export function InstallPoolSkillsAction(props: {
  /** 是否显示安装按钮；没有缺失技能时隐藏按钮，但保留刚完成那次安装的结果与失败列表。 */
  readonly showButton: boolean
  /** 其他技能操作进行中时禁用安装按钮，避免并发写目录。 */
  readonly disabled?: boolean
  /** 安装进行中状态变化时通知外层。 */
  readonly onBusyChange?: (busy: boolean) => void
  /** 安装完成后通知外层用最新状态刷新列表。 */
  readonly onInstalled: (result: SkillsInstallResult) => void
}): React.ReactElement | null {
  const t = useMessages()
  const [busy, setBusy] = React.useState(false)
  const [outcome, setOutcome] = React.useState<RpcResult<SkillsInstallResult> | null>(null)

  if (!props.showButton && outcome === null) return null

  const failures = outcome !== null && outcome.ok ? outcome.result.failed : []

  return (
    <div style={ENV_INSTALL_WRAP_STYLE}>
      {props.showButton ? (
        <button
          type="button"
          data-testid="env-install-pool-skills"
          disabled={busy || props.disabled === true}
          onClick={() => {
            setBusy(true)
            props.onBusyChange?.(true)
            void installSkills().then((next) => {
              setBusy(false)
              props.onBusyChange?.(false)
              setOutcome(next)
              if (next.ok) props.onInstalled(next.result)
            })
          }}
          style={BUTTON_STYLE}
        >
          {busy ? t('env.remedy.installing') : t('env.remedy.install')}
        </button>
      ) : null}
      {outcome === null ? null : (
        <span role="status" data-testid="env-remedy-install-result" style={ENV_REMEDY_NOTICE_STYLE}>
          {installSummary(outcome, t)}
        </span>
      )}
      {failures.length > 0 ? (
        <ul data-testid="env-install-failures" style={ENV_INSTALL_FAILURES_STYLE}>
          {failures.map((entry, index) => (
            <li
              key={`${entry.file}:${String(index)}`}
              data-testid="env-install-failure"
              style={ENV_INSTALL_FAILURE_ITEM_STYLE}
            >
              {t('env.remedy.installFailureItem', {
                file: entry.file,
                reason: t.text(entry.reason),
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

/** 安装结果的说明：装成功几个、多少文件失败、哪些技能目录原样保留或跳过。 */
function installSummary(outcome: RpcResult<SkillsInstallResult>, t: Translate): string {
  if (!outcome.ok) return t('env.remedy.installFailed', { detail: errorText(outcome.error, t) })
  const parts = [writeSummary(outcome.result, t)]
  const { kept, managed } = outcome.result
  if (kept.length > 0) {
    const folders = kept.map((entry) => `${entry.directory}/${entry.skill}`).join(', ')
    parts.push(t('env.remedy.installKept', { count: kept.length, folders }))
  }
  if (managed.length > 0) {
    const folders = managed.map((entry) => `${entry.directory}/${entry.skill}`).join(', ')
    parts.push(t('env.remedy.installManaged', { count: managed.length, folders }))
  }
  return parts.join(' ')
}

function writeSummary({ installed, failed }: SkillsInstallResult, t: Translate): string {
  if (failed.length === 0) return t('env.remedy.installSummary', { count: installed.length })
  return t('env.remedy.installSummaryPartial', {
    installed: installed.length,
    failed: failed.length,
  })
}

/**
 * 面板内按技能目录询问确认的组件（不调用浏览器弹窗），供 Update 与后续 Remove 共用。
 */
export function SkillFolderConfirm(props: {
  readonly title: string
  readonly body: string
  readonly confirmLabel: string
  readonly busyLabel: string
  readonly busy: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}): React.ReactElement {
  const t = useMessages()
  const titleId = React.useId()
  const bodyId = React.useId()

  return (
    <section
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={bodyId}
      data-testid="env-skill-confirm"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !props.busy) {
          event.stopPropagation()
          props.onCancel()
        }
      }}
      style={ENV_SKILL_CONFIRM_STYLE}
    >
      <div id={titleId} style={ENV_SKILL_CONFIRM_TITLE_STYLE}>
        {props.title}
      </div>
      <p id={bodyId} style={ENV_SKILL_CONFIRM_TEXT_STYLE}>
        {props.body}
      </p>
      <div style={ENV_SKILL_CONFIRM_ACTIONS_STYLE}>
        <button
          type="button"
          data-testid="env-skill-confirm-cancel"
          autoFocus
          disabled={props.busy}
          onClick={props.onCancel}
          style={BUTTON_STYLE}
        >
          {t('common.cancel')}
        </button>
        <button
          type="button"
          data-testid="env-skill-confirm-accept"
          disabled={props.busy}
          onClick={props.onConfirm}
          style={BUTTON_STYLE}
        >
          {props.busy ? props.busyLabel : props.confirmLabel}
        </button>
      </div>
    </section>
  )
}

/** 更新单个技能目录后的结果与未能写入的文件原因列表。 */
export function SkillUpdateNotice(props: {
  readonly folder: string
  readonly outcome: RpcResult<SkillsUpdateResult>
}): React.ReactElement {
  const t = useMessages()
  return (
    <SkillFolderActionNotice
      summary={updateSummary(props.folder, props.outcome, t)}
      failures={props.outcome.ok ? props.outcome.result.failed : []}
      resultTestId="env-skill-update-result"
      failuresTestId="env-skill-update-failures"
      failureTestId="env-skill-update-failure"
    />
  )
}

/** 移除单个技能目录后的结果与未能删除的文件原因列表。 */
export function SkillRemoveNotice(props: {
  readonly folder: string
  readonly outcome: RpcResult<SkillsRemoveResult>
}): React.ReactElement {
  const t = useMessages()
  return (
    <SkillFolderActionNotice
      summary={removeSummary(props.folder, props.outcome, t)}
      failures={props.outcome.ok ? props.outcome.result.failed : []}
      resultTestId="env-skill-remove-result"
      failuresTestId="env-skill-remove-failures"
      failureTestId="env-skill-remove-failure"
    />
  )
}

function SkillFolderActionNotice(props: {
  readonly summary: string
  readonly failures: readonly import('../protocol/env-check.ts').SkillWriteFailure[]
  readonly resultTestId: string
  readonly failuresTestId: string
  readonly failureTestId: string
}): React.ReactElement {
  const t = useMessages()
  return (
    <div style={ENV_INSTALL_WRAP_STYLE}>
      <span role="status" data-testid={props.resultTestId} style={ENV_REMEDY_NOTICE_STYLE}>
        {props.summary}
      </span>
      {props.failures.length > 0 ? (
        <ul data-testid={props.failuresTestId} style={ENV_INSTALL_FAILURES_STYLE}>
          {props.failures.map((entry, index) => (
            <li
              key={`${entry.file}:${String(index)}`}
              data-testid={props.failureTestId}
              style={ENV_INSTALL_FAILURE_ITEM_STYLE}
            >
              {t('env.remedy.installFailureItem', {
                file: entry.file,
                reason: t.text(entry.reason),
              })}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function updateSummary(
  folder: string,
  outcome: RpcResult<SkillsUpdateResult>,
  t: Translate,
): string {
  if (!outcome.ok) return t('env.skills.update.failed', { detail: errorText(outcome.error, t) })
  switch (outcome.result.status) {
    case 'updated':
      return t('env.skills.update.summary', { folder })
    case 'changed':
    case 'not-different':
      return t('env.skills.update.changed', { folder })
    case 'failed':
      return t('env.skills.update.failedSummary', {
        folder,
        failed: outcome.result.failed.length,
      })
  }
}

function removeSummary(
  folder: string,
  outcome: RpcResult<SkillsRemoveResult>,
  t: Translate,
): string {
  if (!outcome.ok) return t('env.skills.remove.failed', { detail: errorText(outcome.error, t) })
  switch (outcome.result.status) {
    case 'removed':
      return t('env.skills.remove.summary', { folder })
    case 'changed':
    case 'not-removable':
      return t('env.skills.remove.changed', { folder })
    case 'failed':
      return t('env.skills.remove.failedSummary', {
        folder,
        failed: outcome.result.failed.length,
      })
  }
}

/** 解决提示词：复制到剪贴板，或展开只读的手动复制区。 */
function PromptAction(props: {
  readonly prompt: string
  readonly copy: PromptCopy
}): React.ReactElement {
  const t = useMessages()
  const { state, copy, showManual, dismiss } = usePromptCopy(props.copy)

  return (
    <div style={ENV_REMEDY_ACTIONS_STYLE}>
      <button
        type="button"
        data-testid="env-remedy-copy-prompt"
        aria-label={t('env.remedy.copyPromptAria')}
        disabled={!props.copy.canCopy}
        onClick={() => {
          void copy(props.prompt)
        }}
        style={BUTTON_STYLE}
      >
        {t('env.remedy.copyPrompt')}
      </button>
      <button
        type="button"
        data-testid="env-remedy-manual-prompt"
        aria-label={t('env.remedy.manualPromptAria')}
        onClick={() => {
          showManual(props.prompt)
        }}
        style={BUTTON_STYLE}
      >
        {t('env.remedy.manualPrompt')}
      </button>
      <div style={{ flexBasis: '100%' }}>
        <PromptCopyArea state={state} onDismiss={dismiss} />
      </div>
    </div>
  )
}

function CopyButton(props: {
  readonly text: string
  readonly label: string
  readonly noun: string
  readonly testId: string
}): React.ReactElement {
  const t = useMessages()
  const [state, setState] = React.useState<'idle' | 'copied' | 'failed'>('idle')

  React.useEffect(() => {
    if (state === 'idle') return undefined
    const timer = window.setTimeout(() => {
      setState('idle')
    }, 1500)
    return () => {
      window.clearTimeout(timer)
    }
  }, [state])

  return (
    <div style={ENV_REMEDY_ACTIONS_STYLE}>
      <button
        type="button"
        data-testid={props.testId}
        onClick={() => {
          void copyText(props.text).then((result) => {
            setState(result.status === 'copied' ? 'copied' : 'failed')
          })
        }}
        style={BUTTON_STYLE}
      >
        {state === 'copied' ? t('env.remedy.copied') : props.label}
      </button>
      {state === 'failed' ? (
        <span role="status" data-testid={`${props.testId}-failed`} style={ENV_REMEDY_NOTICE_STYLE}>
          {t('env.remedy.copyFailed', { noun: props.noun })}
        </span>
      ) : null}
    </div>
  )
}

