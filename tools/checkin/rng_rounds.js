// Combat rounds as a sequence, to test whether outcomes repeat when two clicks land in the same second.
// node rng_rounds.js <log.jsonl>...
// Also exported: tlRounds(records) -> [{t, enemy, foe (enemy damage, 0 = miss, -1 = none), mine: [..], power}]
function tlRounds(records) {
  const unesc = (x) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const out = [];
  let prev = null;
  for (const r of records) {
    if (r.frame !== "Feature" || !r.html) continue;
    const h = r.html.match(/name="STATUS" value="([^"]*)"/);
    if (!h) continue;
    const cur = unesc(h[1]).split("<br>").map((l) => l.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
    let k = 0;
    if (prev) for (let kk = Math.min(prev.length, cur.length); kk > 0; kk--) {
      if ((kk >= 2 || kk === prev.length) && prev.slice(-kk).join("\n") === cur.slice(0, kk).join("\n")) { k = kk; break; }
    }
    const fresh = cur.slice(k);
    prev = cur;
    const act = r.action ? (r.action.text || r.action.button || r.action.kind || "") : "";
    if (!/attack/i.test(act)) continue;
    let enemy = null, foe = -1, power = false; const mine = [];
    for (let i = 0; i < fresh.length; i++) {
      const l = fresh[i]; let x;
      if ((x = l.match(/^The (Level \d+ .+?) hits you with .+? for (\d+)\./))) { enemy = x[1]; foe = +x[2]; if (fresh[i - 1] === "**POWER HIT**") power = true; }
      else if ((x = l.match(/^The (Level \d+ .+?) (misses you!|attacks, but does not hit you!)/))) { enemy = x[1]; foe = 0; }
      else if ((x = l.match(/^You hit the (Level \d+ .+?) with your .+? for (\d+)/))) { enemy = enemy || x[1]; mine.push(fresh[i - 1] === "**POWER HIT**" ? -(+x[2]) : +x[2]); }
      else if ((x = l.match(/^You miss the (Level \d+ .+)$/))) { enemy = enemy || x[1].replace(/[.!]$/, ""); mine.push(0); }
    }
    if (enemy) out.push({ t: Date.parse(r.t), enemy, foe, mine, power, id: r.id });
  }
  return out;
}
function tlRngReport(rounds) {
  const pairs = [];
  for (let i = 1; i < rounds.length; i++) {
    const a = rounds[i - 1], b = rounds[i];
    if (a.enemy !== b.enemy || b.t - a.t > 10000 || b.t <= a.t) continue;
    pairs.push({ gap: b.t - a.t, ta: a.t, tb: b.t, same: a.foe === b.foe && a.mine.join() === b.mine.join(), sameFoe: a.foe === b.foe, sameMine: a.mine.join() === b.mine.join(), a, b });
  }
  const bucket = (lo, hi) => { const p = pairs.filter((x) => x.gap >= lo && x.gap < hi); return { n: p.length, same: p.filter((x) => x.same).length, sameFoe: p.filter((x) => x.sameFoe).length, sameMine: p.filter((x) => x.sameMine).length }; };
  const rep = { rounds: rounds.length, pairs: pairs.length, byGap: { "<700": bucket(0, 700), "700-850": bucket(700, 850), "850-1000": bucket(850, 1000), "1000-1200": bucket(1000, 1200), "1200-2000": bucket(1200, 2000), ">2000": bucket(2000, 1e9) } };
  // if the server seeds its dice from the clock second, pairs inside one server second repeat: scan the unknown clock offset
  let best = null;
  for (let off = 0; off < 1000; off += 20) {
    const inSame = pairs.filter((x) => Math.floor((x.ta + off) / 1000) === Math.floor((x.tb + off) / 1000));
    const s = inSame.filter((x) => x.same).length;
    const o = { off, n: inSame.length, same: s };
    if (!best || s / Math.max(1, inSame.length) > best.same / Math.max(1, best.n)) best = o;
  }
  rep.bestOffset = best;
  rep.examples = pairs.filter((x) => x.same).slice(0, 6).map((x) => ({ gap: x.gap, enemy: x.a.enemy, foe: x.a.foe, mine: x.a.mine }));
  return rep;
}
if (typeof module !== "undefined" && require.main === module) {
  const fs = require("fs");
  for (const f of process.argv.slice(2)) {
    const recs = fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
    recs.sort((a, b) => a.id - b.id);
    const rounds = tlRounds(recs);
    console.log(f.split("/").slice(-2, -1)[0], JSON.stringify(tlRngReport(rounds)));
  }
}
