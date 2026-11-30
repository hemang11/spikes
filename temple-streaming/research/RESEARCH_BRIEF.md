# Rights map research brief (top 150 temples and aarti sites)

Goal: for each site, collect what a "Hotstar for temple aartis" platform needs
before approaching it: who controls it, how it streams today, who holds the
broadcast rights, aarti timings, filming rules, and donation channels.

The platform plans to (a) license or produce live aarti feeds, (b) record
aartis for replay, (c) earn via subscriptions (platform-wide or per temple)
and ads before and after the aarti (never during), and (d) pass donations
100% to the temple via split payments.

## Rules

- Use web search and fetch. Prefer primary sources: the temple's or trust's
  official website, official YouTube channel, tender/EOI/RFP PDFs, government
  or state-board pages. Then reputable news.
- **Never invent facts.** If something is not found, write `"not found"`. If
  it is inferred, say so in `notes` and set `confidence` to `low`.
- Cite a source URL for every non-obvious fact in `sources`.
- Keep each field short (one or two lines).
- Time-box: about 3-6 searches per site. Breadth over depth.
- Never bypass TLS/certificate checks (no `curl -k`, no `--insecure`). A broken
  certificate on an "official" site is itself a finding: record it and move on.

## Tier definitions (`tier`)

- `Tender / licensed`: the trust has issued a tender, EOI or RFP for live
  darshan or telecast rights, OR the live feed is licensed to a third party
  (TV channel, OTT, app such as Sri Mandir, Shemaroo, DD, Tata Play).
- `Already streaming`: the temple streams itself (own YouTube channel,
  website, app) with no evidence of a licensed third-party rights deal.
- `Not streaming`: no regular official live stream found.
- `Unknown`: could not determine.

## Output

Write a JSON array to the output file given in your task. One object per site,
in the order given, with exactly these keys:

```json
{
  "id": 1,
  "name": "",
  "location": "city, state",
  "category": "e.g. Jyotirlinga / Char Dham / Shakti Peeth / Ghat aarti / Divya Desam / Ganesh / Hanuman / other",
  "deity_tradition": "",
  "why_reputed": "one line; include annual footfall with source if found",
  "managing_body": "name of trust / board / committee",
  "managing_body_type": "Statutory trust (state act) / State endowment dept / Private trust / Math or sampradaya / Central govt / Other / not found",
  "tier": "Tender / licensed | Already streaming | Not streaming | Unknown",
  "official_stream_channels": "official YouTube URL, website live page, app names",
  "third_party_streams": "TV channels, apps or OTT carrying it (e.g. Sri Mandir, Shemaroo, Tata Play Darshan, DD, Aastha)",
  "rights_holder_and_term": "who holds licensed rights, tender year, term, expiry, royalty if public; else 'not found'",
  "tender_links": "URLs of tender/EOI/RFP docs if any",
  "aarti_schedule": "main aartis with times, e.g. 'Mangla 4:30, Shringar 7:30, Sandhya 19:00, Shayan 21:30'",
  "schedule_variations": "seasonal/festival/eclipse changes, closures (e.g. Char Dham winter closure)",
  "filming_rules": "photo/video restrictions, garbhagriha rules, mobile phone bans",
  "ads_or_content_restrictions": "any rule about ads, logos, editing in broadcasts if found",
  "online_donation": "official donation URL / UPI page; note 80G / FCRA if stated",
  "existing_aggregator_presence": "listed on Sri Mandir / i2i Live / Shemaroo Bhakti / other, if found",
  "opportunity_notes": "1-2 lines: how a new platform could approach this site (license, partner, produce)",
  "confidence": "high | medium | low",
  "sources": ["url1", "url2"],
  "last_checked": "2026-11-17"
}
```

When done, reply with only: count of sites written, count per tier, and the
3-5 most important surprises or gaps (one line each).
