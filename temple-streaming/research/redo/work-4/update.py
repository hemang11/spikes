"""Apply patch JSON files (patch-<id>.json) onto rows.json and write the output file."""
import json, glob, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "redo-4.json")

rows = json.load(open(os.path.join(HERE, "rows.json")))
by_id = {r["id"]: r for r in rows}
for p in sorted(glob.glob(os.path.join(HERE, "patch-*.json"))):
    patch = json.load(open(p))
    rid = patch.pop("id")
    r = by_id[rid]
    extra = patch.pop("add_sources", [])
    drop = patch.pop("drop_sources", [])
    for k, v in patch.items():
        if k not in r:
            sys.exit(f"unknown key {k} in {p}")
        r[k] = v
    r["sources"] = [s for s in r["sources"] if s not in drop]
    for s in extra:
        if s not in r["sources"]:
            r["sources"].append(s)
    r["last_checked"] = "2026-11-17"

json.dump(rows, open(OUT, "w"), indent=2, ensure_ascii=False)
json.load(open(OUT))
print("wrote", len(rows), "rows to", os.path.normpath(OUT))
