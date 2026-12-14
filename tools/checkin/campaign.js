  // ---------- campaign (v3.14): a fresh account plays itself, from Recruit up ----------
  // Switched on by localStorage "tl-campaign-on" = "1" (the campaign loader sets it). With it on the bot starts
  // by itself after login and, rank by rank:
  //   1. tours the base pages once (looks only: it clicks menu links, never a button inside a page),
  //   2. measures: sells its armor and fights with none on until every enemy kind it has met has landed
  //      CAMPAIGN.quota hits (in no armor every roll shows); kinds already measured elsewhere are run from,
  //   2b. fists: then sells its weapon as well and fights bare-handed (still no armor) until CAMPAIGN.fistQuota
  //      of its own hits are recorded, or the phase has cost too many searches or deaths,
  //   3. grinds: buys the best weapon and armor it can pay for and fights on for kills and rewards,
  //   4. promotes itself once the rank's search count is reached, going in hurt where it can so one Buy Life
  //      click cannot buy everything (the "80% of current HP" question), and clicks again while the game says
  //      "You can still buy N more HP".
  // It stops for good after the tour at the stop rank. Progress is kept in localStorage "tl-campaign".
  const CAMPAIGN_ON_KEY = "tl-campaign-on", CAMPAIGN_KEY = "tl-campaign";
  const CAMPAIGN = {
    quota: 30,                                         // hits taken in no armor, per enemy kind
    fistQuota: 40, fistMaxSearches: 80, fistMaxDeaths: 4,   // bare-handed hits wanted per rank, and when to give up
    weapons: ["STANDARD", "C10RIFLE", "20MMLASER", "45MMLASER", "VULCAN"],   // cheapest first; all sold at Bob's Guns
    armors: ["STANDARD", "ADVANCED", "FIREBAT", "VULTURE", "GOLIATH"],
    ranks: {
      // measureMax: give up waiting for rare kinds after this many searches; searches: total before promoting;
      // skip: kinds measured at a higher rank already; nextGap: HP that Buy Life sells after the promotion;
      // cap: the most HP this rank can have (a new account starts 20 short of the Recruit cap);
      // promoWait: searches to wait for a hurt moment before promoting anyway
      "Recruit": { idx: 0, cap: 65, measureMax: 500, searches: 700, skip: [], nextGap: 10, promoWait: 0 },
      "Private": { idx: 1, cap: 75, measureMax: 600, searches: 900, skip: [], nextGap: 20, promoWait: 0 },
      "Private First Class": { idx: 2, cap: 95, measureMax: 600, searches: 1000,
        skip: ["Level 1 Mutalisk", "Level 2 Mutalisk", "Level 3 Hydralisk"], nextGap: 60, promoWait: 60 },
      "Specialist": { idx: 3, cap: 155, pass: true, nextGap: 120, promoWait: 0 },   // only passed through: tour, then promote
      "Corporal": { idx: 4, cap: 275, stop: true },                                  // tour, then stop for good
    },
    tour: [
      { name: "A Dark Corner", labels: ["A DARK CORNER", "DARK CORNER", "DO ASSASSIN"] },
      { name: "MP Arena", labels: ["MP ARENA", "DO MP_ARENA"] },
      { name: "Barracks: Flirt", sub: true, labels: ["FLIRT"] },
      { name: "Barracks: News", sub: true, labels: ["NEWS"] },
      { name: "Barracks: Top Marines", sub: true, labels: ["TOP MARINES"] },
      { name: "Barracks: Pager", sub: true, labels: ["PAGER"] },
      { name: "Barracks: Casino", sub: true, labels: ["CASINO"] },
      { name: "Training", labels: BOT.labels.training },
      { name: "Bob's Guns", labels: BOT.labels.bobs },
      { name: "Armor shop", labels: BOT.labels.armorShop },
      { name: "Bank", labels: BOT.labels.bank },
      { name: "Hospital", labels: BOT.labels.hospital },
    ],
    barracks: ["BARRACKS", "DO BAR"],
  };
  const campaignOn = () => localStorage.getItem(CAMPAIGN_ON_KEY) === "1";
  function campaignState() { const c = readJson(CAMPAIGN_KEY, null); return c && c.ranks ? c : { ranks: {} }; }
  const campaignRank = (C, rank) => C.ranks[rank] || (C.ranks[rank] = { tour: 0 });
  // the newest line of the message box (the box is the text above your card)
  function lastBoxLine(text) {
    const m = text.match(/^[ \t ]*(.+?)[ \t ]+\S+[ \t ]*\n[ \t ]*Credits/m);
    const lines = (m ? text.slice(0, m.index) : text).split("\n").map((l) => l.trim()).filter(Boolean);
    return lines.length ? lines[lines.length - 1] : "";
  }
  function ladderPos(list, slot, have) {
    let pos = -1;
    list.forEach((v, i) => { const n = wornName(slot, v); if (n && have && normName(n) === normName(have)) pos = i; });
    return pos;
  }
  // The best weapon and armor the savings pay for, after keeping `reserve` back. One trade at a time per slot.
  function campaignGear(C, text, bare, fists, reserve) {
    const have = gearParts(text);
    const bad = C.bad || {}, now = Date.now();
    const all = (readCredits(text) || 0) + (readBank(text) || 0);
    let budget = all - reserve;
    const pick = (slot, list) => {
      const cur = ladderPos(list, slot, have[slot]);
      for (let i = list.length - 1; i > cur; i--) {
        const price = SHOP_PRICES[slot][list[i]];
        if (bad[list[i]] && (bad[list[i]] === true || bad[list[i]] > now)) continue;
        if (price && price <= budget) { budget -= price; return list[i]; }
      }
      return cur >= 0 ? list[cur] : null;
    };
    const canSell = (slot) => !(bad["NONE:" + slot]);
    let weapon = fists && canSell("WEAPON") ? "NONE" : pick("WEAPON", CAMPAIGN.weapons);
    if (!weapon && have.WEAPON === EMPTY_SLOT.WEAPON) {
      // bare-handed with no reason to be, and nothing fits the budget: a weapon comes before the heal money
      // (the cheapest one that all the money pays for)
      weapon = CAMPAIGN.weapons.find((v) => SHOP_PRICES.WEAPON[v] <= all && !(bad[v] && (bad[v] === true || bad[v] > now))) || null;
      if (weapon) budget -= SHOP_PRICES.WEAPON[weapon];
    }
    const armor = bare && canSell("ARMOR") ? "NONE" : pick("ARMOR", CAMPAIGN.armors);
    return { weapon, armor };
  }
  // A gear step the plan code gave up on: don't ask for that item again (for good if the shop doesn't sell it
  // or the trade keeps failing, for ten minutes if it was about money).
  function campaignSkips(C) {
    const st = readJson(PLAN_STATE_KEY, {}), plan = readJson(PLAN_KEY, null);
    if (!plan || !st || st.id !== plan.id || !/^camp\|/.test(String(st.id)) || !st.skipped || C.skipSeen === st.id) return;
    C.skipSeen = st.id;
    const step = plan.steps[0] || {}, why = String(st.skipped);
    C.bad = C.bad || {};
    for (const slot of ["WEAPON", "ARMOR"]) {
      const v = step[slot.toLowerCase()];
      if (!v || !why.includes(v)) continue;
      C.bad[v === "NONE" ? "NONE:" + slot : v] = /money/.test(why) ? Date.now() + 10 * 60000 : true;
    }
  }
  function campaignPlan(rank, gear) {
    const id = ["camp", rank, gear.weapon || "-", gear.armor || "-"].join("|");
    const plan = readJson(PLAN_KEY, null);
    if (plan && plan.id === id) return;
    const step = { name: "Campaign gear" };
    if (gear.weapon) step.weapon = gear.weapon;
    if (gear.armor) step.armor = gear.armor;
    writeJson(PLAN_KEY, { id, steps: [step] });
  }
  // Bring the running totals (the check-in tallies) up to date every 15 searches; the campaign reads them.
  async function campaignTally(s) {
    const n = s.searches || 0;
    if (s.campTallyAt != null && n >= s.campTallyAt && n - s.campTallyAt < 15) return;
    Object.assign(s, patchBot({ campTallyAt: n }));
    let state = readJson(CHECKIN_STATE_KEY, null);
    if (!state || typeof state.lastId !== "number") state = { lastId: 0, ranks: {} };
    state.new = {};
    for (let batch = 0; batch < 20; batch++) {
      const rows = await recordsAfter(Math.max(0, state.lastId - 40), 1540);
      if (!rows.some((r) => r.id > state.lastId)) break;
      tlCheckinCore(state, rows);
    }
    writeJson(CHECKIN_STATE_KEY, state);
  }
  // Save the pages recorded since the last export as one file (best effort: the pages stay in the browser too).
  async function campaignExport(C, tag) {
    try {
      const rows = await withStore("readonly", (st) => st.getAll(IDBKeyRange.lowerBound(C.exportedTo || 0, true)));
      if (!rows.length) return;
      const blob = new Blob([rows.map((r) => JSON.stringify(r)).join("\n") + "\n"], { type: "application/x-ndjson" });
      const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `terran-legacy-campaign-${String(tag).replace(/[^A-Za-z0-9]+/g, "-")}-${stamp}.jsonl`;
      (document.body || document.documentElement).appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      C.exportedTo = rows[rows.length - 1].id;
    } catch (e) {}
  }
  // Called on every step, after the ordinary settings are in place: works out what this rank still needs and
  // overrides the settings accordingly. On a page without your card (stasis) the last overrides stay in force.
  async function campaignStep(s, text) {
    if (!campaignOn()) return;
    const rank = readRank(text);
    if (!rank) { if (s.campO) Object.assign(BOT, s.campO); return; }
    const cfg = CAMPAIGN.ranks[rank] || { idx: 9, stop: true };
    const C = campaignState();
    // The campaign belongs to one account, and it has to begin as a Recruit: on any other account (the
    // main one, opened in this browser profile by mistake) the bot stops and touches nothing.
    const who = (text.match(/^[ \t\u00a0]*.+?[ \t\u00a0]+(\S+)[ \t\u00a0]*\n[ \t\u00a0]*Credits/m) || [])[1] || null;
    if (!C.account && rank === "Recruit" && who) { C.account = who; writeJson(CAMPAIGN_KEY, C); }
    if (!C.account || (who && who !== C.account)) {
      patchBot({ campUserStop: true, campO: null, campNote: "campaign: not this account" });
      stopBot(C.account ? "campaign mode is running for another account; it does not play this one"
        : `campaign mode starts on a brand-new account (a Recruit); this one is a ${rank}`);
      return false;
    }
    const cr = campaignRank(C, rank);
    campaignSkips(C);
    if (C.lastRank && C.lastRank !== rank) await campaignExport(C, C.lastRank);
    C.lastRank = rank;
    const hp = readHp(text);
    const fullHeal = Math.ceil((hp ? hp.max : 100) * 0.5 * (cfg.idx + 1));
    const O = { maxActions: 1e9, deathBrake: { deaths: 99, withinSearches: 50 }, lockerArmor: "", pickUpItems: false,
      autoPromote: false, promoteFromRank: "", fightForData: false, alwaysRunFrom: [],
      bankKeep: Math.max(60, 3 * fullHeal), withdrawBelow: Math.max(20, fullHeal) };
    O.bankAbove = O.bankKeep * 2 + 100; O.bankTripAbove = O.bankKeep * 3 + 300;
    const lifeCash = (cfg.nextGap || 0) * (4 + cfg.idx) + 50;           // Buy Life costs 3 + rank number per HP
    const savings = (readCredits(text) || 0) + (readBank(text) || 0);
    const promote = () => Object.assign(O, { autoPromote: true, promoteFromRank: rank, searchesPerRank: 0, promoteMaxDeaths: 1e9,
      promoteMinSavings: 0, buyLifeAfterPromotion: true, promoteCash: lifeCash });
    const hurt = !!hp && Math.floor(hp.hp * 0.8) < (cfg.nextGap || 0);
    cr.phase = "tour";
    // HP this rank still sells (all of it at the start, or what a Buy Life after the promotion left over):
    // one trip to the training center when the money is there, at most three tries per rank
    if (hp && cfg.cap && hp.max >= cfg.cap) cr.lifeDone = true;
    if (hp && cfg.cap && hp.max < cfg.cap && !cr.lifeDone && !s.campLife && !s.buyLifePending && !s.promotePending &&
        cr.tour >= CAMPAIGN.tour.length && !cfg.stop) {
      const cost = (cfg.cap - hp.max) * (3 + cfg.idx) + 10;
      if (savings >= cost + O.bankKeep) {
        cr.lifeTries = (cr.lifeTries || 0) + 1;
        if (cr.lifeTries >= 3) cr.lifeDone = true;
        Object.assign(s, patchBot({ campLife: cost }));
      }
    }
    if (cr.tour >= CAMPAIGN.tour.length) {
      if (cfg.stop) cr.phase = "done";
      else if (cfg.pass) {
        cr.phase = "promote";
        if (savings >= lifeCash + O.bankKeep || s.promotePending) promote();
        campaignPlan(rank, campaignGear(C, text, false, false, O.bankKeep + lifeCash));
      } else {
        await campaignTally(s);
        const R = (readJson(CHECKIN_STATE_KEY, {}).ranks || {})[rank] || { searches: 0, enc: {}, foe: {} };
        const bareFoe = (R.foe || {})[EMPTY_SLOT.ARMOR] || {};
        const landed = (n) => (bareFoe[n] ? bareFoe[n].att - bareFoe[n].miss : 0);
        const done = R.searches || 0, deaths = (R.deaths || []).length;
        // searches spent in each phase (the tallies move every 15 searches; the phase is the one of the step before)
        if (!cr.n) cr.n = {};
        if (cr.lastDone != null && done > cr.lastDone && cr.phase0) cr.n[cr.phase0] = (cr.n[cr.phase0] || 0) + done - cr.lastDone;
        cr.lastDone = done;
        const nMeasure = cr.n.measure || 0, nFists = cr.n.fists || 0;
        const met = Object.keys(R.enc || {});
        const open = met.filter((n) => !cfg.skip.includes(n) && landed(n) < CAMPAIGN.quota);
        const noBare = !!(C.bad && C.bad["NONE:ARMOR"]);             // the armor can't be sold: nothing to measure
        if (!cr.measureDone && (noBare || (nMeasure >= 100 && !open.length) || nMeasure >= cfg.measureMax)) {
          cr.measureDone = true; cr.measureEnd = done; cr.fistDeaths0 = deaths;
        }
        let fistHits = 0;
        for (const e of Object.values((R.mine || {})[EMPTY_SLOT.WEAPON] || {})) for (const c of Object.values(e.h || {})) fistHits += c;
        if (cr.measureDone && !cr.fistDone && (fistHits >= CAMPAIGN.fistQuota || nFists >= CAMPAIGN.fistMaxSearches ||
            deaths - cr.fistDeaths0 >= CAMPAIGN.fistMaxDeaths || (C.bad && C.bad["NONE:WEAPON"]))) {
          cr.fistDone = true; cr.fistEnd = done;
        }
        cr.open = open; cr.searches = done; cr.fistHits = fistHits;
        let bare = !cr.measureDone || !cr.fistDone, fists = cr.measureDone && !cr.fistDone;
        // Fighting with no armor (or no weapon) costs heals and earns little. Start only with a cushion, and
        // when the money is nearly gone go back to ordinary play (gear on, every fight for the kill) to refill it.
        const cushion = 8 * fullHeal + 130, floor = fists ? 100 + fullHeal : 2 * fullHeal;
        if (bare) {
          if (cr.earning == null) cr.earning = savings < cushion;
          else if (cr.earning ? savings >= cushion : savings < floor) cr.earning = !cr.earning;
        }
        if (bare && cr.earning) { cr.phase = "earn"; bare = fists = false; }
        else if (bare) {
          cr.phase = fists ? "fists" : "measure";
          O.fightForData = true;
          // run from the kinds that are measured, but only while there is money for it (no kills, no income)
          if (!fists && savings >= 6 * fullHeal) {
            O.alwaysRunFrom = [...cfg.skip, ...met.filter((n) => !cfg.skip.includes(n) && landed(n) >= CAMPAIGN.quota)];
          }
        } else if (done < cfg.searches) cr.phase = "grind";
        else {
          cr.phase = "promote";
          if (cr.readyAt == null) cr.readyAt = done;
          if (s.promotePending || (savings >= lifeCash + O.bankKeep && (hurt || done - cr.readyAt >= cfg.promoWait))) promote();
        }
        // gear is bought with what is left above a reserve: the heal money, plus the Buy Life money before a
        // promotion; while measuring or saving up, the whole cushion (so upgrades don't eat it)
        const reserve = cr.phase === "grind" ? O.bankKeep : cr.phase === "promote" ? O.bankKeep + lifeCash : Math.max(cushion, O.bankKeep);
        campaignPlan(rank, campaignGear(C, text, bare, fists, reserve));
        cr.phase0 = cr.phase;
      }
    }
    writeJson(CAMPAIGN_KEY, C);
    Object.assign(BOT, O);
    Object.assign(s, patchBot({ campO: O, campNote: `campaign: ${rank}, ${cr.phase}` +
      (cr.phase === "measure" ? ` (${(cr.open || []).length} kinds short of ${CAMPAIGN.quota} hits)` : "") +
      (cr.phase === "fists" ? ` (${cr.fistHits || 0}/${CAMPAIGN.fistQuota} hits)` : "") +
      (cr.phase === "earn" ? " (saving up for the fights with no armor)" : "") +
      (cr.phase === "grind" ? ` (${cr.searches}/${cfg.searches} searches)` : "") +
      (cr.phase === "tour" ? ` ${cr.tour}/${CAMPAIGN.tour.length}` : "") }));
  }
  // The next click of the tour, or null. `where` is "base", "barracks" or "other".
  function campaignTourClick(docs, text) {
    if (!campaignOn()) return null;
    const rank = readRank(text);
    if (!rank) return null;
    const C = campaignState(), cr = campaignRank(C, rank);
    const atBase = !!findButton(docs, BOT.labels.wastelands);
    const atBar = !atBase && !!findButton(docs, ["FLIRT"]) && !!findButton(docs, ["TOP MARINES"]);
    if (!atBase && !atBar && !findButton(docs, BOT.labels.base)) {
      // a page inside the Barracks with no way straight back to base (the Casino, perhaps)
      const bar = findButton(docs, CAMPAIGN.barracks);
      if (bar) return { el: bar, label: "Tour: back to the Barracks" };
    }
    while (cr.tour < CAMPAIGN.tour.length) {
      const t = CAMPAIGN.tour[cr.tour];
      if (t.sub && atBase) {
        const bar = findButton(docs, CAMPAIGN.barracks);
        if (bar) return { el: bar, label: "Tour: Barracks" };
      } else if (t.sub && !atBar) {
        const bar = findButton(docs, CAMPAIGN.barracks);
        return bar ? { el: bar, label: "Tour: back to the Barracks" } : null;   // null: the ordinary rules walk back to base
      } else if (!t.sub && !atBase) return null;
      const el = findButton(docs, t.labels);
      cr.tour++;                                   // counted even when the link is missing, so the tour never hangs
      writeJson(CAMPAIGN_KEY, C);
      if (el) return { el, label: "Tour: " + t.name };
    }
    return null;
  }
  function campaignFinished(text) {
    if (!campaignOn()) return false;
    const rank = readRank(text), cfg = rank && (CAMPAIGN.ranks[rank] || { stop: true });
    if (!cfg || !cfg.stop) return false;
    const C = campaignState();
    return campaignRank(C, rank).tour >= CAMPAIGN.tour.length;
  }
  // Campaign mode starts the bot by itself: on login, after a browser restart, and five minutes after it
  // stopped on something (never after you pressed Auto to stop it, and never once the campaign is finished).
  // The login and signup pages sit in the same frame as the game. A page with a password box is never the game.
  const outsideGame = (docs) => docs.some((d) => { try { return !!d.querySelector("input[type=password]"); } catch (e) { return false; } });
  function campaignAutostart() {
    if (!campaignOn()) return;
    const s = botState();
    if (s.running || s.campUserStop || campaignState().finished) return;
    if (s.campStoppedAt && Date.now() - s.campStoppedAt < 5 * 60000) return;
    // only from inside the game: your card is on the page, or the stasis page is
    const docs = gameDocs();
    if (outsideGame(docs)) return;
    const text = docs.map(textOf).join("\n");
    if (!readRank(text) && !findButton(docs, BOT.labels.stasis)) return;
    patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Started (campaign)", deathLog: [], campStoppedAt: null });
    refreshBadge();
  }

