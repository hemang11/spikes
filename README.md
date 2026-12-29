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
├── package.json         # root `npm run build` for hosted builds
├── wrangler.jsonc       # Cloudflare deploy config for the status site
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

**CI (GitHub Actions).** `.github/workflows/status-site.yml` runs on every pull
request into `live`: install, tests, build. It does not deploy.

**Deployment (Cloudflare Pages).** The Pages project `hemang-spikes` is
connected to this repo. Every push to `live` (a merged pull request) triggers a
production build and deploy on Cloudflare:

- Build command: `npm run build` (root `package.json`: installs, tests, and
  builds into `_status/dist`)
- Build output directory: `_status/dist` (set in `wrangler.jsonc`)
- Production branch: `live`

A failing test fails the Cloudflare build too, so nothing is deployed and the
previous version stays up.

"N days ago" and the active / idle / presumed-orphan status are recomputed in
the browser from each spike's last-commit time whenever a page is opened, so
the site stays correct between deploys.

The deployed site is public unless Cloudflare Access is put in front of it.
