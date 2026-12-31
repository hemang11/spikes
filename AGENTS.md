# spikes

Research playground. Spikes = quick, time-boxed explorations of ideas.

## What a spike is

A spike is a folder here where you:

1. Explore a quick idea or question
2. Prototype, benchmark, or research it (raw material in `research/`, the
   summary in `SPIKE.md`)
3. Decide: pursue or shelve. On graduation, write `research/PLAN.md` from
   `SPIKE.md` — the handoff memo for whoever builds it (goals, chosen
   approach, risks, go/no-go criteria)

Spikes are cheap. They exist so curiosity has a place to land without ceremony.
No build setup or CI per spike (the only tooling here is the status site in
`site/`, see below). A spike can be one `.md` file or a messy prototype. Both
are fine. The only fixed structure is the folder layout and the document
templates below, so every spike looks the same and agents never have to guess.

## Lifecycle

```
idea → create folder in spikes/ → research / prototype
     → decision: pursue or shelve
     → on pursue: write the plan and hand off to the new repo
```

- **Pursue:** the project graduates. From that point it gets its own repo,
  its own workflow, its own conventions. That workflow is custom per project
  and has **nothing to do with spikes**. See **Graduation** below.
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
```

`ORPHANS.md` lists shelved spikes only. A graduated spike is not an orphan
and is never entered there.

## Graduation

A spike graduates when the human decides to build it. Three things happen
here, in the spike folder:

1. `SPIKE.md` gets **Status** `graduated` and two more header lines:
   `- **Graduated:** YYYY-MM-DD` and `- **New repo:** <name or URL>`.
2. `research/PLAN.md` is written from `SPIKE.md`, using the template
   below. It is the handoff: an agent or person starting in the new repo
   should be able to work from it alone.
3. `SPIKE.md` stays as it is, as the record of the research. The plan is
   made from it and does not replace it.

After that the work happens in the new repo. `PLAN.md` becomes its
`IMPLEMENTATION.md`, and the folder here is no longer worked on.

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
├── ORPHANS.md           # registry of shelved spikes
├── site/                # status site generator (not a spike)
├── package.json         # root `npm run build`, delegates to site/
├── wrangler.jsonc       # Cloudflare deploy config for the status site
├── .github/workflows/   # CI: test, build, deploy the status site
└── <spike-name>/
    ├── SPIKE.md         # required: the summary a person reads
    └── research/        # optional: everything else
        ├── REPORT.html    # optional: the finished write-up, listed first
        ├── PLAN.md      # on graduation: the handoff memo
        └── ...          # raw notes, sources, data, code, prototypes
```

A spike folder holds `SPIKE.md` and at most one folder, `research/`. Nothing
else sits at the spike root; the status site build warns about anything that
does.

- `SPIKE.md` is the only required file.
- `research/` holds everything else: raw research notes, saved sources,
  benchmark data, scripts, notebooks, and prototype code, in whatever
  sub-folders make sense (`research/prototype/`, `research/notes/`).
- `research/REPORT.html` is the one finished write-up, written for a reader.
  It is a self-contained HTML page (its own styles, no external assets), so
  it reads well and can be sent to someone as one file. On the site it is
  shown inside the normal page, and `<html>` gets the class `framed`; give
  the page a `.framed` rule that removes its outer margin, padding and
  max-width so its text lines up with the site header. The site lists it first in the Research view, and a
  click opens it under the site header and footer. Only a file with
  that name directly inside `research/` is treated as the report, and a
  spike has at most one.
- `research/PLAN.md` is written when the spike graduates, not before.
- Do not keep a second summary beside these: no extra `SPIKE` files, no
  `SUMMARY.md`, no `reports/` folder. A long write-up produced along the
  way is a research note; name it for what it is (`synthesis.md`).

Nothing has to be linked from `SPIKE.md` to be published. The site shows the
whole folder. Link to a file only where the text needs to point at it.

### SPIKE.md template

```markdown
# <spike-name>

- **Started:** YYYY-MM-DD
- **Last updated:** YYYY-MM-DD
- **Status:** active | shelved | graduated

## Idea

What is being explored, who it is for, and the constraints and decisions
so far. A few short paragraphs.

## Intent

Why this is worth doing, and what it should feel like if it works. A few
lines, in the human's own words.

## Questions to answer

1. <question>
2. <question>

## Findings

### 1. <question or topic>

Findings for question 1. Mark anything not verified from a source as an
assumption.

### 2. <question or topic>

...

### The numbers

Only when the spike has a money or market side: costs, income, odds.

## Recommendation

The agent's recommendation (pursue, shelve, or research more) and why, in a
few bullets.

## Open questions

Decisions the human needs to make, numbered.

## Sources

- [Title](URL) — one per line
- Background knowledge (not verified this session): <list what was used>

## Related files

- [Report](research/REPORT.html)
- [Plan](research/PLAN.md)
```

Rules:

- Keep these headings and this order. Add `###` subsections inside
  **Findings** freely; don't add new `##` sections.
- Who changes what:

  | Section | Holds | Who changes it |
  |---|---|---|
  | Idea | What is being explored, and the decisions so far | The human decides, the agent records |
  | Intent | Why this is worth doing | Only the human |
  | Findings | Everything measured, including the money | Research |
  | Recommendation | What to do, checked against the Intent | The agent proposes, the human decides |

- **Intent** is the human's. An agent may tidy its wording but never
  rewrites it into research language, replaces it with findings, or
  changes it because of what the research found. If the human has not
  given one, ask; do not invent it.
- **Idea** is the what, not the why. The reason for doing it belongs in
  **Intent**.
- When a spike has a money or market side, put costs, income and odds in
  one **Findings** subsection named "The numbers", apart from the
  findings about the idea itself. Leave it out otherwise.
- Check every recommendation against **Intent**. Numbers may rank the
  options inside it. If they point outside it, say so as a conflict for
  the human to decide; do not quietly swap the goal.
- **Intent** is required for new spikes. Older spikes without one are
  left as they are until they are next worked on.
- **Related files** is optional. The site already shows `research/`, so add
  it only to point the reader at a specific file.
- Follow **Writing for the reader** below. `SPIKE.md` is the summary, not
  the research log.
- Update `SPIKE.md` after every round of research and every decision the
  human makes, in the same session. New findings, changed numbers,
  answered questions and dropped directions all go in. A research note in
  `research/` that `SPIKE.md` does not yet reflect is unfinished work.
- Update **Last updated** every time the spike changes: an edit to
  `SPIKE.md` or to anything in `research/`. The status site reads this
  line to say when the spike was last worked on, so a stale date makes
  the spike look older than it is. Do not bump it for a change that is
  not work on the spike, such as a repo-wide formatting fix.
- **Status** `shelved` must match an entry in `ORPHANS.md`. **Status**
  `graduated` is recorded here in the header, with the **Graduated** and
  **New repo** lines, and nowhere else.

### PLAN.md template

Lives at `research/PLAN.md`.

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

It is written at graduation, from `SPIKE.md`, and gets converted to
`IMPLEMENTATION.md` in the new repo.

## Writing for the reader

`SPIKE.md`, `research/REPORT.html` and `research/PLAN.md` are read by a person,
usually on the status site, often on a phone. Research agents produce long,
dense notes; those are the other files in `research/`. The three reader
documents are written fresh for a reader, never pasted or stitched together
from raw notes.

`SPIKE.md` is always written. Add `REPORT.html` only when it gives the reader
something `SPIKE.md` does not: a write-up to send to someone else, a fuller
walk through the evidence, or an interactive page. Do not write a report
that repeats `SPIKE.md` in different words.

Length:

- `SPIKE.md`: about 1,500 words at most.
- A report: about 2,000 words at most. If it needs more, the extra detail
  stays in the research notes and the report points to them.

Shape:

- Start with the answer. The first lines say what was found and what to do,
  so a reader who stops there still has the conclusion.
- Headings say what the section tells you ("The money", "What was ruled
  out"), in plain words.
- Paragraphs are four lines or fewer. One idea per bullet.
- Comparisons go in a table. Three or more things compared on the same
  points is a table, not a paragraph.
- Explain a term the first time it appears ("RPM is what the creator keeps
  per 1,000 views"). No undefined abbreviations.
- Give numbers with units and dates. Round them unless precision matters.

Evidence:

- Say how far each number can be trusted with a short tag or a table
  column (measured, estimate, own arithmetic, assumption), and explain the
  tags once near the top. Do not hedge inside every sentence.
- Keep recommendations visibly separate from findings.
- End with what could not be found. Gaps are part of the answer.
- Put sources in a short list at the end, the main ones only. Do not chain
  several citations inside one sentence. The full citation trail lives in
  `research/`.

Do not:

- Narrate the method ("the researchers found", "the notes say", "this
  report synthesizes"). State the finding.
- Repeat the same point in the summary, the body, and a conclusion.
- Write walls of text with numbers and links packed into every line.
- Use raw agent output, transcripts, or concatenated notes as the report.

Before finishing, read the page top to bottom as someone who has never seen
the research. If any section makes you skim, cut or restructure it.

## Status site

`site/build.mjs` generates a static site: an index of every spike with its
status, plus pages for each spike. It is hosted on Cloudflare Pages: `npm run build`
at the root tests and builds it into `site/dist`, which Pages publishes.
Cloudflare Pages (project `hemang-spikes`) deploys on every push to `live`.
GitHub Actions (`.github/workflows/status-site.yml`) is CI only: it tests and
builds every pull request into `live` and never deploys.

- A spike needs nothing extra to appear. Its page is rendered from `SPIKE.md`.
- Above the notes the site shows two buttons: **Notes** and **Research**.
  Research appears only when the folder exists and has something to show.
  There are no other tabs.
- Research opens a folder view: a file listing, with the report and the plan
  listed before everything else. Clicking the report opens it on its own page;
  it is never embedded in the listing. Sub-folders are
  browsable the same way. A folder that holds exactly one markdown, notebook, or text file
  shows that file under its listing.
- Every markdown file, notebook, HTML page, and code or text file opens on a
  site page with the same header and footer as the notes: "All spikes", the
  Notes and Research buttons, and the path back up the folders. Markdown and
  notebooks are rendered, HTML is shown as it is, code and text are shown as
  source. Images open as themselves and anything else is a download. No
  link goes to the repository.
- **Everything in `research/` is published, and the site is public.** Do not put anything there that should not be public. The build
  never publishes dotfiles and dot-folders (`.env`, `.venv`), names starting
  with an underscore (`__pycache__`, or a folder such as `research/_private/`
  that you want kept off the site), `node_modules`, `venv`, key files
  (`*.pem`, `*.key`, `id_rsa*`), or files over 5 MB.
- A folder without `SPIKE.md` fails the build. Warnings: missing header
  fields, broken relative links, anything at the spike root other than
  `SPIKE.md` and `research/`, and a file that would collide with a
  generated page (`index.html` inside a published folder).
- The plan's decision is read from `research/PLAN.md` and shown on the spike's
  card.
- Status shown on the site:
  - **Shelved:** the spike has an entry in `ORPHANS.md`.
  - **Graduated:** the spike's `SPIKE.md` header says so. The build warns
    when the **Graduated** date, the **New repo** line or
    `research/PLAN.md` is missing.
  - "Last worked on" is the **Last updated** line in the `SPIKE.md`
    header. Only when that line is missing does the site fall back to the
    last commit touching the folder.
  - **Active:** last worked on 30 days ago or less.
  - **Idle:** not worked on for more than 30 days.
  - **Dormant:** not worked on for more than 365 days. This is a label on the
    site only. Nothing writes to `ORPHANS.md` automatically; shelving still
    needs the human's call and a reason.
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
  marking a spike shelved.
- Inside the spike folder, write only `SPIKE.md` and `research/`.
- `AGENTS.md` is frozen. Do not edit it unless the human asks for a
  change to it in so many words. If a rule here seems wrong or gets in
  the way, say so and wait.
- Don't commit or push unless the human asks.

### Tasks

- When asked to "spike" something: check `ORPHANS.md`, create the folder,
  write `SPIKE.md` from the template, then report findings and a
  recommendation.
- Raw research output (agent notes, long source-by-source write-ups, data,
  code) goes in `research/`. Then write `SPIKE.md`, and `research/REPORT.html`
  if one is wanted, fresh for a reader, following **Writing for the reader**.
- After every round of research, and whenever the human answers an open
  question or changes direction, update `SPIKE.md` before finishing:
  findings, recommendation and open questions. Remove what no longer
  holds; do not just append.
- When the human graduates a spike: follow **Graduation** above. Set the
  header lines and write `research/PLAN.md` from the template. Do not
  write a plan before that.
- One report per spike. Never add a second one beside it; update or replace
  it.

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
- An unmarked spike (no `ORPHANS.md` entry, not marked graduated) is assumed
  **still active**. Agents reviewing this folder should flag stale spikes
  (no activity for ~30 days) and ask whether to orphan them.

- When a spike is pursued: convert `PLAN.md` into `IMPLEMENTATION.md` in the
  new project's repo (not here), and follow that project's own custom
  workflow. Do this only when the human asks.

