# spikes

Research playground. Spikes = quick, time-boxed explorations of ideas.

## What a spike is

A spike is a folder here where you:

1. Explore a quick idea or question
2. Prototype, benchmark, or research it (notes in `SPIKE.md`)
3. Draft a `PLAN.md` — the pre-implementation memo that concretes the
   decision (findings, tradeoffs, chosen approach, go/no-go recommendation)

Spikes are cheap. They exist so curiosity has a place to land without ceremony.
No build setup, no CI, no docs requirements. A spike can be one `.md` file or a
messy prototype. Both are fine.

## Lifecycle

```
idea → create folder in spikes/ → research / prototype
     → draft implementation memo
     → decision: pursue or shelve
```

- **Pursue:** the project graduates. From that point it gets its own repo,
  its own workflow, its own conventions. That workflow is custom per project
  and has **nothing to do with spikes**.
- **Shelve:** ~95% of spikes never see the light of day. That's the point.
  They are not deleted — they are tracked as **orphan projects**.

## Orphan projects

Spikes that are shelved stay here so the thinking isn't lost. Every orphan
should be registered in `ORPHANS.md` (create it if it doesn't exist) with:

- Name (folder name)
- One-line summary of the idea
- Why it was shelved
- Date shelved
- Conditions that would revive it (optional)

Before starting a new spike, check `ORPHANS.md` — you may be about to
re-research something you already shelved.

## Conventions

- Folder name: lowercase-kebab-case, short (`temple-streaming/`)
- Each spike folder should contain at minimum a `SPIKE.md` describing the
  idea, what was tried, and findings
- When ready to decide, write a `PLAN.md`: the pre-implementation contract.
  It states the decision, chosen approach, and what implementation would look
  like. This is the doc that gets converted to `IMPLEMENTATION.md` if the
  project graduates
- Don't add shared build tooling at this root — each spike is self-contained
- Nothing here is production code. Assume everything may be abandoned.

## For agents

- When asked to "spike" something: create a folder here, do the research in
  `SPIKE.md`, then report findings and a recommendation.
- When a decision is made: write `PLAN.md` in the spike folder.

### Who marks orphans

The **agent** does the bookkeeping; the **human** makes the call.

- If the human says "shelve it" / "drop it": agent marks the orphan in
  `ORPHANS.md` immediately.
- If the agent's own research concludes the spike is dead (bad findings,
  infeasible, not worth it): agent proposes the orphan entry, but asks for
  confirmation before marking — unless the human pre-authorized auto-shelving
  for this spike.
- Graduation is always human-decided. Agent never marks a spike as pursued on
  its own.
- An unmarked spike (no ORPHANS.md entry, no graduation note) is assumed
  **still active**. Agents reviewing this folder should flag stale spikes
  (no activity for ~30 days) and ask whether to orphan them.

- When a spike is pursued: convert `PLAN.md` into `IMPLEMENTATION.md` in the
  new project's repo (not here), note the graduation in `ORPHANS.md`, and
  follow that project's own custom workflow.

