"""Merge batch-*.json into temple_rights_map.xlsx and CSVs. Stdlib only."""
import csv, glob, json, os, zipfile
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__))
COLS = [
    ("id", 6), ("name", 34), ("location", 26), ("category", 18), ("deity_tradition", 18),
    ("tier", 18), ("why_reputed", 40), ("managing_body", 34), ("managing_body_type", 22),
    ("official_stream_channels", 44), ("third_party_streams", 36), ("rights_holder_and_term", 40),
    ("tender_links", 36), ("aarti_schedule", 44), ("schedule_variations", 36), ("filming_rules", 36),
    ("ads_or_content_restrictions", 30), ("online_donation", 36), ("existing_aggregator_presence", 30),
    ("opportunity_notes", 44), ("confidence", 11), ("sources", 50), ("last_checked", 12),
]
TIERS = ["Tender / licensed", "Already streaming", "Not streaming", "Unknown"]


def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(HERE, "batch-*.json"))):
        rows += json.load(open(f))
    for r in rows:
        if isinstance(r.get("sources"), list):
            r["sources"] = "\n".join(r["sources"])
        t = (r.get("tier") or "Unknown").strip()
        r["tier"] = next((x for x in TIERS if x.lower() == t.lower()), t)
    return sorted(rows, key=lambda r: int(r.get("id", 0)))


def col(i):
    s = ""
    i += 1
    while i:
        i, m = divmod(i - 1, 26)
        s = chr(65 + m) + s
    return s


def cell(ref, v, style=0):
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        return f'<c r="{ref}" s="{style}"><v>{v}</v></c>'
    return f'<c r="{ref}" s="{style}" t="inlineStr"><is><t xml:space="preserve">{escape(str(v if v is not None else ""))}</t></is></c>'


def sheet_xml(header, widths, data):
    cols = "".join(f'<col min="{i+1}" max="{i+1}" width="{w}" customWidth="1"/>' for i, w in enumerate(widths))
    out = ['<row r="1">' + "".join(cell(f"{col(i)}1", h, 1) for i, h in enumerate(header)) + "</row>"]
    for ri, row in enumerate(data, start=2):
        out.append(f'<row r="{ri}">' + "".join(cell(f"{col(i)}{ri}", v, 2) for i, v in enumerate(row)) + "</row>")
    last = f"{col(len(header)-1)}{max(len(data)+1, 1)}"
    return ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
            '<sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews>'
            f'<cols>{cols}</cols><sheetData>{"".join(out)}</sheetData>'
            f'<autoFilter ref="A1:{last}"/></worksheet>')


def write_xlsx(path, sheets):
    styles = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
              '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
              '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>'
              '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'
              '<fill><patternFill patternType="solid"><fgColor rgb="FF7A3E00"/></patternFill></fill></fills>'
              '<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>'
              '<cellXfs count="3"><xf/>'
              '<xf fontId="1" fillId="2" applyFont="1" applyFill="1"><alignment vertical="top" wrapText="1"/></xf>'
              '<xf applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs></styleSheet>')
    wb = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
          '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
          'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
          + "".join(f'<sheet name="{escape(n)}" sheetId="{i+1}" r:id="rId{i+1}"/>' for i, (n, _) in enumerate(sheets))
          + "</sheets></workbook>")
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(f'<Relationship Id="rId{i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{i+1}.xml"/>' for i in range(len(sheets)))
            + f'<Relationship Id="rId{len(sheets)+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>')
    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
          '<Default Extension="xml" ContentType="application/xml"/>'
          '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
          '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
          + "".join(f'<Override PartName="/xl/worksheets/sheet{i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(len(sheets)))
          + "</Types>")
    root = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>')
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", root)
        z.writestr("xl/workbook.xml", wb)
        z.writestr("xl/_rels/workbook.xml.rels", rels)
        z.writestr("xl/styles.xml", styles)
        for i, (_, xml) in enumerate(sheets):
            z.writestr(f"xl/worksheets/sheet{i+1}.xml", xml)


def main():
    rows = load()
    keys = [k for k, _ in COLS]
    widths = [w for _, w in COLS]
    as_list = lambda rs: [[r.get(k, "") for k in keys] for r in rs]

    # Summary sheet
    summary = [["Tier", "Sites", "Meaning"]]
    meaning = {
        "Tender / licensed": "Rights sold by tender/EOI or licensed to a third party. Bid or wait for expiry.",
        "Already streaming": "Temple streams itself. Approach for a non-exclusive licence of its feed.",
        "Not streaming": "No regular official stream. We would produce (install kit, pay fee or share).",
        "Unknown": "Could not determine. Needs a call or site visit.",
    }
    for t in TIERS:
        summary.append([t, sum(1 for r in rows if r["tier"] == t), meaning[t]])
    summary.append(["Total", len(rows), ""])
    summary.append(["", "", ""])
    summary.append(["Confidence", "Sites", "Meaning (the research agent's own rating of how sure it is the row's facts are correct; not a statistical score)"])
    conf_help = {
        "high": "Key facts (who runs it, whether it streams, stream link, aarti times) from official sources: temple site or YouTube, government page, tender document.",
        "medium": "Most key facts found, but some only from news reports.",
        "low": "Key facts missing, conflicting, or only from travel/aggregator sites. Do not rely on it yet.",
    }
    for c in ["high", "medium", "low"]:
        summary.append([c, sum(1 for r in rows if str(r.get("confidence", "")).lower() == c), conf_help[c]])
    summary.append(["", "", ""])
    summary.append(["Note", "", "Desk research by AI agents on 2026-11-17. Draft only: verify every fact with the temple or primary source before use."])

    sheets = [("Summary", sheet_xml(summary[0], [22, 8, 90], summary[1:])),
              ("All sites", sheet_xml(keys, widths, as_list(rows)))]
    for t in TIERS:
        sheets.append((t.replace("/", "-"), sheet_xml(keys, widths, as_list([r for r in rows if r["tier"] == t]))))
    out = os.path.join(HERE, "temple_rights_map.xlsx")
    write_xlsx(out, sheets)

    with open(os.path.join(HERE, "temple_rights_map.csv"), "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(keys)
        w.writerows(as_list(rows))
    print(f"{len(rows)} rows -> {out}")
    for s in summary[1:6]:
        print(s[0], s[1])


if __name__ == "__main__":
    main()
