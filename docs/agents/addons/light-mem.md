# Add-on: Light mem (`lm`)

On when `addons.light_mem` is set in [project.toml](../project.toml). It gives workers the project's past Lessons and Rules, and saves new ones. Limits named `memory.*` and `guards.*` live in [harness.toml](../harness.toml).

Workers read only this file. The supervisor also reads [light-mem-supervisor.md](light-mem-supervisor.md).

## Worker spec line

Add this line to every worker spec file:

```text
Before `worker_done`, `agy` **Workers** call MCP `useful` on each **Lesson** used (or note none used); see `docs/agents/addons/light-mem.md`.
```

## Every worker

- Run `lm search <words>` (`memory.search_query_words_min`–`memory.search_query_words_max` words) before unfamiliar code or after a failure.
- Save 0 to `memory.max_lessons_per_worker` concise Lessons (`lm save "..." --tags <...> --paths <...>`) before finishing.
- For citations, `agy` workers must call MCP `useful` on each Lesson they used before `worker_done`, because `agy` `Stop` carries no assistant text. Claude and Codex workers include `used: <ids>` (or `used: none`) in their report.

Workers receive active Rules from `SessionStart` and prompt-matched Lessons from `UserPromptSubmit` / `PreInvocation` automatically, so no manual memory injection step is needed.

## `pm`

Load the `lm` skill. Extra data sources: `lm stats`, `lm review --json`, `lm later list`, `lm search <words>`.

- `status`: also report pending `lm review` items and open Braindumps.
- `triage`: also inspect Braindumps (`lm later list`) and `lm review --json`. For any active **Ignored Rule** or `guarded_rules[]` entry, follow **Guard promotion** in [light-mem-supervisor.md](light-mem-supervisor.md).
- End the report with `used: <ids>` or `used: none`.
