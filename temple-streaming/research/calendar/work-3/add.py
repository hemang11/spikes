import json, sys, os
OUT = "/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/calendar/events-3.json"
def add(new):
    cur = json.load(open(OUT)) if os.path.exists(OUT) else []
    names = {e["name"] for e in cur}
    for e in new:
        if e["name"] in names:
            cur = [x for x in cur if x["name"] != e["name"]]
        cur.append(e)
    json.dump(cur, open(OUT, "w"), indent=2, ensure_ascii=False)
    print(len(cur), "events")
if __name__ == "__main__":
    add(json.load(open(sys.argv[1])))
