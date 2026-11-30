# Redo brief: improve low-confidence rows

The first research pass ran out of web searches midway, so these rows are thin
(many "not found", conflicting timings, or facts from unofficial sources).

Follow `../RESEARCH_BRIEF.md` for rules, tier definitions and the JSON schema.
In addition:

- Your input file holds the existing rows. Start from them: keep facts that are
  sourced, fix what is wrong, fill what is "not found".
- Budget: **at most 4 web searches per site**, plus page fetches. Spend them on
  the gaps that matter most: `tier`, `managing_body`, `official_stream_channels`,
  `rights_holder_and_term`, `aarti_schedule`, `filming_rules`, `online_donation`.
- Prefer the trust's official site, its official YouTube channel, state
  government / endowment department pages, tender portals, and reputable news.
  Aggregator and travel sites are weak sources; if timings come only from them,
  say so in the field.
- Beware: some temples have fake "official" sites, and some official domains
  have been compromised (e.g. srirangam.org hosted a betting site). Do not
  treat such pages as sources.
- Set `confidence` honestly, using these meanings:
  - `high`: key facts (tier, managing body, stream channels, aarti times)
    confirmed from official or primary sources.
  - `medium`: most key facts found, some only from reputable secondary
    sources (news).
  - `low`: key facts still missing, conflicting, or only from aggregator /
    unofficial sites.
- Never bypass TLS/certificate checks (no `curl -k`, no `--insecure`). If an
  official site has a broken certificate or refuses connections, record that
  in `notes`/the relevant field and move on.
- Set `last_checked` to "2026-11-17".
- Keep your working files only inside your own folder `redo/work-<N>/`.
  Do not touch any other file.

Write the output as a JSON array (same ids, same order) to the output path in
your task, writing after every 3 sites so progress is saved. Validate it
parses at the end.

If searches start failing because of a limit, stop searching, finish the
remaining sites from direct page fetches if you can, and list in your reply the
ids that still need work.

Reply with only: count written, how many moved up in confidence (low to
medium/high), any tier changes, ids still weak, and up to 3 notable findings.
