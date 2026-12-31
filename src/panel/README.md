English | [简体中文](README.zh-CN.md)

# panel

The MattWorkflow panel in Orca's right sidebar (`ui: "html"`, a React app running in its own frame).

## Structure

- `main.tsx`: entry point. Mounts React, subscribes to host events (`workspace.candidates` /
  `snapshot.refreshed` / `workspace.changed`), and renders the candidate list when no workspace can
  be claimed. It asks the worker's `workspace.current` once at startup and again after
  `workspace.changed`; the worker decides the current path and candidates. Failures are not retried
  automatically; a request is repeated only when the focus context changes or the user refreshes.
- `workspace-picker.tsx`: the candidate picker at the top of the panel. Each row shows project, name,
  branch and path, and "Use" selects it; multiple workspaces on one branch are distinguished by these
  fields.
- `transport.ts`: the only channel between the panel and the worker. Method names and input/output
  shapes follow `src/protocol/tracker.ts`; the transport is `orca.plugin.request`, plus the three
  extra handlers `skills.install`, `workspace.current` and `skill.command`.
- `skill-command.ts`: reads the skill command style in effect right before a gesture is copied, so
  the copied text matches the client the user pastes into. The Manual skills menu reads it when the
  menu opens. An unreachable worker falls back to the
  Claude Code style instead of blocking the copy. The tickets view also asks on open and after a
  refresh, and shows a warning beside the intake buttons when `mattwf-dev-feature` or `mattwf-dev-bug` is not installed. The
  warning opens the environment check and never blocks the copy. `help-view.tsx` asks the same
  question to pick the harness or the matt flows.
- `prompts.ts`: the prompt texts the panel copies. `ticketPrompt` and the intake prompts take the
  style and prefix the gesture with it: Claude Code reads `/name`, omp only expands
  `/skill:name <args>` (the name must be followed by a space, the arguments come after it), and
  Codex reads `$name`. A manual skill gets the ticket reference only, except `wait-what`: it
  re-explains the last message, so its reference sits inside a request to read the ticket.
- `manual-skills.tsx`: the Manual skills menu and the Help page list. The menu builds its prompts
  once when it opens, so the hover text is exactly what a click copies. It closes when the panel
  window loses focus or the ticket changes, and drops those prompts.
- `clipboard.ts`: the two-level clipboard write path (Clipboard API → hidden textarea +
  `execCommand('copy')`), shared by prompt, command and ticket-link copies.
- Work progress: the host sends one `workProgress` map with every result. `snapshot-request.ts`
  replaces the panel's map each time (full, delta, not-modified, load more) and never merges it; a
  result without a map clears it, a failed refresh keeps it. `ticket-view.ts` `rowBadgeOf` picks the
  row badge (Closed, Blocked, Ready to close, In progress, ticket status) and `offersCommand` hides
  the command button on Ready to close rows. After a successful "Create worktree" the panel asks for
  one normal refresh.
- `worktree-action.tsx`: the "Create worktree" entry on ticket list rows and the detail header, plus
  inline creation results. Availability comes from the verdict already in the snapshot; local
  Markdown and unresolved workspaces get no entry.
- `injection.ts` + `prompt-copy.tsx`: the prompt outlet. Orca has no "fill the session input" or
  "open a new session" API, so the panel only copies prompts to the clipboard. `clipboard.ts` tries
  the Clipboard API first; when the panel iframe lacks the `clipboard-write` permission policy the
  call is rejected and it falls back to a hidden textarea + `execCommand('copy')`. Only when both
  paths fail does it show a read-only, fully selected text box for the user to press ⌘C.
- `view-preference.ts`: remembers filters, sorting, the two people toggles (assigned to me / created by
  me), the four row-display toggles (author / created time / updated time / assignees) and the layout
  (flat / tree) per repository in Orca's plugin-private storage (one JSON map, at most 50 entries;
  multiple worktrees of the same repository share one). Author and created time default on, updated
  time and assignees default off, so remote-backend rows look the same as before the toggles
  existed. Local Markdown rows gain one created-time line because the time area no longer depends
  on the author (see the list bullet). Old saves without people, row-display or layout fields fall
  back field by field (people, updated time and assignees off, author and created time on, flat
  layout); invalid fields or unavailable storage take the same defaults.
- `action-group.ts` / `next-step-text.ts`: the grouped default list (ADR 0007). `actionGroupOf` places
  a ticket in Needs you, In progress, Ready, Blocked or Closed from verdicts the host sent (`status`,
  the work progress map, `skillActionReason`); `groupTickets` orders the groups, orders by number
  inside a group, flips both with the sort direction and leaves empty groups out. `nextStepOf` picks
  the one next-step line of a row (first linked pull request the backend lists).
- `ticket-view.ts`: the list's presentation logic. Status filter → people filter → sort is composed
  once here, and people counts are computed here too; the UI only renders the result and never
  re-derives verdicts.
- `tickets-view.tsx`: the list view. With the status sort and the flat layout (the default) it
  builds the action groups and hands them to the list; every other sort and the tree layout keep
  the full rows. The people-filter row under the status segments renders only
  when the snapshot carries a signed-in user; the two pill toggles show counts, "Clear" appears when
  either toggle is on, and the row ends with `@login`.
- `ticket-detail-view.tsx` / `ticket-detail-hooks.ts` / `detail-cache.ts`: the ticket detail view and
  its data hooks. Details are cached in memory per workspace + ref: reopening a ticket whose list
  `updatedAt` and linked pull requests are unchanged sends no request; a changed ticket shows the cached detail and refreshes
  silently. The manual refresh in the header re-reads the ticket while keeping loaded content, and
  concurrently refreshes the list snapshot; a failure is reported under the header without clearing
  the detail.
- `linked-pull-requests.tsx`: the button for a ticket's linked pull requests, in the list row and
  the detail. One pull request is an external link (same routing as `external-link.tsx`); several are
  a count that discloses one link each, inline, so a narrow sidebar neither clips nor scrolls
  sideways. Open (blue) and merged (purple) also differ by wording and icon. Clicks stay inside it,
  so it never opens the ticket. Esc stays inside only while the list is open: it closes the list
  and does not leave the detail.
- `ticket-blockers.tsx`: the detail header's "Blocked N" disclosure and expanded blocker rows. It
  only consumes `blockedBy` from the snapshot row: deduplicated in backend order, known-closed refs
  excluded; clicking a row hands the ref to the panel without injecting a prompt.
- `ticket-relationships.ts` / `ticket-relationships-diagram.tsx` / `ticket-relationships-layout.ts`:
  the Relationships diagram. The projection orders cards by dependency (blocker or parent above the
  ticket it blocks or contains, ties by ref, deterministic under cycles) and groups each card's
  links (incoming first, equal labels on one line). The layout module plans connectors: edges
  between neighbouring cards are short connectors in the gap, only edges that skip cards use the
  left gutter, at least 8px apart for up to 6 overlapping edges and evenly squeezed beyond that.
  On GitHub, `ticket-relationships-view.tsx` reads the relationships again for every new snapshot and
  keeps the last diagram on screen until the reply arrives; a failed read replaces it with the error.
- `ticket-ref.ts`: pure helpers to find a snapshot row by ref and to turn a blocker ref into a
  numeric number; shared by the list, detail and back stack.
- `detail-navigation.ts`: detail target and back stack. Opening from the list clears the stack; `openDiagramFromList` opens the relationships diagram straight from a list row (empty stack, so Back and Esc return to the list and its Back button reads "Back to list"),
  opening a blocker pushes the current target, and Back/Esc pops it; opening by ref still works when
  the snapshot has no row, it just renders no skill badge or blocker entry.
- The panel-level `snapshot-request.ts` instance: list, overview and detail share one snapshot;
  detail refresh, write or delete results are written back with `applyRefresh`, which accepts a full
  snapshot, a delta or a not-modified reply; unfinalized snapshots keep resolving blockers, so
  blocker titles and list data update together. An accepted ticket update also changes its row
  at once with `applyWrite` (labels and open / closed only), so the list does not wait for that refresh. While the panel is open it keeps verifying: every
  60 seconds while visible it runs an incremental refresh, and when it returns to the foreground at
  least 60 seconds after the last request it refreshes once; a failed refresh does not stop the
  cadence, the host's backoff gate handles cooldowns, and one success clears the failure notice.
- `ticket-tree.ts`: pure functions for list layout. Turns the filtered, sorted visible tickets into
  render rows: in the tree layout it gives depth, whether the row has children, expand state, whether
  the parent is outside the list and the descendant count; cycles and self-references fall back to
  top-level rows and no ticket is lost. `ancestorRefs` / `expandAncestors` expand the ancestor chain
  when locating a ticket from the overview.
- `layout-toggle.tsx` / `hierarchy-text.ts` / `hierarchy-notice.tsx`: the layout toggle, the
  hierarchy-source explanation, the reason the tree layout is disabled when the capability is none,
  and coverage and degradation notices. The layout toggle is an icon segment (flat / tree) on the right
  of the "Loaded" row and does not take up the filter toolbar; the icon buttons' accessible names state
  both the action and the source. The hierarchy capability only affects layout and takes no part in
  verdicts or statistics.
- `ticket-compact-row.tsx`: the grouped list's pieces: the action group section (name and count)
  and the compact row. A compact row has the number, title, next-step line, linked pull request
  button, command button (none on Ready to close, and none when the ticket offers no command, so
  never the reason badge) and Relationships, and nothing else.
- `ticket-row-parts.tsx`: pieces both row kinds share: the hover handlers, the title button, the
  number (copy button) and the Relationships button.
- `ticket-list.tsx`: list rows. Given action groups it renders `ticket-compact-row.tsx`; status, category, labels, people,
  times, Manual skills and Create worktree live in the detail, and the row-display toggles only
  affect the full rows. Focus return, scroll restore, the overview highlight, the hover card and the
  copy failure box serve both row kinds. The tree layout adds the collapse button, indentation, child count and
  parent-reference badge; the flat layout shows no hierarchy decoration. Collapse state lives for the
  session, is cleared when switching workspaces, and survives refreshes, filtering and sorting.
  A number with a remote link is its own copy button: clicking it writes the clipboard without
  opening the detail and briefly shows "Copied"; when the clipboard is unavailable the row explains
  why and offers a read-only address. Without a link the number stays plain text and clicking it
  still opens the detail; clicking the title always opens the detail. Every row also has a compact
  Relationships icon button (named with the ticket ref) that opens the diagram directly; it stops the
  click, so it neither opens the detail nor starts the hover card, and returning gives the focus back to it.
- `ticket-hover-card.tsx` / `hover-card-position.ts`: the list's hover preview. After a 350 ms
  dwell it shows the metadata the row elides: a plain-text body excerpt, the comment count, all
  labels, the author and every assignee with the login where a display name exists, absolute and
  relative times, open blockers with their refs, and the parent with whether it is outside the
  current list. The excerpt and count ride in the list snapshot; hovering sends no request. It is a
  visual aid only: no focus stop, and it closes on Esc, list scroll, resize or a pointer press; the
  detail view remains the complete, keyboard-reachable source of truth. Position is fixed and
  portaled to the panel body so the scrolling list cannot clip it; it flips above the row when the
  bottom is short and clamps to the panel edges.
- `row-display-control.tsx`: the loaded row's "Row details" icon and its popover with four row-display
  toggles: assignees, author, created time and updated time. Author and created time are on by
  default; updated time and assignees are off. Assignees show their avatar and name (display name
  when given, otherwise the login), at most two, then `+N`; when assignees and the author are both
  visible, both groups get a role label so the two people are distinguishable, and local Markdown
  hides that toggle because it has no assignees. The time area is
  independent of the author: a row without a creator still shows "Created X", and turning the author
  off keeps the created time. Because of that decoupling, local Markdown rows now show "Created X"
  by default where they previously showed no time; turn the created-time toggle off per repository
  to restore the old look. The popover closes on an outside click and on Esc (returning focus to the
  trigger); toggling a field never changes filters, sorting or loaded rows.
- `loading-state.tsx`: the one component for a full-area loading state: a rotating icon with the loading
  text below it, centered in the space that is left. The ticket list, Overview, ticket detail,
  environment check and Relationships use it. It has no live region of its own; Relationships passes
  its region as the children and switches `active`, so the region stays mounted. The rotation lives in
  `PANEL_SHEET` and stops under `prefers-reduced-motion`.
- `capabilities.ts`: panel-side capability diagnostics (panel bridge, clipboard, worker
  reachability), merged for display with the worker-side capabilities in the environment check.
- `i18n.ts`: UI language. Resolves the `language` setting (`auto` / `zh-CN` / `en`) and the host's
  BCP-47 locale, and provides interpolation, React context and `<html lang>` synchronization. Message
  catalogs live in `src/protocol/i18n.ts`. React components read copy only through `useMessages()`;
  non-React modules use `activeTranslate()`.
- `task-panel.tsx`: the panel shell that switches between list, overview, environment check and
  workflow help.
- `language-menu.tsx`: the top-bar language entry. It is a globe icon button that opens a
  single-choice menu instead of a native dropdown, so the view bar keeps its width in a narrow
  sidebar; the menu closes on an outside click and Esc only closes the menu. It writes the same
  `language` setting read by `i18n.ts`.
- `theme.css`: maps the host-injected `--orca-*` tokens to the panel's own `--mwf-*` variables; light
  and dark follow the host.
- `external-link.tsx`: the external-link anchor. The panel iframe is `sandbox="allow-scripts"`, so a
  plain `target="_blank"` link is blocked by the host; http(s) and mailto links go through the
  worker's `link.open`: a plain click opens an Orca browser tab in the current workspace (`orca tab
  create`), Orca's modifier click (Shift+Cmd on macOS, Shift+Ctrl elsewhere) or the middle mouse
  button opens the external browser (system opener), and mailto always opens externally, without
  depending on Orca's open-links-in-app setting; relative links keep their default browser behavior.
  The detail header reference, Markdown bodies and comments, worktree result links and environment
  check links share it.
- `markdown-body.tsx`: a small built-in Markdown renderer. Ticket bodies are untrusted input, so raw
  HTML is never parsed and links allow only http(s) and mailto. GitLab details inline uploaded
  attachments as `data:image/` rasters; the renderer draws such data URLs as `img` only when the detail
  explicitly enables it, and image syntax from other backends stays as "`!` + link".
- `avatar-display.ts` + `avatar-source.ts` + `user-avatar.tsx`: avatars shared by the list, detail
  timeline and assignees. The panel frame's CSP does not allow remote images (`img-src data:`), so
  `user-avatar.tsx` renders only the data URL proxied by the worker; `avatar-source.ts` deduplicates
  concurrent requests and asks the worker without keeping image bytes. A missing URL or a failed load
  falls back to a login-initial color block, with the color determined only by the login. URL
  allowlisting, accessible text and color rules live in `avatar-display.ts` and are unit-testable
  without a child process or the DOM.

## Constraints

- The panel depends only on types and constants from `src/protocol`; it never imports `src/core` or
  `src/adapters`.
- Method names and parameter shapes in the protocol are fixed; the panel calls worker handlers by
  name.
