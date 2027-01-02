/**
 * 工单列表。每行左边是编号与标题，标题下一行是状态与分类；右边是技能按钮，
 * 不可开工时换成原因徽标。点击整行或标题打开这张票的详情，不复制提示词；
 * 编号在有远端链接时是独立的复制入口，点击只写剪贴板；提示词复制仍只走技能按钮。
 */
import * as React from 'react'

import type { BackendKind } from '../protocol/backend.ts'
import { TRIAGE_LABELS } from '../protocol/labels.ts'
import type {
  AgentState,
  AgentStateMap,
  ErrorCode,
  TicketAuthor,
  TicketSnapshot,
  WorkProgress,
  WorkProgressMap,
} from '../protocol/tracker.ts'
import { AgentStateBadge } from './agent-state-badge.tsx'
import { authorName } from './author-text.ts'
import type { HoverAnchor } from './hover-card-position.ts'
import { useMessages } from './i18n.ts'
import { LinkedPullRequests } from './linked-pull-requests.tsx'
import { formatRelativeTime } from './relative-time.ts'
import { SkillActionBadge } from './skill-action-badge.tsx'
import { ManualSkillsMenu, type ManualSkillsPort } from './manual-skills.tsx'
import type { PanelClient } from './transport.ts'
import {
  CARD_ACTION_BADGE_STYLE,
  CARD_FOCUSED_STYLE,
  CARD_ROW_STYLE,
  CARD_STYLE,
  CARD_TITLE_STYLE,
  CATEGORY_BADGES,
  EMPTY_STYLE,
  LIST_STYLE,
  ROW_BADGES,
  STATUS_DOT_STYLE,
} from './task-panel-styles.ts'
import {
  ASSIGNEE_GROUP_STYLE,
  ASSIGNEE_MORE_STYLE,
  AUTHOR_GROUP_STYLE,
  CARD_MAIN_STYLE,
  CARD_META_STYLE,
  COLLAPSE_BUTTON_STYLE,
  COLLAPSE_SPACER_STYLE,
  LABEL_BADGE_STYLE,
  PARENT_BADGE_STYLE,
  PERSON_NAME_STYLE,
  PERSON_ROLE_STYLE,
  PERSON_STYLE,
  ROW_AGE_STYLE,
} from './ticket-row-styles.ts'
import { CopyFailure, type CopyState } from './ticket-detail-fields.tsx'
import { useCopyLink } from './ticket-detail-hooks.ts'
import type { TicketGroup } from './action-group.ts'
import { ActionGroupSection, CompactRow } from './ticket-compact-row.tsx'
import {
  clipRef,
  hoverProps,
  refDisplay,
  RelationshipsButton,
  TicketRef,
  TitleButton,
} from './ticket-row-parts.tsx'
import { TicketHoverCard } from './ticket-hover-card.tsx'
import { offersCommand, rowBadgeOf } from './ticket-view.ts'
import { ROW_BADGE_LABEL_KEYS } from './ticket-visuals.tsx'
import type { RowFields } from './view-preference.ts'
import { UserAvatar } from './user-avatar.tsx'
import type { TicketLayout, TicketTreeRow } from './ticket-tree.ts'
import {
  WorktreeCreateButton,
  WorktreeOutcome,
  useWorktreeCreate,
  worktreeAvailability,
} from './worktree-action.tsx'

export interface ListPosition {
  readonly workspace: string | undefined
  readonly ref: string
  readonly scroll: number
  /** 返回时把焦点还给哪个控件；缺省是标题。 */
  readonly focus?: 'relationships'
}

/** 工单列表依赖。 */
export interface TicketListProps {
  readonly position?: React.MutableRefObject<ListPosition | null>
  /** 行内「关联工单」按钮：从列表直接打开关联图。 */
  readonly onRelationships?: ((ticket: TicketSnapshot) => void) | undefined
  /** 渲染行：平铺是每票一行，父子模式带深度、折叠与父级提示。分组时是各组依次拼起来的平铺行。 */
  readonly rows: readonly TicketTreeRow[]
  /** Action groups with compact rows; when set, `rows` must hold the same tickets in group order. */
  readonly groups?: readonly TicketGroup[] | undefined
  /** 当前布局；平铺模式不显示任何父子装饰。 */
  readonly layout: TicketLayout
  /** 列表为空时的提示：区分仓库本来没有工单和被筛选条件过滤掉。 */
  readonly emptyText: string
  /** 最近一次复制成功的工单 `ref`。 */
  readonly copied: string | null
  /** 从概览跳过来要定位的工单 `ref`；只高亮，不改其他状态。 */
  readonly focused?: string | null | undefined
  /** 当前时间（毫秒），用于行内的相对创建时间。 */
  readonly now: number
  /** 行内可选信息的显示开关。 */
  readonly rowFields: RowFields
  /** 当前快照的后端：本地 Markdown 不提供建 worktree 入口。 */
  readonly backend: BackendKind
  readonly workspaceRoot: string | undefined
  readonly client: PanelClient
  readonly onOpenEnvCheck: (code: ErrorCode) => void
  readonly onPick: (ticket: TicketSnapshot) => void
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  /** 行内手动技能菜单的端口：按工单引用拼提示词、把选中的一段写进剪贴板。 */
  readonly manualSkills: ManualSkillsPort
  /** 折叠或展开一张父票的整棵子树。 */
  readonly onToggleCollapse: (ref: string) => void
  /** The host's work progress map; `undefined` when the result had none. */
  readonly workProgress?: WorkProgressMap | undefined
  /** The host's agent state map; `undefined` when the result had none. */
  readonly agentState?: AgentStateMap | undefined
  /** Called after a worktree was created from a row, so the panel can refresh once. */
  readonly onWorktreeCreated?: (() => void) | undefined
}

/** 分类之外最多显示几个标签；超出的折成 `+N`，窄面板不被撑破。 */
const MAX_EXTRA_LABELS = 3

/** 行内最多显示几个分配人登录名；超出的折成 `+N`，完整名单在悬停卡里。 */
const MAX_ROW_ASSIGNEES = 2

/** 悬停卡的展开延时：扫过列表时不闪，停留才展开。 */
const HOVER_OPEN_DELAY_MS = 350

/** 指针离开行或卡后的收尾宽限：允许指针从行移到卡上。 */
const HOVER_CLOSE_DELAY_MS = 120

/** 悬停卡当前锚定的行；`anchor` 是行内容区的视口矩形。 */
interface HoverState {
  readonly ref: string
  readonly anchor: HoverAnchor
}

/** 清掉一个定时器；重复调用安全。 */
function clearTimer(timer: { current: number | null }): void {
  if (timer.current === null) return
  window.clearTimeout(timer.current)
  timer.current = null
}

/**
 * 渲染过滤、排序后的工单。
 * @param props - 工单、复制状态与点击回调。
 * @returns 卡片列表或空状态。
 */
export function TicketList(props: TicketListProps): React.ReactElement {
  const [hovered, setHovered] = React.useState<HoverState | null>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const returnRow = React.useRef<HTMLSpanElement>(null)
  const returnButton = React.useRef<HTMLButtonElement>(null)
  const saved = props.position?.current
  React.useEffect(() => {
    if (!saved || !props.position) return
    props.position.current = null
    if (saved.workspace !== props.workspaceRoot || !listRef.current) return
    ;(saved.focus === 'relationships' ? returnButton : returnRow).current?.focus({
      preventScroll: true,
    })
    listRef.current.scrollTop = saved.scroll
  }, [saved, props.position, props.workspaceRoot])
  const pick = React.useCallback(
    (ticket: TicketSnapshot) => {
      if (props.position) {
        props.position.current = {
          workspace: props.workspaceRoot,
          ref: ticket.ref,
          scroll: listRef.current?.scrollTop ?? 0,
        }
      }
      props.onPick(ticket)
    },
    [props.position, props.workspaceRoot, props.onPick],
  )
  const openRelationships = React.useCallback(
    (ticket: TicketSnapshot) => {
      if (props.position) {
        props.position.current = {
          workspace: props.workspaceRoot,
          ref: ticket.ref,
          scroll: listRef.current?.scrollTop ?? 0,
          focus: 'relationships',
        }
      }
      props.onRelationships?.(ticket)
    },
    [props.position, props.workspaceRoot, props.onRelationships],
  )
  const openTimer = React.useRef<number | null>(null)
  const closeTimer = React.useRef<number | null>(null)
  const hoveredRef = React.useRef<string | null>(null)

  const closeHover = React.useCallback((): void => {
    clearTimer(openTimer)
    clearTimer(closeTimer)
    hoveredRef.current = null
    setHovered(null)
  }, [])

  const scheduleClose = React.useCallback((): void => {
    clearTimer(closeTimer)
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null
      hoveredRef.current = null
      setHovered(null)
    }, HOVER_CLOSE_DELAY_MS)
  }, [])

  const openHover = React.useCallback((ref: string, anchor: HoverAnchor): void => {
    clearTimer(openTimer)
    clearTimer(closeTimer)
    // 换行时旧卡立刻让位；新卡仍要等满停留时间，扫过列表不会连环弹。
    if (hoveredRef.current !== null && hoveredRef.current !== ref) {
      hoveredRef.current = null
      setHovered(null)
    }
    openTimer.current = window.setTimeout(() => {
      openTimer.current = null
      hoveredRef.current = ref
      setHovered({ ref, anchor })
    }, HOVER_OPEN_DELAY_MS)
  }, [])

  const leaveHover = React.useCallback(
    (ref: string): void => {
      clearTimer(openTimer)
      if (hoveredRef.current === ref) scheduleClose()
    },
    [scheduleClose],
  )

  const enterCard = React.useCallback((): void => {
    clearTimer(closeTimer)
  }, [])

  const leaveCard = React.useCallback((): void => {
    scheduleClose()
  }, [scheduleClose])

  // 卸载时清掉两个定时器；卡片关闭后监听器随 effect 一起移除。
  React.useEffect(
    () => () => {
      clearTimer(openTimer)
      clearTimer(closeTimer)
    },
    [],
  )

  const hoverActive = hovered !== null
  React.useEffect(() => {
    if (!hoverActive) return undefined
    const list = listRef.current
    const onScroll = (): void => {
      closeHover()
    }
    const onResize = (): void => {
      closeHover()
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') closeHover()
    }
    const onPointerDown = (): void => {
      closeHover()
    }
    const onBlur = (): void => {
      closeHover()
    }
    list?.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('blur', onBlur)
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      list?.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [hoverActive, closeHover])

  // 快照刷新或筛选把这张票移出列表时，别留下指向不存在行的卡片。
  React.useEffect(() => {
    if (hovered === null) return
    if (props.rows.some((row) => row.ticket.ref === hovered.ref)) return
    closeHover()
  }, [props.rows, hovered, closeHover])

  if (props.rows.length === 0) {
    return (
      <div data-testid="empty" style={EMPTY_STYLE}>
        {props.emptyText}
      </div>
    )
  }

  // Props both row kinds share: copy state, focus highlight, return refs and callbacks.
  const rowProps = (ticket: TicketSnapshot) => {
    const progress = props.workProgress?.[ticket.ref]
    return {
      copied: ticket.ref === props.copied && ticket.skillAction !== 'none',
      focused: ticket.ref === props.focused,
      onOpenEnvCheck: props.onOpenEnvCheck,
      onPick: pick,
      titleRef: ticket.ref === saved?.ref && saved.focus !== 'relationships' ? returnRow : null,
      relationshipsRef:
        ticket.ref === saved?.ref && saved.focus === 'relationships' ? returnButton : null,
      onRelationships: props.onRelationships ? openRelationships : undefined,
      onSkillAction: props.onSkillAction,
      progress,
      agentState:
        progress === 'in-progress' && ticket.status !== 'closed'
          ? props.agentState?.[ticket.ref]
          : undefined,
    }
  }

  // 只有列表里真有可折叠的父票时才考虑留折叠槽位；全是叶子就不留，
  // 否则父子模式下每张卡片左侧都会白空一块。
  const hasCollapsible =
    props.layout === 'hierarchy' && props.rows.some((row) => row.hasChildren)
  const activeRow =
    hovered === null
      ? undefined
      : props.rows.find((row) => row.ticket.ref === hovered.ref)

  return (
    <>
      <div
        ref={listRef}
        role={props.groups === undefined ? 'list' : undefined}
        data-testid="ticket-list"
        style={LIST_STYLE}
      >
        {props.groups === undefined
          ? props.rows.map((row) => (
              <TicketRow
                key={row.ticket.ref}
                row={row}
                layout={props.layout}
                // 顶层叶子不留槽位：左侧空白会被误认成子级缩进。
                // 子级叶子仍留，和同层父票的标题左缘对齐。
                reserveCollapseSlot={hasCollapsible && (row.hasChildren || row.depth > 0)}
                {...rowProps(row.ticket)}
                manualSkills={props.manualSkills}
                now={props.now}
                rowFields={props.rowFields}
                backend={props.backend}
                workspaceRoot={props.workspaceRoot}
                client={props.client}
                onWorktreeCreated={props.onWorktreeCreated}
                onToggleCollapse={props.onToggleCollapse}
                onHoverStart={openHover}
                onHoverEnd={leaveHover}
              />
            ))
          : props.groups.map((group) => (
              <ActionGroupSection key={group.group} group={group}>
                {group.tickets.map((ticket) => (
                  <CompactRow
                    key={ticket.ref}
                    ticket={ticket}
                    now={props.now}
                    {...rowProps(ticket)}
                    onHoverStart={openHover}
                    onHoverEnd={leaveHover}
                  />
                ))}
              </ActionGroupSection>
            ))}
      </div>
      {hovered === null || activeRow === undefined ? null : (
        <TicketHoverCard
          key={activeRow.ticket.ref}
          ticket={activeRow.ticket}
          rows={props.rows}
          anchor={hovered.anchor}
          now={props.now}
          onPointerEnter={enterCard}
          onPointerLeave={leaveCard}
        />
      )}
    </>
  )
}

/** 每层缩进的像素数；固定且较小，窄侧栏优先。 */
const INDENT_STEP = 12

const TicketRow = React.memo(function TicketRow(props: {
  readonly titleRef: React.Ref<HTMLSpanElement>
  readonly relationshipsRef: React.Ref<HTMLButtonElement>
  readonly onRelationships: ((ticket: TicketSnapshot) => void) | undefined
  readonly row: TicketTreeRow
  readonly layout: TicketLayout
  /** 是否在左侧留折叠槽位；列表里没有父票时为 false。 */
  readonly reserveCollapseSlot: boolean
  readonly copied: boolean
  readonly focused: boolean
  readonly now: number
  /** 行内可选信息的显示开关。 */
  readonly rowFields: RowFields
  /** 当前快照的后端：本地 Markdown 不提供建 worktree 入口。 */
  readonly backend: BackendKind
  readonly workspaceRoot: string | undefined
  readonly client: PanelClient
  readonly onOpenEnvCheck: (code: ErrorCode) => void
  readonly onPick: (ticket: TicketSnapshot) => void
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  readonly manualSkills: ManualSkillsPort
  readonly onToggleCollapse: (ref: string) => void
  /** This row's work progress only, so memo still skips rows whose verdict did not change. */
  readonly progress: WorkProgress | undefined
  /** This row's agent state only, when the ticket is In progress. */
  readonly agentState: AgentState | undefined
  readonly onWorktreeCreated: (() => void) | undefined
  readonly onHoverStart: (ref: string, anchor: HoverAnchor) => void
  readonly onHoverEnd: (ref: string) => void
}): React.ReactElement {
  const { ticket } = props.row
  const t = useMessages()
  const display = refDisplay(ticket)
  const link = useCopyLink(ticket.url ?? null)
  const worktree = useWorktreeCreate(
    props.client,
    props.workspaceRoot,
    ticket,
    props.onWorktreeCreated,
  )
  const availability = worktreeAvailability(ticket, props.backend, props.workspaceRoot, t)
  const hierarchy = props.layout === 'hierarchy'
  const indent = hierarchy ? props.row.depth * INDENT_STEP : 0

  return (
    <div
      role="listitem"
      data-testid="ticket-row-item"
      data-depth={props.row.depth}
      data-parent-outside={hierarchy && props.row.parentOutsideView ? 'true' : undefined}
      style={indent === 0 ? undefined : { paddingLeft: indent }}
    >
      <div
        data-hover="card"
        // 卡片的表面在这一层：空白页边距也算行的一部分。按钮是键盘可达的打开入口，
        // 它的点击会和这里一样冒泡上来，所以只在行容器上挂一次。
        onClick={() => {
          props.onPick(ticket)
        }}
        style={{ ...CARD_ROW_STYLE, ...(props.focused ? CARD_FOCUSED_STYLE : undefined) }}
      >
        {props.reserveCollapseSlot ? (
          <div style={CARD_MAIN_STYLE}>
            <CollapseControl
              row={props.row}
              onToggle={() => {
                props.onToggleCollapse(ticket.ref)
              }}
            />
            <RowContent
              titleRef={props.titleRef}
              ticket={ticket}
              display={display}
              focused={props.focused}
              now={props.now}
              rowFields={props.rowFields}
              row={props.row}
              hierarchy={hierarchy}
              progress={props.progress}
              agentState={props.agentState}
              onHoverStart={props.onHoverStart}
              onHoverEnd={props.onHoverEnd}
              copy={link.copy}
              onCopy={link.onCopy}
              onOpen={() => {
                props.onPick(ticket)
              }}
            />
          </div>
        ) : (
          <RowContent
            titleRef={props.titleRef}
            ticket={ticket}
            display={display}
            focused={props.focused}
            now={props.now}
            rowFields={props.rowFields}
            row={props.row}
            hierarchy={hierarchy}
            progress={props.progress}
            agentState={props.agentState}
            onHoverStart={props.onHoverStart}
            onHoverEnd={props.onHoverEnd}
            copy={link.copy}
            onCopy={link.onCopy}
            onOpen={() => {
              props.onPick(ticket)
            }}
          />
        )}
        <div style={ACTION_COLUMN_STYLE}>
          {offersCommand(props.progress) || ticket.skillAction === 'none' ? (
            <SkillActionBadge
              ticket={ticket}
              copied={props.copied}
              onSkillAction={props.onSkillAction}
              style={CARD_ACTION_BADGE_STYLE}
            />
          ) : null}
          {ticket.state === 'open' ? (
            <ManualSkillsMenu refText={ticket.ref} port={props.manualSkills} />
          ) : null}
          <WorktreeCreateButton
            availability={availability}
            busy={worktree.busy}
            onClick={worktree.create}
            compact
          />
          {props.onRelationships ? (
            <RelationshipsButton
              ticket={ticket}
              buttonRef={props.relationshipsRef}
              onOpen={props.onRelationships}
            />
          ) : null}
        </div>
      </div>
      <WorktreeOutcome
        error={worktree.error}
        result={worktree.result}
        onOpenEnvCheck={props.onOpenEnvCheck}
        compact
      />
      <CopyFailure
        copy={link.copy}
        url={ticket.url ?? null}
        errorTestId="ticket-copy-error"
        inputTestId="ticket-link"
      />
    </div>
  )
})

/** 行内容：编号与标题共处一行内流，下面是元信息；点击冒泡到卡片打开详情。 */
function RowContent(props: {
  readonly titleRef: React.Ref<HTMLSpanElement>
  readonly ticket: TicketSnapshot
  readonly display: { readonly text: string; readonly full?: string }
  readonly focused: boolean
  readonly now: number
  /** 行内可选信息的显示开关。 */
  readonly rowFields: RowFields
  readonly row: TicketTreeRow
  readonly hierarchy: boolean
  readonly progress: WorkProgress | undefined
  readonly agentState: AgentState | undefined
  readonly copy: CopyState
  readonly onCopy: () => void
  readonly onOpen: () => void
  readonly onHoverStart: (ref: string, anchor: HoverAnchor) => void
  readonly onHoverEnd: (ref: string) => void
}): React.ReactElement {
  return (
    <div
      data-testid="ticket-row-content"
      style={CARD_STYLE}
      {...hoverProps(props.ticket.ref, props.onHoverStart, props.onHoverEnd)}
    >
      <span style={CARD_TITLE_STYLE}>
        <TicketRef
          ticket={props.ticket}
          display={props.display}
          copy={props.copy}
          onCopy={props.onCopy}
        />
        <TitleButton
          ticket={props.ticket}
          titleRef={props.titleRef}
          focused={props.focused}
          onOpen={props.onOpen}
        />
      </span>
      <MetaRow
        ticket={props.ticket}
        now={props.now}
        rowFields={props.rowFields}
        row={props.row}
        hierarchy={props.hierarchy}
        progress={props.progress}
        agentState={props.agentState}
      />
    </div>
  )
}

/** 折叠控件：原生按钮，可 Tab 到达并用 Enter / Space 操作。 */
function CollapseControl(props: {
  readonly row: TicketTreeRow
  readonly onToggle: () => void
}): React.ReactElement {
  const t = useMessages()
  if (!props.row.hasChildren) return (
      <span data-testid="ticket-collapse-spacer" aria-hidden="true" style={COLLAPSE_SPACER_STYLE} />
    )

  const label = props.row.expanded ? t('tickets.collapse') : t('tickets.expand')
  return (
    <button
      type="button"
      data-testid="ticket-collapse"
      data-ref={props.row.ticket.ref}
      data-expanded={props.row.expanded ? 'true' : 'false'}
      aria-expanded={props.row.expanded}
      aria-label={label}
      title={label}
      style={COLLAPSE_BUTTON_STYLE}
      onClick={(event) => {
        // 折叠不打开详情：点击只停在这里。
        event.stopPropagation()
        props.onToggle()
      }}
    >
      {props.row.expanded ? '▾' : '▸'}
    </button>
  )
}

/** 右列：技能动作在上，建 worktree 在下；窄面板里不挤压标题。 */
const ACTION_COLUMN_STYLE: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-end',
  gap: 4,
  flex: 'none',
}

function MetaRow(props: {
  readonly ticket: TicketSnapshot
  readonly now: number
  readonly rowFields: RowFields
  readonly row: TicketTreeRow
  readonly hierarchy: boolean
  readonly progress: WorkProgress | undefined
  readonly agentState: AgentState | undefined
}): React.ReactElement {
  const t = useMessages()
  const { ticket } = props
  const badge = rowBadgeOf(ticket, props.progress)
  const extra = ticket.labels.filter((label) => label !== ticket.category)
  const { shown, hidden } = pickRowLabels(extra, MAX_EXTRA_LABELS)
  const parent = ticket.parent
  const parentDisplay = parent === undefined ? undefined : clipRef(parent)
  const assigneesShown = props.rowFields.showAssignees && ticket.assignees.length > 0
  const authorShown = props.rowFields.showAuthor && ticket.author !== null
  // 只有两组同时出现时才需要角色词；单组没有歧义，保持轻量。
  const labeledRoles = assigneesShown && authorShown

  return (
    <span style={CARD_META_STYLE}>
      <span data-testid="row-badge" data-badge={badge} style={ROW_BADGES[badge]}>
        <span style={STATUS_DOT_STYLE} />
        {t(ROW_BADGE_LABEL_KEYS[badge])}
      </span>
      <AgentStateBadge
        agentState={badge === 'in-progress' ? props.agentState : undefined}
        now={props.now}
      />
      {ticket.category === null ? null : (
        <span style={CATEGORY_BADGES[ticket.category]}>{ticket.category}</span>
      )}
      <LinkedPullRequests pullRequests={ticket.linkedPullRequests} />
      {props.hierarchy && props.row.hasChildren ? (
        <span data-testid="ticket-children" style={LABEL_BADGE_STYLE}>
          {t('tickets.childCount', { count: props.row.descendantCount })}
        </span>
      ) : null}
      {props.hierarchy && props.row.parentOutsideView && parentDisplay !== undefined ? (
        <span
          data-testid="ticket-parent"
          style={PARENT_BADGE_STYLE}
          title={`${parentDisplay.full ?? parentDisplay.text} · ${t('tickets.parentOutsideHint')}`}
        >
          {t('tickets.parentOutside', { parent: parentDisplay.text })}
        </span>
      ) : null}
      {shown.map((label) => (
        <span key={label} data-testid="ticket-label" style={LABEL_BADGE_STYLE}>
          {label}
        </span>
      ))}
      {hidden > 0 ? (
        <span data-testid="ticket-label-more" style={LABEL_BADGE_STYLE}>
          +{String(hidden)}
        </span>
      ) : null}
      {assigneesShown ? (
        <AssigneeMeta assignees={ticket.assignees} showRole={labeledRoles} />
      ) : null}
      {authorShown && ticket.author !== null ? (
        <AuthorMeta author={ticket.author} showRole={labeledRoles} />
      ) : null}
      <TimeMeta
        createdAt={ticket.createdAt}
        updatedAt={ticket.updatedAt}
        now={props.now}
        fields={props.rowFields}
        authorShown={authorShown}
      />
    </span>
  )
}

/** 分配人区：头像 + 名字，最多两个，其余折成 `+N`；与创建人同时出现时加角色词。 */
function AssigneeMeta(props: {
  readonly assignees: readonly TicketAuthor[]
  readonly showRole: boolean
}): React.ReactElement {
  const t = useMessages()
  const separator = t('tickets.row.assigneesSeparator')
  const all = props.assignees.map((user) => authorName(user)).join(separator)
  const shown = props.assignees.slice(0, MAX_ROW_ASSIGNEES)
  const hidden = props.assignees.length - shown.length

  return (
    <span
      role="group"
      data-testid="ticket-assignees"
      aria-label={t('tickets.row.assigneesLabel', { names: all })}
      style={ASSIGNEE_GROUP_STYLE}
    >
      {props.showRole ? (
        <span data-testid="ticket-assignee-role" aria-hidden="true" style={PERSON_ROLE_STYLE}>
          {t('tickets.row.assignees')}
        </span>
      ) : null}
      {shown.map((user) => (
        <span key={user.login} style={PERSON_STYLE}>
          <UserAvatar user={user} role="assignee" size={16} testId="ticket-assignee-avatar" />
          <span data-testid="ticket-assignee" style={PERSON_NAME_STYLE}>
            {authorName(user)}
          </span>
        </span>
      ))}
      {hidden > 0 ? (
        <span data-testid="ticket-assignee-more" style={ASSIGNEE_MORE_STYLE}>
          +{String(hidden)}
        </span>
      ) : null}
    </span>
  )
}

/** 创建人区：头像 + 名字；与分配人同时出现时加角色词。 */
function AuthorMeta(props: {
  readonly author: TicketAuthor
  readonly showRole: boolean
}): React.ReactElement {
  const t = useMessages()
  const { author } = props
  const name = authorName(author)

  return (
    <span data-testid="ticket-author-group" style={AUTHOR_GROUP_STYLE}>
      {props.showRole ? (
        <span data-testid="ticket-author-role" aria-hidden="true" style={PERSON_ROLE_STYLE}>
          {t('tickets.row.author')}
        </span>
      ) : null}
      <span style={PERSON_STYLE}>
        <UserAvatar user={author} role="creator" size={16} testId="ticket-avatar" />
        <span data-testid="ticket-author" style={PERSON_NAME_STYLE}>
          {name}
        </span>
      </span>
    </span>
  )
}

/**
 * 行内时间区：创建与更新两段各自受开关控制，都关掉或都解析失败时不渲染。
 * 创建人就在同一行且只显示创建时间时，保持加入开关前的裸相对时间；
 * 与更新时间同排、创建人被藏起来或这一行没有创建人时，加「创建」前缀点明含义。
 * 任一时间无法解析时省略对应段。
 */
function TimeMeta(props: {
  readonly createdAt: string
  readonly updatedAt: string
  readonly now: number
  readonly fields: RowFields
  /** 这一行当前是否真的渲染了创建人。 */
  readonly authorShown: boolean
}): React.ReactElement | null {
  const t = useMessages()
  const createdAge = props.fields.showCreatedAt
    ? formatRelativeTime(props.createdAt, props.now, t)
    : ''
  const updatedAge = props.fields.showUpdatedAt
    ? formatRelativeTime(props.updatedAt, props.now, t)
    : ''
  const segments: string[] = []

  if (createdAge.length > 0) {
    const bare = !props.fields.showUpdatedAt && props.authorShown
    segments.push(bare ? createdAge : t('tickets.row.created', { age: createdAge }))
  }
  if (updatedAge.length > 0) segments.push(t('tickets.row.updated', { age: updatedAge }))
  if (segments.length === 0) return null

  return (
    <span data-testid="ticket-age" style={ROW_AGE_STYLE}>
      {segments.join(t('tickets.row.timeSeparator'))}
    </span>
  )
}

/**
 * 从分类之外的标签里挑出行内要显示的几个：状态标签先占位，其余按后端顺序补到上限。
 * 显示的标签仍按后端返回的顺序排列；上限与 `+N` 的收敛规则不变，只是被折掉的不会是状态标签。
 * @param labels - 分类之外的标签，保持后端返回的顺序。
 * @param limit - 行内最多显示几个标签。
 * @returns 要显示的标签（仍按后端顺序）与折叠掉的个数。
 */
function pickRowLabels(
  labels: readonly string[],
  limit: number,
): { readonly shown: readonly string[]; readonly hidden: number } {
  const isTriageLabel = (label: string): boolean => TRIAGE_LABELS.includes(label)
  const chosen = new Set<number>()
  // 两轮：先给状态标签占位，再用其余标签补齐剩下的位置。
  const fill = (accept: (label: string) => boolean): void => {
    for (const [index, label] of labels.entries()) {
      if (chosen.size >= limit) return
      if (accept(label)) chosen.add(index)
    }
  }
  fill(isTriageLabel)
  fill((label) => !isTriageLabel(label))

  const shown = labels.filter((_, index) => chosen.has(index))
  return { shown, hidden: labels.length - shown.length }
}
