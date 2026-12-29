# Orca Orchestration

Conventions for assigning work to the harness worker roles (`architect`, `builder`, `fe-dev`, `reviewer`, `pm`) through Orca. Applies both under the `supervise-*` skills and whenever you invoke `/orchestration` directly. Names such as `repo.slug` are keys in [project.toml](project.toml), and limits such as `retries.max_worker_retries` are keys in [harness.toml](harness.toml).

## 1. Load the Orca skill first

Load the global `orchestration` skill and run `ORCA skills get orchestration` before running any Orca command (`ORCA` is the executable resolved by that skill). Load conditional Orca guides on demand with:

```text
ORCA skills get orchestration --reference references/<name>.md
```

Common references: `parallel-start`, `messaging-and-gates`, `recovery-and-cleanup`, `worker-teardown`.

## 2. Run files outside the repo

Keep all temporary **Assignment** files outside the working tree so `git status` stays clean. Write all spec, reply, and run files with file-write tools only; never use shell heredocs (`<<`) or here-strings (`<<<`).

- `~/.cache/<repo.slug>/runs/<slug>/`: worker spec files (`<role>-<n>.md`), parallel receipts (`<role>-<n>.receipt`), reply bodies (`reply-<round>.md`), and (under `supervise-*`) `brief.md`, `ledger.md`, `review.md`.
- `~/.cache/<repo.slug>/notes/<slug>/`: exploration notes written by `architect` (`mode: explore`).

## 3. Worker spec file shape

Copy [worker-spec.template.md](worker-spec.template.md) to the run folder and fill `{role}`, `{mode_or_axis}` / `{mode_or_axis_value}`, and `{role_inputs}` with pointers only (paths, issue numbers, branch names); never repeat instructions already in the role file. Replace `{addon_lines}` with the "Worker spec line" of every add-on that is on and has one, copied word for word; remove the placeholder when there is none.

Worker dispatches propagate `HARNESS_ROLE={role}` and obey `docs/agents/boundaries.md` and `[boundaries]` in `docs/agents/harness.toml`:

- **Resource caps**: `boundaries.max_turns`, `boundaries.timeout_secs`, `boundaries.command_timeout_secs`, and `boundaries.token_budget` (coordinator-enforced for Orca workers: workers stop and escalate to the coordinator if any cap is reached, and post-run checks inspect token logs against `boundaries.token_budget` when a run folder is passed).
- **Protected paths & separation**: `builder` and `fe-dev` workers MUST NOT modify `boundaries.protected_eval_paths` or self-certify `done`.

## 4. Start commands and workspaces

`[workers]` in `docs/agents/harness.toml` sets the `<agent>` and `<model>` of each role as `"<agent>/<model>"`, split at the first `/`. Take the first of these that is set:

1. the agent or model the Owner names for this run,
2. the key of the role: `workers.architect`, `workers.builder`, `workers.fe_dev`, `workers.reviewer` or `workers.pm`,
3. `workers.default`,
4. the supervisor, the session that started the run: the CLI you run in (such as `claude`, `codex` or `antigravity`) and your own model.

Always pass a full model id, not an alias such as `opus`. When only the agent is known, use the default that `ORCA agent models --agent <agent>` marks. When a configured agent or model is not available, stop and tell the Owner instead of picking another.

When `review.spec_reviewers` is 2, the **second `spec` reviewer** (during `implement`) runs on a model that no `builder` or `fe-dev` of the run used, because two different models find more bugs together. Use `workers.second_spec_reviewer`. When it is empty, pick one from `ORCA agent models`: a model about as strong as yours, from another provider if there is one, never a small or fast one. The same model through another CLI does not count. If there is none, keep any PR draft and escalate to the Owner.

Write the model of every worker on its dispatch line in `ledger.md` (`model=<model>`). `commands.integrity_check` fails when a model is missing or, with two `spec` reviewers, when no reviewer ran on another model than the builders. Outside Orca, set the model of each subagent the same way.

| Role & mode/axis | Workspace & command |
| --- | --- |
| `architect` (`grill`, `explore`, `audit`), `fe-dev` (`design`, `audit`), `reviewer` (`plan`, `spec`, `standards`, `architecture`, `fix-delta`), `pm` (`status`, `release`, `triage`, `classify`), `builder` (`merge-conflict`) | `ORCA orchestration worker-start --environment local --agent <agent> --model <model> --worktree current --task-title "<role>-<mode/axis> <slug>" --spec-file <spec>` |
| `builder` (`ticket`, `bug`, `diagnose`, `prototype`), `fe-dev` (`ticket`, `bug`, `diagnose`, `prototype`) | Same, with `--worktree new-child --name <slug> --base-branch <integration>` |

## 5. Concurrency and wake loop

- Run at most **one writing worker** on `--worktree current` at a time.
- Run read-only `reviewer` workers in parallel on `--worktree current` (one fresh worker per axis, and `review.spec_reviewers` on `spec`).
- Run at most **`concurrency.max_parallel_builders`** `builder`/`fe-dev` workers in parallel by default on `--worktree new-child` (configured in `docs/agents/harness.toml`; each child worktree builds its own `paths.build_output`, so exceeding the cap can fill the disk). Load `parallel-start` first, save each start's receipt to `<role>-<n>.receipt`, and read its dispatch id from there because parallel output finishes out of order.
- After starting workers, record their dispatch ids (Orca's id for each **Assignment**; if keeping a ledger) and end your turn. Orca wakes you on questions or `worker_done`.

## 6. Replies, retries, events, and cleanup

- **Questions**: write your answer to `reply-<n>.md`, send via `ORCA orchestration reply --id <message_id> --body-file <path>`, and end your turn.
- **Pre-merge & post-run gates**: land every `builder` or `fe-dev` branch with `land-branch.mjs` ([boundaries.md](boundaries.md) §4), which runs `commands.integrity_check`'s diff rules and `commands.check` itself rather than trusting worker self-reports, and pushes only when both pass. The one exception is a branch that a `builder` (`merge-conflict`) already merged: run `commands.integrity_check` on the merged range, `commands.check`, and any `docs.landing` or `commands.ui_check` checks yourself before the push. Before marking a PR ready, run `commands.integrity_check` on the run folder to verify `ledger.md` + `review.md` Builder != Verifier separation and `boundaries.token_budget` compliance. Never run `gh pr merge` or force-push `boundaries.protected_branches` (`repo.base_branch`); final PR merge is strictly a Human/Owner Gate.
- **Retry**: if a worker fails or leaves work unfinished (including `merge-conflict`), send up to `retries.max_worker_retries` follow-up(s) with `ORCA orchestration send --to dispatch:<id>` (from `docs/agents/harness.toml`). For a failed `fix-delta` loop, follow `review.max_fix_delta_passes` instead (not `retries.max_worker_retries`). If it still fails, record it as blocked, keep any PR draft, and escalate to the Owner.
- **Memory events**: when `addons.light_mem` is set, follow its "during a run" rules for failed workers, late review findings and reverts.
- **Cleanup**: right after each merged branch lands, release its child worktree (load `recovery-and-cleanup`), remove its `paths.build_output` folders, and delete the merged branch rather than deferring cleanup to the end of the run.
- **End-of-run review & retro**: follow the "end of run" part of every add-on that is on.
- **Run folders**: after the PR is merged, when `addons.run_eval` is set, record the run first and delete the folders only as that file says. Otherwise delete `~/.cache/<repo.slug>/runs/<slug>/` and `~/.cache/<repo.slug>/notes/<slug>/`.

## 7. Working across submodules

When `addons.submodules` is set, follow that file. Otherwise this section does not apply.
