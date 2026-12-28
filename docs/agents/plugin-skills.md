# Plugin skills

The skills this harness uses come from two plugins, not from files in this repo. `plugins` in `docs/agents/harness-manifest.json` pins both, and `.claude/settings.json` turns them on for Claude.

| Plugin | Skills | Pin |
| --- | --- | --- |
| `agent-harness` | `supervise-auto`, `supervise-grill`, `supervise-implement`, `check-plan`, `zoom-out`, `ai-feature-gate`, `git-review-gate`, `push-code`, `plain-docs`, `map-flow`, `diagram-design-system`, `jira-ticket-analysis`, `china-market-radar`, `unknown-knowledge-handler` | The release tag with the same version as the harness docs in this repo |
| `mattpocock-skills` | The Matt Pocock skills, such as `tdd` and `grilling` | One upstream commit |

`.agents/skills/` and `.claude/skills/` hold only skills about this project.

`skills.source` in `docs/agents/project.toml` says where an agent gets these skills. With `"plugin"`, or no value, follow the whole page. With `"machine"`, follow only [Skills from the machine](#skills-from-the-machine).

## Install

Run in every clone and worktree, and again when a pin changes:

```sh
node scripts/harness-eval/install-plugins.mjs
```

Claude installs at project scope, so each clone and worktree needs its own install, in each Claude profile (`CLAUDE_CONFIG_DIR`) that does not share its `plugins/` folder. agy and Codex install for the whole machine, so all projects share the version that was installed last. The `agent-harness` repository is private, so `git` needs access to it.

Check that the installed skills match this repo:

```sh
node scripts/harness-eval/install-plugins.mjs --check --claude --agy
```

Name every CLI the run uses (`--claude`, `--agy`, `--codex`), the workers' CLI too. A Claude supervisor with agy workers needs both flags above.

When the check fails because another project uses another harness version, update the older project, or run the install command again before you work in this one.

## Personal copies are off in this repo

A machine may also have its own copy of a plugin skill, such as `~/.claude/skills/tdd`. Agents would then see the skill twice, maybe in two versions. This repo turns the personal copy off by name and never deletes it, so other projects still have it:

- **Claude**: `skillOverrides` in `.claude/settings.json`.
- **agy**: `exclude` in `.agents/skills.json`. Run `/skills reload` or restart to apply a change.

`install-plugins.mjs` writes both lists from the manifest. It leaves out a name that this repo uses for its own skill. Codex has no such list here.

## Load a skill

Harness docs name a skill by its bare name, such as `tdd`. Load it with the skill tool under its full name. The prefix picks the pinned version:

| CLI | Harness skill | Matt Pocock skill |
| --- | --- | --- |
| Claude | `agent-harness:zoom-out` | `mattpocock-skills:tdd` |
| agy | `agent-harness:zoom-out` | `mattpocock-skills:<group>:<name>`, such as `mattpocock-skills:engineering:tdd` or `mattpocock-skills:productivity:grilling` |

In agy, `/skills` shows the exact names.

Some skills are user-invoked, such as `ask-matt`, `to-spec`, `to-tickets`, `retro`, `check-plan` and `supervise-auto`, so your skill tool does not offer them. Find `<name>/SKILL.md` under `<plugin root>/skills/` and follow it. The plugin root is:

- **Claude**: `installPath` of `<plugin>@<marketplace>` in `claude plugin list --json`.
- **agy**: `~/.gemini/config/plugins/<plugin>`.
- **Codex**: `plugins/cache/<marketplace>/<plugin>/<version>` under `CODEX_HOME` (`~/.codex` by default).

Finding `supervise-auto` this way is for reading its shared parts, such as Pin. Only the Owner starts a run with it, by typing its command.

These settings in the skill folder keep `supervise-auto` from being offered to the model:

| CLI | Setting |
| --- | --- |
| Claude | `disable-model-invocation: true` in `SKILL.md` |
| Codex | `policy.allow_implicit_invocation: false` in `agents/openai.yaml` |
| agy | The same key as Claude. The agy docs do not list it |

Tested on 2026-12-27 with a renamed copy of the skill in a real session of each CLI (agy 1.6.4): the model was not offered the skill, and its command still started it.

If a plugin is missing, report that the install command above has not been run on this machine, and stop.

## Skills from the machine

With `skills.source = "machine"`, this repo pins no plugin. The skills are the personal copies that a tool such as CC Switch puts in the skill folder of each CLI:

- **Claude**: `skills/` under `CLAUDE_CONFIG_DIR` (`~/.claude` by default).
- **agy**: `~/.gemini/config/skills/`.
- **Codex**: `skills/` under `CODEX_HOME` (`~/.codex` by default).

Load a skill by its bare name, such as `tdd` or `zoom-out`, without a plugin prefix. Find a user-invoked skill at `<skill folder>/<name>/SKILL.md`.

After you change `skills.source`, run `node scripts/harness-eval/install-plugins.mjs` once and commit the settings files. In this mode it installs nothing. It removes the pins and the "off" lists from this repo, and then does the check. A new clone or worktree needs no install.

The check is the same command as above, with `--check`. It fails when a skill is missing, or when a harness skill differs from the version of the harness docs in this repo. It does not compare the Matt Pocock skills, only their names. When it fails, the Owner updates the skills in the tool that manages them, from the repo and tag that the message names.

Uninstall the `agent-harness` and `mattpocock-skills` plugins from agy and Codex on that machine when no other project pins them. Otherwise those CLIs show each skill twice.
