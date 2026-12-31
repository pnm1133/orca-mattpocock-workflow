# ADR 0007: the default ticket list is grouped by who has to act next

- Status: accepted for #42 (the Owner chose the compact variant from the prototype)

## Context

ADR 0006 added work progress as one more value of the row badge. A prototype on branch
`prototype/work-progress` showed that the Owner still had to read every badge to find the tickets
that wait on them. The variant with groups by next actor and compact rows was much easier to read.

## Decision

- **Action groups** (GLOSSARY), in this order. The first rule that matches places the ticket:

  | Order | Ticket | Group |
  |---|---|---|
  | 1 | closed | Closed |
  | 2 | has an open blocker | Blocked |
  | 3 | Ready to close | Needs you |
  | 4 | In progress | In progress |
  | 5 | `ready-for-human`, `needs-info`, `needs-triage`, no state label, or `wontfix` | Needs you |
  | 6 | `ready-for-agent`, also when queued for the Factory | Ready |

  On screen the order is Needs you, In progress, Ready, Blocked, Closed. An empty group is hidden.
- The grouped view is the list when the sort is by status and the layout is flat, which is the
  default. Every other sort and the tree layout keep today's full rows, with work progress in the
  status badge (ADR 0006). The row-display toggles apply to those full rows only.
- The sort direction reverses the group order and the number order inside a group, as it does for
  status today. The default is ascending, so Needs you is first.
- A grouped row has the ticket number (copies the link), the title, one line that says the next step,
  the linked pull request button, the command button and the Relationships button. Status, category,
  labels, people, times, Manual skills and Create worktree are in the ticket detail.
- A Ready to close row has no command button, in both views: its work is already done.
- In the tree layout the status sort keeps its order by ticket status; work progress changes only
  the badge.
- When a next-step line names a pull request and several fit, it names the first one the backend
  lists.
- Filters run before grouping. Group counts cover the loaded tickets only.
- The group is a presentation of verdicts the host already sends (ticket status, work progress and
  skill action reason). The panel adds no new rule about the ticket itself.

## Considered options

- One flat list with more badge values (ADR 0006 alone). Rejected by the Owner: every badge has to
  be read to find one's own work.
- Groups around the full rows. Rejected: about a third fewer tickets fit on the screen.
- A pipeline bar on every row. Rejected: rows are taller and the order does not show what to do.

## Consequences

- The ticket status, filter segments, counts and overview do not change.
- A pull request with requested changes is still Ready to close, so it stays in Needs you. The panel
  does not read review results.
- In the default view, Manual skills and Create worktree take one more click.
