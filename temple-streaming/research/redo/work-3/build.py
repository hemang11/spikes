import json, sys, os
D = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(D)
rows = json.load(open(os.path.join(R, 'redo-3-input.json')))
upd = {}
for f in sorted(os.listdir(D)):
    if f.startswith('u_') and f.endswith('.json'):
        for k, v in json.load(open(os.path.join(D, f))).items():
            upd[int(k)] = v
out = []
for r in rows:
    r = dict(r)
    r.update(upd.get(r['id'], {}))
    r['last_checked'] = '2026-11-17'
    out.append(r)
keys = list(rows[0].keys())
for r in out:
    assert list(r.keys()) == keys, r['id']
json.dump(out, open(os.path.join(R, 'redo-3.json'), 'w'), ensure_ascii=False, indent=2)
json.load(open(os.path.join(R, 'redo-3.json')))
print('written', len(out), 'updated ids', sorted(upd))
