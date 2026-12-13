"""Prints the JavaScript to paste into javascript_tool for a check-in: python3 make_digest_js.py <sinceId>"""
import sys
core = open("/home/claude/work/remote/digest_core.js").read().replace("if (typeof module !== \"undefined\") module.exports = { tlDigestCore };", "")
since = int(sys.argv[1]) if len(sys.argv) > 1 else 0
print(core + r"""
await (async () => {
  const SINCE = %d;
  const status = (() => { try { return JSON.parse(localStorage.getItem("tl-bot-status")); } catch (e) { return null; } })();
  const plan = (() => { try { return { plan: JSON.parse(localStorage.getItem("tl-bot-plan")), state: JSON.parse(localStorage.getItem("tl-bot-plan-state")) }; } catch (e) { return null; } })();
  const dbs = indexedDB.databases ? await indexedDB.databases() : [];
  if (!dbs.some((d) => d.name === "tl-recorder")) return JSON.stringify({ error: "no recorder data in this browser yet", status, plan, origin: location.origin });
  const db = await new Promise((res, rej) => { const q = indexedDB.open("tl-recorder"); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  try {
    if (!db.objectStoreNames.contains("pages")) return JSON.stringify({ error: "recorder database has no pages store", status, plan });
    const rows = await new Promise((res, rej) => {
      const tx = db.transaction("pages", "readonly"), st = tx.objectStore("pages");
      const q = st.getAll(IDBKeyRange.lowerBound(Math.max(0, SINCE - 40), true));
      q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error);
    });
    const d = tlDigestCore(rows, SINCE);
    d.status = status; d.plan = plan; d.dbLastId = rows.length ? rows[rows.length - 1].id : SINCE;
    return JSON.stringify(d);
  } finally { db.close(); }
})()
""" % since)
