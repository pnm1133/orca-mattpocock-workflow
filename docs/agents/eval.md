# Harness Evaluation Reference

Definitions and rules for evaluating the agent harness with **Arize Phoenix**.

All numeric thresholds live in [`docs/agents/harness.toml`](harness.toml) under `[eval]` — read values from there rather than hardcoding copies here. Run folder and default project names are derived from `repo.slug` in [`docs/agents/project.toml`](project.toml).

## Local Setup & Commands

Start the local Arize Phoenix UI and OTLP collector (with a data folder named after `repo.slug`):

```sh
PHOENIX_WORKING_DIR="$HOME/.local/share/<repo.slug>/phoenix" uvx arize-phoenix serve
```

Bridge commands (`scripts/harness-eval/phoenix-bridge.mjs`):

```sh
node scripts/harness-eval/phoenix-bridge.mjs record --run-dir ~/.cache/<repo.slug>/runs/<slug> [--pr <n>] [--runtime antigravity|claude-code] [--session-id <id>] [--endpoint <url>] [--project <name>] [--dry-run]
node scripts/harness-eval/phoenix-bridge.mjs annotate --span-id <16-hex> [--outcome <val>] [--category <val>] [--owner-bucket <val>] [--escaped-defect] [--endpoint <url>]
node scripts/harness-eval/phoenix-bridge.mjs backfill [--runs-root <path>] [--dry-run] [--endpoint <url>]
```

Default collector endpoint: `PHOENIX_COLLECTOR_ENDPOINT` or `http://127.0.0.1:6006`. Default project: `PHOENIX_PROJECT_NAME` or `<repo.slug>-harness`. Collector commands obey `eval.max_collector_secs`.

The goal judge (`scripts/harness-eval/goal-eval.mjs`, rubric in `goal-rubric.md`) has its own steps in [addons/run-eval.md](addons/run-eval.md).

## Terms

- **Run Span (`harness.run`)**: Root OpenInference `AGENT` span posted to `POST /v1/projects/<project>/spans` for a completed `/supervise*` request (or PR), tagged with `harness.commit`, `harness.config_hash`, `harness.route`, `harness.size_bucket`, `harness.initial_outcome`, and effort counts.
- **Assignment Span (`harness.dispatch`)**: Child OpenInference `TOOL` span representing one **Assignment** handed to one **Worker** (`ctx_*`) linked under its Run Span.
- **LLM Token Span (`harness.llm.<model>`)**: Child OpenInference `LLM` span carrying `llm.token_count.*` (with `llm.token_count.total` summing disjoint `input + output + cache_read + cache_write`) when `--runtime` and `--session-id` resolve exact session logs (`cache_write` omitted when `null`, as in Antigravity transcripts).
- **First-Pass Clean (`first_pass_clean`)**: Merged with required checks green, zero `must-fix` findings across I4 review axes, zero retries, and zero linked revert/regression within `eval.defect_window_days`.
- **Accepted After Fix (`accepted_after_fix`)**: Merged after an I5 fix pass (with `fix-delta` clean) or within `retries.max_worker_retries`, with zero linked revert/regression within `eval.defect_window_days`.
- **Merged Unreviewed (`merged_unreviewed`)**: Merged without `review.md`; no `first_pass_clean` score is emitted.
- **Blocked or Abandoned (`blocked_or_abandoned`)**: Ended without merging (stopped, blocked on Owner, or closed PR). Excluded from escaped-defect counts.
- **Escaped Defect (`escaped_defect`)**: Merged with an unresolved `must-fix` item, or annotated in Phoenix as a post-merge revert or regression issue within `eval.defect_window_days`.
- **Harness Version**: The pair `(harness.commit, harness.config_hash)` identifying the exact `docs/agents/**` commit (the manifest in it pins the skill version) and SHA-256 hash of `docs/agents/harness.toml`.
- **Size Bucket**: Diff-churn tier (`xs`, `s`, `m`, `l`) bounded by `eval.size_bucket_xs_max`, `eval.size_bucket_s_max`, and `eval.size_bucket_m_max` in `harness.toml`.
- **Token Source (`harness.token.source`)**: Explicit provenance: `provider` (exact reported usage) or `unavailable` (no session logs found).
- **Code Annotation (`annotator_kind: "CODE"`)**: Deterministic span annotations sent automatically by `record`: `first_pass_clean`, `must_fix_count`, `retries_total`, `fix_passes`, and `fix_delta_verdict`.
- **Goal Eval Span (`harness.goal_eval`)**: `EVALUATOR` span for one judged grill, with the verdict, the kind of drift, where it began, and how many grill answers were guesses. It has only labels, numbers and ids. The quotes and the reason stay in `goal-eval.json` in the run folder.
- **Goal Kept (`goal_kept`)**: `LLM` annotation on that span: `kept` scores 1, `changed` and `no_goal` score 0, and `unclear` has no score. The Owner's own verdict is a `HUMAN` annotation with the same name, and `judge_right` says if the two agree.
- **Grill Guess Share (`grill_guess_share`)**: `CODE` annotation: the part of the grill answers that ended as `ASSUMPTION`.
- **Human Annotation (`annotator_kind: "HUMAN"`)**: Optional log-only annotation posted via `annotate`, validating `--category` against `eval.feedback_categories`. Never enters agent prompt context.
- **Token & KV Cache Effect**: Short note included on PRs editing skills or `docs/agents/roles/` stating whether the change grows prompt history or breaks prefix caching (append-only vs prefix-invalidating).

## Safety Rules

- `phoenix-bridge.mjs` runs a fail-closed privacy filter before calling `fetch`: forbidden key segments (`prompt`, `transcript`, `diff`, `content`, etc., including dotted attribute keys while allowing numeric `llm.token_count.*` and `harness.diff.lines_{added,deleted}`) and secret-shaped values (`sk-...`, `ghp_...`, `github_pat_...`, `AKIA...`, `Bearer ...`) abort the command with a non-zero exit code.
- `supervise-implement` I7 deletes run and notes folders only after `phoenix-bridge.mjs record` exits `0` and prints a confirmed `trace_id`.
- Evaluation tooling never auto-edits `docs/agents/harness.toml`; it only suggests `lm later "harness-retro: ..."` items for the Review Queue.
