// usage: node run_digest.js <outdir> <account> <log1.jsonl> [log2 ...]
// Streams each log (html dropped), skips rows already seen in an earlier file of the same account (t <= newest t so far),
// and writes one digest per file: <outdir>/<account>__<basename>.json
const fs = require("fs"), path = require("path"), readline = require("readline");
const { tlDigestCore } = require(require("fs").existsSync(__dirname + "/../checkin/digest_core.js") ? "../checkin/digest_core.js" : "../remote/digest_core.js");
(async () => {
  const [outdir, account, ...files] = process.argv.slice(2);
  let maxT = "";
  for (const f of files) {
    const rows = []; let i = 0, skipped = 0, newest = maxT;
    const rl = readline.createInterface({ input: fs.createReadStream(f, { encoding: "utf8" }), crlfDelay: Infinity });
    for await (const l of rl) {
      if (!l) continue; let d; try { d = JSON.parse(l); } catch (e) { continue; }
      i++; if (d.t && d.t <= maxT) { skipped++; continue; }
      if (d.id == null) d.id = i; delete d.html; rows.push(d); if (d.t && d.t > newest) newest = d.t;
    }
    maxT = newest;
    if (!rows.length) { console.log(account, path.basename(f).slice(-20), "rows 0 (all seen)", skipped); continue; }
    const d = tlDigestCore(rows, 0, { byItem: true });
    fs.writeFileSync(path.join(outdir, account + "__" + path.basename(f).replace(/^[0-9a-f]{8}-/, "") + ".json"), JSON.stringify(d));
    console.log(account, path.basename(f).slice(-20), "rows", rows.length, "skipped", skipped, "groups", Object.keys(d.groups).length, "searches", d.searches, "deaths", d.deaths.length, "unknown", Object.keys(d.unknown).length);
  }
})();
