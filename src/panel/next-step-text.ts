/**
 * The next-step line of a grouped row. The host already decided the status, the work progress and
 * the skill action reason; this only turns those verdicts into one line, like `skill-action-text.ts`.
 */
import { FACTORY_LABELS } from '../protocol/labels.ts'
import type { MessageId } from '../protocol/i18n.ts'
import type { Translate } from './i18n.ts'
import type { LinkedPullRequest, TicketSnapshot, WorkProgress } from '../protocol/tracker.ts'

/** Next-step texts with an `{n}` placeholder: a blocker count or a pull request number. */
type CountedStepId =
  | 'nextStep.blocked'
  | 'nextStep.reviewMerge'
  | 'nextStep.mergedClose'
  | 'nextStep.draftPr'

/** Next-step texts with no placeholder. */
type PlainStepId = Exclude<Extract<MessageId, `nextStep.${string}`>, CountedStepId>

/** A message id with its parameters. The compiler pairs a counted id with `{ n }` and a plain id with none. */
export type NextStep =
  | { readonly id: CountedStepId; readonly params: { readonly n: number } }
  | { readonly id: PlainStepId; readonly params?: undefined }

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
    case 'wayfinder':
      return { id: 'nextStep.wayfinder' }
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
 * Renders a next-step line.
 * @param step - The line from `nextStepOf`.
 * @param t - The translator of the active language.
 * @returns The text to show.
 */
export function nextStepText(step: NextStep, t: Translate): string {
  switch (step.id) {
    case 'nextStep.blocked':
    case 'nextStep.reviewMerge':
    case 'nextStep.mergedClose':
    case 'nextStep.draftPr':
      return t(step.id, step.params)
    default:
      return t(step.id)
  }
}
