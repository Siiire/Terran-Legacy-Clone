// Enemy power-hit rates across recorder logs: node power_survey.js <log.jsonl>...
const fs = require("fs");
const vm = require("vm");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname + "/digest_core.js", "utf8") + "\nthis.tlDigestCore = tlDigestCore;", ctx);
const agg = {};
for (const f of process.argv.slice(2)) {
  const recs = fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
  recs.sort((a, b) => a.id - b.id);
  const d = ctx.tlDigestCore(recs, 0);
  for (const [g, gv] of Object.entries(d.groups)) {
    const [rank, , armor] = g.split(" | ");
    const key = process.env.FULL ? g : `${rank} | ${armor}`;
    const a = agg[key] || (agg[key] = { attacks: 0, landed: 0, power: 0, powerVals: [], deaths: 0, byEnemy: {} });
    for (const [en, e] of Object.entries(gv.enemies)) {
      const att = Object.values(e.fight).reduce((x, y) => x + y, 0) + e.enemyPower.length;
      const landed = Object.entries(e.fight).filter(([k]) => +k > 0).reduce((x, [, v]) => x + v, 0) + e.enemyPower.length;
      a.attacks += att; a.landed += landed; a.power += e.enemyPower.length; a.powerVals.push(...e.enemyPower);
      const b = a.byEnemy[en] || (a.byEnemy[en] = { attacks: 0, landed: 0, power: 0, hits: {} });
      b.attacks += att; b.landed += landed; b.power += e.enemyPower.length;
      for (const [k, v] of Object.entries(e.fight)) b.hits[k] = (b.hits[k] || 0) + v;
    }
  }
}
for (const [k, a] of Object.entries(agg)) {
  console.log(`${k}: attacks ${a.attacks}, landed ${a.landed}, power ${a.power} (${(100 * a.power / Math.max(1, a.attacks)).toFixed(2)}% of attacks, ${(100 * a.power / Math.max(1, a.landed)).toFixed(2)}% of landed) vals ${a.powerVals.slice(0, 12).join(",")}`);
}
if (process.env.ENEMIES) for (const [k, a] of Object.entries(agg)) for (const [en, b] of Object.entries(a.byEnemy)) if (b.attacks > 20) console.log(`  ${k} :: ${en}: att ${b.attacks} landed ${b.landed} power ${b.power}`);
