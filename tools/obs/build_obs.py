#!/usr/bin/env python3
"""Merge the per-log digests (digests/<account>__<log>.json) into the observation tables.
  obs_kills.csv : account,rank,weapon,armor,item,enemy,met,kills,fight_first,run_first,exp_lo,exp_hi,cr_lo,cr_hi,enemy_power,my_power
  obs_hits.csv  : account,rank,weapon,armor,item,enemy,dir,value,count   dir F = enemy hit while fighting, R = while fleeing, M = my hit
  obs_rank.json : per rank, all accounts together: enemy -> met/kills/exp/credits ranges, shares; cards (type, health, weapon, armor)
Other players' names never appear here: only enemy kinds, gear names and numbers."""
import json, glob, os, csv, collections, re
RANKS = ["Recruit","Private","Private First Class","Specialist","Corporal","Sergeant","Staff Sergeant","Master Sergeant","Sergeant Major","Warrant Officer","Lieutenant"]
K = collections.OrderedDict(); H = collections.Counter(); cards = {}
def rng(a, b):
    if not b: return a
    if not a: return list(b)
    return [min(a[0], b[0]), max(a[-1], b[-1])]
for f in sorted(glob.glob("digests/*.json")):
    acc = os.path.basename(f).split("__")[0]; d = json.load(open(f))
    for g, v in d["groups"].items():
        parts = g.split(" | ")
        if len(parts) == 3: parts.append("?")
        if len(parts) != 4: continue
        rank, weapon, armor, item = parts
        item = re.sub(r"\s*\[.*$", "", item).strip() or "?"
        for e, x in v["enemies"].items():
            if not re.match(r"^Level \d+ ", e): continue          # enemy kinds only (never marines)
            k = (acc, rank, weapon, armor, item, e)
            o = K.setdefault(k, {"met":0,"kills":0,"ff":0,"rf":0,"exp":None,"cr":None,"ep":[],"mp":[]})
            o["met"] += x.get("met",0); o["kills"] += x.get("kills",0); o["ff"] += x.get("fightFirst",0); o["rf"] += x.get("runFirst",0)
            o["exp"] = rng(o["exp"], x.get("exp")); o["cr"] = rng(o["cr"], x.get("credits"))
            o["ep"] += x.get("enemyPower") or []; o["mp"] += x.get("myPower") or []
            for dname, key in (("F","fight"),("R","flee"),("M","mine")):
                for val, n in (x.get(key) or {}).items(): H[k + (dname, int(val))] += n
    for e, c in (d.get("cards") or {}).items():
        if re.match(r"^Level \d+ ", e): cards.setdefault(e, c)
with open("obs_kills.csv","w",newline="") as fh:
    w = csv.writer(fh); w.writerow("account,rank,weapon,armor,item,enemy,met,kills,fight_first,run_first,exp_lo,exp_hi,cr_lo,cr_hi,enemy_power,my_power".split(","))
    for (acc,rank,weapon,armor,item,e), o in K.items():
        ex = o["exp"] or ["",""]; cr = o["cr"] or ["",""]
        w.writerow([acc,rank,weapon,armor,item,e,o["met"],o["kills"],o["ff"],o["rf"],ex[0],ex[-1],cr[0],cr[-1]," ".join(map(str,o["ep"]))," ".join(map(str,o["mp"]))])
with open("obs_hits.csv","w",newline="") as fh:
    w = csv.writer(fh); w.writerow("account,rank,weapon,armor,item,enemy,dir,value,count".split(","))
    for k in sorted(H, key=lambda k: (k[0], RANKS.index(k[1]) if k[1] in RANKS else 99, k[2], k[3], k[4], k[5], k[6], k[7])): w.writerow(list(k) + [H[k]])
R = {}
for (acc,rank,weapon,armor,item,e), o in K.items():
    r = R.setdefault(rank, {}); x = r.setdefault(e, {"met":0,"kills":0,"exp":None,"cr":None})
    x["met"] += o["met"]; x["kills"] += o["kills"]; x["exp"] = rng(x["exp"], o["exp"]); x["cr"] = rng(x["cr"], o["cr"])
out = {}
for rank in sorted(R, key=lambda r: RANKS.index(r) if r in RANKS else 99):
    R[rank] = {e: x for e, x in R[rank].items() if x["met"] > 0}
    tot = sum(x["met"] for x in R[rank].values())
    out[rank] = {"fights": tot, "enemies": {e: dict(x, share=round(x["met"]/tot, 4), card=cards.get(e)) for e, x in sorted(R[rank].items(), key=lambda kv: -kv[1]["met"])}}
json.dump(out, open("obs_rank.json","w"), indent=1)
print("kills rows", len(K), "hit cells", len(H), "hits", sum(H.values()))
for rank, v in out.items(): print(f"  {rank:20s} fights {v['fights']:6d} kinds {len(v['enemies'])}")
