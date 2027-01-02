/**
 * The ticket list's pieces: the action group section and the compact row used across every layout
 * and sort (#42, #119).
 */
import * as React from 'react'

import type { MessageId } from '../protocol/i18n.ts'
import type { AgentState, TicketSnapshot, WorkProgress } from '../protocol/tracker.ts'
import type { ActionGroup, TicketGroup } from './action-group.ts'
import { AgentStateBadge } from './agent-state-badge.tsx'
import type { HoverAnchor } from './hover-card-position.ts'
import { useMessages } from './i18n.ts'
import { LinkedPullRequests } from './linked-pull-requests.tsx'
import { nextStepOf, nextStepText } from './next-step-text.ts'
import { SkillActionBadge } from './skill-action-badge.tsx'
import {
  CARD_ACTION_BADGE_STYLE,
  CARD_FOCUSED_STYLE,
  CARD_ROW_STYLE,
  CARD_STYLE,
  CARD_TITLE_STYLE,
} from './task-panel-styles.ts'
import { CopyFailure } from './ticket-detail-fields.tsx'
import { useCopyLink } from './ticket-detail-hooks.ts'
import {
  clipRef,
  hoverProps,
  refDisplay,
  RelationshipsButton,
  TicketRef,
  TitleButton,
} from './ticket-row-parts.tsx'
import {
  CARD_MAIN_STYLE,
  COLLAPSE_BUTTON_STYLE,
  COLLAPSE_SPACER_STYLE,
  COMPACT_ACTIONS_STYLE,
  COMPACT_META_STYLE,
  COMPACT_ROW_STYLE,
  GROUP_COUNT_STYLE,
  GROUP_HEADER_STYLE,
  GROUP_ROWS_STYLE,
  GROUP_STYLE,
  LABEL_BADGE_STYLE,
  NEXT_STEP_STYLE,
  PARENT_BADGE_STYLE,
} from './ticket-row-styles.ts'
import type { TicketLayout, TicketTreeRow } from './ticket-tree.ts'
import { offersCommand } from './ticket-view.ts'

/** Indentation per tree level in pixels; kept small for narrow sidebars. */
const INDENT_STEP = 12

/** The header text of each action group. */
const GROUP_LABEL_KEYS = {
  'needs-you': 'actionGroup.needsYou',
  'in-progress': 'actionGroup.inProgress',
  ready: 'actionGroup.ready',
  blocked: 'actionGroup.blocked',
  closed: 'actionGroup.closed',
} as const satisfies Record<ActionGroup, MessageId>

/** One action group: a header with the name and the count, then its compact rows. */
export function ActionGroupSection(props: {
  readonly group: TicketGroup
  readonly children: React.ReactNode
}): React.ReactElement {
  const t = useMessages()
  const name = t(GROUP_LABEL_KEYS[props.group.group])
  const count = props.group.tickets.length
  return (
    <section
      data-testid="action-group"
      data-group={props.group.group}
      aria-label={t('actionGroup.label', { group: name, count })}
      style={GROUP_STYLE}
    >
      <h3 data-testid="action-group-header" style={GROUP_HEADER_STYLE}>
        <span>{name}</span>
        <span data-testid="action-group-count" style={GROUP_COUNT_STYLE}>
          {count}
        </span>
      </h3>
      <div role="list" style={GROUP_ROWS_STYLE}>
        {props.children}
      </div>
    </section>
  )
}

/**
 * The compact row used in every list view: number (copies the link), title (opens the detail),
 * next-step line (or "Closed" when ungrouped), agent state badge, linked pull request button,
 * command button and Relationships. In tree layout it adds indentation, the collapse slot, child
 * count and parent-reference badge.
 */
export const CompactRow = React.memo(function CompactRow(props: {
  readonly row: TicketTreeRow
  readonly layout: TicketLayout
  /** Whether to reserve the left collapse slot; false when the tree has no parent rows. */
  readonly reserveCollapseSlot: boolean
  /** True under Action group headings, where closed rows omit the "Closed" line. */
  readonly grouped: boolean
  readonly titleRef: React.Ref<HTMLSpanElement>
  readonly relationshipsRef: React.Ref<HTMLButtonElement>
  readonly onRelationships: ((ticket: TicketSnapshot) => void) | undefined
  readonly copied: boolean
  readonly focused: boolean
  readonly onPick: (ticket: TicketSnapshot) => void
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  readonly onToggleCollapse: (ref: string) => void
  readonly progress: WorkProgress | undefined
  readonly agentState?: AgentState | undefined
  readonly now: number
  readonly onHoverStart: (ref: string, anchor: HoverAnchor) => void
  readonly onHoverEnd: (ref: string) => void
}): React.ReactElement {
  const { ticket } = props.row
  const t = useMessages()
  const link = useCopyLink(ticket.url ?? null)
  const step = nextStepOf(ticket, props.progress)
  const stepLine =
    step !== null
      ? nextStepText(step, t)
      : !props.grouped && ticket.status === 'closed'
        ? t('status.closed')
        : null
  const shownAgentState =
    props.progress === 'in-progress' && ticket.status !== 'closed' ? props.agentState : undefined
  const hierarchy = props.layout === 'hierarchy'
  const indent = hierarchy ? props.row.depth * INDENT_STEP : 0
  const parentDisplay = ticket.parent === undefined ? undefined : clipRef(ticket.parent)
  const open = (): void => {
    props.onPick(ticket)
  }

  const content = (
    <div
      data-testid="ticket-row-content"
      style={CARD_STYLE}
      {...hoverProps(ticket.ref, props.onHoverStart, props.onHoverEnd)}
    >
      <span style={CARD_TITLE_STYLE}>
        <TicketRef
          ticket={ticket}
          display={refDisplay(ticket)}
          copy={link.copy}
          onCopy={link.onCopy}
        />
        <TitleButton
          ticket={ticket}
          titleRef={props.titleRef}
          focused={props.focused}
          onOpen={open}
        />
      </span>
      <span style={COMPACT_META_STYLE}>
        {stepLine === null ? null : (
          <span data-testid="next-step" style={NEXT_STEP_STYLE}>
            {stepLine}
          </span>
        )}
        <AgentStateBadge agentState={shownAgentState} now={props.now} />
        <LinkedPullRequests pullRequests={ticket.linkedPullRequests} />
        {hierarchy && props.row.hasChildren ? (
          <span data-testid="ticket-children" style={LABEL_BADGE_STYLE}>
            {t('tickets.childCount', { count: props.row.descendantCount })}
          </span>
        ) : null}
        {hierarchy && props.row.parentOutsideView && parentDisplay !== undefined ? (
          <span
            data-testid="ticket-parent"
            style={PARENT_BADGE_STYLE}
            title={`${parentDisplay.full ?? parentDisplay.text} · ${t('tickets.parentOutsideHint')}`}
          >
            {t('tickets.parentOutside', { parent: parentDisplay.text })}
          </span>
        ) : null}
      </span>
    </div>
  )

  return (
    <div
      role="listitem"
      data-testid="ticket-row-item"
      data-depth={props.row.depth}
      data-parent-outside={hierarchy && props.row.parentOutsideView ? 'true' : undefined}
      data-compact="true"
      style={indent === 0 ? undefined : { paddingLeft: indent }}
    >
      <div
        data-hover="card"
        onClick={open}
        style={{
          ...CARD_ROW_STYLE,
          ...COMPACT_ROW_STYLE,
          ...(props.focused ? CARD_FOCUSED_STYLE : undefined),
        }}
      >
        {props.reserveCollapseSlot ? (
          <div style={CARD_MAIN_STYLE}>
            <CollapseControl
              row={props.row}
              onToggle={() => {
                props.onToggleCollapse(ticket.ref)
              }}
            />
            {content}
          </div>
        ) : (
          content
        )}
        <div style={COMPACT_ACTIONS_STYLE}>
          {offersCommand(props.progress) && ticket.skillAction !== 'none' ? (
            <SkillActionBadge
              ticket={ticket}
              copied={props.copied}
              onSkillAction={props.onSkillAction}
              style={CARD_ACTION_BADGE_STYLE}
            />
          ) : null}
          {props.onRelationships ? (
            <RelationshipsButton
              ticket={ticket}
              buttonRef={props.relationshipsRef}
              onOpen={props.onRelationships}
            />
          ) : null}
        </div>
      </div>
      <CopyFailure
        copy={link.copy}
        url={ticket.url ?? null}
        errorTestId="ticket-copy-error"
        inputTestId="ticket-link"
      />
    </div>
  )
})

/** Collapse control: native button reachable by Tab and operable with Enter / Space. */
function CollapseControl(props: {
  readonly row: TicketTreeRow
  readonly onToggle: () => void
}): React.ReactElement {
  const t = useMessages()
  if (!props.row.hasChildren) {
    return (
      <span data-testid="ticket-collapse-spacer" aria-hidden="true" style={COLLAPSE_SPACER_STYLE} />
    )
  }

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
        // Collapsing must not open the ticket detail: stop the click here.
        event.stopPropagation()
        props.onToggle()
      }}
    >
      {props.row.expanded ? '▾' : '▸'}
    </button>
  )
}
