#!/usr/bin/env python3
"""Replay test, part 2: the marine's hits on enemies.
For every (weapon, item carried, enemy kind) in obs_hits.csv the hits above 0 seen in the logs must be values the clone can
produce: weapon roll - enemy armor, halved for a wrong target type and/or an enemy energy shield, plus a damage item's bonus
(the same steps as calcPlayerSwingOnEnemy in js/engine.js; power hits are kept apart by the log reader).
FAIL = a real share (over 3%) of the hits seen are values the clone cannot produce.   WIDE = 150+ hits seen and the clone's
lowest or highest value never showed.   usage: python3 replay_mine.py <clone dir>  -> gen/replay_mine_report.md"""
import csv, json, subprocess, sys, collections, re, os, math
clone = sys.argv[1]; D = json.loads(subprocess.check_output(["node", "dump_clone.js", clone]))
norm = lambda x: re.sub(r"[^a-z0-9]", "", x.lower())
weapons = {}
for w in D["weapons"]:                                  # first by list name (without "(2x)"), then by the worn name on the card
    weapons.setdefault(norm(re.sub(r"\(\dx\)", "", w["name"])), w)
for w in D["weapons"]:
    if w.get("equippedName"): weapons.setdefault(norm(w["equippedName"]), w)
items = {norm(i["name"]): i for i in D["items"]}; species = D["enemySpecies"]
jsround = lambda x: math.floor(x + 0.5)
def outcomes(w, sp, bonus):
    hi = w["rollMax"] if w.get("rollMax") is not None else w["maxDmg"]
    lo = w["rollMin"] if w.get("rollMin") is not None else min(w["minDmg"] + 1, hi)
    wrong = (w.get("targetType") == "ground" and sp.get("unitType") == "Air") or (w.get("targetType") == "air" and sp.get("unitType") == "Ground")
    sh = bool(sp.get("hasEnergyShield")); res = set()
    for raw in range(lo, hi + 1):
        d = raw - (sp.get("armor") or 0)
        if d > 0:
            if wrong and sh: d = (jsround(d / 2) // 2) if sp.get("armorName") == "Shield" else ((d // 2) // 2)
            elif wrong or sh: d //= 2
            if w.get("psiPenalty") and sh and d > 0: d //= 2
        if d > 0: res.add(d + bonus)
    return res, (lo, hi), wrong, sh
cells = collections.defaultdict(collections.Counter)
for r in csv.DictReader(open("obs_hits.csv")):
    if r["dir"] != "M": continue
    it = items.get(norm(r["item"]))
    cells[(r["weapon"], r["item"] if it and it.get("effect") == "damage" else "", r["enemy"])][int(r["value"])] += int(r["count"])
fails, wides, strays, passes, skipped = [], [], [], 0, collections.Counter(); power_unflagged = power_base = 0
for (weapon, item, enemy), h in sorted(cells.items()):
    pos = {v: n for v, n in h.items() if v > 0}; n = sum(pos.values())
    m = re.match(r"Level (\d+) (.+)", enemy); sp = species.get(m.group(2)); w = weapons.get(norm(weapon)); it = items.get(norm(item))
    if not w: skipped["weapon not in the clone: " + weapon] += n; continue
    if not sp: skipped["species not in the clone: " + m.group(2)] += n; continue
    bonus = it["value"] if it and it.get("effect") == "damage" else 0
    can, rr, wrong, sh = outcomes(w, sp, bonus)
    where = f"{weapon}{' + ' + item if bonus else ''} | {enemy}"
    how = f"roll {rr[0]}-{rr[1]}, armor {sp.get('armor')}" + (", wrong target" if wrong else "") + (", shield" if sh else "") + (f", +{bonus}" if bonus else "")
    if not pos:
        if can and sum(h.values()) >= 150: wides.append(f"- {where}: {sum(h.values())} shots, all misses; the clone gives {min(can)}-{max(can)} ({how})")
        else: passes += 1
        continue
    # power hits the log reader did not flag (second shot of a 2x weapon): a possible value x the weapon's top roll
    pw = {v: c for v, c in pos.items() if v not in can and v % rr[1] == 0 and (v // rr[1]) in can}
    power_unflagged += sum(pw.values()); power_base += n
    pos = {v: c for v, c in pos.items() if v not in pw}; n = sum(pos.values())
    if not pos: passes += 1; continue
    bad = {v: c for v, c in pos.items() if v not in can}; nb = sum(bad.values())
    canr = f"{min(can)}-{max(can)}" if can else "nothing"
    if nb and (nb / n > 0.03 or n < 30): fails.append(f"- {where}: seen {min(pos)}-{max(pos)} ({n} hits), {nb} of them impossible in the clone, which gives {canr} ({how})")
    elif nb: strays.append(f"- {where}: {nb} of {n} hits outside the clone's {canr}: " + ", ".join(f"{v}x{c}" for v, c in sorted(bad.items()))[:100]); passes += 1
    elif n >= 150 and can and (max(pos) < max(can) or min(pos) > min(can)): wides.append(f"- {where}: seen {min(pos)}-{max(pos)} ({n} hits); the clone gives {canr} ({how})")
    else: passes += 1
os.makedirs("gen", exist_ok=True)
rep = ["# Replay test: the marine's hits on enemies, clone against the logs", "", f"Cells (weapon x damage item x enemy kind): {passes} pass, {len(fails)} FAIL, {len(wides)} too wide.", "", f"Power hits the log reader had not flagged, recognised here as a possible value x the weapon's top roll: {power_unflagged} of {power_base} hits.", "", "## FAIL", ""] + (fails or ["None."]) + ["", "## Too wide (150+ hits seen, the clone's lowest or highest value never showed)", ""] + (wides or ["None."]) + ["", "## Stray hits (3% or less of a cell)", ""] + (strays or ["None."]) + ["", "## Not tested", ""] + ([f"- {k}: {v} hits" for k, v in skipped.most_common()] or ["Nothing left out."])
open("gen/replay_mine_report.md", "w").write("\n".join(rep) + "\n"); print("\n".join(rep))
