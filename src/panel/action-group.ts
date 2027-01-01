/**
 * Action groups: the default ticket list is grouped by who has to act next (#42). Pure
 * presentation of verdicts the host already sent (status, work progress, skill action reason).
 */
import type { TicketSnapshot, WorkProgress, WorkProgressMap } from '../protocol/tracker.ts'
import { compareByNumber, type SortDirection } from './ticket-view.ts'

export type ActionGroup = 'needs-you' | 'in-progress' | 'ready' | 'blocked' | 'closed'

/** Screen order for the ascending direction. */
export const ACTION_GROUP_ORDER: readonly ActionGroup[] = [
  'needs-you',
  'in-progress',
  'ready',
  'blocked',
  'closed',
]

/** A non-empty group with its tickets in display order. The count is `tickets.length`. */
export interface TicketGroup {
  readonly group: ActionGroup
  readonly tickets: readonly TicketSnapshot[]
}

/**
 * Places one ticket. First match wins. `status` is tested first because the reason
 * `factory-claimed` outranks `blocked` in the host's reason.
 * @param ticket - The row's ticket.
 * @param progress - The host's work progress verdict, if any.
 * @returns The group the ticket sits in.
 */
export function actionGroupOf(
  ticket: TicketSnapshot,
  progress: WorkProgress | undefined,
): ActionGroup {
  if (ticket.status === 'closed') return 'closed'
  if (ticket.status === 'blocked') return 'blocked'
  if (progress === 'ready-to-close') return 'needs-you'
  if (progress === 'in-progress') return 'in-progress'
  switch (ticket.skillActionReason) {
    case 'wontfix':
    case 'ready-for-human':
    case 'needs-triage':
    case 'needs-info':
    case 'wayfinder':
    case 'untriaged':
      return 'needs-you'
    case 'factory-claimed':
      return 'in-progress'
    case 'ready-for-agent':
    case 'bug':
    case 'factory-queued':
      return 'ready'
    case 'closed':
      return 'closed'
    case 'blocked':
      return 'blocked'
  }
}

/**
 * Groups the visible tickets. Empty groups are left out; the direction reverses the group order
 * and the number order inside a group.
 * @param visible - Tickets already filtered by status, people and keyword.
 * @param map - The host's work progress map, if the result had one.
 * @param direction - The sort direction.
 * @returns Non-empty groups in screen order.
 */
export function groupTickets(
  visible: readonly TicketSnapshot[],
  map: WorkProgressMap | undefined,
  direction: SortDirection,
): readonly TicketGroup[] {
  const factor = direction === 'asc' ? 1 : -1
  const buckets = new Map<ActionGroup, TicketSnapshot[]>()
  for (const ticket of visible) {
    const group = actionGroupOf(ticket, map?.[ticket.ref])
    const bucket = buckets.get(group)
    if (bucket === undefined) buckets.set(group, [ticket])
    else bucket.push(ticket)
  }
  const order = direction === 'asc' ? ACTION_GROUP_ORDER : [...ACTION_GROUP_ORDER].reverse()
  return order.flatMap((group) => {
    const tickets = buckets.get(group)
    if (tickets === undefined) return []
    return [{ group, tickets: tickets.sort((a, b) => compareByNumber(a, b, factor)) }]
  })
}
