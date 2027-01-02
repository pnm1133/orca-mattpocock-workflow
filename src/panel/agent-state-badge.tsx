/**
 * Agent state indicator for an In progress ticket row (#73).
 *
 * The host decides the state and last activity time; this component only formats and renders them.
 * Waiting for you stands out with a bordered tinted pill, bold label and alert icon; all three
 * states use distinct icons and labels so color is never the only difference.
 */
import * as React from 'react'

import type { MessageId } from '../protocol/i18n.ts'
import type { AgentState, AgentStateKind } from '../protocol/tracker.ts'
import { useMessages } from './i18n.ts'
import { formatRelativeTime } from './relative-time.ts'
import { COLORS } from './task-panel-styles.ts'

const AGENT_STATE_LABEL_KEYS: Readonly<Record<AgentStateKind, MessageId>> = {
  working: 'agentState.working',
  waiting: 'agentState.waiting',
  stopped: 'agentState.stopped',
}

const CONTAINER_BASE_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: 4,
  rowGap: 2,
  maxWidth: '100%',
  fontSize: 11,
  lineHeight: '17px',
}

const CONTAINER_STYLES: Readonly<Record<AgentStateKind, React.CSSProperties>> = {
  waiting: {
    ...CONTAINER_BASE_STYLE,
    columnGap: 5,
    color: COLORS.warn,
  },
  working: {
    ...CONTAINER_BASE_STYLE,
    color: COLORS.accent,
  },
  stopped: {
    ...CONTAINER_BASE_STYLE,
    color: COLORS.tertiary,
  },
}

const LABEL_BASE_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  whiteSpace: 'nowrap',
}

const LABEL_STYLES: Readonly<Record<AgentStateKind, React.CSSProperties>> = {
  waiting: {
    ...LABEL_BASE_STYLE,
    padding: '0 6px',
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: `color-mix(in srgb, ${COLORS.warn} 45%, transparent)`,
    borderRadius: 6,
    background: `color-mix(in srgb, ${COLORS.warn} 15%, transparent)`,
    fontWeight: 600,
    lineHeight: '17px',
  },
  working: {
    ...LABEL_BASE_STYLE,
    fontWeight: 500,
  },
  stopped: {
    ...LABEL_BASE_STYLE,
    fontWeight: 400,
  },
}

const TIME_STYLE: React.CSSProperties = {
  fontWeight: 400,
  whiteSpace: 'nowrap',
}

const ICON_STYLE: React.CSSProperties = {
  display: 'inline-block',
  flex: 'none',
}

function AgentStateIcon(props: { readonly state: AgentStateKind }): React.ReactElement {
  switch (props.state) {
    case 'waiting':
      // Exclamation inside circle: signals that the agent needs a person.
      return (
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          style={ICON_STYLE}
        >
          <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M6 3.2v3.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="6" cy="8.7" r="0.8" fill="currentColor" />
        </svg>
      )
    case 'working':
      // Solid play triangle: signals active work in progress.
      return (
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          style={ICON_STYLE}
        >
          <polygon points="3.5,2.2 10,6 3.5,9.8" fill="currentColor" />
        </svg>
      )
    case 'stopped':
      // Hollow square: signals no agent is working now.
      return (
        <svg
          width="11"
          height="11"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
          style={ICON_STYLE}
        >
          <rect
            x="2.75"
            y="2.75"
            width="6.5"
            height="6.5"
            rx="1.25"
            stroke="currentColor"
            strokeWidth="1.4"
          />
        </svg>
      )
  }
}

/**
 * Renders the agent state and optional relative last-activity time for one In progress ticket.
 * @param props - The host's agent state entry and the panel clock.
 * @returns The indicator, or null when there is no agent state.
 */
export function AgentStateBadge(props: {
  readonly agentState: AgentState | undefined
  readonly now: number
}): React.ReactElement | null {
  const t = useMessages()
  const entry = props.agentState
  if (entry === undefined) return null
  const labelKey = AGENT_STATE_LABEL_KEYS[entry.state]
  if (labelKey === undefined) return null

  const label = t(labelKey)
  const age =
    entry.lastActivityAt === null ? '' : formatRelativeTime(entry.lastActivityAt, props.now, t)

  return (
    <span
      data-testid="agent-state"
      data-agent-state={entry.state}
      style={CONTAINER_STYLES[entry.state]}
    >
      <span data-testid="agent-state-label" style={LABEL_STYLES[entry.state]}>
        <AgentStateIcon state={entry.state} />
        {label}
      </span>
      {age.length > 0 ? (
        <span data-testid="agent-state-time" style={TIME_STYLE}>
          {entry.state === 'waiting' ? null : (
            <span aria-hidden="true">{t('tickets.row.timeSeparator')}</span>
          )}
          {age}
        </span>
      ) : null}
    </span>
  )
}
