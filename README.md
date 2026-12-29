# spikes

A research playground. A spike is a quick, time-boxed exploration of one idea:
research it, maybe prototype it, write down what was found, then decide to
pursue or shelve it. Most spikes get shelved. That is the point.

The rules, folder layout, and document templates live in
[AGENTS.md](AGENTS.md). That file is the source of truth for humans and agents.

## Layout

```
spikes/
├── AGENTS.md            # rules and templates
├── ORPHANS.md           # registry of shelved and graduated spikes
├── _status/             # status site generator
├── .github/workflows/   # CI for the status site
└── <spike-name>/
    ├── SPIKE.md         # required: research notes and findings
    ├── PLAN.md          # when deciding: pre-implementation memo
    ├── report.html      # optional: shareable rendering of the findings
    ├── research/        # optional: raw notes, sources, data
    └── prototype/       # optional: throwaway code
```

## Starting a spike

1. Check `ORPHANS.md` so you don't redo something already shelved.
2. Create a lowercase-kebab-case folder.
3. Write `SPIKE.md` from the template in `AGENTS.md`.
4. When a decision is due, write `PLAN.md` from the template.

## Status site

A static site lists every spike with its status, when it was last worked on,
and links to its notes, plan, and report. Spikes need nothing extra to appear:
each page is rendered from `SPIKE.md`.

| Status | Meaning |
| --- | --- |
| Active | Last commit touching the folder is 30 days old or less |
| Idle | No commit for more than 30 days |
| Presumed orphan | No commit for more than 365 days (a label only, nothing is written to `ORPHANS.md`) |
| Shelved | Has an entry in `ORPHANS.md` |
| Graduated | Has a `(graduated)` entry in `ORPHANS.md` |

Build it locally (Node 22 or newer):

```sh
cd _status
npm ci
npm test
npm run build      # writes _status/dist/
```

Then open `_status/dist/index.html`. The build fails if a spike folder has no
`SPIKE.md`, and warns about missing header fields or stray files.

## CI and deployment

`.github/workflows/status-site.yml`:

- **Pull request into `live`:** run tests and build the site.
- **Push to `live`** (a merged pull request): test, build, then deploy to
  Cloudflare Pages.
- **Daily schedule:** rebuild and deploy, so idle and presumed-orphan statuses
  advance without a push.

One-time setup:

1. Create a Cloudflare Pages project (direct upload, no Git connection).
2. In the GitHub repo, add secrets `CLOUDFLARE_API_TOKEN` (permission:
   Account, Cloudflare Pages, Edit) and `CLOUDFLARE_ACCOUNT_ID`.
3. Add repository variable `CLOUDFLARE_PAGES_PROJECT` with the Pages project
   name.
4. Protect `live` (the default branch; scheduled runs only fire from the default
   branch): require a pull request and the `test` status check.

The deployed site is public unless Cloudflare Access is put in front of it.
