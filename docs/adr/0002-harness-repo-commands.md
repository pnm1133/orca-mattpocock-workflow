# ADR 0002: copy supervise commands in agent-harness repositories

- Status: superseded by [ADR 0008](0008-own-skills-replace-agent-harness.md)

## Context

In a repository that uses `agent-harness`, `/implement` skips the supervisor, its workers and the
3-axis review. The panel must copy the harness commands there, without a setting to toggle.

## Decision

A workspace uses the harness when it has `docs/agents/harness.toml`. The worker checks this each time
the panel asks for the skill command style, so the answer is never stale and no snapshot or cache
format changes.

| Panel action | Other repositories | Harness repository |
|---|---|---|
| implement badge | `/implement` | `/supervise-feature` |
| diagnose badge | `/diagnosing-bugs` | `/supervise-bug` |
| New feature | `/mattwf-dev-feature` | `/supervise-feature`, or `/mattwf-dev-feature` (see below) |
| triage badge, bug ticket | `/triage` | `/supervise-bug <ref> triage` |
| triage badge, enhancement ticket | `/triage` | `/supervise-feature <ref> triage` |
| triage badge, ticket with no category | `/triage` | `/supervise-intake <ref> triage` |
| wayfinder badge | `/wayfinder` | `/wayfinder` |
| + bug, Manual skills | unchanged | unchanged |

Badge labels stay the same; only the copied text changes.

New feature copies `/supervise-feature` only when `docs/agents/harness-manifest.json` lists that
skill for the `agent-harness` plugin. Its first call files a ticket and prints the next command. An
older harness, or a manifest that cannot be read, gets the same intake prompt as a repository without
the harness, so a new feature always becomes a ticket before any grill (#10).

The triage badge picks the skill from the ticket category, whatever the reason for the badge (#37).
It always ends with `triage`, because without a step a ticket with no state label is only reported.
A ticket with both category labels follows the usual precedence, so `bug` wins. A bug ticket with
no label goes to `supervise-intake`, so it never enters the feature chain. This replaces the earlier
decision to leave the triage badge unchanged.

The implement and diagnose badges copy the skill and the ticket without a step, because the skill reads the ticket and picks
the step itself. agent-harness 0.13.0 removed `/supervise-implement`, so the panel no longer copies it
(#34). There is no fallback for a harness older than 0.12.0: update the repository instead.

A ticket with a `wayfinder:*` label and no triage label gets the wayfinder badge, because the
wayfinder skill never puts triage labels on its tickets. It copies `/wayfinder` in a harness
repository too: `/supervise-interview` keeps its state per requirement ticket, so a call with a child
ticket has no run to continue and would chart a new map.

## Workflow help

Workflow help follows the same detection, with no setting and no toggle (#30). When the worker
reports the feature chain for the open workspace, it shows only the four harness flows: intake,
interview, feature and bug. Every other case keeps the matt flows: no harness, an older harness, a
manifest that cannot be read, an unknown workspace, or a worker that does not answer. The answer
belongs to one workspace, so another workspace never sees it.

The harness flows are in `src/protocol/flow.ts` next to the matt flows and describe agent-harness
0.12.0. When a later harness changes its steps, update them there.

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
