"""Merge calendar/events-*.json -> calendar/events_all.json, temple_event_calendar.xlsx/.csv. Stdlib only."""
import csv, glob, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from build_sheet import sheet_xml, write_xlsx  # noqa: E402

CAL = os.path.join(HERE, "calendar")
COLS = [
    ("event_id", 8), ("start_date", 12), ("end_date", 12), ("name", 32), ("tradition", 14), ("category", 20),
    ("ripple_score", 8), ("ripple_reason", 36), ("key_moment", 34), ("date_confidence", 11),
    ("primary_sites", 40), ("site_ids", 10), ("regions", 22), ("expected_scale", 32),
    ("why_people_tune_in", 36), ("current_broadcast", 32), ("home_ritual_tiein", 34),
    ("marketing_hook", 36), ("ops_lead_time", 30), ("alt_names", 20), ("notes", 36), ("sources", 50),
]
MONTHS = [("2026-11", "Nov 2026"), ("2026-12", "Dec 2026"), ("2027-01", "Jan 2027"), ("2027-02", "Feb 2027"),
          ("2027-03", "Mar 2027"), ("2027-04", "Apr 2027"), ("2027-05", "May 2027")]


# Cross-agent duplicates, matched by name prefix (non-recurring events only).
MERGES = [
    ["Pushkar Kartik Mela", "Pushkar Mela and Kartik Purnima"],
    ["Dev Deepawali, Varanasi"],
    ["Vaikuntha Chaturdashi"],
    ["Kalabhairav Jayanti"],
    ["Vivah Panchami"],
    ["Arudra Darshan"],
    ["Champa Shashti"],
    ["Vaikuntha Ekadashi"],
    ["Sabarimala Mandala Pooja"],
    ["Makaravilakku at Sabarimala", "Sabarimala Makaravilakku"],
    ["Ram Mandir Pran Pratishtha anniversary", "Ram Lalla Pratishtha Dwadashi"],
    ["Thaipusam"],
    ["Mauni Amavasya"],
    ["Ganesh Jayanti (Maghi", "Maghi Ganesh Jayanti"],
    ["Vasant Panchami", "Basant Panchami snan"],
    ["Narmada Jayanti"],
    ["Attukal Pongala"],
    ["Medaram Mini Jatara", "Mini Medaram Jatara"],
    ["Guru Ravidas Jayanti"],
    ["Magh Purnima", "Maghi Purnima snan"],
    ["Maha Shivratri", "Mahashivratri at the Jyotirlingas"],
    ["Rangbhari Ekadashi", "Kashi Rangbhari Ekadashi"],
    ["Holika Dahan and Holi", "Holi / Dol Purnima"],
    ["Panguni Uthiram"],
    ["Srisailam Ugadi Mahotsavam", "Ugadi Mahotsavam, Srisailam"],
    ["Chaitra Navratri"],
    ["Madurai Chithirai Thiruvizha"],
    ["Haridwar Kumbh 3rd Amrit Snan", "Baisakhi / Mesha Sankranti snan, Haridwar"],
    ["Ram Navami (Ayodhya", "Ram Navami Surya Tilak"],
    ["Bhadrachalam Sri Sita Rama Kalyanam", "Sita Rama Kalyanam and Pattabhishekam"],
    ["Thrissur Pooram"],
    # Specific prefixes: regional Hanuman Jayantis (Kannada Dec, Tamil Jan, Telugu May) are separate events.
    ["Hanuman Jayanti (Chaitra Purnima", "Hanuman Jayanti at major"],
    ["Char Dham Yatra 2027 opening", "Gangotri and Yamunotri door opening"],
    ["Puri Chandan Yatra"],
    ["Simhachalam Chandanotsavam"],
    ["Narasimha Jayanti"],
]


def dedupe(ev):
    rec = [e for e in ev if e.get("category") == "Recurring observance"]
    rest = [e for e in ev if e.get("category") != "Recurring observance"]
    used = set()
    out = []
    for prefixes in MERGES:
        group = [e for e in rest if id(e) not in used and any(str(e.get("name", "")).startswith(p) for p in prefixes)]
        if len(group) < 2:
            continue
        for e in group:
            used.add(id(e))
        group.sort(key=lambda e: (-e["ripple_score"], -len(e.get("site_ids") or [])))
        keep = dict(group[0])
        for o in group[1:]:
            ids = list(keep.get("site_ids") or []) + [i for i in (o.get("site_ids") or []) if i not in (keep.get("site_ids") or [])]
            keep["site_ids"] = ids
            srcs = list(keep.get("sources") or []) + [s for s in (o.get("sources") or []) if s not in (keep.get("sources") or [])]
            keep["sources"] = srcs
            keep["start_date"] = min(keep["start_date"], o["start_date"])
            keep["end_date"] = max(keep["end_date"], o["end_date"])
            if o.get("date_confidence") != "verified":
                keep["date_confidence"] = "estimated"  # verified only if every merged source verified
            alt = keep.get("alt_names") or ""
            keep["alt_names"] = (alt + "; " if alt else "") + o["name"]
            note = keep.get("notes") or ""
            keep["notes"] = (note + " " if note else "") + f"[Merged duplicate from another agent: '{o['name']}', {o['start_date']} to {o['end_date']}, ripple {o['ripple_score']}.]"
        out.append(keep)
    out += [e for e in rest if id(e) not in used]
    return out + rec


def load():
    ev = []
    for f in sorted(glob.glob(os.path.join(CAL, "events-[0-9].json"))):
        src = os.path.basename(f)
        for e in json.load(open(f)):
            e["_source_file"] = src
            ev.append(e)
    for e in ev:
        try:
            e["ripple_score"] = int(e.get("ripple_score") or 0)
        except (TypeError, ValueError):
            e["ripple_score"] = 0
        e["end_date"] = e.get("end_date") or e.get("start_date")
    n0 = len(ev)
    ev = dedupe(ev)
    print(f"deduped {n0} -> {len(ev)}")
    ev.sort(key=lambda e: (e.get("start_date") or "9999", -e["ripple_score"], e.get("name", "")))
    for i, e in enumerate(ev, 1):
        e["event_id"] = i
    return ev


TIER_BONUS = {"Already streaming": 4, "Tender / licensed": 0, "Unknown": -1, "Not streaming": -2}


def shortlist(ev, n=60):
    """Rank rights-map sites by event pull: sum of ripple scores (3+) of non-recurring
    events tagged to the site, plus a readiness bonus by tier."""
    sites = {int(r["id"]): r for f in glob.glob(os.path.join(HERE, "batch-*.json")) for r in json.load(open(f))}
    pull, names = {}, {}
    for e in ev:
        if e.get("category") == "Recurring observance" or e["ripple_score"] < 3:
            continue
        for i in e.get("site_ids") or []:
            try:
                i = int(i)
            except (TypeError, ValueError):
                continue
            if i in sites:
                pull[i] = pull.get(i, 0) + e["ripple_score"]
                names.setdefault(i, []).append(e)
    out = []
    for i, s in sites.items():
        p = pull.get(i, 0)
        bonus = TIER_BONUS.get(s["tier"], 0)
        evs = sorted(names.get(i, []), key=lambda e: (-e["ripple_score"], e["start_date"]))
        out.append({
            "site_id": i, "name": s["name"], "location": s["location"], "tier": s["tier"],
            "confidence": s["confidence"], "event_pull": p, "readiness_bonus": bonus, "score": p + bonus,
            "big_events": "; ".join(f"{e['name']} ({e['start_date']})" for e in evs[:6]),
            "event_count": len(evs),
        })
    out.sort(key=lambda r: (-r["score"], -r["event_pull"]))
    for k, r in enumerate(out, 1):
        r["rank"] = k
    return out[:n]


def flat(e, k):
    v = e.get(k, "")
    if isinstance(v, list):
        return "\n".join(str(x) for x in v) if k == "sources" else ", ".join(str(x) for x in v)
    return v


def main():
    ev = load()
    json.dump(ev, open(os.path.join(CAL, "events_all.json"), "w"), ensure_ascii=False, indent=1)
    keys = [k for k, _ in COLS]
    widths = [w for _, w in COLS]
    rows = lambda es: [[flat(e, k) for k in keys] for e in es]
    is_rec = lambda e: e.get("category") == "Recurring observance"

    summ = [["Item", "Count", "Notes"], ["Events (all)", len(ev), "18 Nov 2026 to 31 May 2027"]]
    for s in (5, 4, 3):
        summ.append([f"Ripple score {s}", sum(1 for e in ev if e["ripple_score"] == s), ""])
    summ.append(["Recurring observances", sum(1 for e in ev if is_rec(e)), "Ekadashi, Purnima, Pradosh, weekly days, etc."])
    for t in sorted({e.get("tradition", "") for e in ev}):
        summ.append([f"Tradition: {t}", sum(1 for e in ev if e.get("tradition") == t), ""])
    summ.append(["Dates estimated", sum(1 for e in ev if e.get("date_confidence") != "verified"), "Moon-dependent or unconfirmed: re-check before planning"])
    summ.append(["Ripple score", "", "5 national mega-moment; 4 major site/regional; 3 significant regional; 2 small; 1 routine. Agent judgement."])
    summ.append(["Note", "", "Desk research by AI agents, 18 Nov 2026. Verify dates against a panchang / official body before committing."])

    sheets = [("Summary", sheet_xml(summ[0], [26, 8, 90], summ[1:])),
              ("Big events (4-5)", sheet_xml(keys, widths, rows([e for e in ev if e["ripple_score"] >= 4]))),
              ("All events", sheet_xml(keys, widths, rows(ev)))]
    for pref, label in MONTHS:
        sheets.append((label, sheet_xml(keys, widths, rows([e for e in ev if str(e.get("start_date", "")).startswith(pref) and not is_rec(e)]))))
    sheets.append(("Recurring", sheet_xml(keys, widths, rows([e for e in ev if is_rec(e)]))))
    sl = shortlist(ev)
    json.dump(sl, open(os.path.join(CAL, "shortlist.json"), "w"), ensure_ascii=False, indent=1)
    sl_keys = ["rank", "site_id", "name", "location", "tier", "confidence", "event_pull", "readiness_bonus", "score", "event_count", "big_events"]
    sheets.insert(1, ("Shortlist (event pull)", sheet_xml(sl_keys, [6, 7, 34, 24, 18, 11, 10, 10, 8, 8, 90],
                                                          [[r[k] for k in sl_keys] for r in sl])))
    write_xlsx(os.path.join(HERE, "temple_event_calendar.xlsx"), sheets)
    with open(os.path.join(HERE, "temple_event_calendar.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(keys)
        w.writerows(rows(ev))
    print(f"{len(ev)} events; ripple5={sum(e['ripple_score']==5 for e in ev)} ripple4={sum(e['ripple_score']==4 for e in ev)}")


if __name__ == "__main__":
    main()
