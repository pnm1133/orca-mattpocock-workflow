# ADR 0003: read ticket relationships from GitHub on demand, outside the snapshot

The Relationships diagram shows every ticket reachable from a starting ticket through explicit parent
and blocker links, so it needs GitHub issues that the loaded list and the stored snapshot do not hold.
The panel therefore asks for them with a separate `ticket.relationships` request when the diagram opens
and again for each new snapshot. The result stays in panel memory and is never written to the local
snapshot library. List refreshes, status rules and stored snapshots stay as they are.

## Consequences

- The walk stays inside one repository. A link to another repository is shown but not followed.
- A read that fails partway or is cut short keeps the links already found and reports partial coverage. Links
  are never guessed from counts.
- Other trackers have no such request. Their diagram uses only the links in the loaded snapshot.
