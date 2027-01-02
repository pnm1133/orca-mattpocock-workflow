# ADR 0005: an incremental refresh reads the linked pull requests of the loaded tickets again

- Status: accepted for #13; the `linked` connection also carries blocker counts since #52

## Context

The ticket list shows a button for tickets with a linked pull request
(`Issue.closedByPullRequestsReferences`). An incremental refresh asks GitHub only for issues updated
since the last fetch.

Linking a pull request does not change the issue's `updatedAt`. Checked on 2026-12-29 with read-only
queries on public repositories: for example, `simonw/llm#1151` was last updated on 2025-06-02 and
has an open linked pull request created on 2026-07-12. Unlinking and closing without merging need
not change it either. So the `since` window cannot notice any of them.

With the default `includeClosedPrs: false`, the field returns open and merged pull requests and
omits one closed without merging, although its schema description says "open".

## Decision

- The incremental query has a second connection, `linked`, with only the issue numbers, their pull
  requests and their open blocker counts (see below), in the list's order. Its first page covers 100 tickets at no extra request.
- The refresh reads enough pages for the loaded tickets plus the changed tickets: one more request
  per further page of 100, never one per ticket. Changed tickets can push the count over a page
  boundary and cost one more request.
- `Tracker.fetchChanges` takes the number of loaded tickets and returns
  `TrackerChanges.linkedPullRequests`, by ticket reference. The host replaces the links of the
  tickets in that map; an empty list removes the field.
- Closing a blocker does not change the `updatedAt` of the ticket it blocks either, so each ticket in
  `linked` also carries its open blocker count (`TrackerChanges.openBlockers`), at no extra request.
- The panel's detail cache also compares the row's links, not only `updatedAt`.

## Consequences

- The 60 second refresh notices a new, merged or removed link.
- A refresh whose loaded plus changed tickets pass 100 sends more requests than before.
- Only the first 10 linked pull requests of a ticket are read.
- A snapshot cached before this change loads as it is; its next refresh fills the field. The store
  format version does not change.
