# ADR 0003: show ticket relationships from the workspace snapshot

- Status: proposed for #3, pending owner review of scope and GitHub coverage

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

Use all loaded tickets, including closed tickets and those hidden by filters. Follow explicit
parent and blocker references in both directions until no more loaded tickets are reachable.
For example, if S has children A and B and A blocks B, starting at B shows S as parent of both
and A as blocker of B. Include dependencies across branches. Ignore plain mentions. Visit each
ticket once and keep cycle edges. Preserve status, readiness and metrics.

### Reading and navigating relationships

Label the starting ticket. Show each loaded ticket’s ref, title and status. Describe links
from that ticket’s perspective using localized labels such as Parent, Children, Blocks and
Blocked by. If A blocks B, A shows “Blocks B” and B shows “Blocked by A”. Mark missing refs
as unavailable and give them no action.

At every sidebar width, wrap long titles and translated labels without horizontal scrolling.
Use the panel’s `--mwf-*` tokens. Check the prototype and final view in both themes for at
least 4.5:1 text contrast and visible keyboard focus. Respect reduced-motion preferences.

Focus the Relationships heading on entry. Escape goes Back unless a nested control consumes
it. On return, restore the invoking control’s focus and the previous scroll position when
possible. On refresh, keep focus on the same ticket by ref. If the focused ticket disappears,
move focus to the heading. Announce coverage changes through a polite live region without
moving focus.

### Panel architecture

Keep the implementation in React and TypeScript under `src/panel/` with existing dependencies.

- Add `ticket-relationships.ts` with a pure projection from `WorkspaceSnapshot` and starting
  ref to reachable tickets, directed relationships, unresolved references and coverage.
  Index exact refs within this workspace. Emit parent → child and blocker → blocked, deduplicated
  by type, source and destination. Keep both types for the same pair. Stop at missing endpoints
  without creating tickets or connecting branches through missing data.
- Put the entry in `ticket-detail-view.tsx`. Let `task-panel.tsx` coordinate the temporary view
  with `useDetailNavigation`. Render the projection in `ticket-relationships-view.tsx`.
  Follow existing panel styling and localization conventions for all copy.
- Colocate projection tests in `ticket-relationships.test.ts` and DOM tests in
  `ticket-relationships-view.test.tsx`. Cover the example above, cycles, duplicate and missing
  refs, coverage transitions and filtered siblings. Exercise Back, refresh and workspace reset
  through the existing task panel tests.

### Coverage and consequences

Use existing snapshot refresh and blocker completion. Add no fetches, RPCs, storage or adapter
changes. Identify partial windows and missing references. Show pending blocker resolution while
`blockersFinalized` is false. Finalization can follow failure. An omitted `blockedBy` means
identities are unavailable, while an explicit empty array means no listed blockers for that
ticket. Report empty results only within known coverage.

GitHub list snapshots supply open blocker counts. Display known counts separately. Even zero
open blockers cannot establish the absence of closed dependencies. Never infer identities from
counts. Connections visible only through those dependencies may be absent. If the owner requires
GitHub blocker identities, revisit the data source and fetch cost before implementation.

The prototype gate will determine whether a narrow sidebar makes siblings and blocking direction
clear in a branching workflow with a cycle and a missing reference. Final layout and per-ticket
keyboard controls remain open.
