# ADR 0002: copy supervise commands in agent-harness repositories

- Status: accepted

## Context

In a repository that uses `agent-harness`, `/implement` skips the supervisor, its workers and the
3-axis review. The panel must copy the harness commands there, without a setting to toggle.

## Decision

A workspace uses the harness when it has `docs/agents/harness.toml`. The worker checks this each time
the panel asks for the skill command style, so the answer is never stale and no snapshot or cache
format changes.

| Panel action | Other repositories | Harness repository |
|---|---|---|
| implement badge | `/implement` | `/supervise-implement` |
| diagnose badge | `/diagnosing-bugs` | `/supervise-implement` (bug route) |
| New feature | `/mattwf-feature` | `/supervise-grill` |
| triage badge, + bug, Manual skills | unchanged | unchanged |

Badge labels stay the same; only the copied text changes. The `factory` labels are out of scope.
