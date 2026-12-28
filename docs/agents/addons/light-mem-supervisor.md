# Add-on: Light mem, supervisor part

Read together with [light-mem.md](light-mem.md). Workers do not need this file.

## The record

When answering a grill round, search `lm search <words>`, `lm context` and `lm rules` for the project's past Lessons, Rules, and Braindumps.

## During a run

- **Failed worker**: if it still fails after its retries and wrote 0 Lessons, ask once for up to `memory.max_lessons_per_worker` Lessons before closing it.
- **Review findings and reverts**: when one happens after a worker finishes, record it with `lm event review --dispatch <dispatch_id> "<finding>"` or `lm event revert --dispatch <dispatch_id> "<reason>"`. Recording a failure event with `--dispatch` spawns the background **Digest** for that **Assignment**.
- **Removed worktrees**: their dead-branch Lessons are archived automatically on the next `SessionStart`.

## End of run

1. Run `lm review --json` and `lm stats`. Triage Drafts/Rule candidates.
2. In the final report, include Owner-only items, whether `agy` **Workers** recorded MCP `useful` **Credit** citations or skipped them, and `lm` review/stats highlights.
3. Save each actionable `retro` item as a Braindump with `lm later "harness-retro: <summary>"`, so it returns to the Review Queue instead of getting lost in chat.
4. Follow **Guard promotion** below.

## Guard promotion

In `lm review --json`, look for:

- `items[]` with `kind == "ignored_rule"`, where the repeat and **Session** counts parsed from `text` (`(<repeats> repeats in <sessions> Sessions since linked)`) meet `guards.ignored_rule_min_repeats` and `guards.ignored_rule_min_sessions`;
- `guarded_rules[]` (omitted from JSON when empty via `skip_serializing_if = "Vec::is_empty"`), where `repeats_despite_guard >= guards.max_repeats_despite_guard`.

Propose a concrete **Guard**: a blocking test, lint, CI check, or pre-tool hook, never a prose-only **Rule**. Save it with `lm later "harness-guard: <rule-id> -> <proposed Guard>"` for **Owner** triage. Never auto-edit, **Mute**, or drop an **Owner**-authored **Rule**.

## Machine setup

On a fresh machine running Orca, set `[nudge].skip_if_env = ["ORCA_TERMINAL_HANDLE=structworker_", "ORCA_DISPATCH_ID"]` in `~/.lightmem/config.toml` (or the dashboard Settings UI). Without it, Workers get failure nudges and their Digest tokens count as `direct` in `lm stats`.
