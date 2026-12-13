#!/usr/bin/env python3
"""
Terran Legacy log analyzer.

Reads one or more .jsonl files exported by the Terran Legacy Recorder userscript
and estimates the hidden numbers the clone needs: hit and miss chances,
power-hit chances, escape chance, damage ranges, enemy stats, rewards and
hospital prices.

Usage:
    python3 tl_analyze.py terran-legacy-log-*.jsonl

Don't pass an old export together with a newer one from the same browser:
each export contains everything since the last "Delete all saved pages",
so the overlap would be counted twice.

The patterns match the wording of the real game (checked against a live
session in December 2026).
"""
import json
import math
import re
import sys
from collections import defaultdict

E = r"(?P<enemy>.+?)"
PATTERNS = {
    "power":       re.compile(r"^\*\*POWER HIT\*\*$"),
    "enemy_hit":   re.compile(rf"^The {E} hits you with (?P<weapon>.+?) for (?P<dmg>[\d,]+)\.?$"),
    "enemy_miss":  re.compile(rf"^The {E} (?:misses you!?|attacks, but does not hit you!?)$"),
    "player_hit":  re.compile(rf"^You hit the {E} with your (?P<weapon>.+?) for (?P<dmg>[\d,]+)\.?$"),
    "player_miss": re.compile(rf"^You miss the {E}\.?$"),
    "escape_ok":   re.compile(r"^You successfully escape!?$"),
    "escape_bad":  re.compile(rf"^(?:You failed to escape!?|You turn around to run away, but the {E} is too fast for you!?)$"),
    "encounter":   re.compile(rf"^You encounter an? {E}!?$"),
    "kill":        re.compile(rf"^You have killed the {E}!?$"),
    "death":       re.compile(rf"^The {E} has killed you\.?$"),
    "reward":      re.compile(r"^You gain (?P<exp>[\d,]+) experience, and (?P<cr>[\d,]+) credits\.?$"),
    "heal_paid":   re.compile(r"^You pay (?P<cr>[\d,]+) credits\. \(for (?P<hp>[\d,]+) HP\)$"),
    "inject":      re.compile(r"^You have been injected with (?P<drug>\S+?), and your health is now"),
}
# Enemy card shown during a fight: "Level 2 Zergling - Ground / Health (15/15) / Weapon Claw / Armor Hide"
ENEMY_CARD = re.compile(
    r"^(?P<name>Level \d+ .+?) - (?P<kind>\w+)\s*\n\s*Health\s*\((?P<hp>[\d,]+)/(?P<max>[\d,]+)\)\s*\n"
    r"\s*Weapon\s+(?P<weapon>.+?)\s*\n\s*Armor\s+(?P<armor>.+?)\s*$", re.M)
# Player card: "<Rank> <name> / Credits $x / Bank $y / Health (a/b) / Weapon w / Armor a"
PLAYER_CARD = re.compile(
    r"^(?P<who>.+?)\s*\n\s*Credits\s*\$(?P<cr>[\d,.]+)\s*\n(?:.*\n){0,6}?\s*Weapon\t\s*(?P<weapon>.+?)\s*\n\s*Armor\t\s*(?P<armor>.+?)\s*$",
    re.M)


def num(s):
    return int(str(s).replace(",", ""))


def wilson(k, n, z=1.96):
    """95% confidence interval for a proportion k/n."""
    if n == 0:
        return (0.0, 1.0)
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, c - h), min(1.0, c + h))


def log_lines(text):
    out = []
    for raw in text.splitlines():
        line = raw.strip()
        if any(p.match(line) for p in PATTERNS.values()):
            out.append(line)
    return out


def new_lines(prev, cur):
    """Count only lines that weren't on the previous page.

    The game's message box keeps the last few lines, so each page repeats
    some of the previous one. The end of the previous page's lines
    overlapping the start of this page's lines is treated as already counted.
    """
    if not prev:
        return cur
    for k in range(min(len(prev), len(cur)), 0, -1):
        if (k >= 2 or k == len(prev)) and prev[-k:] == cur[:k]:
            return cur[k:]
    return cur


# Search finds and other rare events, counted per search
FINDS = {
    "VISA card":                     re.compile(r"VISA written on it"),
    "American Express card":         re.compile(r"American Express written on it"),
    "Stop Reading sign":             re.compile(r"^If you see this\. Stop Reading"),
    "Cave -> Forbidden Armor Locker": re.compile(r"cave on a hillside"),
}
DODGE = re.compile(r"^You have successfully dodged a blow")
# Everything the game is known to say. Any other message line is listed as new, so a rare
# easter egg can't slip by unnoticed.
KNOWN = [p for p in PATTERNS.values()] + [re.compile(x) for x in (
    r"^$", r"^You are in the (wastelands|colony)\.$", r"^Welcome to ", r"^A full healing injection will cost",
    r"^You pay [\d,]+ credits\.", r"^You have (deposited|withdrawn) ", r"^You have [\d,]+ credits in the bank",
    r"^You smile maniacally", r"^You feel much larger", r"^You have sold your ", r"^You can't wear two",
    r"^You don't have enough credits", r"^You can not play for", r"^You are dead right now",
    r"^You have been found and revived", r"^You must be a tough", r"^Join the army they said",
    r"^See the world they said", r"^I would rather be sailing", r"^Maybe if you click enough",
    r"^What are you\? Retarded\?", r"^\*\*NEWS\*\*$", r"^You have earned enough experience",
    r"^You have recieved a promotion", r"^<font color", r"^You find yourself inside the Forbidden Armor Locker",
    r"^You see a plastic card sticking out", r"^It has the strange word", r"^Of Course, You're still reading",
    r": Aw crap! No one takes these things!$", r": And thats when I lost my leg", r"^You are in stasis",
    r"^If you see this\. Stop Reading", r"cave on a hillside", r"^You have successfully dodged a blow",
    r"^You have been injected with ", r"^You have no ", r"^You have nothing to sell", r"^You can't carry two weapons at once", r"^You can't (deposit|withdraw) more than you have", r"^You must sell")]


def message_lines(text):
    """The message box: every line above your stats card."""
    m = PLAYER_CARD.search(text or "")
    if not m:
        return None
    return [l.strip().replace("\u00a0", " ") for l in text[:m.start()].splitlines() if l.strip()]


def finds_report(rows):
    prev, found, other, searches, dodges, rounds = None, defaultdict(int), defaultdict(int), 0, 0, 0
    first = {}
    for r in rows:
        if r.get("frame") != "Feature":
            continue
        cur = message_lines(r.get("text"))
        if cur is None:
            continue
        for line in new_lines(prev, cur):
            if PATTERNS["encounter"].match(line):
                searches += 1
            if PATTERNS["enemy_hit"].match(line) or PATTERNS["enemy_miss"].match(line):
                rounds += 1
            if DODGE.match(line):
                dodges += 1
            for name, p in FINDS.items():
                if p.search(line):
                    found[name] += 1
                    searches += 1
            if not any(p.search(line) for p in KNOWN):
                other[line] += 1
                first.setdefault(line, r.get("t", "")[:19])
        prev = cur
    print("\nWastelands finds (per search)")
    for name in FINDS:
        print(f"  {name}: {pct(found[name], searches)}")
    print(f"  Dodged a blow (per enemy attack): {pct(dodges, rounds)}")
    print("\nMessages not seen before (new easter eggs? tell Claude)")
    if not other:
        print("  none")
    for line, c in sorted(other.items(), key=lambda x: -x[1])[:40]:
        print(f"  {c:4d}x  first {first[line]}  {line[:140]}")


def load(paths):
    rows = []
    for p in paths:
        with open(p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    rows.append(json.loads(line))
    rows.sort(key=lambda r: r.get("t", ""))
    return rows


def gear_of(text):
    """(rank, weapon, armor) from the player's stats box, or None if it isn't on the page."""
    m = PLAYER_CARD.search(text)
    if not m:
        return None
    return (m["who"].split()[0], m["weapon"], m["armor"])


def new_group():
    g = defaultdict(int)
    for k in ("pdmg", "pdmg_power", "edmg", "edmg_power"):
        g[k] = defaultdict(list)
    g["e_acc"] = defaultdict(lambda: [0, 0])   # enemy -> [hits, attacks]
    return g


def analyze(rows):
    s = defaultdict(int)
    s["groups"] = defaultdict(new_group)
    s["reward"] = defaultdict(list)
    s["enemy_card"] = {}
    s["encounters"] = defaultdict(int)
    s["heal"] = defaultdict(list)
    s["rows"] = rows
    s["drug"] = {}
    prev_by_frame, enemy_by_frame, gear_by_frame = {}, {}, {}
    for r in rows:
        text = r.get("text")
        if not text:
            continue
        s["pages"] += 1
        for m in ENEMY_CARD.finditer(text):
            name = m["name"]
            card = s["enemy_card"].setdefault(name, {"kind": m["kind"], "weapon": m["weapon"], "armor": m["armor"], "max": set()})
            card["max"].add(num(m["max"]))
        frame = r.get("frame")
        gear = gear_of(text) or gear_by_frame.get(frame) or ("?", "?", "?")
        gear_by_frame[frame] = gear
        rank = gear[0]
        g = s["groups"][gear]
        cur = log_lines(text)
        fresh = new_lines(prev_by_frame.get(frame), cur)
        prev_by_frame[frame] = cur
        last_enemy = enemy_by_frame.get(frame)
        power = False
        for line in fresh:
            P = {k: p.match(line) for k, p in PATTERNS.items()}
            if P["power"]:
                power = True
                continue
            if m := P["player_hit"]:
                g["p_att"] += 1
                g["p_hit"] += 1
                last_enemy = m["enemy"]
                (g["pdmg_power"] if power else g["pdmg"])[m["weapon"]].append(num(m["dmg"]))
                g["p_power"] += power
            elif m := P["player_miss"]:
                g["p_att"] += 1
                last_enemy = m["enemy"]
            elif m := P["enemy_hit"]:
                g["e_att"] += 1
                g["e_hit"] += 1
                g["e_acc"][m["enemy"]][0] += 1
                g["e_acc"][m["enemy"]][1] += 1
                last_enemy = m["enemy"]
                (g["edmg_power"] if power else g["edmg"])[f'{m["enemy"]} ({m["weapon"]})'].append(num(m["dmg"]))
                g["e_power"] += power
            elif m := P["enemy_miss"]:
                g["e_att"] += 1
                g["e_acc"][m["enemy"]][1] += 1
                last_enemy = m["enemy"]
            elif P["escape_ok"]:
                g["esc_ok"] += 1
            elif P["escape_bad"]:
                g["esc_bad"] += 1
            elif m := P["encounter"]:
                last_enemy = m["enemy"]
                s["encounters"][m["enemy"]] += 1
                g["fights"] += 1
            elif m := P["kill"]:
                last_enemy = m["enemy"]
                s["kills"] += 1
                g["kills"] += 1
            elif P["death"]:
                s["deaths"] += 1
                g["deaths"] += 1
            elif m := P["reward"]:
                s["reward"][last_enemy or "?"].append((num(m["exp"]), num(m["cr"])))
            elif m := P["heal_paid"]:
                s["heal"][rank].append((num(m["cr"]), num(m["hp"])))
            elif m := P["inject"]:
                s["drug"][rank] = m["drug"]
            power = False
        enemy_by_frame[frame] = last_enemy
    return s


def pct(k, n):
    lo, hi = wilson(k, n)
    return f"{k}/{n} = {k / n:.1%}  (95% range {lo:.1%} to {hi:.1%})" if n else "no data yet"


def dmg_table(title, d, d_power):
    print(f"\n{title}")
    keys = sorted(set(d) | set(d_power))
    if not keys:
        print("  no data yet")
        return
    for k in keys:
        v, vp = d.get(k, []), d_power.get(k, [])
        line = f"  {k}: normal {min(v)}-{max(v)} over {len(v)} hits" if v else f"  {k}: no normal hits"
        if vp:
            line += f" | power {min(vp)}-{max(vp)} over {len(vp)}"
        print(line)


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    s = analyze(load(sys.argv[1:]))
    print(f"Pages read: {s['pages']}   fights started: {sum(s['encounters'].values())}   kills: {s['kills']}   deaths: {s['deaths']}")
    for gear, g in sorted(s["groups"].items()):
        if not (g["fights"] or g["p_att"] or g["e_att"]):
            continue
        print(f"\n=== {gear[0]} | weapon: {gear[1]} | armor: {gear[2]}   ({g['fights']} fights, {g['kills']} kills, {g['deaths']} deaths) ===")
        print("Chances")
        print(f"  You hit (vs miss):        {pct(g['p_hit'], g['p_att'])}")
        print(f"  Enemy hits you (vs miss): {pct(g['e_hit'], g['e_att'])}")
        print(f"  Your POWER HIT, per hit:  {pct(g['p_power'], g['p_hit'])}")
        print(f"  Enemy POWER HIT, per hit: {pct(g['e_power'], g['e_hit'])}")
        print(f"  Escape on RUN:            {pct(g['esc_ok'], g['esc_ok'] + g['esc_bad'])}")
        print("Enemy accuracy against you")
        for enemy, (h, n) in sorted(g["e_acc"].items()):
            print(f"  {enemy}: {pct(h, n)}")
        dmg_table("Your damage by weapon", g["pdmg"], g["pdmg_power"])
        dmg_table("Enemy damage to you", g["edmg"], g["edmg_power"])
        allp = sorted(v for vs in g["pdmg_power"].values() for v in vs)
        if allp:
            print(f"  Your POWER HIT values: {allp}")

    print("\nEnemies seen (from the enemy card)")
    if not s["enemy_card"]:
        print("  no data yet")
    for name, c in sorted(s["enemy_card"].items()):
        mx = sorted(c["max"])
        print(f"  {name}: {c['kind']}, max HP {'/'.join(map(str, mx))}, weapon {c['weapon']}, armor {c['armor']}, met {s['encounters'].get(name, 0)}x")
    print("\nRewards per kill")
    if not s["reward"]:
        print("  no data yet")
    for enemy, rs in sorted(s["reward"].items()):
        exps = [e for e, _ in rs]
        crs = [c for _, c in rs]
        print(f"  {enemy}: exp {min(exps)}-{max(exps)}, credits {min(crs)}-{max(crs)} over {len(rs)} kills")
    print("\nHospital prices")
    if not s["heal"]:
        print("  no data yet")
    for rank, hs in sorted(s["heal"].items()):
        cr, hp = sum(c for c, _ in hs), sum(h for _, h in hs)
        print(f"  {rank}: {cr} credits for {hp} HP over {len(hs)} heals (~{cr / hp:.2f} credits/HP), drug {s['drug'].get(rank, '?')}")
    finds_report(s["rows"])
    print("\nThe 95% ranges narrow as you play more. When one is tight enough for you, stop collecting that number.")


if __name__ == "__main__":
    main()
