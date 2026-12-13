  // ---------- check-in tallies (v3.13) ----------
  // Running totals of everything the recorder saved, per rank, for Claude's check-ins. A tab that is
  // not the game (Claude's own tab) answers a request left in localStorage:
  //   tl-checkin-request  {"id": "any-new-id"}                    add the new pages to the totals and report
  //                       {"id": ..., "detail": "Level 2 Overlord"}  also give that enemy's full tallies (current rank)
  //                       {"id": ..., "reset": true, "since": 0}     start the totals again from that record id
  //   tl-checkin-report   {"id", "ok", "report"}                  the answer
  //   tl-checkin-state    the totals themselves (histograms of every hit, per rank, armor and weapon)
  // tlCheckinCore(state, rows): rows in id order; rows with id <= state.lastId only set the scene.
  function tlCheckinCore(state, rows) {
    const CARD = /^[ \t ]*(.+?)[ \t ]+\S+[ \t ]*\n[ \t ]*Credits\t\$([\d,.]+)\n[ \t ]*Bank\t\$([\d,.]+)\n[ \t ]*Health\t\((\d+)\/(\d+)\)\n[ \t ]*Weapon\t(.+)\n[ \t ]*Armor\t(.+)/m;
    const KNOWN = [/^You encounter /, /^The Level \d+ .+? (hits you with|misses you!|attacks, but does not hit you!|has killed you)/,
      /^You hit the /, /^You miss the /, /^\*\*POWER HIT\*\*$/, /^You have killed the /, /^You gain [\d,]+ experience/,
      /^You turn around to run away/, /^You successfully escape!/, /^You are in the (wastelands|colony)\.$/, /^Welcome to /,
      /^A full healing injection will cost/, /^You pay [\d,]+ credits\./, /^You have (deposited|withdrawn) /,
      /^You have [\d,]+ credits in the bank/, /^You smile maniacally/, /^You feel much larger/, /^You have sold your /,
      /^You can't (wear two|carry two|deposit more|withdraw more)/, /^You don't have enough credits/, /^You can not play for/,
      /^You are dead right now/, /^You have been found and revived/, /^You must be a tough/, /^What are you\? Some kind of tough-guy\?/,
      /^Join the army they said/, /^See the world they said/, /^I would rather be sailing/, /^Maybe if you click enough/,
      /^What are you\? Retarded\?/, /^\*\*NEWS\*\*$/, /^You have earned enough experience/, /^You have recieved a promotion/,
      /^You find yourself inside the Forbidden Armor Locker/, /^You see a plastic card sticking out/,
      /^It has the strange word/, /^Of Course, You're still reading/, /: Aw crap! No one takes these things!$/,
      /: And thats when I lost my leg/, /^You are in stasis/, /^If you see this\. Stop Reading/, /cave on a hillside/,
      /^You have successfully dodged a blow/, /^You have been injected with /, /^You have nothing to sell/, /^You have no /,
      /^There is nothing here/, /^<font color/];
    const num = (x) => +String(x).replace(/,/g, "");
    const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
    const span = (o, k, v) => { const a = o[k]; if (!a) o[k] = [v, v]; else { if (v < a[0]) a[0] = v; if (v > a[1]) a[1] = v; } };
    const unesc = (x) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
    // the message box: the game's hidden STATUS field when the page has one (death pages too), else the text above your card
    const boxOf = (r) => {
      const h = r.html && r.html.match(/name="STATUS" value="([^"]*)"/);
      if (h) return unesc(h[1]).split("<br>").map((l) => l.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
      const m = CARD.exec(r.text || "");
      return m ? r.text.slice(0, m.index).split("\n").map((l) => l.replace(/ /g, " ").trim()).filter(Boolean) : null;
    };
    state.ranks = state.ranks || {};
    const N = state.new || (state.new = {});
    for (const k of ["pages", "searches", "kills", "captcha", "bot", "you"]) N[k] = N[k] || 0;
    N.deaths = N.deaths || []; N.finds = N.finds || {}; N.unknown = N.unknown || {}; N.shop = N.shop || [];
    N.promo = N.promo || []; N.money = N.money || {}; N.clicks = N.clicks || {};
    let prev = null, cur = null, enemy = null, lastActT = null;
    const rankOf = () => {
      const k = cur ? cur.rank : "?";
      return state.ranks[k] || (state.ranks[k] = { searches: 0, enc: {}, kills: {}, exp: {}, cr: {}, cards: {}, foe: {}, mine: {},
        finds: { visa: [0, null, null], amex: 0, sign: 0, cave: 0 }, dodges: [], deaths: [], gaps: {}, hosp: [], firstT: null, lastT: null });
    };
    const foeOf = (R, name) => { const a = cur ? cur.armor : "?"; const A = R.foe[a] || (R.foe[a] = {}); return A[name] || (A[name] = { att: 0, miss: 0, fl: 0, h: {}, pw: [] }); };
    const mineOf = (R, name) => { const w = cur ? cur.weapon : "?"; const W = R.mine[w] || (R.mine[w] = {}); return W[name] || (W[name] = { h: {}, pw: [] }); };
    for (const r of rows) {
      const live = r.id > state.lastId;
      const T = Date.parse(r.t);
      if (live) { N.pages++; if (r.captchaImages) N.captcha++; if (!N.firstId) { N.firstId = r.id; N.firstT = r.t; } N.lastT = r.t; }
      if (r.frame !== "Feature") continue;
      let gap = null;
      if (r.action) {
        if (lastActT != null) gap = T - lastActT;
        lastActT = T;
        if (live) { if (r.action.bot) N.bot++; else { N.you++; inc(N.clicks, String(r.action.text || r.action.button || r.action.kind || "?").slice(0, 40)); } }
      }
      if (!r.text) continue;
      const m = CARD.exec(r.text);
      if (m) {
        cur = { rank: m[1], credits: num(m[2]), bank: num(m[3]), hp: +m[4], maxHp: +m[5], weapon: m[6].trim(), armor: m[7].trim() };
        const ex = r.text.match(/Exp\.\t([\d,]+)\/([\d,]+)/);
        if (ex) { cur.exp = num(ex[1]); cur.expNext = num(ex[2]); }
        if (live) {
          if (!N.money.first) N.money.first = [cur.credits, cur.bank];
          N.money.last = [cur.credits, cur.bank];
          const R = rankOf();
          if (!R.firstT) R.firstT = r.t;
          R.lastT = r.t; R.maxHp = cur.maxHp; if (cur.expNext) R.expNext = cur.expNext;
          const ec = r.text.match(/^\s*(Level \d+ .+?) - (\w+)\s*\n\s*Health\t\((\d+)\/(\d+)\)\s*\n\s*Weapon\t(.+)\n\s*Armor\t(.+)/m);
          if (ec) R.cards[ec[1]] = [ec[2], +ec[4], ec[5].trim(), ec[6].trim()].join("|");
        }
      }
      const box = boxOf(r);
      if (!box) continue;
      if (!live) {
        for (const l of box) { const x = l.match(/^You encounter an? (Level \d+ .+?)!/); if (x) enemy = x[1]; }
        prev = box; continue;
      }
      let k = 0;
      if (prev) for (let kk = Math.min(prev.length, box.length); kk > 0; kk--) {
        if ((kk >= 2 || kk === prev.length) && prev.slice(-kk).join("\n") === box.slice(0, kk).join("\n")) { k = kk; break; }
      }
      const R = rankOf();
      const gb = gap == null ? null : gap < 1000 ? "a" : gap < 1800 ? "b" : "c";   // click spacing: under 1 s, 1-1.8 s, slower
      const G = gb ? (R.gaps[gb] || (R.gaps[gb] = { att: 0, landed: 0, pw: 0 })) : null;
      for (let i = k; i < box.length; i++) {
        const l = box[i], p = i > 0 ? box[i - 1] : "", power = p === "**POWER HIT**", running = /too fast for you/.test(p);
        let x;
        if ((x = l.match(/^You encounter an? (Level \d+ .+?)!/))) { enemy = x[1]; inc(R.enc, enemy); R.searches++; N.searches++; continue; }
        if ((x = l.match(/^The (Level \d+ .+?) hits you with .+? for (\d+)\./))) {
          const f = foeOf(R, x[1]), v = +x[2];
          f.att++; if (running) f.fl++;
          if (power) f.pw.push(v); else inc(f.h, v);
          if (G) { G.att++; G.landed++; if (power) G.pw++; }
        } else if ((x = l.match(/^The (Level \d+ .+?) (misses you!|attacks, but does not hit you!)/))) {
          const f = foeOf(R, x[1]); f.att++; f.miss++; if (running) f.fl++;
          if (G) G.att++;
        } else if ((x = l.match(/^You hit the (Level \d+ .+?) with your .+? for (\d+)/))) {
          const mm = mineOf(R, x[1]); if (power) mm.pw.push(+x[2]); else inc(mm.h, +x[2]);
        } else if ((x = l.match(/^You miss the (Level \d+ .+?)[.!]?$/))) { inc(mineOf(R, x[1]).h, 0); }
        else if ((x = l.match(/^You have killed the (Level \d+ .+?)!/))) { inc(R.kills, x[1]); N.kills++; }
        else if ((x = l.match(/^You gain ([\d,]+) experience, and ([\d,]+) credits/))) {
          if (enemy) { span(R.exp, enemy, num(x[1])); span(R.cr, enemy, num(x[2])); }
        } else if ((x = l.match(/^The (Level \d+ .+?) has killed you/))) {
          let pw = false;
          for (let j = i - 1; j >= 1 && j >= i - 4; j--) if (box[j - 1] === "**POWER HIT**" && /^The Level .+ hits you with/.test(box[j])) pw = true;
          const d = { t: r.t.slice(11, 19), enemy: x[1], power: pw, armor: cur ? cur.armor : "?" };
          if (R.deaths.length < 200) R.deaths.push(d);
          N.deaths.push(d);
        } else if ((x = l.match(/VISA written on it\. You feel (\d+) credits/))) {
          const v = +x[1], a = R.finds.visa; a[0]++; if (a[1] == null || v < a[1]) a[1] = v; if (a[2] == null || v > a[2]) a[2] = v;
          R.searches++; N.searches++; inc(N.finds, "visa");
        } else if (/American Express written on it/.test(l)) { R.finds.amex++; R.searches++; N.searches++; inc(N.finds, "amex"); }
        else if (/^If you see this\. Stop Reading/.test(l)) { R.finds.sign++; R.searches++; N.searches++; inc(N.finds, "sign"); }
        else if (/cave on a hillside/.test(l)) { R.finds.cave++; R.searches++; N.searches++; inc(N.finds, "cave"); }
        else if ((x = l.match(/^You have successfully dodged a blow that could have done (\d+)/))) { if (R.dodges.length < 100) R.dodges.push(+x[1]); inc(N.finds, "dodge"); }
        else if ((x = l.match(/^You pay ([\d,]+) credits\. \(for (\d+) HP\)/))) { if (R.hosp.length < 8) R.hosp.push([num(x[1]), +x[2]]); }
        else if (/^You have recieved a promotion/.test(l)) { N.promo.push(r.t.slice(11, 19) + " " + l); }
        if (/^(You pay [\d,]+ credits\.$|You smile|You feel much|You have sold|You can't|You don't have enough|You have nothing)/.test(l) && N.shop.length < 24) N.shop.push(r.t.slice(11, 19) + " " + l);
        if (!KNOWN.some((re) => re.test(l)) && (N.unknown[l.slice(0, 140)] || Object.keys(N.unknown).length < 12)) inc(N.unknown, l.slice(0, 140));
      }
      prev = box;
    }
    if (rows.length) state.lastId = Math.max(state.lastId || 0, rows[rows.length - 1].id);
    if (cur) state.cur = cur;
    return state;
  }
  // A short report: what the last request added, and the totals for the rank being played.
  // Enemy lines read:  e<met> k<kills> x<exp range> c<credit range>
  //   F[<armor> <enemy attacks>/<misses> <lowest>-<highest hit> p<power hits> f<hits while fleeing> | ...]   (what it did to you)
  //   M[<weapon> <your hits> <lowest>-<highest> p<your power hits> | ...]                                    (what you did to it)
  function tlCheckinReport(state, detail) {
    const c = state.cur || {}, N = state.new || {}, R = (state.ranks || {})[c.rank];
    // [how many, lowest, highest, strays]: a power hit whose **POWER HIT** label had scrolled out of the box is
    // counted as a stray, not as the top of the range (a jump to at least 3x and +25 over the value below it)
    const sum = (h) => {
      const vals = Object.keys(h).map(Number).filter((d) => d > 0).sort((a, b) => a - b);
      let cut = vals.length;
      for (let i = 1; i < vals.length; i++) if (vals[i] >= vals[i - 1] * 3 && vals[i] >= vals[i - 1] + 25) { cut = i; break; }
      let n = h[0] || 0, stray = 0;
      vals.forEach((d, i) => { if (i < cut) n += h[d]; else stray += h[d]; });
      return [n, vals.length ? vals[0] : null, vals.length ? vals[cut - 1] : null, stray];
    };
    const short = (s) => String(s).replace(/^Level /, "L");
    const out = { lastId: state.lastId,
      cur: [c.rank, c.weapon, c.armor, `hp${c.hp}/${c.maxHp}`, `cr${c.credits}`, `bank${c.bank}`, `exp${c.exp}/${c.expNext}`].join("|"),
      new: { t: (N.firstT || "").slice(11, 19) + "-" + (N.lastT || "").slice(11, 19), pages: N.pages, searches: N.searches, kills: N.kills,
        captcha: N.captcha, bot: N.bot, you: N.you, finds: N.finds, money: N.money } };
    for (const k of ["deaths", "shop", "promo"]) if (N[k] && N[k].length) out.new[k] = N[k];
    if (N.unknown && Object.keys(N.unknown).length) out.new.unknown = N.unknown;
    if (N.clicks && Object.keys(N.clicks).length) out.new.clicks = N.clicks;
    if (R) {
      const en = {};
      const names = new Set(Object.keys(R.enc));
      for (const A of Object.values(R.foe)) for (const n of Object.keys(A)) names.add(n);
      for (const name of names) {
        const F = [], M = [];
        for (const [armor, A] of Object.entries(R.foe)) { const f = A[name]; if (!f) continue; const [, lo, hi, stray] = sum(f.h); F.push(`${armor.slice(0, 7)} ${f.att}/${f.miss} ${lo == null ? "" : lo + "-" + hi} p${f.pw.length + stray} f${f.fl}`); }
        for (const [w, W] of Object.entries(R.mine)) { const mm = W[name]; if (!mm) continue; const [n, lo, hi, stray] = sum(mm.h); M.push(`${w.slice(0, 7)} ${n} ${lo == null ? "" : lo + "-" + hi} p${mm.pw.length + stray}`); }
        const ex = R.exp[name], cr = R.cr[name];
        en[short(name)] = `e${R.enc[name] || 0} k${R.kills[name] || 0}` + (ex ? ` x${ex[0]}-${ex[1]} c${cr[0]}-${cr[1]}` : "") + ` F[${F.join(" | ")}] M[${M.join(" | ")}]`;
      }
      const g = (b) => (R.gaps[b] ? `${R.gaps[b].att}/${R.gaps[b].landed}/${R.gaps[b].pw}` : "0/0/0");
      out.rank = { name: c.rank, since: (R.firstT || "").slice(0, 16), searches: R.searches, types: Object.keys(R.enc).length, maxHp: R.maxHp, expNext: R.expNext,
        deaths: R.deaths.length, powerDeaths: R.deaths.filter((d) => d.power).length,
        finds: `visa${R.finds.visa.join("/")} amex${R.finds.amex} sign${R.finds.sign} cave${R.finds.cave} dodge${R.dodges.length}`,
        gaps: `under1s ${g("a")} 1to1.8s ${g("b")} slower ${g("c")} (attacks/landed/power)`, enemies: en };
      if (detail) {
        const dn = Object.keys(R.enc).find((n) => n === detail || short(n) === detail) || detail;
        out.detail = { enemy: dn, card: R.cards[dn] || null, foe: {}, mine: {} };
        for (const [armor, A] of Object.entries(R.foe)) if (A[dn]) out.detail.foe[armor] = A[dn];
        for (const [w, W] of Object.entries(R.mine)) if (W[dn]) out.detail.mine[w] = W[dn];
      }
    }
    return out;
  }
