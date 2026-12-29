# Worker roles

Five role files, one per job boundary. Any agent can play a role: an Antigravity (agy) worker on Orca (assignment rules in [`docs/agents/orchestration.md`](../orchestration.md)), a Claude subagent via `.claude/agents/`, or an agy subagent via `define_subagent` / `invoke_subagent`.

| Role | File | Modes / Axes | Matt skills | Workspace | Writes |
| --- | --- | --- | --- | --- | --- |
| Architect | `architect.md` | `grill`, `explore`, `audit` | `grilling`, `domain-modeling`, `codebase-design`, `improve-codebase-architecture`, `research` (`explore` only) | supervisor's worktree | `GLOSSARY.md`, `docs/adr/`, notes folder outside repo |
| Builder | `builder.md` | `ticket`, `bug`, `diagnose`, `prototype`, `merge-conflict` | `implement`, `tdd`, `codebase-design`, `diagnosing-bugs`, `prototype` | own child worktree (`merge-conflict`: supervisor's worktree) | own branch (or integration branch in `merge-conflict`; never `boundaries.protected_eval_paths`) |
| FE Dev | `fe-dev.md` | `ticket`, `design`, `bug`, `diagnose`, `prototype`, `audit` | `ui-styling`, `ui-ux-pro-max`, `design-system`, `tdd`, `codebase-design`, `grilling`, `diagnosing-bugs`, `prototype`, `orca-cli` | own child worktree (`design`, `audit`: supervisor's worktree) | own branch (`design`: `docs/adr/` + `GLOSSARY.md`; `audit`: read-only; never `boundaries.protected_eval_paths`) |
| Reviewer | `reviewer.md` | `plan`, `spec`, `standards`, `architecture`, `fix-delta` | `code-review`, `codebase-design` | supervisor's worktree | nothing (read-only) |
| PM | `pm.md` | `status`, `release`, `triage`, `classify` | `orca-cli`, `research`, `triage` | supervisor's worktree | nothing (read-only) |

## Rules for every role

- Read `AGENTS.md`, then `docs/agents/project.toml`, then `docs/agents/boundaries.md`, then your role file, then the inputs your spec names.
- Names such as `commands.check`, `commands.integrity_check`, or `paths.ui` are keys in `docs/agents/project.toml`: use their values. An empty or missing value means this repo does not have that part, so skip the step that needs it.
- For every value set under `[addons]` except `run_eval` (supervisor only) and `factory` (Factory sessions only), read the file it points at and follow the parts for every worker and for your role.
- Load the Matt Pocock skills your mode or axis names as [`docs/agents/plugin-skills.md`](../plugin-skills.md) describes.
- Tunable harness limits and hard boundaries live in `docs/agents/harness.toml` — obey `[boundaries]` (`boundaries.max_turns`, `boundaries.timeout_secs`, `boundaries.command_timeout_secs`, `boundaries.token_budget`, `boundaries.protected_branches`, `boundaries.allowed_network_hosts`, `boundaries.protected_eval_paths`) and stop to escalate to your coordinator if a cap is reached. Workers never self-certify `done` or run `gh pr merge`.
- If you are an Orca worker (your prompt has Task and Dispatch IDs), load the `orchestration` skill. Ask your coordinator with `orca orchestration ask` and end your turn; the answer wakes you. Finish with `worker_done` and put your report in it.
- For Orca `send` messages such as `worker_done` and `status`, write the body to a file and pass `--body-file`; for `ask`, wrap `--question` text in single quotes and avoid single quotes inside it.
- Never put backticks, `$(...)`, or `$VAR` inside double-quoted `--body`, `--subject`, or `--question` arguments; the shell evaluates them before Orca receives the text.
- If you are a Claude or agy subagent, return your report as your final message instead of `worker_done`.
- Never wait for the owner. When a decision is missing, ask the coordinator (or report `UNRESOLVED` if running without one).
- Never answer an approval or trust dialog of another agent.
