import json, sys
BASE = "/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/redo/"
rows = json.load(open(BASE + "redo-6-input.json"))
by = {r["id"]: r for r in rows}
updates = {}

updates[136] = dict(
  managing_body="Shri Hanuman Ji Maharaj Mandir Trust (per Bhakti Bharat listing, unofficial); hereditary mahant family serves the shrine; NDMC manages surrounding precinct/Vatika upgrades",
  managing_body_type="Private trust (inferred from trust name; registration not found)",
  tier="Not streaming",
  official_stream_channels="not found; no temple-run YouTube found. Domain pracheenhanumanmandircp.com fails over HTTPS and over HTTP redirects to mahantjikidukaan.com, a rudraksha/astrology shop 'by Mahant Keshav Sharma' - not an official temple site",
  third_party_streams="not found (only news/ANI clips of crowds)",
  rights_holder_and_term="not found",
  aarti_schedule="No official schedule found. Morning aarti ~5:00-5:30, evening ~19:00 (aggregator sites only, conflicting); open 4:00-23:00 daily (Bhakti Bharat)",
  schedule_variations="Open round the clock on Tuesdays and Saturdays from 4:00 (Bhakti Bharat); Hanuman Jayanti (Chaitra Purnima) peak crowds",
  filming_rules="Photography inside reportedly not permitted (Bhakti Bharat listing; unofficial)",
  online_donation="not found",
  existing_aggregator_presence="Bhakti Bharat (listing only); no Sri Mandir live page found",
  opportunity_notes="No official channel or website, so a first-mover produce-and-share deal is open; but governance is murky (multiple mahants, a mahant-run merch site), so verify the trust's legal standing before any rights talk.",
  confidence="low",
  sources=[
    "https://www.bhaktibharat.com/en/mandir/prachin-hanuman-mandir",
    "https://en.wikipedia.org/wiki/Hanuman_Temple,_Connaught_Place",
    "https://mahantjikidukaan.com",
    "https://dailypioneer.com/news/slug-lite/ndmc-to-upgrade-hanuman-mandir-vatika-near-connaught-place?year=2026",
    "https://hindutone.com/temples/india/delhi/hanuman-mandir-connaught-place/",
  ],
)

updates[137] = dict(
  managing_body="Temple committee ('mandir samiti', formal name not found) operating under Ujjain District Collector oversight (Aaj Tak, Apr 2025)",
  managing_body_type="Other (district-administration-linked committee; formal status not found)",
  tier="Not streaming",
  official_stream_channels="not found (no official website or YouTube found)",
  third_party_streams="Sri Mandir temple page (puja booking); VR-darshan sellers on travel sites; no live feed found",
  rights_holder_and_term="not found",
  aarti_schedule="Morning ~7:00-8:00, midday ~12:00, evening ~18:00-19:00 (aggregator sites only); opening hours conflict (5:00-22:00 vs 6:00-20:00)",
  schedule_variations="Bhairav Ashtami, Dol Gyaras procession, Simhastha 2028 peaks; MP liquor ban from 1 Apr 2025 closed the 2 liquor counters near temple, offering still allowed but no sale; Rs 500 VIP sanctum ticket reported (CSR Journal, undated)",
  filming_rules="not found",
  ads_or_content_restrictions="Liquor-offering ritual may raise ad-policy and platform-content constraints (inferred)",
  online_donation="not found",
  existing_aggregator_presence="Sri Mandir (temple page)",
  opportunity_notes="Approach via Ujjain Collector / temple committee, ideally bundled with Mahakal (whose committee is also collector-led) as an Ujjain pack; liquor ritual is high-interest but ad-sensitive.",
  confidence="low",
  sources=[
    "https://www.aajtak.in/madhya-pradesh/story/a-special-rule-of-offering-prasad-was-also-made-for-kaal-bhairav-after-the-liquor-ban-was-implemented-in-ujjain-lcln-strc-2205444-2025-04-01",
    "https://thecsrjournal.in/vip-darshan-ujjain-kal-bhairav-temple-hindi/",
    "https://en.wikipedia.org/wiki/Kal_Bhairav_Temple,_Ujjain",
    "https://www.srimandir.com/temples/shrikalabhairav-temple",
    "https://trawell.in/madhya-pradesh/ujjain/kal-bhairava-temple",
    "https://www.ujjaindarshan.com/kal-bhairav-temple/",
  ],
)

updates[138] = dict(
  managing_body="not found (described as locally managed by hereditary priests/mahant; Varanasi district administration and police intervened on darshan touts, Dec 2025)",
  managing_body_type="not found",
  tier="Not streaming",
  official_stream_channels="not found",
  third_party_streams="not found",
  rights_holder_and_term="not found",
  aarti_schedule="Conflicting, aggregator-only: Mangala ~4:00-5:30, Bhog ~12:00, evening ~19:00-19:30, Shayan 20:30 or 23:00. Govt tourism site gives only opening 5:00-22:00 with midday closure",
  schedule_variations="Midday closure for bhog/rest (Incredible India); Sunday/Tuesday, Ashtami and Kalbhairav Ashtami (Nov-Dec) crowds; 3 km queues reported on New Year weekends",
  filming_rules="not found",
  online_donation="not found",
  existing_aggregator_presence="not found",
  opportunity_notes="Pair with Kashi Vishwanath/Annapurna as a Kashi circuit bundle; reported paid-darshan tout racket (Rs 500-1,100, Amar Ujala Dec 2025) shows weak formal governance, so identify the legal controller before any deal.",
  confidence="low",
  sources=[
    "https://www.incredibleindia.gov.in/en/uttar-pradesh/varanasi/kaal-bhairav-temple",
    "https://www.amarujala.com/video/uttar-pradesh/varanasi/video-network-of-brokerage-for-temple-darshan-exposed-at-kal-bhairav-temple-2025-12-08",
    "https://temple.yatradham.org/temple/kaal-bhairav-temple",
    "https://trawell.in/uttar-pradesh/varanasi/kaal-bhairav-mandir",
    "https://www.bhaktibharat.com/en/mandir/kaal-bhairav-mandir-varanasi",
  ],
)

# --- apply ---
import importlib
extra = BASE + "work-6/more.py"
try:
    exec(open(extra).read())
except FileNotFoundError:
    pass
out = []
for r in rows:
    u = updates.get(r["id"], {})
    nr = dict(r); nr.update(u); nr["last_checked"] = "2026-11-17"
    assert list(nr.keys()) == list(r.keys()), r["id"]
    out.append(nr)
json.dump(out, open(BASE + "redo-6.json", "w"), indent=2, ensure_ascii=False)
json.load(open(BASE + "redo-6.json"))
print("written", len(out), "updated", sorted(updates))
