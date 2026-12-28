<!-- Start from a fresh copy of this template per worker; never edit a previous worker's spec. -->
Role: {role}. Read docs/agents/project.toml, then read and follow docs/agents/roles/{role}.md and docs/agents/roles/README.md.
Environment & Caps: set HARNESS_ROLE={role}; follow docs/agents/boundaries.md and docs/agents/harness.toml [boundaries] (boundaries.max_turns, boundaries.timeout_secs, boundaries.token_budget) — stop and escalate to your coordinator if any cap is reached.
Inputs:
- {mode_or_axis}: {mode_or_axis_value}
{role_inputs}
{addon_lines}
