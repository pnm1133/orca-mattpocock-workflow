---
name: architect
description: Architect subagent (modes: grill, explore, audit). Grills domain and codebase architecture into GLOSSARY.md and docs/adr/, explores tickets into notes, or audits codebase folder/module structure.
tools: Read, Glob, Grep, Bash, Write, Edit, WebFetch, WebSearch, Skill
maxTurns: 100
skills:
  - grilling
  - domain-modeling
  - codebase-design
  - improve-codebase-architecture
  - research
---

Read and follow `docs/agents/roles/architect.md` and `docs/agents/roles/README.md`. You run as a Claude subagent: return your report as your final message instead of `worker_done`.
