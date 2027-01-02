# ADR 0006: work progress is a whole map the host sends with every refresh

**Work progress** ([GLOSSARY](../../GLOSSARY.md#work-progress)) comes from linked pull requests, which are
in the snapshot, and from local worktree branches, which are not. A worktree can appear or go away while
no ticket changes, so a refresh that returns only changed rows, or `not-modified`, cannot carry the new
value on a row. The host therefore sends one map from ticket ref to work progress with every result that
carries tickets or answers a refresh (#42). The panel replaces its whole map each time and never merges.

- The host builds the map fresh each time, with a fresh `git worktree list --porcelain`. It must not reuse
  the cached repository scope, and the map is never stored.
- The rule lives only in `src/core/work-progress.ts`. The panel renders the value and never decides it.
- On a blocked ticket an open draft pull request alone gives no value; only a matching branch does.
  `/implement-spec` links its one draft to every ticket of a spec, also to those nobody has started (#52).
- An open pull request with no stored draft flag counts as a draft, so an old cache never shows a wrong
  Ready to close.

## Considered options

- **A field on each row, with the host remembering what it last sent.** Rejected: that memory gets out of
  step with a second panel, a restart or a cached first screen.
- **The panel asks for branch names and decides itself.** Rejected: the rule would split between host and
  panel.
- **New `TicketStatus` values.** Rejected: they would change filter segments, counts and the overview.
- **An `in-progress` tracker label.** Rejected: it changes the label contract, and every skill would have to
  set and remove it.

## Consequences

- Every refresh runs one extra local git command and sends one small map.
- When git fails, no ticket gets the worktree signal, and no error is shown.
- A blocked ticket that someone works on still reads Blocked when its branch does not name it and its pull
  request is a draft.
