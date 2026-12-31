/**
 * Work progress: which tickets are being worked on and which wait to be closed.
 * The rule lives only here (ADR 0006). The host attaches the result to snapshot results;
 * the panel never decides it again.
 */
import { FACTORY_LABELS } from '../protocol/labels.ts'
import type { TicketStatus } from './classify.ts'
import type { LinkedPullRequest } from './ticket.ts'

export type WorkProgress = 'in-progress' | 'ready-to-close'

/** Structural: the protocol `TicketSnapshot` satisfies it. */
export interface WorkProgressTicket {
  readonly ref: string
  readonly number: number | null
  readonly status: TicketStatus
  readonly labels: readonly string[]
  readonly linkedPullRequests?: readonly LinkedPullRequest[]
}

/** A merged pull request is never a draft; an open one without the flag counts as a draft. */
function isOpenDraft(pullRequest: LinkedPullRequest): boolean {
  return pullRequest.state === 'open' && pullRequest.draft !== false
}

/**
 * Decide the work progress of one ticket.
 * @param ticket - The ticket to look at.
 * @param _branches - Local branch names; not used yet.
 * @returns The progress, or undefined when the ticket shows none.
 */
export function workProgressOf(
  ticket: WorkProgressTicket,
  _branches: ReadonlySet<string>,
): WorkProgress | undefined {
  if (ticket.status === 'closed' || ticket.status === 'blocked') return undefined

  const pullRequests = ticket.linkedPullRequests ?? []
  if (pullRequests.some(isOpenDraft)) return 'in-progress'
  if (pullRequests.length > 0) return 'ready-to-close'
  if (ticket.labels.includes(FACTORY_LABELS.claimed)) return 'in-progress'
  return undefined
}

/**
 * Decide the work progress of every ticket.
 * @param tickets - The host's tickets.
 * @param branches - Local branch names.
 * @returns Ref to progress; refs with no progress are left out.
 */
export function workProgressMap(
  tickets: readonly WorkProgressTicket[],
  branches: ReadonlySet<string>,
): Record<string, WorkProgress> {
  const map: Record<string, WorkProgress> = {}
  for (const ticket of tickets) {
    const progress = workProgressOf(ticket, branches)
    if (progress !== undefined) map[ticket.ref] = progress
  }
  return map
}
