# ADR 0003: show a connected ticket diagram with GitHub relationships on demand

- Status: accepted for #3 (owner choices 1B, 2B, 3B); card order and connector layout revised for #21; list-row entry added for #22; refresh behaviour revised for #41

## Context

The tree groups visible children and ticket detail shows individual blockers. Starting from a
child, a user needs to see its siblings and the dependencies between branches together. The
existing Overview summarizes activity across the workspace.

## Decision

Offer a temporary, read-only Relationships view from any ticket detail. Specs use the same
entry point as issues without a special label or document import. Highlight the starting ticket.
Opening another loaded ticket shows its detail. Back retraces the path through Relationships,
the original detail and the unchanged list. Clear navigation on workspace change. Recompute on
snapshot replacement. If the starting ticket disappears, explain and offer a return to the list.

Include closed and filtered tickets. Follow explicit parent and blocker links in both
directions to exhaustion within the accessible repository on GitHub, even beyond the loaded
list. On other trackers, traverse all reachable tickets in the workspace snapshot.
For example, if S has children A and B and A blocks B, starting at B shows S as parent of both
and A as blocker of B. Include dependencies across branches. Ignore plain mentions. Visit each
ticket once and keep cycle edges. Preserve status, readiness and metrics.

Also offer the same view from every ticket row in the list, through a compact icon button named
with the ticket ref. It opens the diagram directly and neither opens detail nor starts the hover
card. The navigation stack stays empty, so Back and Escape return to the list, the Back button
reads "Back to list", and focus and scroll return to that row's button.

### Reading and navigating relationships

Draw a node diagram with labeled arrows and distinct line styles. Mark the start. Show each
loaded ticket’s ref, title and status. Describe links
from that ticket’s perspective using localized labels such as Parent, Children, Blocks and
Blocked by. If A blocks B, A shows “Blocks B” and B shows “Blocked by A”. Mark missing refs
as unavailable and give them no action.

At every sidebar width, wrap long titles and translated labels without horizontal scrolling.
Use the panel’s `--mwf-*` tokens. Check the final view in both themes for at
least 4.5:1 text contrast and visible keyboard focus. Respect reduced-motion preferences.

Focus the Relationships heading on entry. Escape goes Back unless a nested control consumes
it. On return, restore the invoking control’s focus and the previous scroll position when
possible. On refresh, keep focus on the same ticket by ref. If the focused ticket disappears,
move focus to the heading. Announce coverage changes through a polite live region without
moving focus.

### On-demand data

Add an optional relationship read to the tracker interface in src/core/ticket.ts. Implement
it in src/adapters/github/relationships.ts via the existing gh runner and register it in
the GitHub tracker. Resolve workspace and validate the starting ref in src/worker/ticket-service.ts.
Expose ticket.relationships in src/protocol/tracker.ts and src/worker/rpc-bridge.ts.
The request takes workspaceRoot and ref. Return the start ref, nodes (ref, title, state),
typed directed edges (kind, from, to), unresolved refs and complete or partial coverage
with reason codes. Use existing RPC errors for total failure. Keep results transient.

Walk parent, subIssues, blockedBy and blocking, paging each connection independently.
Bound concurrent reads, visit each canonical repository and issue number once and preserve
cycle edges. Never expand an external or unresolved endpoint. Keep known links when one
read fails and signal partial coverage. Counts alone never identify endpoints. Ordinary
list refreshes, status rules and stored snapshots stay unchanged.

### Panel architecture

Keep React and TypeScript under src/panel/. Add a pure ticket-relationships.ts projection
that normalizes the RPC result or snapshot fallback and deduplicates by kind and endpoints.
Keep both types for the same pair. For snapshot fallback, missing blockedBy differs from
an empty array even after finalization. Pending, partial and unavailable coverage must be
distinguishable from a known empty result.

Put the entry in ticket-detail-view.tsx and coordinate navigation via task-panel.tsx and
useDetailNavigation. Render in ticket-relationships-view.tsx. Use native ticket buttons
with Tab in the visual order below and Enter or Space to open. Reflow nodes and route
arrows for narrow widths. Preserve directional text for assistive technology.

Order the cards top to bottom by dependency: a blocker is above the ticket it blocks and a
parent is above its children. Ties go by ref. A cycle still shows every ticket once and keeps
every edge; only a ticket on a cycle with no unmet link from outside it may break the cycle (fewest unmet links, then ref), and that cycle is finished first, so no outside edge points upward and the order is deterministic.
Draw an edge between neighbouring cards as a short connector in the gap between them. Only edges
that skip cards use the left gutter. Gutter edges that overlap vertically are at least 8px apart
for up to 6 overlapping edges and share the space evenly beyond that; edges that do not overlap
share a lane. Inside a card, list incoming links (Parent, Blocked by) before outgoing links
(Children, Blocks), and merge links with the same label into one line, such as "Blocks #65, #66".
When the diagram first appears, scroll the starting ticket into view while focus stays on the
heading.

Refresh on snapshot replacement while open and discard stale responses. A GitHub issue
outside the loaded list remains valid if the relationship read resolves it.

On GitHub, keep the last diagram on screen while a refresh re-reads the relationships, drawn from
the snapshot it was read for, so its titles and statuses stay old until the reply arrives. A failed
re-read replaces the diagram with the error and drops it for good: the next refresh shows the
loading state. Leaving the view and coming back, such as through Help, follows the same rule and
never shows a diagram older than the last reply. Keep a diagram only for its own workspace and
starting ticket.

Colocate adapter, RPC, projection and DOM tests with their modules. Exercise navigation
through task panel tests. Verify branching, cycles, missing refs, long translated titles,
both themes and keyboard use in a narrow sidebar. No prototype was built.
