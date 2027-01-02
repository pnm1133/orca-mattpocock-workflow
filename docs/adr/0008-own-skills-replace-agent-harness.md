# ADR 0008: replace agent-harness with skills of this plugin

This repository depended on `agent-harness`, a separate repository with its own releases, an installed
plugin, vendored files and a manifest that pinned both. The Owner found it too complex to manage. Since
2027-01-02 the project does not use it
([#51](https://github.com/pnm1133/orca-mattpocock-workflow/issues/51)). The project is a thin wrapper around the
Matt Pocock skills and follows their philosophy: small, composable skills that do not own the process.

- **Two skills only.** `matt-feature` and `matt-bug` file a raw ticket. Every later step, including the
  interview, the build and the review, is an upstream command
  ([#55](https://github.com/pnm1133/orca-mattpocock-workflow/issues/55)). `matt-grill` is postponed
  ([#54](https://github.com/pnm1133/orca-mattpocock-workflow/issues/54)).
- **No version pin.** The project follows the latest Matt Pocock skills, and the user installs and updates
  them ([#64](https://github.com/pnm1133/orca-mattpocock-workflow/issues/64)).
- **No harness detection.** A repository that still has harness files is a normal repository for the panel
  ([#56](https://github.com/pnm1133/orca-mattpocock-workflow/issues/56)).
- **No memory tool.** The skills and the app do not know about one
  ([#61](https://github.com/pnm1133/orca-mattpocock-workflow/issues/61)).
- **No boundary guard.** GitHub protects `main` instead, also from administrators, because agents use the
  account of the Owner ([#86](https://github.com/pnm1133/orca-mattpocock-workflow/issues/86)).
- **Logic stays free of the Orca plugin API**, so that a standalone app
  ([#12](https://github.com/pnm1133/orca-mattpocock-workflow/issues/12)) can use the same code later.

## Considered options

- **Copy supervise commands in harness repositories.** We did this: the panel detected the harness and copied
  `/supervise-*` commands, with its own Workflow help and Factory badges. Dropped together with the harness.
  It had to follow each harness release, and it copied commands that a repository with an older harness did
  not have (#56).
- **Keep the pinned plugin.** Every harness release needs an update and a new install here.
- **Move `agent-harness` into this repository.** It keeps the complexity, and it would publish code from a
  private repository in this public one.
- **An MCP app server outside Orca.** The panel would be its only caller until a standalone app exists, but its
  cost comes at once: users need Node, only macOS is tested, and the server needs its own start, stop and
  update. Its design is in [#58](https://github.com/pnm1133/orca-mattpocock-workflow/issues/58),
  [#60](https://github.com/pnm1133/orca-mattpocock-workflow/issues/60),
  [#68](https://github.com/pnm1133/orca-mattpocock-workflow/issues/68) and
  [#70](https://github.com/pnm1133/orca-mattpocock-workflow/issues/70).
- **Skills with their own process**, such as a grill or a review by a worker of another provider. They
  repeat what the Matt Pocock skills do and need their own upkeep.

## Consequences

- Nothing replaces the guard for destructive commands on the machine itself.
- The user answers the whole feature interview, because `/grill-with-docs` has no limit on its questions.
- No model of another provider looks at the interview or the review. The user can still ask for it.
- When upstream renames a skill, the command that the panel copies is broken until the next release here.
