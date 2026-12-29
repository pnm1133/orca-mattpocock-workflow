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
| New feature | `/mattwf-feature` | `/supervise-feature`, or `/supervise-grill` (see below) |
| triage badge, + bug, Manual skills | unchanged | unchanged |

Badge labels stay the same; only the copied text changes.

New feature copies `/supervise-feature` only when `docs/agents/harness-manifest.json` lists that
skill for the `agent-harness` plugin. An older harness, or a manifest that cannot be read, keeps
`/supervise-grill`, so the panel never copies a command the workspace does not have. Unlike the
grill, the first `/supervise-feature` call only files a ticket and prints the next command.

The implement and diagnose badges keep `/supervise-implement`: the feature chain does not build bugs
or small changes without a spec.

## Factory labels

A ticket the Factory holds or will take shows a reason badge instead of a skill button, so the Owner
does not start the same work twice (`docs/agents/addons/factory-flow.md` in `agent-harness`).

| Ticket | Badge |
|---|---|
| `factory-claimed`, open | Factory running |
| `factory` and `ready-for-agent`, unblocked | Factory queue |

`factory` without `ready-for-agent` keeps the normal action, because the Factory does not pick it.
The label names are fixed by the harness and apply in every repository; the harness marker file is
not checked here. To do a queued ticket by hand, remove `factory` first.
