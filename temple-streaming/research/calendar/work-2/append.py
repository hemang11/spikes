import json, sys
out = "/Users/hshrimali-mbp/Desktop/spikes/temple-streaming/research/calendar/events-2.json"
with open(out) as f:
    data = json.load(f)
with open(sys.argv[1]) as f:
    new = json.load(f)
names = {e["name"] for e in data}
for e in new:
    if e["name"] in names:
        data = [x if x["name"] != e["name"] else e for x in data]
    else:
        data.append(e)
data.sort(key=lambda e: e["start_date"])
with open(out, "w") as f:
    json.dump(data, f, indent=2, ensure_ascii=False)
print(len(data), "events")
