import json, glob, os, sys
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'events-5.json')
events = []
for f in sorted(glob.glob(os.path.join(here, 'chunk*.json'))):
    with open(f) as fh:
        events.extend(json.load(fh))
keys = ["name","alt_names","tradition","category","start_date","end_date","key_moment","date_confidence","primary_sites","site_ids","regions","expected_scale","why_people_tune_in","current_broadcast","home_ritual_tiein","marketing_hook","ripple_score","ripple_reason","ops_lead_time","notes","sources"]
for e in events:
    missing = [k for k in keys if k not in e]
    assert not missing, (e.get('name'), missing)
    assert e['date_confidence'] in ('verified','estimated'), e['name']
    assert '2026-11-18' <= e['start_date'] <= '2027-05-31' or e['end_date'] >= '2026-11-18', e['name']
events.sort(key=lambda e: e['start_date'])
events = [{k: e[k] for k in keys} for e in events]
with open(out, 'w') as fh:
    json.dump(events, fh, indent=2, ensure_ascii=False)
json.load(open(out))
print(len(events), 'events written to', os.path.normpath(out))
