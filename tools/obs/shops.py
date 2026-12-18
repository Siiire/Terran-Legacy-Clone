#!/usr/bin/env python3
"""Shop and locker lists per rank, read from the recorded html (select WEAPON / ARMOR option lists).
usage: python3 -I shops.py <log.jsonl> [...]  -> shops.json + printed summary. Names of marines are never kept."""
import json, re, sys, collections
RANKS = ["Recruit","Private First Class","Private","Specialist","Corporal","Staff Sergeant","Master Sergeant","Sergeant Major","Sergeant","Warrant Officer","Lieutenant"]
RX = re.compile(r"\b(" + "|".join(RANKS) + r") \S+ Credits \$")
seen = collections.defaultdict(collections.Counter)
for f in sys.argv[1:]:
    with open(f, encoding="utf-8", errors="replace") as fh:
        for line in fh:
            if "<select" not in line and "<SELECT" not in line: continue
            try: d = json.loads(line)
            except Exception: continue
            if d.get("frame") != "Feature": continue
            h = d.get("html") or ""; t = d.get("text") or ""
            m = RX.search(re.sub(r"\s+", " ", t))
            if not m: continue
            for sm in re.finditer(r'<select name="?(WEAPON|ARMOR)"?[^>]*>(.*?)</select>', h, re.I | re.S):
                opts = tuple((v, re.sub(r"\s+", " ", x).strip()) for v, x in re.findall(r'<option value="?([^">]*)"?[^>]*>([^<]*)', sm.group(2), re.I))
                place = "locker" if "Forbidden Armor Locker" in t else ("guns" if sm.group(1).upper() == "WEAPON" else "armor shop")
                seen[(m.group(1), place)][opts] += 1
order = ["Recruit","Private","Private First Class","Specialist","Corporal","Sergeant","Staff Sergeant","Master Sergeant","Sergeant Major","Warrant Officer","Lieutenant"]
out = {}; lists = collections.defaultdict(dict)
for (rank, place), c in seen.items():
    opts, n = c.most_common(1)[0]
    out.setdefault(rank, {})[place] = {"pages": sum(c.values()), "variants": len(c), "options": [list(o) for o in opts]}
    lists[place].setdefault(opts, []).append(rank)
json.dump({r: out[r] for r in order if r in out}, open("shops.json", "w"), indent=1)
for place, d in lists.items():
    print("==", place, "-", len(d), "different list(s)")
    for opts, ranks in d.items():
        print("  ranks:", ", ".join(sorted(ranks, key=order.index)))
        for v, x in opts: print("     ", v, "|", x)
for r in order:
    if r in out: print(r, {p: (v["pages"], v["variants"]) for p, v in out[r].items()})
