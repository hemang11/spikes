import json, sys, os
base = "/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/redo/"
rows = json.load(open(base + "redo-2-input.json"))
upd_dir = base + "work-2/"
for r in rows:
    p = f"{upd_dir}row-{r['id']}.json"
    if os.path.exists(p):
        u = json.load(open(p))
        assert u["id"] == r["id"]
        r.update(u)
    r["last_checked"] = "2026-11-17"
json.dump(rows, open(base + "redo-2.json", "w"), indent=2, ensure_ascii=False)
keys = list(json.load(open(base + "redo-2-input.json"))[0].keys())
for r in json.load(open(base + "redo-2.json")):
    assert list(r.keys()) == keys, r["id"]
print("ok", len(rows))
