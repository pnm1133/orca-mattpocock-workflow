# ADR 0008: replace agent-harness with skills of this plugin

- Status: accepted on 2026-12-31, not implemented

## Context

This repository depends on `agent-harness`, a separate repository with its own releases. It brings a
plugin that each clone and worktree installs, vendored files that copier updates, and a manifest that
pins both. The panel also has its own detection and flows for harness repositories
([ADR 0002](0002-harness-repo-commands.md)). The Owner finds this dependency too complex to manage.

The Matt Pocock skills are small and composable, and leave the user in control of the process.

## Decision

- This project stops using `agent-harness` completely.
- A new skill set, written for this plugin and kept in this repository, replaces it. The
  `agent-harness` skills are not moved or copied here.
- The project is a wrapper around the Matt Pocock skills and follows their philosophy: small,
  composable skills that do not own the process.
- The project has two parts:
  - **Skill set**: a plugin of skills that is installed on the machine.
  - **App**: an app server that holds the logic and the database, and a frontend that the user works
    in. It is not called "backend", because that word means the ticket backend here (GitHub, GitLab,
    Gitea or local Markdown).
- The app server takes over from the Orca plugin worker. It is an MCP server that runs without Orca. The
  frontend reaches it through MCP, so the logic and the database have no hard dependency
  on Orca.
- For now the frontend stays where it is: a panel of the Orca plugin. A local web page or MCP Apps can
  come later on the same app server.
- The database holds only the basic data the app needs. Tickets stay in the ticket backend.
- The boundary guard is dropped, not rewritten. GitHub branch protection stops direct pushes to
  `main`, and each agent CLI uses its own permission settings.
- The Factory is dropped, with its labels and badges in the panel.
- In a feature grill, agents answer first. The Owner gets at most three questions, only where a wrong
  guess is hard to undo, and approves a short summary before the spec is written. The full rules are in
  [#54](https://github.com/pnm1133/orca-mattpocock-workflow/issues/54).
- The skill set has four skills: `matt-feature` and `matt-bug` (the renamed `mattwf-dev-*` intake
  skills), `matt-grill` for the feature grill, and `matt-review`, which has a model from another
  provider review a branch or pull request and only reports. The build stays with upstream
  `/implement-spec` and `/implement`, and no skill replaces the `supervise-*` chains. The full rules are
  in [#55](https://github.com/pnm1133/orca-mattpocock-workflow/issues/55).
- The panel treats a repository that still has `agent-harness` files as a normal repository. It copies the
  Matt Pocock commands and the skills of this project, and no longer detects the harness. Other
  repositories keep their harness files. The full rules are in
  [#56](https://github.com/pnm1133/orca-mattpocock-workflow/issues/56).
- The app server keeps its data (the ticket cache, the view preferences and the last used skill command
  style) in plain files, not in SQLite. The full rules are in
  [#57](https://github.com/pnm1133/orca-mattpocock-workflow/issues/57).
- The Orca plugin only passes calls on. It sends what only Orca knows (the workspace, its settings, the
  running agents), and every call names its folder. The app server creates worktrees through the `orca`
  command. The full rules are in
  [#58](https://github.com/pnm1133/orca-mattpocock-workflow/issues/58).
- In the first version only the Orca plugin calls the app server. The skills do not need it, so the plugins
  for the agent CLIs contain only skills. The full rules are in
  [#68](https://github.com/pnm1133/orca-mattpocock-workflow/issues/68).
- One setting in the panel controls the app server: Off, When needed (the default) or With the computer.
  There is one app server per user account, and only that account can call it. The full rules are in
  [#60](https://github.com/pnm1133/orca-mattpocock-workflow/issues/60).
- The skills and the app do not know about any memory tool. The full rules are in
  [#61](https://github.com/pnm1133/orca-mattpocock-workflow/issues/61).
- The project follows the latest version of the Matt Pocock skills without a pin. The user installs and
  updates them. The full rules are in
  [#64](https://github.com/pnm1133/orca-mattpocock-workflow/issues/64).

## Considered options

- **Move `agent-harness` into this repository.** It removes the second repository but keeps the
  complexity. It would also publish code from a private repository in this public one.
- **Keep the pinned plugin.** Every harness release still needs an update and a new install here.

## Consequences

- Until the replacement is built, the current harness files, checks and ADR 0002 stay in force. The
  change that removes harness support from the panel also marks ADR 0002 as superseded.
- What the harness provides today, such as worker roles and the integrity checks, goes away unless a
  later decision brings it back.
- `main` has no protection on GitHub yet (checked on 2026-12-31). It must be on before the guard goes.
- Nothing replaces the guard for destructive commands on the machine itself.
- `factory-claimed` no longer says that a ticket is in progress, so the work progress rule of #42 loses
  that signal.
- An Orca panel runs in an iframe without network access, so it cannot call the MCP server itself.
  The plugin worker becomes a thin adapter: it takes the panel's `orca.plugin.request` calls and
  forwards them over MCP.
- While the panel is the only frontend, the user still needs Orca to see the app. Only the app server
  and the skills are free of it, so #12 stays open.
- While the app server is off, the panel has no tickets to show.
- The app server needs Node on the machine, because the runtime of Orca cannot start it. It keeps running
  when Orca quits. Both are tested on macOS only, so the first version is promised for macOS only. See
  [#70](https://github.com/pnm1133/orca-mattpocock-workflow/issues/70).
- When upstream renames a skill, the command that the panel copies is broken until the next release here.

## Open questions

This ADR does not settle these. The wayfinder map for #51 does:

- How the skill set and the app server are installed, updated and removed
  ([#69](https://github.com/pnm1133/orca-mattpocock-workflow/issues/69)).
- What goes away with the harness here, and in which order
  ([#71](https://github.com/pnm1133/orca-mattpocock-workflow/issues/71)).
