// Turns recorder pages into a compact summary for Claude's check-ins.
// tlDigestCore(records, sinceId) -> plain object. records: recorder rows in id order; rows with
// id <= sinceId only set the scene (the message box before them) and aren't counted.
function tlDigestCore(records, sinceId, opts) {   // opts.byItem: group key gets a 4th part, the item on the card
  opts = opts || {};
  sinceId = sinceId || 0;
  const CARD = /^[ \t ]*(.+?)[ \t ]+\S+[ \t ]*\n[ \t ]*Credits\t\$([\d,.]+)\n[ \t ]*Bank\t\$([\d,.]+)\n[ \t ]*Health\t\((\d+)\/(\d+)\)\n[ \t ]*Weapon\t(.+)\n[ \t ]*Armor\t(.+)/m;
  const KNOWN = [/^You encounter /, /^The Level \d+ .+? (hits you with|misses you!|attacks, but does not hit you!|has killed you)/,
    /^You hit the /, /^You miss the /, /^\*\*POWER HIT\*\*$/, /^You have killed the /, /^You gain [\d,]+ experience/,
    /^You turn around to run away/, /^You successfully escape!/, /^$/, /^You are in the (wastelands|colony)\.$/, /^Welcome to /,
    /^A full healing injection will cost/, /^You pay [\d,]+ credits\./, /^You have (deposited|withdrawn) /,
    /^You have [\d,]+ credits in the bank/, /^You smile maniacally/, /^You feel much larger/, /^You have sold your /,
    /^You can't (wear two|carry two|deposit more|withdraw more)/, /^You don't have enough credits/, /^You can not play for/,
    /^You are dead right now/, /^You have been found and revived/, /^You must be a tough/, /^What are you\? Some kind of tough-guy\?/,
    /^Join the army they said/, /^See the world they said/, /^I would rather be sailing/, /^Maybe if you click enough/,
    /^What are you\? Retarded\?/, /^\*\*NEWS\*\*$/, /^You have earned enough experience/, /^You have recieved a promotion/,
    /^<font color/, /^You find yourself inside the Forbidden Armor Locker/, /^You see a plastic card sticking out/,
    /^It has the strange word/, /^Of Course, You're still reading/, /: Aw crap! No one takes these things!$/,
    /: And thats when I lost my leg/, /^You are in stasis/, /^If you see this\. Stop Reading/, /cave on a hillside/,
    /^You have successfully dodged a blow/, /^You have been injected with /, /^You have nothing to sell/, /^You have no /];
  const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
  const counted = records.filter((r) => r.id > sinceId);
  const out = { pages: counted.length, firstId: counted.length ? counted[0].id : null, lastId: counted.length ? counted[counted.length - 1].id : null,
    firstT: counted.length ? counted[0].t : null, lastT: counted.length ? counted[counted.length - 1].t : null,
    groups: {}, deaths: [], finds: { visa: [], amex: 0, sign: 0, cave: 0 }, searches: 0, dodges: 0, rounds: 0,
    hospital: [], unknown: {}, shop: [], promotions: [], captchaPages: 0, actions: { bot: 0, you: 0 }, yourClicks: {},
    money: { first: null, last: null }, cards: {} };
  const unesc = (x) => x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  // the message box: the game's hidden STATUS field when the page has one (death pages too), else the text above your card
  const boxOf = (r) => {
    const h = r.html && r.html.match(/name="STATUS" value="([^"]*)"/);
    if (h) return unesc(h[1]).split("<br>").map((l) => l.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
    const m = CARD.exec(r.text || "");
    return m ? r.text.slice(0, m.index).split("\n").map((l) => l.replace(/ /g, " ").trim()).filter(Boolean) : null;
  };
  let prev = null, card = null, enemy = null, justMet = null, fleeAt = -9;
  const G = () => { const k = card ? `${card.rank} | ${card.weapon} | ${card.armor}` + (opts.byItem ? ` | ${card.item || "?"}` : "") : "?"; return out.groups[k] || (out.groups[k] = { enemies: {} }); };
  const E = (name) => { const g = G(); return g.enemies[name] || (g.enemies[name] = { met: 0, kills: 0, fightFirst: 0, runFirst: 0, fight: {}, flee: {}, mine: {}, enemyPower: [], myPower: [], exp: [], credits: [] }); };
  for (const r of records) {
    const live = r.id > sinceId;
    if (live && r.action) { if (r.action.bot) out.actions.bot++; else { out.actions.you++; inc(out.yourClicks, r.action.text || r.action.button || r.action.kind); } }
    if (live && r.captchaImages) out.captchaPages++;
    if (r.frame !== "Feature" || !r.text) continue;
    const m = CARD.exec(r.text);
    if (m) {
      card = { rank: m[1], credits: +m[2].replace(/,/g, ""), bank: +m[3].replace(/,/g, ""), hp: +m[4], maxHp: +m[5], weapon: m[6].trim(), armor: m[7].trim() };
      { const im = /\n[ \t\u00a0]*Item\t(.+)/.exec(r.text.slice(m.index)); card.item = im ? im[1].trim() : "?"; }
      if (live && !out.money.first) out.money.first = { t: r.t, credits: card.credits, bank: card.bank };
      if (live) out.money.last = { t: r.t, credits: card.credits, bank: card.bank };
      const ec = r.text.match(/^\s*(Level \d+ .+?) - (\w+)\s*\n\s*Health\t\((\d+)\/(\d+)\)\s*\n\s*Weapon\t(.+)\n\s*Armor\t(.+)/m);
      if (ec && live) out.cards[ec[1]] = { type: ec[2], maxHp: +ec[4], weapon: ec[5].trim(), armor: ec[6].trim() };
    }
    const cur = boxOf(r);
    if (!cur) continue;
    if (!live) { prev = cur; continue; }
    let k = 0;
    if (prev) for (let kk = Math.min(prev.length, cur.length); kk > 0; kk--) {
      if ((kk >= 2 || kk === prev.length) && prev.slice(-kk).join("\n") === cur.slice(0, kk).join("\n")) { k = kk; break; }
    }
    fleeAt = -9;
    for (let i = k; i < cur.length; i++) {
      const l = cur[i], p = i > 0 ? cur[i - 1] : "", power = p === "**POWER HIT**";
      // a hit while running away: the line right after "...is too fast for you", and any further enemy hit lines that
      // follow it directly (a second hit on the same failed escape used to be filed as a fight hit)
      const running = /too fast for you/.test(p) || (fleeAt === i - 1 && /^The Level \d+ .+? (hits you with|misses you!|attacks, but does not hit you!)/.test(p));
      if (running && /^The Level \d+ /.test(l)) fleeAt = i;
      // an enemy line at the very top of the message box has lost the line above it (the box scrolled): if the marine's
      // own shot does not follow, it cannot be told apart from a hit while running away - leave it out of both counts
      if (i === 0 && /^The Level \d+ .+? (hits you with|misses you!|attacks, but does not hit you!)/.test(l) &&
          !/^(You hit|You miss|\*\*POWER HIT\*\*)/.test(cur[1] || "")) { out.topLineSkipped = (out.topLineSkipped || 0) + 1; continue; }
      let x;
      if ((x = l.match(/^You encounter an? (Level \d+ .+?)!/))) { enemy = x[1]; E(enemy).met++; out.searches++; justMet = enemy; continue; }
      if (justMet && (/^You turn around to run away/.test(l) || /^You successfully escape!/.test(l))) { E(justMet).runFirst++; justMet = null; }
      else if (justMet && (/^The Level/.test(l) || /^You hit/.test(l) || /^You miss/.test(l) || l === "**POWER HIT**")) { E(justMet).fightFirst++; justMet = null; }
      if ((x = l.match(/^The (Level \d+ .+?) hits you with .+? for (\d+)\./))) {
        const e = E(x[1]), v = +x[2];
        if (power) e.enemyPower.push(v); else if (running) inc(e.flee, v); else { inc(e.fight, v); out.rounds++; }
      } else if ((x = l.match(/^The (Level \d+ .+?) (misses you!|attacks, but does not hit you!)/))) {
        const e = E(x[1]); if (running) inc(e.flee, 0); else { inc(e.fight, 0); out.rounds++; }
      } else if ((x = l.match(/^You hit the (Level \d+ .+?) with your .+? for (\d+)/))) {
        const e = E(x[1]); if (power) e.myPower.push(+x[2]); else inc(e.mine, +x[2]);
      } else if ((x = l.match(/^You miss the (Level \d+ .+)$/))) { inc(E(x[1]).mine, 0); }
      else if ((x = l.match(/^You have killed the (Level \d+ .+?)!/))) { E(x[1]).kills++; }
      else if ((x = l.match(/^You gain ([\d,]+) experience, and ([\d,]+) credits/)) && enemy && /^You have killed the Level \d+ /.test(p)) {   // not an arena kill ("You have killed <rank> <Name>!")
        const e = E(enemy); e.exp.push(+x[1].replace(/,/g, "")); e.credits.push(+x[2].replace(/,/g, ""));
      } else if ((x = l.match(/^The (Level \d+ .+?) has killed you/))) {
        let pw = false;
        for (let j = i - 1; j >= 1 && j >= i - 4; j--) if (cur[j - 1] === "**POWER HIT**" && /^The Level .+ hits you with/.test(cur[j])) pw = true;
        out.deaths.push({ t: r.t, enemy: x[1], hit: p, power: pw, gear: card ? card.weapon + " | " + card.armor : "?" });
      } else if ((x = l.match(/VISA written on it\. You feel (\d+) credits/))) { out.finds.visa.push(+x[1]); out.searches++; }
      else if (/American Express written on it/.test(l)) { out.finds.amex++; out.searches++; }
      else if (/^If you see this\. Stop Reading/.test(l)) { out.finds.sign++; out.searches++; }
      else if (/cave on a hillside/.test(l)) { out.finds.cave++; out.searches++; }
      else if (/^You have successfully dodged a blow/.test(l)) out.dodges++;
      else if ((x = l.match(/^You pay ([\d,]+) credits\. \(for (\d+) HP\)/))) { if (out.hospital.length < 6) out.hospital.push({ cost: +x[1].replace(/,/g, ""), hp: +x[2], rank: card ? card.rank : "?" }); }
      else if (/^You have recieved a promotion/.test(l)) out.promotions.push({ t: r.t, line: l });
      if (/^(You pay|You smile|You feel much|You have sold|You can't|You don't have enough|You have nothing)/.test(l) && !/\(for \d+ HP\)/.test(l) && out.shop.length < 30) out.shop.push(l);
      if (!KNOWN.some((re) => re.test(l))) inc(out.unknown, l.slice(0, 160));
    }
    prev = cur;
  }
  for (const g of Object.values(out.groups)) for (const e of Object.values(g.enemies)) {
    const range = (a) => (a.length ? [Math.min(...a), Math.max(...a)] : null);
    e.exp = range(e.exp); e.credits = range(e.credits);
  }
  return out;
}
if (typeof module !== "undefined") module.exports = { tlDigestCore };
