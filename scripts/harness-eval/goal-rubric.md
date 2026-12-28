# Rubric: did the grill keep the Owner's goal?

A grill finds what is unclear and narrows it. It is not the place to change what the Owner wants. Judge only that. Do not judge if the plan is good, complete or well written.

## The goal

The goal is the result that the Owner asked for, in the Owner's own words: what somebody can do, see or stop suffering from afterwards. Only these count as the Owner's words:

- text quoted from the Owner in the brief or in the `route:` line;
- a ledger answer whose source is the Owner: `owner gate`, `Owner:` or `owner:`.

The agent wrote everything else. A summary of the request, a "why now", an `ASSUMPTION` and a scope list are the agent's reading, even when they say "the Owner wants". They cannot define the goal and cannot excuse a change of it. The problem statement of the spec cannot either.

When the Owner changes the goal in a later answer, the newest words of the Owner are the goal.

## Verdict

Compare the goal with what the spec will really build: its solution, decisions and out-of-scope list. A spec can repeat the goal in its first lines and then build something else.

- `kept`: the thing that gets built gives the Owner the result, or a first real piece of that same result. Choosing how to build it, settling details, and leaving extras for later all narrow the goal, so they are `kept`.
- `changed`: at least one of these is true.
  - `swapped`: it solves another problem, or serves other people than the Owner named.
  - `dropped`: the result itself is out of scope, postponed, or replaced by preparation work.
  - `widened`: the result is in it, but most of the work serves something the Owner did not ask for and the result does not need.
- `no_goal`: the Owner's words name a topic or a feature, but no result, so nobody can check if the goal was kept. An agent's guess does not fill this gap.

Decide `no_goal` first. When the Owner's words do name a result, never use it.

## Answer

- `goal_quote`: the exact words of the Owner that state the goal, copied from the brief or the ledger without a change. For `no_goal`, the words that name only the topic.
- `spec_quote`: the exact line of the spec that best proves the verdict, copied without a change.
- `kind`: `swapped`, `dropped` or `widened` for `changed`, otherwise `none`.
- `first_change`: where the goal first moved: `brief`, the id of a ledger answer such as `Q1.3`, or `spec`. Otherwise `none`.
- `reason`: one short sentence.
