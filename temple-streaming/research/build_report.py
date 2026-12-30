"""Inject batch-*.json into report_template.html -> REPORT.html (beside this script). Stdlib only."""
import glob, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
rows = [r for f in sorted(glob.glob(os.path.join(HERE, "batch-*.json"))) for r in json.load(open(f))]
for r in rows:
    if isinstance(r.get("sources"), list):
        r["sources"] = "\n".join(r["sources"])
    r["id"] = int(r["id"])
rows.sort(key=lambda r: r["id"])
data = json.dumps(rows, ensure_ascii=False).replace("</", "<\\/")
tpl = open(os.path.join(HERE, "report_template.html")).read()
out = os.path.join(HERE, "REPORT.html")
ev_path = os.path.join(HERE, "calendar", "events_all.json")
events = json.load(open(ev_path)) if os.path.exists(ev_path) else []
for e in events:
    if isinstance(e.get("sources"), list):
        e["sources"] = "\n".join(e["sources"])
ev_data = json.dumps(events, ensure_ascii=False).replace("</", "<\\/")
sl_path = os.path.join(HERE, "calendar", "shortlist.json")
sl = json.load(open(sl_path)) if os.path.exists(sl_path) else []
sl_data = json.dumps(sl[:50], ensure_ascii=False).replace("</", "<\\/")
open(out, "w").write(tpl.replace("__DATA__", data).replace("__EVENTS__", ev_data).replace("__SHORTLIST__", sl_data))
print(f"{len(events)} events embedded")
print(f"{len(rows)} rows -> {os.path.normpath(out)}")
