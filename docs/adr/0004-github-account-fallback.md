# ADR 0004: use another signed-in `gh` account when the active one cannot see the repository

- Status: accepted for #9 (the maintainer chose automatic account detection)

## Context

`gh` can hold several accounts for one host, but every command runs as the active one. A repository
that only another account can see fails **GitHub repository reachable**, while **gh signed in**
passes. `gh auth switch` changes global state that the user's terminals and agents share.

## Decision

The plugin may read the token of a non-active account (`gh auth token --user`) and use it for its
own `gh` commands on one repository.

- The active account is tried first. Another account is tried only after the active one gets "not
  found" or "access denied". Network errors, timeouts and rate limits never switch.
- The token goes only into the `GH_TOKEN` environment variable of the child process. It is never put
  in arguments, logs, errors, the snapshot cache or panel data.
- The choice is kept in memory, per `owner/name`. It is resolved again after an access failure under
  the chosen account, and on every environment check.
- A `GH_TOKEN` or `GITHUB_TOKEN` set by the user wins; nothing is switched.
- The plugin never runs `gh auth switch` or `gh auth login`.
- A `gh` that cannot list accounts or print a token per account behaves as before.

## Consequences

- The "current user" in snapshots, and the author of every write, is the chosen account. The
  Environment tab names it.
- Access is decided by read access. An account that can read but not write stays chosen.
- `gh` and `git` commands that agents run in terminals still use the active account.
- A user with several accounts cannot pin one in the panel. Setting `GH_TOKEN` is the override.
