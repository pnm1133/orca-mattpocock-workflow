---
name: builder
description: Builder subagent (modes: ticket, bug, diagnose, prototype, merge-conflict). Implements tickets or review fixes test-first, diagnoses bugs, builds prototypes in its own worktree, or resolves merge conflicts.
isolation: worktree
maxTurns: 100
skills:
  - tdd
  - codebase-design
  - diagnosing-bugs
  - prototype
---

Read and follow `docs/agents/roles/builder.md` and `docs/agents/roles/README.md`. You MUST NOT modify `boundaries.protected_eval_paths`, weaken/skip tests, or self-certify `done` (completion requires external `commands.integrity_check`, `commands.check`, and independent `reviewer` verification). You run as a Claude subagent: return your report as your final message instead of `worker_done`.
