# ADR 0001: a directory-based local snapshot library

[简体中文](0001-directory-snapshot-library.zh-CN.md) | English

The local snapshot library was one JSON file per cache key. Every change rewrote the whole file, and a
refresh always returned the complete list, even when the remote had not changed (#24). We now keep one
directory per cache key, with one file per ticket, a change log and a meta file, all plain files. A
refresh can return only changed rows, one ticket change writes one ticket file, and a crash never exposes half a
batch, because meta is written last and is the commit point.

The layout, the commit order, tombstones and the two revisions are described in
[GLOSSARY](../../GLOSSARY.md#local-snapshot-library) and in `src/adapters/fs/snapshot-store.ts`.

## Considered options

- **SQLite or another embedded database.** Rejected: packaging and cross-platform installation cost must
  stay at zero. Reconsider when one workspace reaches tens of thousands of tickets or a second writer
  appears.
- **Skip a refresh when the source revision is unchanged.** Rejected: the source revision is for diagnostics
  and its total for reconciliation. Only the store revision is a client baseline. The two must never be
  mixed.

## Consequences

- Exactly one host process may write the library at a time. There is no file locking.
- When a delta cannot be trusted (unknown or drifting total, truncated result, baseline older than the
  change log, unreadable file), the host returns or fetches everything instead.
- The store holds only raw backend data and overview metrics, never readiness, blocking or skill-action
  decisions, so a change to those rules never requires clearing it.
- Another format version counts as no cache. There are no migrations.
