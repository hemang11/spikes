import json,glob,sys
ev=[]
for f in sorted(glob.glob('chunk*.json'), key=lambda x:int(x[5:-5])):
    ev+=json.load(open(f))
keys=["name","alt_names","tradition","category","start_date","end_date","key_moment","date_confidence","primary_sites","site_ids","regions","expected_scale","why_people_tune_in","current_broadcast","home_ritual_tiein","marketing_hook","ripple_score","ripple_reason","ops_lead_time","notes","sources"]
for e in ev:
    for k in keys: assert k in e,(e['name'],k)
    assert e['date_confidence'] in ('verified','estimated')
    assert '2026-11-18'<=e['end_date'] and e['start_date']<='2027-05-31', e['name']
out=[{k:e[k] for k in keys} for e in ev]
json.dump(out,open('../events-6.json','w'),ensure_ascii=False,indent=2)
print(len(out),'events written')
