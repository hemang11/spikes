import json, sys
W = '/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/redo/work-5/'
OUT = '/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/redo/redo-5.json'
rows = json.load(open(W + 'rows.json'))
patch = json.load(open(sys.argv[1]))
byid = {r['id']: r for r in rows}
for pid, upd in patch.items():
    r = byid[int(pid)]
    extra = upd.pop('add_sources', [])
    for k, v in upd.items():
        assert k in r, k
        r[k] = v
    for s in extra:
        if s not in r['sources']:
            r['sources'].append(s)
    r['last_checked'] = '2026-11-17'
json.dump(rows, open(W + 'rows.json', 'w'), indent=2, ensure_ascii=False)
json.dump(rows, open(OUT, 'w'), indent=2, ensure_ascii=False)
json.load(open(OUT))
print('ok', len(rows))
