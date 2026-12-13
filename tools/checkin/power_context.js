// Context of each enemy power hit: node power_context.js <log.jsonl>...   (also exported for use in the browser)
function tlPowerContext(records) {
  const CARD = /^[ \t ]*(.+?)[ \t ]+\S+[ \t ]*\n[ \t ]*Credits\t\$([\d,.]+)\n[ \t ]*Bank\t\$([\d,.]+)\n[ \t ]*Health\t\((\d+)\/(\d+)\)\n[ \t ]*Weapon\t(.+)\n[ \t ]*Armor\t(.+)/m;
  const unesc = (x) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const boxOf = (r) => {
    const h = r.html && r.html.match(/name="STATUS" value="([^"]*)"/);
    if (h) return unesc(h[1]).split("<br>").map((l) => l.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
    const m = CARD.exec(r.text || "");
    return m ? r.text.slice(0, m.index).split("\n").map((l) => l.replace(/ /g, " ").trim()).filter(Boolean) : null;
  };
  const out = [];
  let prev = null, hp = null, card = null, round = 0, enemy = null, lastT = null, gapSum = 0, gapN = 0, actionsSince = 0;
  for (const r of records) {
    if (r.action) actionsSince++;
    if (r.frame !== "Feature" || !r.text) continue;
    const cur = boxOf(r);
    const m = CARD.exec(r.text);
    if (cur) {
      let k = 0;
      if (prev) for (let kk = Math.min(prev.length, cur.length); kk > 0; kk--) {
        if ((kk >= 2 || kk === prev.length) && prev.slice(-kk).join("\n") === cur.slice(0, kk).join("\n")) { k = kk; break; }
      }
      for (let i = k; i < cur.length; i++) {
        const l = cur[i];
        let x;
        if ((x = l.match(/^You encounter an? (Level \d+ .+?)!/))) { enemy = x[1]; round = 0; continue; }
        if (/^The Level \d+ .+? (hits you|misses you|attacks, but)/.test(l) && !/too fast/.test(cur[i - 1] || "")) round++;
        if (l === "**POWER HIT**" && (x = (cur[i + 1] || "").match(/^The (Level \d+ .+?) hits you with .+? for (\d+)\./))) {
          out.push({ t: r.t, enemy: x[1], value: +x[2], round, hpBefore: hp, maxHp: card ? card.maxHp : null, armor: card ? card.armor : null,
            killed: cur.slice(i + 2).some((y) => /has killed you/.test(y)) });
        }
      }
      prev = cur;
    }
    if (m) { card = { maxHp: +m[5], armor: m[7].trim() }; hp = +m[4]; }
  }
  return out;
}
if (typeof module !== "undefined" && require.main === module) {
  const fs = require("fs");
  for (const f of process.argv.slice(2)) {
    const recs = fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
    recs.sort((a, b) => a.id - b.id);
    for (const p of tlPowerContext(recs)) if (/Goliath/.test(p.armor || "")) console.log(JSON.stringify(p));
  }
}
