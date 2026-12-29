# Harness Boundaries & Anti-Tampering Policy

Pre-action hard boundaries, resource caps, post-action verification sensors, and anti-reward-hacking controls. All tunable limits live in [harness.toml](harness.toml) under `[boundaries]`; repository-specific commands and base branch live in [project.toml](project.toml).

## 1. Hard Pre-Action Boundaries

The boundary guard (`boundary-guard.mjs`) is **app-level pre-action command and write enforcement**, not OS, container, or microVM isolation. It rejects disallowed commands and writes before execution (via the `PreToolUse` hooks below and CLI enforcement):

- **Production Databases**: Never connect to, dump, restore, or run destructive SQL against production databases (`PROD_DATABASE_URL`, `PRODUCTION_DB`, remote non-loopback URIs, or DB clients without an explicit loopback `-h`/`--host` or URI in `boundaries.allowed_network_hosts`).
- **Protected Branches (`boundaries.protected_branches`)**: Never force-push (`--force`, `-f`, `--force-with-lease`, `+<ref>`), delete (`--delete`, `:<branch>`, `git branch -D`), or push directly to any branch listed in `boundaries.protected_branches` or `repo.base_branch`. All changes land through feature/integration branches and PR review.
- **Unauthorized Network Calls (`boundaries.allowed_network_hosts`)**: Raw network tools (`curl`, `wget`, `nc`, `ncat`, `ssh`, `scp`, `sftp`, `rsync`, `telnet`, `ftp`, or inline script HTTP/socket requests) are restricted to hosts in `boundaries.allowed_network_hosts` (`127.0.0.1`, `localhost`, `::1`). Claude Code also denies every `curl` and `wget` in `.claude/settings.json`, because the guard does not read a `curl -K` config file. To call a local server, use `fetch` in Node.
- **Human/Owner PR Merge Gate**: Agents never run `gh pr merge` (blocked unless `HARNESS_ALLOW_PR_MERGE=1` is explicitly set by the Owner). Final Spec approval and PR merge remain strictly Human/Owner gates.

### Hooks per CLI

All three hooks call `scripts/harness-eval/boundary-guard.mjs` and apply the same rules.

| CLI | Hook file | Checked tools | Needed on each machine |
| --- | --- | --- | --- |
| Claude Code | `.claude/settings.json` | `Bash`, `Write`, `Edit`, `MultiEdit` | Nothing |
| Codex | `.codex/hooks.json` | `Bash`, `apply_patch` | In each clone, trust the project, then trust the hook in `/hooks`. Repeat when the hook definition changes. |
| agy | `.agents/hooks.json` | `run_command`, `write_file`, `edit_file` | Nothing in the CLI. The Antigravity App needs the workspace to be trusted. |

- agy reads one hook file per project. A project may add its own hook groups to `.agents/hooks.json` next to `harness-boundary-guard`. A call must pass every group. `install-plugins.mjs` restores the harness group and keeps the others.
- Codex skips an untrusted hook and still runs the call, including in `codex exec`.
- Codex linked worktrees use the hook file and trust of the main checkout, so update the main checkout too. The hook then runs the guard of the worktree, so a worktree with a guard from before `--confirm-decision` blocks every checked call until you merge the base branch into it. A worktree whose branch has no `.codex/` folder gets no hook.
- A broken guard blocks the call: its file is missing or empty, it cannot start, it fails, it cannot read the payload, it ends without a decision, or it does not answer within 20 seconds. The hook command passes `--confirm-decision`, and accepts only the exit code 42 that the guard then gives after a decision. The limit counts only the check of one call, which normally takes about 0.1 seconds. It is in the hook command (`alarm 20`, so `perl` is needed) and must stay below the hook `timeout`, because a hook that times out lets the call through in all three CLIs.
- Text sent to a process that is already running (Codex `write_stdin`, agy `manage_task`) and MCP tools are not checked.
- The write lock in section 3 needs a role. The hook reads `HARNESS_ROLE` from the environment the CLI was started with; exporting it later in a tool call has no effect.

## 2. Resource Caps (Runtime vs. Coordinator Enforcement)

| Key | Enforcement | Purpose |
| --- | --- | --- |
| `boundaries.max_turns` | Runtime (`maxTurns` on subagent definitions) + Coordinator (worker specs) | Caps reasoning turns per single worker or subagent invocation. |
| `boundaries.timeout_secs` | Coordinator (`orchestration.md` & worker specs) + Post-run audit + Runtime (`land-branch.mjs`) | Caps wall-clock duration for a single worker or session run before escalation, and for each project check that `land-branch.mjs` runs. |
| `boundaries.command_timeout_secs` | Runtime (`execFileSync` / `AbortSignal` in verification scripts) | Bounds every verification subprocess so hung checks fail fast. |
| `boundaries.token_budget` | Coordinator (worker escalation cap) + Post-run token check | Caps new tokens (input, output and cache writes, not cache reads) per worker run before stopping and escalating. |

## 3. Immutable Eval Paths & Anti-Tampering

- **Protected Paths (`boundaries.protected_eval_paths`)**: Lists immutable verification scripts, manifests, boundary policies, and [reviewer.md](roles/reviewer.md) files that `builder` and `fe-dev` roles MUST NOT modify.
- **Pre-Action Write Lock**: Write/edit tool calls and shell write commands targeting `boundaries.protected_eval_paths` are blocked fail-closed when the active role is `builder` or `fe-dev` (or under strict boundary mode).
- **Post-Action Integrity (`commands.integrity_check`)**:
  - Verifies SHA-256 hashes and symlink targets against `docs/agents/harness-manifest.json`.
  - Rejects `builder`/`fe-dev` diffs touching `boundaries.protected_eval_paths` and scans test diffs for reward-hacking bypasses (added `.skip(`, `{ skip: true }`, or `process.exit(0)`).
  - Verifies raw run logs (`ledger.md` and `review.md`) so `builder`/`fe-dev` IDs are strictly disjoint from independent `reviewer` IDs, at least one reviewer ran on a model that no builder used (when `review.spec_reviewers` is 2), and required review axes exist before PR readiness.

## 4. Post-Action Verification Sensors

- **Fast Post-Edit Check**: Runs syntax checks, JSON/TOML parsing, and `[boundaries]` config validation on every write/edit without failing on incomplete worktree manifest drift.
- **Full Gate (`commands.check`)**: Runs all static sensors, manifest/diff integrity checks, and the full test suite before any branch is marked done or merged.
- **Landing (`land-branch.mjs`)**: Lands one worker branch on the checked-out integration branch. It stops at the first step that fails and puts the integration branch back, so a merge with a failing check is never pushed. Only a failed `push` keeps the merge, because its checks passed.

  ```sh
  node scripts/harness-eval/land-branch.mjs --branch <worker-branch> --role <builder|fe-dev> [--no-push]
  ```

  | Step | What passes |
  | --- | --- |
  | `start` | Clean worktree, on a branch that is not protected, `commands.check` is set |
  | `integrity` | The branch changes no `boundaries.protected_eval_paths` and adds no test bypass |
  | `merge` | No conflict |
  | `check` | `commands.check`, and `commands.ui_check` when the branch touches `paths.ui` |
  | `push` | Pushes to the same branch on `origin`. Skipped with `--no-push` or when `docs.landing` lists more checks |
