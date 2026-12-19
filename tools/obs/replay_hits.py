#!/usr/bin/env python3
"""Replay test, part 1: the hits enemies land on the marine.
For every (enemy kind, armor worn) in obs_hits.csv the positive hits seen in the logs must fit what the clone can roll:
  clone roll [lo, hi] for the species at that level, minus the armor; halved (rounded down) for halving armors in a fight
  round; while fleeing only the flat armor comes off.
FAIL  = the logs show a hit the clone cannot produce.
SHORT = with 150+ hits seen, the clone can produce hits the logs never showed (its range is too wide).
usage: python3 replay_hits.py <clone dir>   -> gen/replay_hits_report.md"""
import csv, json, subprocess, sys, collections, re, os
clone = sys.argv[1]; D = json.loads(subprocess.check_output(["node", "dump_clone.js", clone]))
norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
armors = {norm(a["name"]): a for a in D["armors"]}
for a in D["armors"]:                                   # the card shows the worn name (equippedName) where it differs
    if a.get("equippedName"): armors.setdefault(norm(a["equippedName"]), a); species = D["enemySpecies"]
def roll(sp, level):
    t = sp.get("damageByLevel") or {}
    return (t[str(level)], True) if str(level) in t else (None, False)
cells = collections.defaultdict(collections.Counter); items = collections.defaultdict(collections.Counter)
for r in csv.DictReader(open("obs_hits.csv")):
    if r["dir"] not in "FR": continue
    tgt = items if "Shield Generator" in r["item"] else cells
    key = (r["enemy"], r["armor"], r["dir"]) + ((r["item"],) if tgt is items else ())
    tgt[key][int(r["value"])] += int(r["count"])
fails, shorts, strays, passes, skipped = [], [], [], 0, collections.Counter(); power_unflagged = 0
for (enemy, armor, dr), h in sorted(cells.items()):
    pos = {v: n for v, n in h.items() if v > 0}; n = sum(pos.values())
    m = re.match(r"Level (\d+) (.+)", enemy); sp = species.get(m.group(2)); a = armors.get(norm(armor))
    if not a: skipped["armor not in the clone: " + armor] += n; continue
    if not sp: skipped["species not in the clone: " + m.group(2)] += n; continue
    rr, known = roll(sp, int(m.group(1)))
    if not known: skipped[f"no measured roll in the clone: {enemy}"] += n; continue
    halve = a.get("halvesDamage") and dr == "F"
    f = (lambda x: (x - a["armor"]) // 2) if halve else (lambda x: x - a["armor"])
    plo, phi = max(1, f(rr[0])), f(rr[1])
    where = f"{enemy} | {armor} | {'fight' if dr == 'F' else 'fleeing'}"
    if not pos:
        if phi >= 1 and sum(h.values()) >= 150: shorts.append(f"- {where}: {sum(h.values())} attacks, never a hit above 0; the clone can do up to {phi}")
        else: passes += 1
        continue
    olo, ohi = min(pos), max(pos)
    pw = {v: c for v, c in pos.items() if v > phi and v % (rr[1] + 1) == 0 and plo <= v // (rr[1] + 1) <= phi}
    power_unflagged += sum(pw.values()); pos = {v: c for v, c in pos.items() if v not in pw}; n = sum(pos.values())
    if not pos: passes += 1; continue
    olo, ohi = min(pos), max(pos)
    out = sum(c for v, c in pos.items() if v > phi or v < plo)
    if out and out / n <= 0.03 and n >= 30:
        strays.append(f"- {where}: {out} of {n} hits outside the clone's {plo}-{phi}: " + ", ".join(f"{v}x{c}" for v, c in sorted(pos.items()) if v > phi or v < plo)[:110]); passes += 1
    elif ohi > phi or (olo < plo): fails.append(f"- {where}: seen {olo}-{ohi} ({n} hits); the clone allows {plo}-{phi} (roll {rr[0]}-{rr[1]}, armor {a['armor']}{', halved' if halve else ''})")
    elif n >= 150 and out == 0 and (ohi < phi or (plo > 1 and olo > plo)): shorts.append(f"- {where}: seen {olo}-{ohi} ({n} hits); the clone allows {plo}-{phi}")
    else: passes += 1
# defence items: what they take off, read against the clone's range for the same enemy and armor
itemrep = []
for (enemy, armor, dr, item), h in sorted(items.items()):
    pos = {v: n for v, n in h.items() if v > 0}; n = sum(h.values())
    m = re.match(r"Level (\d+) (.+)", enemy); sp = species.get(m.group(2)); a = armors.get(norm(armor))
    if not a or not sp or n < 30: continue
    rr, known = roll(sp, int(m.group(1)))
    if not known: continue
    halve = a.get("halvesDamage") and dr == "F"
    f = (lambda x: (x - a["armor"]) // 2) if halve else (lambda x: x - a["armor"])
    itemrep.append(f"- {item} | {enemy} | {armor} | {'fight' if dr == 'F' else 'fleeing'}: seen {min(pos) if pos else 0}-{max(pos) if pos else 0} ({sum(pos.values())} hits above 0 of {n} attacks); without the item the clone gives {max(1, f(rr[0]))}-{f(rr[1])}")
os.makedirs("gen", exist_ok=True)
rep = ["# Replay test: enemy hits on the marine, clone against the logs", "", f"Cells (enemy kind x armor x fight/fleeing): {passes} pass, {len(fails)} FAIL, {len(shorts)} too wide.", "", f"Enemy power hits the log reader had not flagged, recognised here as a possible hit x (the enemy's top roll + 1): {power_unflagged}.", "", "## FAIL (the logs show a hit the clone cannot produce)", ""] + (fails or ["None."]) + ["", "## Too wide (150+ hits seen, never the clone's extremes)", ""] + (shorts or ["None."]) + ["", "## Stray hits (3% or less of a cell outside the clone's range)", ""] + (strays or ["None."]) + ["", "## With a Shield Generator carried (kept out of the test above)", ""] + (itemrep or ["None."]) + ["", "## Not tested", ""] + [f"- {k}: {v} hits" for k, v in skipped.most_common()]
open("gen/replay_hits_report.md", "w").write("\n".join(rep) + "\n"); print("\n".join(rep))
