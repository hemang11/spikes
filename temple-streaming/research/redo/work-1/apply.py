import json, glob, os, sys
W = os.path.dirname(os.path.abspath(__file__))
rows = json.load(open(os.path.join(W, '..', 'redo-1-input.json')))
by = {r['id']: r for r in rows}
for f in sorted(glob.glob(os.path.join(W, 'updates', '*.json'))):
    u = json.load(open(f))
    r = by[u['id']]
    for k, v in u.items():
        assert k in r, (f, k)
        r[k] = v
    r['last_checked'] = '2026-11-17'
out = os.path.join(W, '..', 'redo-1.json')
json.dump(rows, open(out, 'w'), indent=2, ensure_ascii=False)
json.load(open(out))
print('wrote', len(rows), 'rows;', len(glob.glob(os.path.join(W, 'updates', '*.json'))), 'updated')
