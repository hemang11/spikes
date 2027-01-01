# spikes

A research playground. A spike is a quick, time-boxed exploration of one idea:
research it, maybe prototype it, write down what was found, then decide to
pursue or shelve it.

The goal is to chase the ideas that seem worth chasing and build the ones that
hold up. Most spikes end up shelved along the way. That is expected, not the
aim.

The rules, folder layout, and document templates live in
[AGENTS.md](AGENTS.md). That file is the source of truth for humans and agents.

## Layout

```
spikes/
├── AGENTS.md            # rules and templates
├── ORPHANS.md           # registry of shelved and graduated spikes
├── site/                # status site generator
├── package.json         # root `npm run build` for hosted builds
├── wrangler.jsonc       # Cloudflare deploy config for the status site
├── .github/workflows/   # CI for the status site
└── <spike-name>/
    ├── SPIKE.md         # required: the summary a person reads
    └── research/        # optional: REPORT.html, PLAN.md, notes, data, code
```

`SPIKE.md` is the only required file. Everything else goes in `research/`,
including the finished write-up (`REPORT.html`) and the plan (`PLAN.md`).
Nothing else sits at the spike root.

## Starting a spike

1. Check `ORPHANS.md` so you don't redo something already shelved.
2. Create a lowercase-kebab-case folder.
3. Write `SPIKE.md` from the template in `AGENTS.md`.
4. When a decision is due, write `research/PLAN.md` from the template.

## Status site

A static site lists every spike with its status and when it was last worked
on. Spikes need nothing extra to appear: each page is rendered from
`SPIKE.md`, with a **Research** button above it when the folder exists. It
opens a browsable view of the folder, with `REPORT.html` listed first when there
is one. Everything in the folder is published, except dotfiles, names starting with an underscore, dependency
folders, key files, and files over 5 MB.

Use a fenced `mermaid` block in spike notes, research Markdown, or a
notebook Markdown cell. The site builds the diagram into the page. For
example:

```mermaid
flowchart LR
  A[Capture screen] --> B[Choose action] --> C[Click]
```

For flowchart.js syntax, use a `flowchart` fence. Those diagrams are
drawn in the browser. If a diagram cannot be drawn, its source stays visible.

> Don't judge the code in `site/`. Code quality doesn't matter here: the site is
> just a spike too, lol.

| Status | Meaning |
| --- | --- |
| Active | Last commit touching the folder is 30 days old or less |
| Idle | No commit for more than 30 days |
| Dormant | No commit for more than 365 days. Not shelved yet: shelving is a manual entry in `ORPHANS.md` |
| Shelved | Has an entry in `ORPHANS.md` |
| Graduated | Has a `(graduated)` entry in `ORPHANS.md` |

Build it locally (Node 22 or newer):

```sh
cd site
npm ci
npm test
npm run build      # writes site/dist/
```

Then open `site/dist/index.html`. The build fails if a spike folder has no
`SPIKE.md`, and warns about missing header fields, broken links, and anything
at a spike root other than `SPIKE.md` and `research/`.

## CI and deployment

- **CI:** GitHub Actions tests and builds every pull request into `live`.
- **Deploy:** Cloudflare Pages (project `hemang-spikes`) runs `npm run build`
  on every push to `live` and publishes `site/dist`. A failing test stops the
  deploy; the previous version stays up.

Ages and statuses are recomputed in the browser, so the site stays correct
between deploys. The site is public.
