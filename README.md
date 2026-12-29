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
    ├── SPIKE.md         # required: research notes and findings
    └── ...              # anything else, as long as SPIKE.md links to it
```

`SPIKE.md` is the only required file. Other material (usually `PLAN.md`,
`report.html`, `research/`, `prototype/`) must be linked from it with a
relative markdown link.

## Starting a spike

1. Check `ORPHANS.md` so you don't redo something already shelved.
2. Create a lowercase-kebab-case folder.
3. Write `SPIKE.md` from the template in `AGENTS.md`.
4. When a decision is due, write `PLAN.md` from the template.

## Status site

A static site lists every spike with its status, when it was last worked on,
and links to its notes and whatever those notes link to. Spikes need nothing
extra to appear: each page is rendered from `SPIKE.md`. Linked markdown becomes
a page, a linked `report.html` becomes the highlighted "Report" entry, and
linked folders point at the repository.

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
`SPIKE.md`, and warns about missing header fields, broken links, and files
that nothing links to.

## CI and deployment

- **CI:** GitHub Actions tests and builds every pull request into `live`.
- **Deploy:** Cloudflare Pages (project `hemang-spikes`) runs `npm run build`
  on every push to `live` and publishes `site/dist`. A failing test stops the
  deploy; the previous version stays up.

Ages and statuses are recomputed in the browser, so the site stays correct
between deploys. The site is public.
