"""Merge work-1/part*.json into ../events-1.json, sorted by start_date, and validate."""
import glob
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "events-1.json")

REQUIRED = [
    "name", "alt_names", "tradition", "category", "start_date", "end_date",
    "key_moment", "date_confidence", "primary_sites", "site_ids", "regions",
    "expected_scale", "why_people_tune_in", "current_broadcast",
    "home_ritual_tiein", "marketing_hook", "ripple_score", "ripple_reason",
    "ops_lead_time", "notes", "sources",
]

events = []
for path in sorted(glob.glob(os.path.join(HERE, "part*.json"))):
    with open(path) as f:
        events.extend(json.load(f))

for e in events:
    missing = [k for k in REQUIRED if k not in e]
    assert not missing, (e.get("name"), missing)
    assert e["date_confidence"] in ("verified", "estimated"), e["name"]
    assert 1 <= e["ripple_score"] <= 5, e["name"]
    # must overlap the 18 Nov - 31 Dec 2026 window
    assert e["start_date"] <= "2026-12-31" and e["end_date"] >= "2026-11-18", e["name"]
    assert e["start_date"] <= e["end_date"], e["name"]

events.sort(key=lambda e: (e["start_date"], -e["ripple_score"]))
with open(OUT, "w") as f:
    json.dump(events, f, indent=2, ensure_ascii=False)

with open(OUT) as f:
    json.load(f)
print(f"wrote {len(events)} events to {os.path.normpath(OUT)}")
