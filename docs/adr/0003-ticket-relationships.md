# ADR 0003: show a connected ticket diagram with GitHub relationships on demand

- Status: accepted for #3 (owner choices 1B, 2B, 3B)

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
with Tab in distance then ref order and Enter or Space to open. Reflow nodes and route
arrows for narrow widths. Preserve directional text for assistive technology.
Refresh on snapshot replacement while open and discard stale responses. A GitHub issue
outside the loaded list remains valid if the relationship read resolves it.

Colocate adapter, RPC, projection and DOM tests with their modules. Exercise navigation
through task panel tests. Verify branching, cycles, missing refs, long translated titles,
both themes and keyboard use in a narrow sidebar. No prototype was built.
