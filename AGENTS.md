# spikes

Research playground. Spikes = quick, time-boxed explorations of ideas.

## What a spike is

A spike is a folder here where you:

1. Explore a quick idea or question
2. Prototype, benchmark, or research it (notes in `SPIKE.md`)
3. Draft a `PLAN.md` — the pre-implementation memo that concretes the
   decision (findings, tradeoffs, chosen approach, go/no-go recommendation)

Spikes are cheap. They exist so curiosity has a place to land without ceremony.
No build setup or CI per spike (the only tooling here is the status site in
`site/`, see below). A spike can be one `.md` file or a messy prototype. Both
are fine. The only fixed structure is the folder layout and the document
templates below, so every spike looks the same and agents never have to guess.

## Lifecycle

```
idea → create folder in spikes/ → research / prototype
     → draft implementation memo
     → decision: pursue or shelve
```

- **Pursue:** the project graduates. From that point it gets its own repo,
  its own workflow, its own conventions. That workflow is custom per project
  and has **nothing to do with spikes**.
- **Shelve:** most spikes end up here (roughly 95%). That is the normal
  outcome, not the goal. They are not deleted — they are tracked as **orphan
  projects**.

The goal of a spike is to chase an idea that seems worth chasing and find out
whether it should be built. Treat every spike as a candidate to pursue until
the findings say otherwise; don't start from the assumption it will be shelved.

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

`ORPHANS.md` format (newest entry first):

```markdown
# Orphans

## <spike-name>

- **Summary:** <one line>
- **Shelved:** YYYY-MM-DD
- **Why:** <one or two lines>
- **Revive if:** <condition, or "n/a">

## <spike-name> (graduated)

- **Summary:** <one line>
- **Graduated:** YYYY-MM-DD
- **New repo:** <name or URL>
```

## Conventions

- Folder name: lowercase-kebab-case, short (`temple-streaming/`)
- Don't add shared build tooling at this root — each spike is self-contained.
  The one exception is `site/` (the status site generator).
- `site/` and folders starting with `_` or `.` are tooling, not spikes. Don't
  name a spike `site`.
- Nothing here is production code. Assume everything may be abandoned.

### Folder layout

```
spikes/
├── AGENTS.md            # this file: rules and templates (source of truth)
├── ORPHANS.md           # registry of shelved and graduated spikes
├── site/                # status site generator (not a spike)
├── package.json         # root `npm run build`, delegates to site/
├── wrangler.jsonc       # Cloudflare deploy config for the status site
├── .github/workflows/   # CI: test, build, deploy the status site
└── <spike-name>/
    ├── SPIKE.md         # required: research notes and findings
    └── ...              # anything else, as long as SPIKE.md links to it
```

`SPIKE.md` is the only required file. Everything else in a spike folder must
be reachable from it through a relative markdown link, for example
`[Plan](PLAN.md)` or `[Prototype](prototype/)`. A file or folder at the spike
root that nothing links to is flagged by the status site build.

Usual names, when a spike has them:

- `PLAN.md`: the pre-implementation memo, written when deciding
- `report.html`: the shareable rendering of the findings. The status site
  shows it as the spike's highlighted "Report" entry.
- `research/`: raw notes, saved sources, benchmark data
- `prototype/`: throwaway code

### SPIKE.md template

```markdown
# <spike-name>

- **Started:** YYYY-MM-DD
- **Last updated:** YYYY-MM-DD
- **Status:** active | shelved | graduated

## Idea

What the idea is, why it matters, who it is for. A few short paragraphs.

## Questions to answer

1. <question>
2. <question>

## Findings

### 1. <question or topic>

Findings for question 1. Mark anything not verified from a source as an
assumption.

### 2. <question or topic>

...

## Recommendation

The agent's recommendation (pursue, shelve, or research more) and why, in a
few bullets.

## Open questions

Decisions the human needs to make, numbered.

## Sources

- [Title](URL) — one per line
- Background knowledge (not verified this session): <list what was used>

## Related files

- [Plan](PLAN.md)
- [Report](report.html)
- [Prototype](prototype/)
```

Rules:

- Keep these headings and this order. Add `###` subsections inside
  **Findings** freely; don't add new `##` sections.
- **Related files** lists whatever else is in the folder, one relative link
  per line. Leave the section out when the spike is only `SPIKE.md`. Files
  already linked from the body don't need repeating.
- Update **Last updated** every time the file changes.
- **Status** must match `ORPHANS.md` (`shelved` and `graduated` entries live
  there).

### PLAN.md template

```markdown
# <spike-name>: plan

- **Date:** YYYY-MM-DD
- **Decision:** pursue | shelve | pending
- **Based on:** SPIKE.md as of YYYY-MM-DD

## Decision

One paragraph: what we are doing and why.

## Goals

## Non-goals

## Chosen approach

Architecture, key technical choices, and how they answer the findings.

## Alternatives considered

What else was considered, and why it lost.

## Risks and open issues

## Implementation outline

Milestones in order, each with a rough size.

## Go / no-go criteria

What must be true to start, and what would make us stop.
```

This is the doc that gets converted to `IMPLEMENTATION.md` if the project
graduates.

## Status site

`site/build.mjs` generates a static site: an index of every spike with its
status, plus one page per spike. It is hosted on Cloudflare Pages: `npm run build`
at the root tests and builds it into `site/dist`, which Pages publishes.
Cloudflare Pages (project `hemang-spikes`) deploys on every push to `live`.
GitHub Actions (`.github/workflows/status-site.yml`) is CI only: it tests and
builds every pull request into `live` and never deploys.

- A spike needs nothing extra to appear. Its page is rendered from `SPIKE.md`.
- Relative links in `SPIKE.md` decide what else is published: linked markdown
  becomes a page (and its own links are followed), a linked Jupyter notebook
  becomes a page showing its cells and saved outputs, linked HTML and images
  are copied, linked folders and other files point at the repository. Link the
  file itself (`prototype/examples.ipynb`), not just its folder, when it should
  be readable on the site.
- `report.html` is special: when linked, it is the highlighted "Report" entry
  on the spike's card. Don't write a separate `REPORT.md`.
- A folder without `SPIKE.md` fails the build. Missing header fields, broken
  links, and files nothing links to are warnings.
- Status shown on the site:
  - **Shelved / Graduated:** the spike has an entry in `ORPHANS.md`.
  - **Active:** last commit touching the folder is 30 days old or less.
  - **Idle:** no commit for more than 30 days.
  - **Presumed orphan:** no commit for more than 365 days. This is a label on
    the site only. Nothing writes to `ORPHANS.md` automatically; shelving
    still needs the human's call and a reason.
- Run locally: `cd site && npm ci && npm test && npm run build`, then open
  `site/dist/index.html`.

## For agents

### Scope (stay inside it)

- Read only `AGENTS.md`, `ORPHANS.md`, and the folder of the spike you are
  working on.
- Do not open other spike folders unless the human asks. If `ORPHANS.md`
  lists a related spike, tell the human and ask before reading it.
- The templates in this file are the only formatting reference. Don't copy
  layout from other spikes.
- Only write inside the current spike folder, plus `ORPHANS.md` when
  marking a spike shelved or graduated.
- Don't commit or push unless the human asks.

### Tasks

- When asked to "spike" something: check `ORPHANS.md`, create the folder,
  write `SPIKE.md` from the template, then report findings and a
  recommendation.
- When a decision is made: write `PLAN.md` from the template in the spike
  folder.
- Whenever you add a file or folder to a spike, link it from `SPIKE.md`
  (in the body or under **Related files**).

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

