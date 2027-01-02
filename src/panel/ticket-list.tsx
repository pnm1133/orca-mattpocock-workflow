/**
 * 工单列表。每行都是紧凑行：编号、标题、下一步说明（无分组时已关闭票显示「已关闭」）、
 * Agent 状态、关联 PR 按钮、命令按钮与关联工单按钮。点击整行或标题打开这张票的详情，
 * 不复制提示词；编号在有远端链接时是独立的复制入口，点击只写剪贴板；提示词复制仍只走技能按钮。
 */
import * as React from 'react'

import type {
  AgentStateMap,
  TicketSnapshot,
  WorkProgressMap,
} from '../protocol/tracker.ts'
import type { TicketGroup } from './action-group.ts'
import type { HoverAnchor } from './hover-card-position.ts'
import { EMPTY_STYLE, LIST_STYLE } from './task-panel-styles.ts'
import { ActionGroupSection, CompactRow } from './ticket-compact-row.tsx'
import { TicketHoverCard } from './ticket-hover-card.tsx'
import type { TicketLayout, TicketTreeRow } from './ticket-tree.ts'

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
  /** 当前时间（毫秒），用于悬停卡与 Agent 状态的相对时间。 */
  readonly now: number
  readonly workspaceRoot: string | undefined
  readonly onPick: (ticket: TicketSnapshot) => void
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  /** 折叠或展开一张父票的整棵子树。 */
  readonly onToggleCollapse: (ref: string) => void
  /** The host's work progress map; `undefined` when the result had none. */
  readonly workProgress?: WorkProgressMap | undefined
  /** The host's agent state map; `undefined` when the result had none. */
  readonly agentState?: AgentStateMap | undefined
}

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

function flatRow(ticket: TicketSnapshot): TicketTreeRow {
  return {
    ticket,
    depth: 0,
    hasChildren: false,
    expanded: false,
    parentOutsideView: false,
    descendantCount: 0,
  }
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

  const rowProps = (ticket: TicketSnapshot) => {
    const progress = props.workProgress?.[ticket.ref]
    return {
      copied: ticket.ref === props.copied && ticket.skillAction !== 'none',
      focused: ticket.ref === props.focused,
      onPick: pick,
      titleRef: ticket.ref === saved?.ref && saved.focus !== 'relationships' ? returnRow : null,
      relationshipsRef:
        ticket.ref === saved?.ref && saved.focus === 'relationships' ? returnButton : null,
      onRelationships: props.onRelationships ? openRelationships : undefined,
      onSkillAction: props.onSkillAction,
      onToggleCollapse: props.onToggleCollapse,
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
  const rowByRef =
    props.groups === undefined
      ? undefined
      : new Map(props.rows.map((row) => [row.ticket.ref, row] as const))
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
              <CompactRow
                key={row.ticket.ref}
                row={row}
                layout={props.layout}
                // 顶层叶子不留槽位：左侧空白会被误认成子级缩进。
                // 子级叶子仍留，和同层父票的标题左缘对齐。
                reserveCollapseSlot={hasCollapsible && (row.hasChildren || row.depth > 0)}
                grouped={false}
                now={props.now}
                {...rowProps(row.ticket)}
                onHoverStart={openHover}
                onHoverEnd={leaveHover}
              />
            ))
          : props.groups.map((group) => (
              <ActionGroupSection key={group.group} group={group}>
                {group.tickets.map((ticket) => (
                  <CompactRow
                    key={ticket.ref}
                    row={rowByRef?.get(ticket.ref) ?? flatRow(ticket)}
                    layout="flat"
                    reserveCollapseSlot={false}
                    grouped={true}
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
