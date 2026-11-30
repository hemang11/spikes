# Event calendar brief: 18 Nov 2026 to 31 May 2027

## Why

A new live-aarti streaming platform needs launch "moments", the way Disney+
Hotstar grows on IPL and India matches. The founder plans to go live with about
50 temples and use big religious and cultural events to pull users in. We need
every event in the next ~6 months that makes large numbers of people turn to a
temple, shrine, ghat or holy site (and those who cannot go to want to watch
it). India is diverse: include Hindu, Sikh, Jain, Buddhist, Christian, Islamic
(Sufi dargahs), Parsi, tribal and regional traditions.

## Rules

- Use web search and fetch. For Hindu dates use a reliable panchang (e.g.
  drikpanchang.com) and cross-check a second source. For other traditions use
  official bodies (SGPC, dargah committees, dioceses, state tourism) or major
  news. Dates for the Islamic calendar depend on moon sighting: give the
  expected date and mark it `estimated`.
- **Never invent dates or facts.** If a date is not confirmed, set
  `date_confidence` to `estimated` and say why in `notes`.
- Never bypass TLS/certificate checks (no `curl -k`).
- Budget: about 40 web searches in total. Breadth first, then verify dates of
  the biggest events.
- Keep working files only in your own folder `calendar/work-<N>/`.
- Use `../master_list_numbered.txt` (150 sites with ids). When an event centres
  on one of those sites, put its id(s) in `site_ids`.

## Output

Write a JSON array to the output path in your task (write every ~5 events so
progress is saved; validate it parses at the end). One object per event:

```json
{
  "name": "Maha Shivratri",
  "alt_names": "",
  "tradition": "Hindu | Sikh | Jain | Buddhist | Christian | Islamic | Parsi | Tribal/regional | Multi",
  "category": "Pan-India festival | Temple festival | Mela / pilgrimage | Regional festival | Recurring observance | Season opening/closing",
  "start_date": "YYYY-MM-DD",
  "end_date": "YYYY-MM-DD",
  "key_moment": "the peak ritual and its time if known, e.g. 'Nishita Kaal puja 23:59-00:49'",
  "date_confidence": "verified | estimated",
  "primary_sites": "where it peaks: temple/ghat, city, state (several allowed)",
  "site_ids": [3, 7],
  "regions": "states or 'pan-India' / diaspora",
  "expected_scale": "footfall or viewership with source if found, else 'not found'",
  "why_people_tune_in": "one line: why people who cannot attend want to watch",
  "current_broadcast": "who broadcasts it today (DD, temple YouTube, TV channels), if found",
  "home_ritual_tiein": "what people do at home that our app could guide (aarti, vrat, puja vidhi)",
  "marketing_hook": "one line idea for a campaign",
  "ripple_score": 3,
  "ripple_reason": "one line",
  "ops_lead_time": "how early we must secure rights/production, one line",
  "notes": "",
  "sources": ["url1", "url2"]
}
```

`ripple_score` rubric (your judgement, explain in `ripple_reason`):

- 5: national-scale moment; crores of people observe it; mega-crowds at one
  or a few sites; already on live TV (e.g. Maha Shivratri, Mauni Amavasya bath).
- 4: major event at one site or region with lakhs of devotees or big diaspora
  interest.
- 3: significant regional or community event; strong local pull.
- 2: smaller community or single-temple event.
- 1: routine or recurring observance.

When done, reply with only: number of events written, the top 5 by ripple
score with dates, and any dates you could not verify.
