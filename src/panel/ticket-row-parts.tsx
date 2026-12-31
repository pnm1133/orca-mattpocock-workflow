/**
 * Pieces both row kinds share: the full row (`ticket-list.tsx`) and the compact row of the grouped
 * list (`ticket-compact-row.tsx`). Kept apart so neither file imports the other.
 */
import * as React from 'react'

import type { TicketSnapshot } from '../protocol/tracker.ts'
import type { HoverAnchor } from './hover-card-position.ts'
import { useMessages } from './i18n.ts'
import { RelationshipsIcon } from './icons.tsx'
import {
  CARD_TITLE_TEXT_STYLE,
  COLORS,
  NUMBER_BADGE_STYLE,
  REF_COPY_BUTTON_STYLE,
  SKILL_BADGE_BUTTON_STYLE,
} from './task-panel-styles.ts'
import type { CopyState } from './ticket-detail-fields.tsx'
import { VISUALLY_HIDDEN_STYLE } from './ticket-detail-styles.ts'

/** 本地 Markdown 路径在卡片里的显示上限；再长就从中间截断。 */
const REF_DISPLAY_LIMIT = 40

/**
 * Pointer handlers that open the hover card for a row. The card aligns to the whole row surface,
 * and touch taps do not count as hovering.
 */
export function hoverProps(
  ref: string,
  onStart: (ref: string, anchor: HoverAnchor) => void,
  onEnd: (ref: string) => void,
): Pick<React.HTMLAttributes<HTMLElement>, 'onPointerEnter' | 'onPointerLeave'> {
  return {
    onPointerEnter: (event) => {
      // 触屏没有悬停语义：点按会先触发 pointerenter，不能把它当成停留。
      if (event.pointerType === 'touch') return
      // 触发区只有标题与元信息，定位却对齐整张行卡片，卡片左缘不会比行缩进。
      const surface = event.currentTarget.closest('[data-hover="card"]')
      const rect = (surface ?? event.currentTarget).getBoundingClientRect()
      onStart(ref, { top: rect.top, left: rect.left, width: rect.width, height: rect.height })
    },
    onPointerLeave: (event) => {
      if (event.pointerType === 'touch') return
      onEnd(ref)
    },
  }
}

/** The title: a `role="button"` span (a real button would push the floated number down). */
export function TitleButton(props: {
  readonly ticket: TicketSnapshot
  readonly titleRef: React.Ref<HTMLSpanElement>
  readonly focused: boolean
  readonly onOpen: () => void
}): React.ReactElement {
  return (
    <span
      role="button"
      tabIndex={0}
      ref={props.titleRef}
      data-testid="ticket-row"
      data-ref={props.ticket.ref}
      data-focused={props.focused ? 'true' : undefined}
      style={CARD_TITLE_TEXT_STYLE}
      onKeyDown={(event) => {
        // 标题不再是原生按钮：Enter / Space 自己接住，键盘仍然能打开详情。
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        props.onOpen()
      }}
    >
      {props.ticket.title}
    </span>
  )
}

/**
 * 编号：有远端链接时是复制按钮，点击只复制链接、不打开详情；没有链接时退回普通文字，
 * 点击继续冒泡到卡片打开详情。复制成功后按钮文字短暂变成「已复制」，隐藏的
 * `role="status"` 同时播报结果，两秒后由 `useCopyLink` 复原。
 */
export function TicketRef(props: {
  readonly ticket: TicketSnapshot
  readonly display: { readonly text: string; readonly full?: string }
  readonly copy: CopyState
  readonly onCopy: () => void
}): React.ReactElement {
  const t = useMessages()
  const url = props.ticket.url

  if (url === undefined) {
    return (
      <span
        data-testid="ticket-ref"
        style={NUMBER_BADGE_STYLE}
        {...(props.display.full === undefined ? {} : { title: props.display.full })}
      >
        {props.display.text}
      </span>
    )
  }

  const copied = props.copy.status === 'copied'
  return (
    <>
      <button
        type="button"
        data-testid="ticket-ref"
        data-ref={props.ticket.ref}
        // 复制成功时保持成功色，不在悬停时被链接色盖掉。
        data-hover={copied ? undefined : 'ref'}
        // 可见文字变成「已复制」时，可访问名称也必须包含它，避免 label-in-name 不一致。
        aria-label={
          copied
            ? t('tickets.refCopiedNotice', { ref: props.ticket.ref })
            : t('tickets.refCopyLabel', { ref: props.ticket.ref })
        }
        title={copied ? t('common.copied') : t('tickets.refCopyHint', { url })}
        style={copied ? { ...REF_COPY_BUTTON_STYLE, color: COLORS.success } : REF_COPY_BUTTON_STYLE}
        onClick={(event) => {
          // 复制编号不是打开详情：点击只停在这里。
          event.stopPropagation()
          props.onCopy()
        }}
      >
        {copied ? t('common.copied') : props.display.text}
      </button>
      {/*
        live region 必须从挂载起就存在；与内容一起插入的 `role="status"` 通常不会被读屏播报。
        复制结果只改文本，区域本身一直留在 DOM 里。
      */}
      <span role="status" data-testid="ticket-ref-copied" style={VISUALLY_HIDDEN_STYLE}>
        {copied ? t('tickets.refCopiedNotice', { ref: props.ticket.ref }) : ''}
      </span>
    </>
  )
}

/** 行内「关联工单」按钮：只放图标，名字与提示里带票号；点击不冒泡到行。 */
export function RelationshipsButton(props: {
  readonly ticket: TicketSnapshot
  readonly buttonRef: React.Ref<HTMLButtonElement>
  readonly onOpen: (ticket: TicketSnapshot) => void
}): React.ReactElement {
  const t = useMessages()
  const label = t('tickets.relationships', { ref: props.ticket.ref })
  return (
    <button
      type="button"
      ref={props.buttonRef}
      data-testid="ticket-relationships"
      data-ref={props.ticket.ref}
      data-hover="soft"
      aria-label={label}
      title={label}
      style={RELATIONSHIPS_BUTTON_STYLE}
      onClick={(event) => {
        // 行整体可点，且悬停卡片挂在内容区：这个动作既不打开详情也不触发它们。
        event.stopPropagation()
        props.onOpen(props.ticket)
      }}
    >
      <RelationshipsIcon />
    </button>
  )
}

const RELATIONSHIPS_BUTTON_STYLE: React.CSSProperties = {
  ...SKILL_BADGE_BUTTON_STYLE,
  color: COLORS.secondary,
  justifyContent: 'center',
  padding: 0,
  width: 22,
}

export function refDisplay(ticket: TicketSnapshot): { readonly text: string; readonly full?: string } {
  if (ticket.number !== null) return { text: `#${String(ticket.number)}` }
  return clipRef(ticket.ref)
}

/** 过长的引用从中间截断，完整值放在 `full` 里供悬停显示。 */
export function clipRef(ref: string): { readonly text: string; readonly full?: string } {
  if (ref.length <= REF_DISPLAY_LIMIT) return { text: ref }

  const head = Math.ceil((REF_DISPLAY_LIMIT - 1) / 2)
  const tail = REF_DISPLAY_LIMIT - 1 - head
  return {
    text: `${ref.slice(0, head)}…${ref.slice(ref.length - tail)}`,
    full: ref,
  }
}
