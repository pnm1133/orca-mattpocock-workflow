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
  frontend and the skills reach it through MCP, so the logic and the database have no hard dependency
  on Orca.
- For now the frontend stays where it is: a panel of the Orca plugin. A local web page or MCP Apps can
  come later on the same app server.
- The database holds only the basic data the app needs. Tickets stay in the ticket backend. Memory
  belongs to Light mem (`lm`), not to the database.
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
- Everything the app takes from Orca today needs another source or becomes optional: the current
  workspace, plugin storage and settings, detection of running agents, and worktree creation.

## Open questions

This ADR does not settle these. The wayfinder map for #51 does:

- How the skill set is installed, updated and removed on the machine, and for which agent CLIs.
- How the app server starts and stops, and how it limits access to local callers.
- Which data counts as basic app data, and whether it needs a database engine. ADR 0001 rejects SQLite
  and any embedded database for the ticket cache.
- What the skills save to and read from Light mem.
- Whether the skills need the MCP server, or also work without the app.
- The order of the refactor.
