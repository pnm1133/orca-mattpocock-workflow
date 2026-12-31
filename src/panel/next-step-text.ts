/**
 * The next-step line of a grouped row. The host already decided the status, the work progress and
 * the skill action reason; this only turns those verdicts into one line, like `skill-action-text.ts`.
 */
import { FACTORY_LABELS } from '../protocol/labels.ts'
import type { MessageId } from '../protocol/i18n.ts'
import type { Translate } from './i18n.ts'
import type { LinkedPullRequest, TicketSnapshot, WorkProgress } from '../protocol/tracker.ts'

/** A message id with its placeholders; absent `params` means the text has none. */
export interface NextStep {
  readonly id: MessageId
  readonly params?: { readonly n: number }
}

/** The first linked pull request the backend lists that passes `pick`. */
function firstPullRequest(
  ticket: TicketSnapshot,
  pick: (pullRequest: LinkedPullRequest) => boolean,
): LinkedPullRequest | undefined {
  return ticket.linkedPullRequests?.find(pick)
}

/**
 * Picks the next-step line. First match wins; closed tickets have none.
 * @param ticket - The row's ticket.
 * @param progress - The host's work progress verdict, if any.
 * @returns The message to show, or null when the row has no line.
 */
export function nextStepOf(
  ticket: TicketSnapshot,
  progress: WorkProgress | undefined,
): NextStep | null {
  if (ticket.status === 'closed') return null
  if (ticket.status === 'blocked') return { id: 'nextStep.blocked', params: { n: ticket.openBlockers } }
  if (progress === 'ready-to-close') return readyToCloseStep(ticket)
  if (progress === 'in-progress') return inProgressStep(ticket)
  return reasonStep(ticket)
}

function readyToCloseStep(ticket: TicketSnapshot): NextStep | null {
  const open = firstPullRequest(ticket, (pr) => pr.state === 'open')
  if (open !== undefined) return { id: 'nextStep.reviewMerge', params: { n: open.number } }
  const merged = firstPullRequest(ticket, () => true)
  return merged === undefined ? null : { id: 'nextStep.mergedClose', params: { n: merged.number } }
}

function inProgressStep(ticket: TicketSnapshot): NextStep {
  // A missing draft flag on an open pull request counts as draft; this only picks the number.
  const draft = firstPullRequest(ticket, (pr) => pr.state === 'open' && pr.draft !== false)
  if (draft !== undefined) return { id: 'nextStep.draftPr', params: { n: draft.number } }
  if (ticket.labels.includes(FACTORY_LABELS.claimed)) return { id: 'nextStep.factoryRunning' }
  return { id: 'nextStep.worktree' }
}

function reasonStep(ticket: TicketSnapshot): NextStep | null {
  switch (ticket.skillActionReason) {
    case 'wontfix':
      return { id: 'nextStep.wontfix' }
    case 'ready-for-human':
      return { id: 'nextStep.byHand' }
    case 'needs-triage':
    case 'untriaged':
      return { id: 'nextStep.triage' }
    case 'needs-info':
      return { id: 'nextStep.needsInfo' }
    case 'factory-queued':
      return { id: 'nextStep.factoryQueued' }
    case 'ready-for-agent':
    case 'bug':
      return { id: 'nextStep.readyForAgent' }
    case 'factory-claimed':
      return { id: 'nextStep.factoryRunning' }
    case 'closed':
    case 'blocked':
      return null
  }
}

/**
 * Renders a next-step line. Each id declares its own parameters in `MessageParams`, and
 * `nextStepOf` only pairs an id with `{ n }` where the text has `{n}`, so the loose call is safe.
 * @param step - The line from `nextStepOf`.
 * @param t - The translator of the active language.
 * @returns The text to show.
 */
export function nextStepText(step: NextStep, t: Translate): string {
  const loose = t as unknown as (id: MessageId, params?: { readonly n: number }) => string
  return loose(step.id, step.params)
}
