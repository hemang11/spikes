"""Replace rows in batch-*.json with improved rows from redo/redo-N.json (by id).
Keeps a one-time backup of the original batches in redo/original/."""
import glob, json, os, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
REDO = os.path.join(HERE, "redo")
backup = os.path.join(REDO, "original")
if not os.path.isdir(backup):
    os.makedirs(backup)
    for f in glob.glob(os.path.join(HERE, "batch-*.json")):
        shutil.copy(f, backup)

improved = {}
for f in sorted(glob.glob(os.path.join(REDO, "redo-[0-9].json"))):
    for r in json.load(open(f)):
        improved[int(r["id"])] = r
print("improved rows available:", len(improved))

changed = 0
for f in sorted(glob.glob(os.path.join(HERE, "batch-*.json"))):
    rows = json.load(open(f))
    for i, r in enumerate(rows):
        new = improved.get(int(r["id"]))
        if new is not None and new != r:
            rows[i] = new
            changed += 1
    json.dump(rows, open(f, "w"), ensure_ascii=False, indent=2)
print("rows replaced:", changed)
