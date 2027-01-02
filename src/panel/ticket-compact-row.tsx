/**
 * The grouped list's pieces: one action group section and its compact rows (#42).
 */
import * as React from 'react'

import type { MessageId } from '../protocol/i18n.ts'
import type { AgentState, ErrorCode, TicketSnapshot, WorkProgress } from '../protocol/tracker.ts'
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
  hoverProps,
  refDisplay,
  RelationshipsButton,
  TicketRef,
  TitleButton,
} from './ticket-row-parts.tsx'
import {
  COMPACT_ACTIONS_STYLE,
  COMPACT_META_STYLE,
  COMPACT_ROW_STYLE,
  GROUP_COUNT_STYLE,
  GROUP_HEADER_STYLE,
  GROUP_ROWS_STYLE,
  GROUP_STYLE,
  NEXT_STEP_STYLE,
} from './ticket-row-styles.ts'
import { offersCommand } from './ticket-view.ts'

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
 * A compact row of the grouped list: number (copies the link), title (opens the detail), the
 * next-step line, the linked pull request button, the command button and Relationships. Nothing else.
 */
export const CompactRow = React.memo(function CompactRow(props: {
  readonly ticket: TicketSnapshot
  readonly titleRef: React.Ref<HTMLSpanElement>
  readonly relationshipsRef: React.Ref<HTMLButtonElement>
  readonly onRelationships: ((ticket: TicketSnapshot) => void) | undefined
  readonly copied: boolean
  readonly focused: boolean
  readonly onOpenEnvCheck: (code: ErrorCode) => void
  readonly onPick: (ticket: TicketSnapshot) => void
  readonly onSkillAction: (ticket: TicketSnapshot) => void
  readonly progress: WorkProgress | undefined
  readonly agentState?: AgentState | undefined
  readonly now: number
  readonly onHoverStart: (ref: string, anchor: HoverAnchor) => void
  readonly onHoverEnd: (ref: string) => void
}): React.ReactElement {
  const { ticket } = props
  const t = useMessages()
  const link = useCopyLink(ticket.url ?? null)
  const step = nextStepOf(ticket, props.progress)
  const shownAgentState =
    props.progress === 'in-progress' && ticket.status !== 'closed' ? props.agentState : undefined
  const open = (): void => {
    props.onPick(ticket)
  }

  return (
    <div role="listitem" data-testid="ticket-row-item" data-compact="true">
      <div
        data-hover="card"
        onClick={open}
        style={{
          ...CARD_ROW_STYLE,
          ...COMPACT_ROW_STYLE,
          ...(props.focused ? CARD_FOCUSED_STYLE : undefined),
        }}
      >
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
            {step === null ? null : (
              <span data-testid="next-step" style={NEXT_STEP_STYLE}>
                {nextStepText(step, t)}
              </span>
            )}
            <AgentStateBadge agentState={shownAgentState} now={props.now} />
            <LinkedPullRequests pullRequests={ticket.linkedPullRequests} />
          </span>
        </div>
        <div style={COMPACT_ACTIONS_STYLE}>
          {/* The reason badge is for full rows only: the next-step line already says why. */}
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
