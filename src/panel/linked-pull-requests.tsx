/**
 * The linked pull request button of a ticket, shared by the list row and the detail. One pull
 * request is a link; several are a count that discloses one link each, inline so a narrow sidebar
 * neither clips it nor scrolls sideways. Open and merged differ by wording and icon, not only color.
 */
import * as React from 'react'
import type { CSSProperties } from 'react'

import type { LinkedPullRequest } from '../protocol/tracker.ts'
import { ExternalLink } from './external-link.tsx'
import { useMessages } from './i18n.ts'
import { ChevronDownIcon, MergedIcon, PullRequestIcon } from './icons.tsx'
import { COLORS } from './task-panel-styles.ts'

const WRAP_STYLE: CSSProperties = {
  display: 'inline-flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  alignSelf: 'flex-start',
  gap: 4,
  maxWidth: '100%',
}

const LIST_STYLE: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 4,
  margin: 0,
  padding: 0,
  listStyle: 'none',
}

/** A solid fill keeps the text contrast independent of the host background behind it. */
const BUTTON_STYLE: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  boxSizing: 'border-box',
  minHeight: 24,
  padding: '0 8px',
  border: 'none',
  borderRadius: 6,
  color: COLORS.pullRequestForeground,
  cursor: 'pointer',
  fontFamily: 'inherit',
  fontSize: 12,
  fontWeight: 600,
  textDecoration: 'none',
  whiteSpace: 'nowrap',
}

const OPEN_STYLE: CSSProperties = { ...BUTTON_STYLE, background: COLORS.pullRequestOpen }
const MERGED_STYLE: CSSProperties = { ...BUTTON_STYLE, background: COLORS.pullRequestMerged }

/**
 * @param props - The ticket's linked pull requests; renders nothing without one.
 * @returns A link, or a count that discloses the links.
 */
export function LinkedPullRequests(props: {
  readonly pullRequests: readonly LinkedPullRequest[] | undefined
}): React.ReactElement | null {
  const t = useMessages()
  const [expanded, setExpanded] = React.useState(false)
  const toggle = React.useRef<HTMLButtonElement>(null)
  const listId = React.useId()
  const pullRequests = props.pullRequests ?? []
  const first = pullRequests[0]
  if (first === undefined) return null

  const several = pullRequests.length > 1
  const open = pullRequests.filter((pullRequest) => pullRequest.state === 'open').length
  const merged = pullRequests.length - open
  const anyOpen = open > 0
  const summary =
    anyOpen && merged > 0
      ? t('pr.countMixedLabel', { open, merged })
      : t(anyOpen ? 'pr.countOpenLabel' : 'pr.countMergedLabel', { count: pullRequests.length })

  return (
    <span
      data-testid="linked-prs"
      style={WRAP_STYLE}
      // A row opens its ticket on click; nothing in here is that click.
      onClick={(event) => {
        event.stopPropagation()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !expanded) return
        // Escape closes the choices first; it must not also leave the detail.
        event.preventDefault()
        event.stopPropagation()
        setExpanded(false)
        toggle.current?.focus()
      }}
    >
      {several ? (
        <>
          <button
            ref={toggle}
            type="button"
            data-testid="linked-pr-toggle"
            data-state={anyOpen ? 'open' : 'merged'}
            data-hover="primary"
            aria-expanded={expanded}
            aria-controls={expanded ? listId : undefined}
            aria-label={t('pr.choose', { label: summary })}
            title={t('pr.choose', { label: summary })}
            style={anyOpen ? OPEN_STYLE : MERGED_STYLE}
            onClick={() => {
              setExpanded((value) => !value)
            }}
          >
            {anyOpen ? <PullRequestIcon /> : <MergedIcon />}
            {summary}
            <ChevronDownIcon />
          </button>
          {expanded ? (
            <ul id={listId} data-testid="linked-pr-list" style={LIST_STYLE}>
              {pullRequests.map((pullRequest) => (
                <li key={pullRequest.url}>
                  <PullRequestLink pullRequest={pullRequest} />
                </li>
              ))}
            </ul>
          ) : null}
        </>
      ) : (
        <PullRequestLink pullRequest={first} />
      )}
    </span>
  )
}

function PullRequestLink(props: {
  readonly pullRequest: LinkedPullRequest
}): React.ReactElement {
  const t = useMessages()
  const { number, state, url } = props.pullRequest
  const merged = state === 'merged'
  const label = t(merged ? 'pr.mergedLabel' : 'pr.openLabel', { number })

  return (
    <ExternalLink
      data-testid="linked-pr"
      data-state={state}
      data-hover="primary"
      href={url}
      aria-label={t('pr.openOnGitHub', { label })}
      title={t('pr.openOnGitHub', { label })}
      style={merged ? MERGED_STYLE : OPEN_STYLE}
    >
      {merged ? <MergedIcon /> : <PullRequestIcon />}
      {label}
    </ExternalLink>
  )
}
