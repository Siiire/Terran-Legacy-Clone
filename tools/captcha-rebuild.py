import json, glob, re, base64, io, sys
from collections import Counter, defaultdict
from PIL import Image

def glyphs_for_colour(px, w, h, col):
    on = lambda x, y: sum((a - b) ** 2 for a, b in zip(px[y * w + x][:3], col)) < 1600
    col_has = [any(on(x, y) for y in range(h)) for x in range(w)]
    out = []; x = 0
    while x < w:
        if not col_has[x]: x += 1; continue
        a = x
        while x < w and col_has[x]: x += 1
        sw = x - a
        if sw < 2 or sw > 20: return None
        ys = [y for y in range(h) for xx in range(a, x) if on(xx, y)]
        top, bottom = min(ys), max(ys)
        rows = ["".join("#" if on(xx, y) else "." for xx in range(a, x)) for y in range(top, bottom + 1)]
        if len(rows) < 4 or len(rows) > 30: return None
        out.append(f"{sw}x{len(rows)}:" + "/".join(rows))
    return out

def read(data_url, n):
    img = Image.open(io.BytesIO(base64.b64decode(data_url.split(",", 1)[1]))).convert("RGBA")
    w, h = img.size; px = list(img.getdata())
    counts = Counter(p[:3] for p in px)
    cands = [c for c, k in counts.most_common() if 20 <= k < w * h / 3][:40]
    for col in cands:
        g = glyphs_for_colour(px, w, h, col)
        if g and (len(g) == n if n else 4 <= len(g) <= 12): return g
    return None

pairs = []
for f in sorted(glob.glob(sys.argv[1] + "/log*/log.jsonl"), key=lambda p: int(re.search(r"(\d+)/log", p).group(1))):
    rows = [json.loads(l) for l in open(f) if l.strip()]
    last_img = None
    for i, r in enumerate(rows):
        if r.get("captchaImages"):
            last_img = r["captchaImages"][0]["data"]
        a = r.get("action") or {}
        if a.get("kind") == "form" and "nobots" in (a.get("formAction") or "") and last_img:
            ans = ((a.get("fields") or {}).get("value") or "").upper()
            nxt = next((x for x in rows[i:i + 6] if x.get("frame") == "Feature" and x.get("text")), None)
            ok = nxt is not None and "Anti-Bot" not in (nxt.get("text") or "")
            if ans: pairs.append((f.split("/")[-2], r["t"][11:19], ans, ok, last_img, a.get("bot")))
            last_img = None
seen = set(); dict_ = {}; conflicts = []
for log, t, ans, ok, img, bot in pairs:
    if (img) in seen or not ok: continue
    seen.add(img)
    g = read(img, len(ans))
    if not g or len(g) != len(ans): print("could not read", log, t, ans); continue
    for k, ch in zip(g, ans):
        if dict_.get(k, ch) != ch: conflicts.append((k, dict_[k], ch))
        dict_[k] = ch
letters = sorted(set(dict_.values()))
print(f"{len(pairs)} answers, {len(seen)} distinct correct captchas, {len(dict_)} glyph shapes, letters: {''.join(letters)} ({len(letters)})")
print("conflicts:", conflicts[:5])
json.dump(dict_, open(sys.argv[2], "w"), indent=0, sort_keys=True)
