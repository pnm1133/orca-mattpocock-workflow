# ADR 0008: replace agent-harness with skills of this plugin

- Status: accepted on 2026-12-31, implemented on 2027-01-02
  ([#51](https://github.com/pnm1133/orca-mattpocock-workflow/issues/51))

## Context

This repository depended on `agent-harness`, a separate repository with its own releases. It brought a
plugin that each clone and worktree installed, vendored files that copier updated, and a manifest that
pinned both. The panel also had its own detection and flows for harness repositories
([ADR 0002](0002-harness-repo-commands.md)). The Owner found this dependency too complex to manage.

The Matt Pocock skills are small and composable, and leave the user in control of the process.

## Decision

- This project stops using `agent-harness` completely.
- A new skill set, written for this plugin and kept in this repository, replaces it. The
  `agent-harness` skills are not moved or copied here.
- The project is a wrapper around the Matt Pocock skills and follows their philosophy: small,
  composable skills that do not own the process.
- The project has two parts:
  - **Skill set**: a plugin of skills that is installed on the machine.
  - **App**: the Orca plugin as it is today, a panel and its worker.
- There is no app server. An earlier version of this ADR moved the logic and the data into an MCP server
  that runs without Orca. The Owner dropped that on 2026-12-31, before any code was written.
- The logic stays free of the Orca API, so that a standalone app
  ([#12](https://github.com/pnm1133/orca-mattpocock-workflow/issues/12)) can use the same code later. This
  already holds for `src/core`, for `src/adapters`, and for `src/worker` except `main.ts`,
  `rpc-bridge.ts`, `workspace-resolver.ts` and `log.ts`.
- Tickets stay in the ticket backend.
- The boundary guard is dropped, not rewritten. GitHub branch protection stops direct pushes to
  `main`, and each agent CLI uses its own permission settings.
- The Factory is dropped, with its labels and badges in the panel.
- The Matt Pocock skills do the work. The skills of this project only take the input and start them, as
  Workflow help in the panel already shows: the plugin owns the first step, and every later step is a
  Matt Pocock command. There are two, `matt-feature` and `matt-bug` (the renamed `mattwf-dev-*` intake
  skills). Each files a raw ticket, and the user then types `/triage`.
- The interview, the build and the review stay with upstream. The panel keeps `/grill-with-docs` for the
  feature interview, and `/implement-spec` and `/implement` already run `code-review` at the end. No skill
  replaces the `supervise-*` chains. The full rules are in
  [#55](https://github.com/pnm1133/orca-mattpocock-workflow/issues/55).
- A third skill, `matt-grill`, is postponed to keep the migration simple. It would let the agent answer
  first and ask the Owner at most three questions. Its rules are in
  [#54](https://github.com/pnm1133/orca-mattpocock-workflow/issues/54).
- The panel treats a repository that still has `agent-harness` files as a normal repository. It copies the
  Matt Pocock commands and the skills of this project, and no longer detects the harness. Other
  repositories keep their harness files. The full rules are in
  [#56](https://github.com/pnm1133/orca-mattpocock-workflow/issues/56).
- The app keeps its data where it is today: the ticket cache in plain files
  ([ADR 0001](0001-directory-snapshot-library.md)), and the view preferences and the last used skill
  command style in Orca plugin storage. See [#57](https://github.com/pnm1133/orca-mattpocock-workflow/issues/57).
- The skills and the app do not know about any memory tool. The full rules are in
  [#61](https://github.com/pnm1133/orca-mattpocock-workflow/issues/61).
- The project follows the latest version of the Matt Pocock skills without a pin. The user installs and
  updates them. The full rules are in
  [#64](https://github.com/pnm1133/orca-mattpocock-workflow/issues/64).
- The panel installs, updates and removes the skills. It never overwrites or deletes a skill that the user
  changed without asking. The full rules are in
  [#69](https://github.com/pnm1133/orca-mattpocock-workflow/issues/69).
- The harness goes away in five steps: the rename of the two skills, the panel and the worker, update
  and remove in the installer, the protection of `main` on GitHub, and last the harness files. The
  full rules are in [#71](https://github.com/pnm1133/orca-mattpocock-workflow/issues/71).

## Considered options

- **Move `agent-harness` into this repository.** It removes the second repository but keeps the
  complexity. It would also publish code from a private repository in this public one.
- **Keep the pinned plugin.** Every harness release still needs an update and a new install here.
- **An MCP app server outside Orca.** It frees the logic from Orca, but the panel would be its only caller
  until a standalone app exists. Its cost comes at once: users need Node on the machine, only macOS is
  tested, and the server needs its own start, stop and update. The answers in
  [#58](https://github.com/pnm1133/orca-mattpocock-workflow/issues/58),
  [#60](https://github.com/pnm1133/orca-mattpocock-workflow/issues/60),
  [#68](https://github.com/pnm1133/orca-mattpocock-workflow/issues/68) and
  [#70](https://github.com/pnm1133/orca-mattpocock-workflow/issues/70) belong to this option.
- **Skills with their own process**, such as a grill or a review by a worker of another provider. They
  repeat what the Matt Pocock skills do and need their own upkeep.

## Consequences

- The harness files and checks are gone from this repository, and ADR 0002 is superseded. The check is
  `pnpm typecheck && pnpm test`.
- What the harness provides today, such as worker roles and the integrity checks, is gone unless a
  later decision brings it back.
- `main` is protected on GitHub since 2027-01-02
  ([#86](https://github.com/pnm1133/orca-mattpocock-workflow/issues/86)). The rules also apply to
  administrators, because agents use the account of the Owner.
- Nothing replaces the guard for destructive commands on the machine itself.
- `factory-claimed` no longer says that a ticket is in progress, so the work progress rule of #42 loses
  that signal. Linked pull requests and branch names stay.
- The user still needs Orca to see the app. #12 stays open for that.
- The user answers the whole feature interview, because `/grill-with-docs` has no limit on its questions.
- No model of another provider looks at the interview or the review. The user can still ask for it.
- When upstream renames a skill, the command that the panel copies is broken until the next release here.
