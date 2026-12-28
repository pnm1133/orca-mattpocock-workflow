# Add-on: run evaluation

On when `addons.run_eval` is set in [project.toml](../project.toml). It judges if the grill kept the Owner's goal, and records each finished run in Arize Phoenix before the run folder is deleted. Terms and commands: [eval.md](../eval.md).

## At the plan review

Before the build, run the goal judge on the run folder. It needs `brief.md`, `ledger.md` and `spec.md`:

```sh
node scripts/harness-eval/goal-eval.mjs run --run-dir ~/.cache/<repo.slug>/runs/<slug> [--harness-version <version>]
```

It asks a fresh `claude` session without tools three times (about 0.09 dollars of API price with `sonnet`), checks that the quotes it gives are real, and posts `goal_kept` to Phoenix.

| Verdict | Do this |
| --- | --- |
| `kept` (exit `0`) | Go on |
| `changed` | A must-fix of the plan review: change the spec back to the goal |
| `no_goal` | Stop and ask the Owner for the result they want. The run should have stopped before the grill |
| `unclear` | The votes did not agree. Rely on the goal check of the plan reviewer |

Log `goal-judge: <verdict> | <votes>` in `ledger.md`. Exit `2` means that something failed. A verdict that is already printed still counts, for example when Phoenix is down. With no verdict, log `goal-judge: not run | <reason>` and go on with the plan reviewer alone.

When the Owner disagrees with the judge, record it, so that the judge can be measured too: `node scripts/harness-eval/goal-eval.mjs owner --run-dir <folder> --verdict <kept|changed|no_goal>`.

## After the PR is merged

1. Run `node scripts/harness-eval/phoenix-bridge.mjs record --run-dir ~/.cache/<repo.slug>/runs/<slug> --pr <n>` (where `<repo.slug>` is `repo.slug` in [project.toml](../project.toml)).
2. Check that it exits `0` with a confirmed `trace_id`.
3. Only then delete `~/.cache/<repo.slug>/runs/<slug>/` and `~/.cache/<repo.slug>/notes/<slug>/`.

This step is fail-closed: never delete the folders when `record` fails or drops the record.
