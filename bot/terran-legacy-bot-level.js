// ==UserScript==
// @name         Terran Legacy Recorder + Autoplayer
// @namespace    tl-clone-research
// @version      3.30
// @description  Saves every Terran Legacy page you load and can play the Wastelands loop for you (search, fight, heal, repeat) so the log fills up on its own. Reads the bot-killer captcha once it has learned the letters from you.
// @match        *://netnexus.com/*
// @match        *://*.netnexus.com/*
// @run-at       document-idle
// @grant        GM_registerMenuCommand
// @grant        GM_notification
// ==/UserScript==
//
// HOW TO USE
//   1. Install Tampermonkey (or Violentmonkey) in your browser.
//   2. Open its dashboard, create a new script, paste this file in and save.
//      If the game is not on netnexus.com, change the two @match lines above.
//   3. Log in. A small "TL rec" badge appears in the corner of the game.
//   4. Press "Step" a few times to watch what the bot would do, then "Auto".
//      The badge shows HP, the last action and the action count.
//   5. Captcha: the bot reads it itself when it knows all the letters. If a
//      letter is new, it beeps and waits; type the code as usual and it learns
//      those letters from your answer. After two wrong answers in a row it stops
//      guessing and waits for you.
//   6. "Export" downloads a .jsonl log (one line per page) for tl_analyze.py.
//   7. v3.9: settings, a test plan (buy gear, play, switch) and start/stop can also be set from
//      outside through localStorage (see "remote control" below), which is how Claude checks in.
//      Settings stored there survive script updates; the defaults below are only the fallback.
//
// The bot reads the buttons on screen by their label (text, image alt text or
// image file name). If the real game uses different wording than the labels in
// BOT.labels below, edit them there. Turning on the game's own "Text Sidebars"
// option makes the sidebar buttons plain text, which is the easiest to match.

(function () {
  "use strict";

  // ======================= SETTINGS =======================
  const KEEP_HTML = true;          // save each page's HTML too (bigger files, exact tables)

  const BOT = {
    // Pause between actions, picked at random in the range for the chosen speed. The "Speed"
    // button on the badge switches between them. The server answers each click in about
    // 1.2 s and the bot never sends a second click before the first is answered.
    speeds: {
      normal: [1500, 3000],        // ~900 actions/hour
      fast: [400, 800],            // ~1,700 actions/hour
      max: [100, 200],             // ~2,300 actions/hour
    },
    defaultSpeed: "fast",
    slowResponseMs: 5000,          // if the server takes longer than this, drop to "normal" for a while
    maxActions: 5000,              // stop after this many actions per tab session
    runBelowPct: 30,               // in a fight, RUN when your HP is under this %...
    runWhenHitsLeft: 3,            // ...or when you could only take this many of this enemy's biggest hits
                                   // (also on sight, when the whole fight would likely leave you that low)
    healBelowPct: 60,              // between fights, go to the hospital under this %...
    healWhenHitsLeft: 3,           // ...or when you couldn't take this many of the biggest hit from enemies you fight
                                   // (or two failed escapes from the ones the bot runs from)
    bankAbove: 800,                // credits on hand above this: go to the bank...
    bankKeep: 400,                 // ...and deposit everything except this much (for healing). 0 = never bank
    withdrawBelow: 100,            // carrying less than this and the bank has money: top up to bankKeep
    bankTripAbove: 3000,           // in the Wastelands with more than this on hand: walk back and bank it
                                   // (dying takes half of what you carry; the bank is safe)
    lockerArmor: "",               // armor to buy in the Forbidden Armor Locker when a cave turns up, e.g. "TANKA"
    lockerPrice: 12500,            // its price: the bot carries this much (plus a little) until it has bought it
    lockerFallback: "GOLIATH",     // armor to buy back at the armor shop if the locker purchase doesn't go through
    alwaysRunFrom: [],             // enemies to run from on sight, e.g. ["Level 2 Mutalisk"]
    maxRounds: 20,                 // run from fights that would take more rounds than this (a weak weapon
                                   // against heavy armor could otherwise go on forever)
    healRetryMinutes: 15,          // if healing does nothing (no credits), stop trying for this long,
                                   // or until your credits go up, whichever comes first
    pickUpItems: false,            // Wastelands item finds: true = pick up, false = leave it
    fightOnly: [],                 // 3.22: when not empty, fight only these enemies and run from all others
    // level mode at the target rank: the enemies worth fighting for money. A death costs five minutes; Mutalisks,
    // Guardians and Wounded Dragoons have power hits that kill at any health (about 1 fight in 20 to 25), the
    // Overlord's mostly stay under full health and Hydralisks hardly have any.
    levelFightOnly: ["Level 3 Overlord", "Level 5 Hydralisk", "Level 4 Hydralisk", "Level 3 Hydralisk"],
    levelHealBelowPct: 85,         // ...and stay near full health, so that an Overlord's power hit is survived
    lotteryCardTest: false,        // 3.21: press [use] on ONE Lottery Ticket from the card although it is on itemNoCardUse
    untilDeath: false,             // 3.20: settle a fight with one "Until Death" click when it is safely winnable
    untilDeathMargin: 2,           // ...= health above this many times (rounds still needed x the enemy's biggest hit)
    // 3.17 level mode (second account; on when localStorage "tl-level-on" is "1", set by the levelling loader):
    // promote straight up to levelTarget, wearing levelArmor from Corporal on, then stay there and earn money.
    levelBankKeep: 0,              // 3.29: level mode, at or above the target rank: credits to keep on hand (0 = by rank)
    levelTarget: "Staff Sergeant", // the rank to stop at (the main account's measured rank: best known income, arena open)
    levelArmor: "TANKA",           // armor (Forbidden Armor Locker code) that must be worn before promoting from Corporal on
    levelRunFrom: ["Level 3 Dragoon"],   // at the target rank: enemies to run from on sight
    cardUse: false,                // 3.23: press the card's [use] link at all. Off: items are used only through the find
                                   // page's "Use Current Item" (the card link stopped answering on the recording account,
                                   // and a click on it is one more page that can come back as an Anti-Bot page)
    watchdogMs: 90000,             // 3.23: the outer page takes over when the game page's own loop has been silent this long
    itemNoCardUse: [],             // item kinds whose card [use] link is never pressed (level mode: the Lottery Ticket)
    keepPermanentItems: true,      // 3.17: never drop, "Use Current Item" or replace an item whose card has no [use] link
    dropTest: true,                // 3.16: press [drop] once per item kind per rank and record what the page says
    findUseKinds: [],              // 3.18: item kinds to use through "Use Current Item" at every find, e.g. ["Lottery Ticket"]
    findUseMax: 4,                 // 3.16: tries of the find page's "Use Current Item" per rank while [use] answers nothing
    useItems: true,                // 3.15: look at each item kind once per rank ([?]) and use what can be used ([use])
    autoPromote: false,            // true = go to TRAINING > PROMOTION when the game says you've earned one,
    searchesPerRank: 300,          // but only after this many searches at your current rank (for data at every rank),
    promoteMaxDeaths: 0,           // no more than this many deaths at your current rank,
    promoteMinSavings: 5000,       // and at least this many credits (on hand + bank) to buy better gear if the next rank is harder
    promoteFromRank: "",           // and only while your rank is exactly this (e.g. "Specialist"), so one go-ahead can
                                   // never promote twice. Empty = no such check
    promoteRetryMs: 600000,        // 3.17: wait this long after a visit to the promotion desk before the next one
    promoteCash: 5000,             // credits to carry into the Training center (Buy Life after the promotion costs money)
    buyLifeAfterPromotion: true,   // after a promotion, click Buy Life: it raises your max HP toward the new rank's cap
                                   // (3.15: again while the game says "You can still buy N more HP" and the money is there)
    fightForData: false,           // measuring enemies: don't walk away from fights you'd lose or that take long;
                                   // fight until your HP is in the danger zone, then run
    // Promoting past your gear can leave you stuck (you can't win fights or earn money).
    // If you die this many times within this many searches, the bot stops and asks you to upgrade.
    deathBrake: { deaths: 3, withinSearches: 50 },
    stasisWaitMs: 5.5 * 60 * 1000, // after dying, wait this long before asking to leave stasis
    maxRepeats: 25,                // same action on the same-looking page this many times = stuck
    solveCaptcha: true,            // read the captcha when every letter is known (false = always ask you)
    // Each button as the game shows it with Text Sidebars on, with picture buttons
    // (their hidden text), and by the game command it sends ("DO FOREST" = Wastelands).
    // The game switches Text Sidebars off after a captcha, so all three matter.
    labels: {
      wastelands: ["WASTELANDS", "THE WASTELANDS", "DO FOREST"],
      hospital: ["HOSPITAL", "GO TO THE HOSPITAL", "DO HEAL"],
      base: ["BASE", "GO BACK TO THE BASE", "DO TOWN"],
      training: ["TRAINING", "THE TRAINING CENTER", "DO TRAIN"],
      search: ["SEARCH", "SEARCH FOR AN ENEMY TO FIGHT", "DO SEARCH"],
      attack: ["ATTACK", "ATTACK THE ENEMY", "DO ATTACK"],
      untilDeath: ["UNTIL DEATH", "DO UNTILDEATH"],
      run: ["RUN", "RUN AWAY", "DO RUN"],
      heal: ["HEAL ME", "HEAL", "RECIEVE A HEALING INJECTION", "ACT HEAL"],
      promote: ["PROMOTION", "ADVANCE RANK", "ACT PROMO", "ACT PROMOTE", "ACT PROMOTION"],
      buyLife: ["BUY LIFE", "BUY MORE HIT POINTS"],
      pickUp: ["PICK UP"], useCurrent: ["USE CURRENT ITEM", "ACT USE"], leave: ["LEAVE IT"], stasis: ["AM I OUT OF STASIS YET"],
      bank: ["BANK", "FIRST FEDRAL BANK", "DO BANK"],
      mpArena: ["MP ARENA", "DO MP_ARENA", "MULTI-PLAYER ARENA", "THE MULTI-PLAYER ARENA"],   // 3.24
      bobs: ["DO WEAPON", "BOB'S GUNS", "BOB'S GUNS: PREMIERE WEAPONRY SHOP"],
      armorShop: ["DO ARMOR", "DISCOUNT ARMOR", "ARMOR SHOP"],
      sell: ["ACT SELL", "SELL", "SELL YOUR CURRENT WEAPON", "SELL YOUR CURRENT ARMOR"],
    },
    captchaPattern: /bot.?killer|captcha|characters to enter/i,
    hpPattern: /Health[^\d(]*\(?\s*([\d,]+)\s*\/\s*([\d,]+)/i,   // first match = your HP
    promotionReadyPattern: /enough experience points for a promotion/i,
    bankPattern: /Bank\s*\$\s*([\d,]+(?:\.\d+)?)/i,
    creditsPattern: /Credits\s*\$\s*([\d,]+(?:\.\d+)?)/i,
  };
  // ========================================================

  // ---------- remote control (v3.9) ----------
  // Settings, a test plan and simple commands live in this site's localStorage, so they can be
  // changed while the bot runs (by Claude through Claude in Chrome, or by you from the console),
  // and they survive script updates. Keys:
  //   tl-bot-settings   {"bankTripAbove": 1000, "alwaysRunFrom": ["Level 2 Mutalisk"], ...}
  //   tl-bot-plan       {"id": "any-new-id", "steps": [{"name": "Firebat test", "armor": "FIREBAT",
  //                       "minutes": 30, "settings": {...}}, {"name": "home", "weapon": "VULCAN", "armor": "GOLIATH"}]}
  //                     weapon/armor are the shop's codes (VULCAN, 45MMLASER, FIREBAT, GOLIATH...).
  //                     A step ends after "minutes" or "searches" (counted once its gear is on);
  //                     a step with neither lasts until the plan changes.
  //   tl-bot-command    {"id": "any-new-id", "cmd": "start" | "stop"}
  //   tl-bot-status     written by the bot every few seconds: what it's doing, HP, money, gear, plan step.
  const SETTINGS_KEY = "tl-bot-settings", PLAN_KEY = "tl-bot-plan", PLAN_STATE_KEY = "tl-bot-plan-state";
  const STATUS_KEY = "tl-bot-status", COMMAND_KEY = "tl-bot-command", COMMAND_DONE_KEY = "tl-bot-command-done";
  const GEAR_NAMES_KEY = "tl-gear-names";
  const VERSION = "3.30";
  const BOT_DEFAULTS = JSON.parse(JSON.stringify(Object.fromEntries(
    Object.entries(BOT).filter(([k, v]) => k !== "labels" && !(v instanceof RegExp)))));
  const readJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  function applySettings(extra) {
    const o = Object.assign({}, readJson(SETTINGS_KEY, {}), extra || {});
    for (const [k, v] of Object.entries(BOT_DEFAULTS)) BOT[k] = JSON.parse(JSON.stringify(v));
    for (const [k, v] of Object.entries(o)) if (k in BOT_DEFAULTS) BOT[k] = v;
  }
  // Prices as the game charges them (Standard Combat Armor is listed at $15 but costs 30).
  const SHOP_PRICES = {
    WEAPON: { STANDARD: 100, C10RIFLE: 120, "20MMLASER": 550, PERDITION: 1000, "2PERDITION": 1850, BAZOOKA: 2650,
      "45MMLASER": 3600, MISSILE: 5999, VULCAN: 9000, FLAKCAN: 9500000 },
    ARMOR: { STANDARD: 30, ADVANCED: 200, FIREBAT: 800, SHIELD01: 1200, VULTURE: 2400, GOLIATH: 5200, SHIELD04: 1435200 },
  };
  // What the game calls each item once you have it (learned names are added after a purchase).
  const WORN_NAMES = {
    WEAPON: { STANDARD: "Standard Weapon", C10RIFLE: "C-10 Canister Rifle", "20MMLASER": "20mm Laser Pistol",
      PERDITION: "Perdition Flamethrower", "2PERDITION": "Double Nozzle Flamethrower", BAZOOKA: "Bazooka Rocket Launcher",
      "45MMLASER": "45mm Laser Rifle", MISSILE: "Hellfire Missile Launcher", VULCAN: "Vulcan Cannon S-F2" },
    ARMOR: { STANDARD: "Standard Armor", ADVANCED: "Advanced Combat Armor", FIREBAT: "Firebat Battle Suit",
      SHIELD01: "Level 1 Energy Shield", VULTURE: "Vulture Combat Suit", GOLIATH: "Goliath Mech Armor", SHIELD04: "Adamite Vest" },
  };
  const EMPTY_SLOT = { WEAPON: "Fist", ARMOR: "No Armor" };
  const normName = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9]+/g, "");
  function wornName(slot, value) {
    return readJson(GEAR_NAMES_KEY, {})[slot + ":" + value] || (WORN_NAMES[slot] || {})[value] || null;
  }
  function gearParts(text) {
    const w = text.match(/^\s*Weapon\t(.+)$/m), a = text.match(/^\s*Armor\t(.+)$/m);
    return { WEAPON: w ? w[1].trim() : null, ARMOR: a ? a[1].trim() : null };
  }
  // The plan step in force, moving on when its time or search count is used up.
  function planNow(s, text) {
    // 3.19: level mode follows no test plan. (A gear plan left behind by the campaign made 3.17 sell the Seige Tank
    // Armor again right after buying it, three caves in a row.)
    if (levelOn()) return null;
    const plan = readJson(PLAN_KEY, null);
    if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) return null;
    let st = readJson(PLAN_STATE_KEY, {});
    if (st.id !== plan.id) { st = { id: plan.id, index: 0, gearSince: null, searchesAtStart: null, tries: 0 }; writeJson(PLAN_STATE_KEY, st); }
    for (;;) {
      if (st.index >= plan.steps.length) return { plan, st, step: null };
      const step = plan.steps[st.index];
      const need = text ? gearNeed(step, text) : null;
      if (text && !need && st.gearSince == null && gearParts(text).WEAPON) {
        st.gearSince = Date.now(); st.searchesAtStart = s.searches || 0; st.tries = 0; writeJson(PLAN_STATE_KEY, st);
      }
      // 3.30: the bot's search counter lives in the tab (sessionStorage) and restarts at 0 in a new tab or after a browser
      // reset; a starting point above it would never be reached. Only the tab that is playing may move it: another tab on
      // the game's site (a check-in tab) has a counter of its own, always 0.
      if (text && s.running && st.searchesAtStart != null && (s.searches || 0) < st.searchesAtStart) { st.searchesAtStart = s.searches || 0; writeJson(PLAN_STATE_KEY, st); }
      const timeUp = st.gearSince != null && step.minutes && Date.now() - st.gearSince >= step.minutes * 60000;
      const searchesUp = st.gearSince != null && step.searches && (s.searches || 0) - st.searchesAtStart >= step.searches;
      if (!timeUp && !searchesUp) return { plan, st, step, need };
      st = { id: plan.id, index: st.index + 1, gearSince: null, searchesAtStart: null, tries: 0 };
      writeJson(PLAN_STATE_KEY, st);
    }
  }
  function gearNeed(step, text) {
    const have = gearParts(text);
    for (const slot of ["WEAPON", "ARMOR"]) {
      const want = step[slot.toLowerCase()];
      if (!want || !have[slot]) continue;
      if (slot === "ARMOR") {
        // locker mode in this step: once the locker armor is on, the step's own armor has done its job
        const locker = step.settings && "lockerArmor" in step.settings ? step.settings.lockerArmor : (readJson(SETTINGS_KEY, {}).lockerArmor || BOT.lockerArmor);
        const lockerName = locker ? wornName("ARMOR", locker) : null;
        if (lockerName && normName(lockerName) === normName(have[slot])) continue;
      }
      const name = wornName(slot, want);
      if (name && normName(name) === normName(have[slot])) continue;
      return { slot, value: want, have: have[slot], empty: have[slot] === EMPTY_SLOT[slot],
        price: (SHOP_PRICES[slot] || {})[want] || 0 };
    }
    return null;
  }
  function skipPlanStep(st, why) {
    writeJson(PLAN_STATE_KEY, { id: st.id, index: st.index + 1, gearSince: null, searchesAtStart: null, tries: 0, skipped: why });
    alertUser("Test plan: skipped a step (" + why + ")");
  }
  // ---------- level mode (3.17) ----------
  const LEVEL_KEY = "tl-level-on";
  // 3.29: every rank name (the first ten played; the rest from the Top Marines boards and old forum posts)
  const RANK_ORDER = ["Recruit", "Private", "Private First Class", "Specialist", "Corporal", "Sergeant", "Staff Sergeant", "Master Sergeant",
    "Sergeant Major", "Warrant Officer", "Lieutenant", "Commander", "Captain", "Major", "Lieutenant Colonel", "Colonel", "Brigadier General",
    "General", "Commodore", "Admiral", "Prince", "Emperor", "Lesser Deity", "Deity", "Supreme Cosmic Force"];
  // maximum health once all Buy Life of the rank is bought (measured; ranks without a number are not known yet)
  const RANK_CAPS = { "Recruit": 65, "Private": 75, "Private First Class": 95, "Specialist": 155, "Corporal": 275, "Sergeant": 515, "Staff Sergeant": 995,
    "Master Sergeant": 1955, "Sergeant Major": 3875, "Warrant Officer": 7620, "Lieutenant": 15295 };   // 3.30: 7,620 (3.29 had 6,053, its own six-click limit)
  // 3.27: "tl-level-off" = "1" overrides the loader's "tl-level-on" (the loader sets it again at every page), so
  // the second account can be put on an ordinary gear plan for a while without touching Tampermonkey.
  const levelOn = () => { try { return localStorage.getItem(LEVEL_KEY) === "1" && localStorage.getItem("tl-level-off") !== "1"; } catch (e) { return false; } };
  let levelPhase = null;
  // Called after applySettings on every tick: sets the promotion / armor / money settings for where the marine is.
  function applyLevel(text, s) {
    if (!levelOn()) { levelPhase = null; return; }
    const rank = readRank(text), i = RANK_ORDER.indexOf(rank), t = RANK_ORDER.indexOf(BOT.levelTarget);
    BOT.maxActions = 1e9; BOT.dropTest = false; BOT.useItems = true; BOT.findUseMax = 40; BOT.lotteryCardTest = true;
    if (t < 0 || t <= 6) BOT.untilDeath = true;   // 3.30: above Staff Sergeant the settings decide (it was forced on at every rank) BOT.cardUse = true;
    if (!(BOT.itemNoCardUse || []).length) BOT.itemNoCardUse = ["Lottery Ticket"];
    if (!rank || i < 0 || t < 0) return;
    BOT.lockerArmor = BOT.levelArmor || "";
    const worn = gearParts(text).ARMOR, want = BOT.levelArmor ? (wornName("ARMOR", BOT.levelArmor) || "Seige Tank Armor") : null;
    const armorOk = !want || (!!worn && normName(worn) === normName(want));
    const hp = readHp(text), cap = RANK_CAPS[rank];
    const lifeGap = cap && hp && hp.max < cap ? cap - hp.max : 0;          // health of this rank not bought yet
    const perHp = (k) => k + 3;                                            // Buy Life: 6 a point at Specialist ... 9 at Staff Sergeant
    if (i < t) {
      const next = RANK_ORDER[i + 1], gap = RANK_CAPS[next] && cap ? RANK_CAPS[next] - cap : 0;
      if (i >= 4 && !armorOk) { BOT.autoPromote = false; levelPhase = "waiting for a cave to buy the " + want; }
      else {
        BOT.autoPromote = true; BOT.promoteFromRank = rank; BOT.searchesPerRank = 0; BOT.promoteRetryMs = 60000; BOT.promoteMaxDeaths = 1e9; BOT.promoteMinSavings = 0;
        BOT.promoteCash = Math.max(BOT.promoteCash, gap * perHp(i + 1) + lifeGap * perHp(i) + 600);
        levelPhase = "promoting to " + next;
      }
    } else {
      BOT.autoPromote = false; BOT.promoteFromRank = "";
      if (i === t && t <= 6) {   // 3.29: these lists were measured for Staff Sergeant and below; above it the settings decide
        BOT.alwaysRunFrom = BOT.levelRunFrom || [];
        BOT.fightOnly = BOT.levelFightOnly || [];
        if (BOT.levelHealBelowPct) BOT.healBelowPct = BOT.levelHealBelowPct;
      }
      BOT.bankKeep = 2000; BOT.withdrawBelow = 500; BOT.bankAbove = 4000; BOT.bankTripAbove = 6000;
      // 3.29: from Master Sergeant on a full heal costs far more than 2,000: keep about six credits a point of the
      // rank's maximum health on hand (or "levelBankKeep" from the settings)
      const keep = BOT.levelBankKeep > 0 ? BOT.levelBankKeep : (i >= 7 ? Math.max(2000, ((hp && hp.max) || cap || 0) * 6) : 0);
      if (keep > 0) { BOT.bankKeep = keep; BOT.withdrawBelow = Math.round(keep / 3); BOT.bankAbove = Math.round(keep * 1.5); BOT.bankTripAbove = keep * 2; }
      levelPhase = armorOk ? "earning money" : "earning money, waiting for a cave to buy the " + want;
    }
    // health left unbought at this rank: one Buy Life trip (again after half an hour if it did not work)
    if (lifeGap > 0 && !s.lifePending && !s.promotePending && !s.lifeSession &&
        (!s.levelLifeAt || Date.now() - s.levelLifeAt > 30 * 60000 || (s.levelLifeMax && hp.max > s.levelLifeMax && Date.now() - s.levelLifeAt > 60000))) {   // 3.29: the last click worked: go again
      const credits = readCredits(text), bank = readBank(text);
      if (credits !== null && (credits + (bank || 0)) >= lifeGap * perHp(i) + 300) {
        BOT.promoteCash = Math.max(BOT.promoteCash, lifeGap * perHp(i) + 600);
        Object.assign(s, patchBot({ lifePending: true, lifePendingAt: Date.now(), promoteCashTried: false, levelLifeAt: Date.now(), levelLifeMax: hp.max }));
      }
    }
  }
  // Level mode starts by itself the first time it is switched on in a browser profile.
  function handleLevelStart() {
    if (!levelOn() || localStorage.getItem("tl-level-started") === "1") return;
    localStorage.setItem("tl-level-started", "1");
    if (!botState().running) {
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Started (level mode)", deathLog: [] });
      refreshBadge();
    }
  }

  // Locker mode: still looking for the cave (true until the locker armor is the one worn)
  const LOCKER_FAILED_KEY = "tl-locker-failed";
  function lockerWanted(text) {
    if (!BOT.lockerArmor || localStorage.getItem(LOCKER_FAILED_KEY) === BOT.lockerArmor) return false;
    const have = gearParts(text).ARMOR, name = wornName("ARMOR", BOT.lockerArmor);
    return !(name && have && normName(name) === normName(have));
  }
  // While looking for the cave, keep the price on hand (dying takes half of it; the cave can't wait for a bank trip)
  function applyLockerCarry(text) {
    if (!lockerWanted(text)) return;
    const p = BOT.lockerPrice;
    BOT.bankKeep = p + 600; BOT.withdrawBelow = p + 100; BOT.bankAbove = p + 1600;
    BOT.bankTripAbove = Math.max(BOT.bankTripAbove, p + 3600);
  }
  function resaleOf(slot, worn) {
    for (const [value, price] of Object.entries(SHOP_PRICES[slot] || {})) {
      const n = wornName(slot, value);
      if (n && normName(n) === normName(worn)) return Math.floor(price / 2);
    }
    return 0;
  }
  // The Forbidden Armor Locker's buy form (the cave in the Wastelands)
  function findLockerForm(docs) {
    for (const d of docs) {
      for (const sel of d.querySelectorAll("select[name=ARMOR]")) {
        const form = sel.form;
        if (!form || !isVisible(sel)) continue;
        const extra = form.querySelector("input[name=EXTRA]");
        if (!extra || !/CONTRA/i.test(extra.value)) continue;
        const buy = [...form.querySelectorAll("input[type=submit], button")].find((el) => /buy/i.test(el.value || el.innerText || ""));
        if (buy) return { sel, buy, form };
      }
    }
    return null;
  }
  // A shop's buy form (Bob's Guns or the armor shop; not the Forbidden Armor Locker)
  function findShopForm(docs) {
    for (const d of docs) {
      for (const sel of d.querySelectorAll("select[name=WEAPON], select[name=ARMOR]")) {
        const form = sel.form;
        if (!form || !isVisible(sel)) continue;
        const extra = form.querySelector("input[name=EXTRA]");
        if (extra && /CONTRA/i.test(extra.value)) continue;
        const buy = [...form.querySelectorAll("input[type=submit], button")].find((el) => /buy/i.test(el.value || el.innerText || ""));
        if (buy) return { slot: sel.name.toUpperCase(), sel, buy };
      }
    }
    return null;
  }

  const DB_NAME = "tl-recorder";
  const STORE = "pages";
  const PENDING_KEY = "tl-rec-pending-action";
  const PAUSE_KEY = "tl-rec-paused";
  const BOT_KEY = "tl-bot";
  const BOT_CLICK_KEY = "tl-bot-click";
  const ACTION_MAX_AGE_MS = 60000;

  const isTop = window.top === window;
  // The highest window of the game we can reach. It runs the bot and draws the badge.
  const rootWin = (() => {
    let w = window;
    while (w !== w.top) { try { void w.parent.document; w = w.parent; } catch (e) { break; } }
    return w;
  })();
  // The bot runs in the game's main frame ("Feature"). That frame reloads after every click, so
  // a new copy of this script takes over each time: with the Tampermonkey loader, a code update
  // on disk is live on the very next page, without reloading the game.
  const isOwner = (() => {
    if (window.name === "Feature" && window !== rootWin) return true;
    try { return rootWin === window && !rootWin.document.querySelector("frame[name=Feature], iframe[name=Feature]"); } catch (e) { return false; }
  })();
  const isPaused = () => localStorage.getItem(PAUSE_KEY) === "1";
  const frameName = () => (isTop ? "top" : (window.name || "frame"));
  // A browser slows the timers of a page nobody can see (screen locked, window covered) to one tick a
  // second, and after a few minutes to one a minute. A worker's timers keep their pace, so the bot's
  // waits go through one. If the worker can't be made or doesn't answer, plain timers are used.
  const sleep = (() => {
    const plain = (ms) => new Promise((r) => setTimeout(r, ms));
    if (!isOwner) return plain;
    let worker = null, ok = false, seq = 0;
    const waiting = new Map();
    try {
      const src = "onmessage = function (e) { setTimeout(function () { postMessage(e.data.id); }, e.data.ms); };";
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
      worker.onmessage = (e) => {
        if (e.data === 0) { ok = true; return; }
        const f = waiting.get(e.data);
        if (f) { waiting.delete(e.data); f(); }
      };
      worker.onerror = () => { ok = false; worker = null; for (const f of waiting.values()) f(); waiting.clear(); };
      worker.postMessage({ id: 0, ms: 0 });
    } catch (e) { worker = null; }
    const viaWorker = (ms) => {
      if (!worker) return plain(ms);
      return new Promise((resolve) => {
        let done = false;
        const id = ++seq;
        const fin = () => { if (!done) { done = true; waiting.delete(id); resolve(); } };
        waiting.set(id, fin);
        try { worker.postMessage({ id, ms }); } catch (e) { /* the plain timer below still ends the wait */ }
        // Until the worker has answered once, a plain timer runs alongside (whichever is first ends the
        // wait), so a worker that never starts costs nothing. After that it is only a safety net.
        setTimeout(fin, ok ? ms + 3000 : ms);
      });
    };
    viaWorker.mode = () => (worker ? (ok ? "worker" : "worker starting") : "plain");
    return viaWorker;
  })();
  const rand = (a, b) => a + Math.random() * (b - a);

  // ---------- storage ----------
  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const s = req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        s.createIndex("t", "t");
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function withStore(mode, fn) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const out = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(out && "result" in out ? out.result : out);
      tx.onerror = () => reject(tx.error);
    });
  }
  const addRecord = (rec) => withStore("readwrite", (s) => s.add(rec));
  const countRecords = () => withStore("readonly", (s) => s.count());
  const allRecords = () => withStore("readonly", (s) => s.getAll());
  const recordsAfter = (id, count) => withStore("readonly", (s) => s.getAll(IDBKeyRange.lowerBound(id, true), count));
  const clearRecords = () => withStore("readwrite", (s) => s.clear());

  // ---------- what did the player (or bot) just do? ----------
  function isPanel(el) { return el && el.closest && el.closest("#tl-rec-host"); }
  function byBot() {
    const t = Number(sessionStorage.getItem(BOT_CLICK_KEY) || 0);
    return Date.now() - t < 1500;
  }
  function rememberAction(action) {
    action.at = Date.now();
    action.fromUrl = location.href;
    action.fromFrame = frameName();
    action.bot = byBot();
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(action)); } catch (e) {}
  }
  function takeAction() {
    try {
      const raw = sessionStorage.getItem(PENDING_KEY);
      if (!raw) return null;
      sessionStorage.removeItem(PENDING_KEY);
      const a = JSON.parse(raw);
      return Date.now() - a.at < ACTION_MAX_AGE_MS ? a : null;
    } catch (e) { return null; }
  }

  document.addEventListener("submit", (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement) || isPanel(form)) return;
    const fields = {};
    for (const el of form.elements) {
      const key = el.name || el.id;
      if (!key || el.disabled) continue;
      if (el.type === "password" || /pass|pwd/i.test(key)) { fields[key] = "[redacted]"; continue; }
      if ((el.type === "checkbox" || el.type === "radio") && !el.checked) continue;
      if (el.type === "submit" || el.type === "button" || el.type === "image") continue;
      fields[key] = el.value;
    }
    try { learnFromAnswer(form); } catch (err) {}
    const btn = e.submitter;
    rememberAction({
      kind: "form",
      formAction: form.action || location.href,
      method: (form.method || "get").toLowerCase(),
      button: btn ? (btn.name ? btn.name + "=" : "") + (btn.value || btn.textContent || btn.alt || "").trim() : null,
      fields,
    });
  }, true);

  document.addEventListener("click", (e) => {
    if (isPanel(e.target)) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (a) {
      rememberAction({ kind: "link", href: a.href, text: (a.textContent || a.querySelector("img")?.alt || "").trim() });
      return;
    }
    const b = e.target.closest && e.target.closest("button, input[type=button], input[type=submit], input[type=image], area");
    if (b && !b.form) {
      rememberAction({ kind: "click", text: (b.value || b.textContent || b.alt || "").trim(), name: b.name || null });
    }
  }, true);

  // ---------- captcha reader ----------
  // The bot-killer image uses one fixed pixel font in a single colour, so each
  // letter is recognised by its exact shape. Shapes are learned from your own
  // answers and kept in this browser (localStorage, shared by the game's frames).
  const GLYPH_KEY = "tl-captcha-glyphs";
  const SEED_GLYPHS = { // all 26 letters, rebuilt from the captchas in your logs (54 correct answers)
    "8x10:...##.../..####../.##..##./##....##/##....##/##....##/########/##....##/##....##/##....##": "A",
    "8x10:######../##...##./##....##/##...##./######../##...##./##....##/##....##/##...##./######..": "B",
    "8x10:..#####./.##...##/##.....#/##....../##....../##....../##....../##.....#/.##...##/..#####.": "C",
    "8x10:######../##...##./##....##/##....##/##....##/##....##/##....##/##....##/##...##./######..": "D",
    "7x10:#######/##...../##...../##...../######./##...../##...../##...../##...../#######": "E",
    "8x10:########/##....../##....../##....../######../##....../##....../##....../##....../##......": "F",
    "8x10:..#####./.##...##/##....../##....../##....../##...###/##....##/##....##/.##...##/..#####.": "G",
    "8x10:##....##/##....##/##....##/##....##/########/##....##/##....##/##....##/##....##/##....##": "H",
    "6x10:######/..##../..##../..##../..##../..##../..##../..##../..##../######": "I",
    "6x10:..####/....##/....##/....##/....##/....##/....##/#...##/##.##./.###..": "J",
    "8x10:##....##/##...##./##..##../##.##.../####..../####..../##.##.../##..##../##...##./##....##": "K",
    "7x10:##...../##...../##...../##...../##...../##...../##...../##...../##...../#######": "L",
    "8x10:##....##/###..###/########/##.##.##/##.##.##/##.##.##/##....##/##....##/##....##/##....##": "M",
    "8x10:##....##/###...##/####..##/####..##/##.##.##/##.##.##/##..####/##...###/##...###/##....##": "N",
    "8x10:..####../.##..##./##....##/##....##/##....##/##....##/##....##/##....##/.##..##./..####..": "O",
    "8x10:#######./##....##/##....##/##....##/#######./##....../##....../##....../##....../##......": "P",
    "8x10:..####../.##..##./##....##/##....##/##....##/##....##/##.##.##/##..####/.##..##./..####.#": "Q",
    "8x10:#######./##....##/##....##/##....##/#######./#####.../##..##../##...##./##....##/##....##": "R",
    "8x10:.######./##....##/##....../##....../.######./......##/......##/......##/##....##/.######.": "S",
    "8x10:########/...##.../...##.../...##.../...##.../...##.../...##.../...##.../...##.../...##...": "T",
    "8x10:##....##/##....##/##....##/##....##/##....##/##....##/##....##/##....##/.##..##./..####..": "U",
    "8x10:##....##/##....##/##....##/.##..##./.##..##./.##..##./..####../..####../...##.../...##...": "V",
    "8x10:##....##/##....##/##....##/##....##/##.##.##/##.##.##/##.##.##/########/###..###/##....##": "W",
    "8x10:##....##/##....##/.##..##./..####../...##.../...##.../..####../.##..##./##....##/##....##": "X",
    "8x10:##....##/##....##/.##..##./..####../...##.../...##.../...##.../...##.../...##.../...##...": "Y",
    "7x10:#######/.....##/.....##/....##./...##../..##.../.##..../##...../##...../#######": "Z"
  };

  function learnedGlyphs() { try { return JSON.parse(localStorage.getItem(GLYPH_KEY) || "{}"); } catch (e) { return {}; } }
  function allGlyphs() { return Object.assign({}, SEED_GLYPHS, learnedGlyphs()); }
  function saveGlyphs(pairs) {
    const g = learnedGlyphs();
    for (const [k, ch] of pairs) g[k] = ch;
    localStorage.setItem(GLYPH_KEY, JSON.stringify(g));
  }
  function captchaLength(text) {
    const m = text.match(/There (?:are|is) (\d+) characters? to enter/i);
    return m ? Number(m[1]) : null;
  }
  function pixelsOf(doc, el) {
    const w = el.naturalWidth || el.width, h = el.naturalHeight || el.height;
    if (!w || !h || w < 60 || h < 15 || w > 700 || h > 250) return null;
    try {
      if (el.tagName === "CANVAS") return { w, h, data: el.getContext("2d").getImageData(0, 0, w, h).data };
      if (!el.complete) return null;
      const c = doc.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      ctx.drawImage(el, 0, 0);
      return { w, h, data: ctx.getImageData(0, 0, w, h).data };
    } catch (e) { return null; }
  }
  function glyphsForColour(px, col) {
    const { w, h, data } = px;
    const r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255;
    const on = (x, y) => {
      const i = (y * w + x) * 4, dr = data[i] - r, dg = data[i + 1] - g, db = data[i + 2] - b;
      return dr * dr + dg * dg + db * db < 1600;
    };
    const colHas = [];
    for (let x = 0; x < w; x++) { let any = false; for (let y = 0; y < h && !any; y++) any = on(x, y); colHas.push(any); }
    const out = [];
    for (let x = 0; x < w;) {
      if (!colHas[x]) { x++; continue; }
      const a = x;
      while (x < w && colHas[x]) x++;
      const sw = x - a;
      if (sw < 2 || sw > 20) return null; // a background line, not a letter
      let top = h, bottom = -1;
      for (let y = 0; y < h; y++) for (let xx = a; xx < x; xx++) if (on(xx, y)) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
      const rows = [];
      for (let y = top; y <= bottom; y++) { let row = ""; for (let xx = a; xx < x; xx++) row += on(xx, y) ? "#" : "."; rows.push(row); }
      if (rows.length < 4 || rows.length > 30) return null;
      out.push({ key: `${sw}x${rows.length}:` + rows.join("/"), w: sw, h: rows.length });
    }
    return out;
  }
  // Find the captcha picture on the page and cut it into letters.
  function readCaptchaGlyphs(doc, n) {
    const els = [...doc.images, ...doc.querySelectorAll("canvas")];
    for (const el of els) {
      const px = pixelsOf(doc, el);
      if (!px) continue;
      const counts = new Map();
      for (let i = 0; i < px.data.length; i += 4) {
        const k = (px.data[i] << 16) | (px.data[i + 1] << 8) | px.data[i + 2];
        counts.set(k, (counts.get(k) || 0) + 1);
      }
      const cands = [...counts.entries()].filter(([, c]) => c >= 20 && c < (px.w * px.h) / 3)
        .sort((a, z) => z[1] - a[1]).slice(0, 40);
      for (const [col] of cands) {
        const glyphs = glyphsForColour(px, col);
        if (glyphs && (n ? glyphs.length === n : glyphs.length >= 4 && glyphs.length <= 12)) return glyphs;
      }
    }
    return null;
  }
  function matchGlyph(g, dict) {
    if (dict[g.key]) return dict[g.key];
    // tolerate a pixel or two of difference, but only if one letter clearly wins
    const bits = g.key.split(":")[1];
    let best = null, bestD = 99, second = 99;
    for (const [k, ch] of Object.entries(dict)) {
      const [dims, kb] = k.split(":");
      if (dims !== `${g.w}x${g.h}`) continue;
      let d = 0;
      for (let i = 0; i < kb.length && d < 6; i++) if (kb[i] !== bits[i]) d++;
      if (d < bestD) { second = bestD; bestD = d; best = ch; } else if (d < second) second = d;
    }
    return bestD <= 2 && second - bestD >= 2 ? best : null;
  }
  function captchaInput(doc) {
    const n = captchaLength(doc.body ? doc.body.innerText : "");
    const inputs = [...doc.querySelectorAll("input")].filter((el) =>
      (el.type === "text" || !el.getAttribute("type")) && isVisible(el) && !el.readOnly);
    return inputs.find((el) => n && Number(el.maxLength) === n) || inputs[0] || null;
  }
  function solveCaptcha(docs) {
    for (const d of docs) {
      const text = textOf(d);
      if (!BOT.captchaPattern.test(text)) continue;
      const n = captchaLength(text);
      const glyphs = readCaptchaGlyphs(d, n);
      if (!glyphs) return { why: "I couldn't find the letters in the picture" };
      const dict = allGlyphs();
      const chars = glyphs.map((g) => matchGlyph(g, dict));
      const unknown = chars.filter((c) => !c).length;
      if (unknown) return { why: `${unknown} letter${unknown > 1 ? "s" : ""} I haven't learned yet` };
      const input = captchaInput(d);
      if (!input) return { why: "I couldn't find the box to type in" };
      const button = (input.form && [...input.form.querySelectorAll("input[type=submit], button, input[type=image]")].find(isVisible))
        || findButton([d], "COMPARE");
      if (!button) return { why: "I couldn't find the Compare button" };
      return { answer: chars.join(""), input, button };
    }
    return { why: "no captcha found" };
  }
  // When you type the code yourself, learn the letters from your answer.
  function learnFromAnswer(form) {
    if (byBot() || !document.body) return;
    const text = document.body.innerText || "";
    if (!BOT.captchaPattern.test(text)) return;
    const glyphs = readCaptchaGlyphs(document, captchaLength(text));
    const input = captchaInput(document);
    if (!glyphs || !input || (input.form && input.form !== form)) return;
    const answer = (input.value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (answer.length !== glyphs.length) return;
    saveGlyphs(glyphs.map((g, i) => [g.key, answer[i]]));
  }

  // ---------- privacy ----------
  // The game carries your password in a hidden form field on most pages, and in
  // the page address after a captcha. Nothing saved by the recorder keeps it.
  const PASS_IN_URL = /((?:[?&;]|%26|%3F)(?:pass|password|pwd)(?:=|%3D))[^&#"'\s%<>]*/gi;
  function scrubUrl(u) {
    return typeof u === "string" ? u.replace(PASS_IN_URL, "$1[redacted]") : u;
  }
  function scrubHtml(h) {
    return h
      .replace(/(<input\b[^>]*\bname=["']?(?:pass|password|pwd)["']?[^>]*\bvalue=)("[^"]*"|'[^']*'|[^\s>]*)/gi, '$1"[redacted]"')
      .replace(/(<input\b[^>]*\bvalue=)("[^"]*"|'[^']*'|[^\s>]*)([^>]*\bname=["']?(?:pass|password|pwd)["']?)/gi, '$1"[redacted]"$3')
      .replace(/(<input\b[^>]*\btype=["']?password["']?[^>]*\bvalue=)("[^"]*"|'[^']*'|[^\s>]*)/gi, '$1"[redacted]"')
      .replace(PASS_IN_URL, "$1[redacted]");
  }

  // ---------- recording ----------
  let lastSavedText = null;
  const normalise = (t) => t.replace(/\d+/g, "#").replace(/\s+/g, " ").trim();

  async function snapshot(reason) {
    if (isPaused() || !document.body) return;
    const text = document.body.innerText || "";
    if (lastSavedText !== null && normalise(text) === normalise(lastSavedText)) return; // only timers changed
    lastSavedText = text;
    const pending = takeAction();
    const rec = {
      t: new Date().toISOString(),
      reason,
      url: scrubUrl(location.href),
      frame: frameName(),
      title: document.title,
      action: pending,
      text,
    };
    if (pending) {
      for (const k of ["fromUrl", "href", "formAction"]) if (pending[k]) pending[k] = scrubUrl(pending[k]);
      if (pending.fields) for (const k of Object.keys(pending.fields)) pending.fields[k] = scrubUrl(pending.fields[k]);
    }
    if (KEEP_HTML) rec.html = scrubHtml(document.documentElement.outerHTML);
    if (BOT.captchaPattern.test(text)) rec.captchaImages = await grabImages(); // samples for a future captcha reader
    try { await addRecord(rec); refreshBadge(); } catch (e) { console.warn("TL recorder: save failed", e); }
  }

  // Save every picture on a captcha page (as image data), so the typed answer
  // (recorded with the form) can be matched to the image later.
  async function grabImages() {
    const out = [];
    for (const img of document.images) {
      try {
        if (!img.complete) await new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 3000); });
        if (!img.naturalWidth) continue;
        const c = document.createElement("canvas");
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        c.getContext("2d").drawImage(img, 0, 0);
        out.push({ src: img.getAttribute("src"), w: c.width, h: c.height, data: c.toDataURL("image/png") });
      } catch (e) { out.push({ src: img.getAttribute("src"), error: String(e) }); }
    }
    for (const cv of document.querySelectorAll("canvas")) {
      try { out.push({ canvas: cv.id || true, w: cv.width, h: cv.height, data: cv.toDataURL("image/png") }); } catch (e) {}
    }
    return out;
  }

  // Pages that change without reloading
  let debounce = null;
  function watchForUpdates() {
    if (!document.body) return;
    new MutationObserver((muts) => {
      if (muts.every((m) => isPanel(m.target))) return;
      clearTimeout(debounce);
      debounce = setTimeout(() => snapshot("update"), 600);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  // ---------- bot state (per browser tab, shared by the game's frames) ----------
  function botState() { try { return JSON.parse(sessionStorage.getItem(BOT_KEY)) || {}; } catch (e) { return {}; } }
  function patchBot(p) {
    const s = Object.assign(botState(), p);
    sessionStorage.setItem(BOT_KEY, JSON.stringify(s));
    return s;
  }

  function alertUser(msg) {
    try {
      if (typeof GM_notification === "function") GM_notification({ title: "Terran Legacy bot", text: msg, timeout: 0 });
      else if (window.Notification && Notification.permission === "granted") new Notification("Terran Legacy bot", { body: msg });
    } catch (e) {}
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25, 0.5].forEach((t) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = 880; g.gain.value = 0.15;
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15);
      });
    } catch (e) {}
    try { if (!rootWin.document.title.startsWith("⚠")) rootWin.document.title = "⚠ " + rootWin.document.title; } catch (e) {}
  }
  function clearTitleAlert() {
    try { rootWin.document.title = rootWin.document.title.replace(/^⚠ /, ""); } catch (e) {}
  }
  function stopBot(reason) {
    patchBot({ running: false, stepOnce: false, status: "Stopped: " + reason });
    alertUser("Bot stopped: " + reason);
  }

  // ---------- reading the screen ----------
  function gameDocs(root = rootWin.document, out = []) {
    out.push(root);
    for (const f of root.querySelectorAll("frame, iframe")) {
      try { if (f.contentDocument) gameDocs(f.contentDocument, out); } catch (e) { /* other site */ }
    }
    return out;
  }
  const textOf = (d) => (d.body && d.body.tagName !== "FRAMESET" ? d.body.innerText || "" : "");
  const normLabel = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim();
  const CLICKABLE = "a[href], button, input[type=submit], input[type=button], input[type=image], area[href], [onclick], [role=button]";

  function labelsOf(el) {
    const img = el.tagName === "IMG" ? el : el.querySelector && el.querySelector("img");
    const src = el.getAttribute("src") || (img && img.getAttribute("src")) || "";
    const text = el.tagName === "AREA" ? "" : (el.innerText || "");
    const code = (el.getAttribute("onclick") || "") + " " + (el.getAttribute("href") || "");
    const cmds = [];
    for (const m of code.matchAll(/DO\.value\s*=\s*'([^']+)'|setDo\('([^']+)'\)/g)) cmds.push("DO " + (m[1] || m[2]));
    for (const m of code.matchAll(/ACT\.value\s*=\s*'([^']+)'|setAct\('([^']+)'\)/g)) cmds.push("ACT " + (m[1] || m[2]));
    return [text, el.value, el.alt, el.title, img && img.alt, img && img.title,
      src.split("/").pop().replace(/\.\w+$/, "").replace(/[_-]+/g, " "), ...cmds]
      .filter((x) => x && String(x).trim());
  }
  function isVisible(el) {
    if (el.tagName === "AREA") return true;
    if (el.disabled) return false;
    return el.getClientRects().length > 0;
  }
  function findButton(docs, label) {
    if (Array.isArray(label)) {
      for (const l of label) { const el = findButton(docs, l); if (el) return el; }
      return null;
    }
    const want = normLabel(label), squashed = want.replace(/ /g, "");
    let prefixHit = null;
    for (const d of docs) {
      for (const el of d.querySelectorAll(CLICKABLE)) {
        if (isPanel(el) || !isVisible(el)) continue;
        for (const l of labelsOf(el)) {
          const n = normLabel(l);
          if (n === want || n.replace(/ /g, "") === squashed) return el;
          if (!prefixHit && want.length >= 5 && n.startsWith(want)) prefixHit = el;
        }
      }
    }
    return prefixHit;
  }
  function readHp(text) {
    const m = text.match(BOT.hpPattern);
    if (!m) return null;
    const hp = Number(m[1].replace(/,/g, "")), max = Number(m[2].replace(/,/g, ""));
    return max > 0 ? { hp, max, pct: (100 * hp) / max } : null;
  }

  function readEnemyHp(text) {
    // the enemy's card comes after yours, so its Health is the second one on the page
    const all = [...text.matchAll(new RegExp(BOT.hpPattern.source, "gi"))];
    if (all.length < 2) return null;
    return Number(all[1][1].replace(/,/g, ""));
  }
  // The line above "Credits" is "<rank> <name>" (e.g. "Private First Class marine"):
  // everything but the last word is the rank.
  function readRank(text) {
    const m = text.match(/^[ \t\u00a0]*(.+?)[ \t\u00a0]+\S+[ \t\u00a0]*\n[ \t\u00a0]*Credits/m);
    return m ? m[1] : null;
  }
  // Weapon and armor worn: enemies hit you differently in other armor, and you hit them
  // differently with another weapon, so the bot starts learning again when either changes.
  function readGear(text) {
    const w = text.match(/^\s*Weapon\t(.+)$/m), a = text.match(/^\s*Armor\t(.+)$/m);
    return w && a ? `${w[1].trim()} | ${a[1].trim()}` : null;
  }
  // ---------- learning from the message box ----------
  // The box keeps the last few old lines plus the new ones, so only lines after the overlap
  // with the previous page are new. Per enemy the bot keeps: its normal hits in a fight round
  // (count, total, biggest), its biggest hit while you run away, and your damage against it.
  // Power hits are left out (by their **POWER HIT** label, or when the label scrolled away, by
  // being more than twice the enemy's usual biggest hit), and so are hits taken while running:
  // an Energy Shield only halves damage in a fight round, so those are much bigger.
  const COMBAT_LINE = /^(\*\*POWER HIT\*\*|You encounter .+|You turn around to run away.+|You successfully escape!|The Level \d+ .+? (hits you with .+ for \d+\.?|misses you!|attacks, but does not hit you!|has killed you\.?)|You hit the Level \d+ .+ for \d+\.?|You miss the Level \d+ .+|You have killed the .+)$/;
  function boxLines(text) {
    return text.split("\n").map((l) => l.replace(/ /g, " ").trim()).filter((l) => COMBAT_LINE.test(l));
  }
  function freshStart(prev, cur) {
    if (!prev || !prev.length) return 0;
    for (let k = Math.min(prev.length, cur.length); k > 0; k--) {
      if ((k >= 2 || k === prev.length) && prev.slice(-k).join("\n") === cur.slice(0, k).join("\n")) return k;
    }
    return 0;
  }
  function learnFromFight(text, s) {
    const cur = boxLines(text);
    const start = freshStart(s.box, cur);
    const foe = Object.assign({}, s.foe || {});
    let rankMaxHit = s.rankMaxHit || 0;
    let hits = s.hits || [];
    const get = (name) => (foe[name] = Object.assign({ n: 0, sum: 0, max: 0, flee: 0, myN: 0, mySum: 0, kills: 0, rounds: 0 }, foe[name]));
    // 3.23: a stored "biggest hit" that is more than six times the average of the other hits was a power hit (with
    // fewer than three hits on record: one that is at least half of the maximum health)
    const hpSeen = readHp(text), hpMax = hpSeen && hpSeen.max ? hpSeen.max : 0;
    let repaired = false;
    for (const k of Object.keys(foe)) {
      const f = foe[k];
      if (!f || !(f.max >= 300) || !(f.n >= 1)) continue;
      const others = f.n > 1 ? (f.sum - f.max) / (f.n - 1) : 0;
      if (f.n >= 3 ? f.max > 6 * others + 20 : (hpMax > 0 && f.max >= 0.5 * hpMax)) {
        foe[k] = Object.assign({}, f, { n: f.n - 1, sum: f.sum - f.max, max: f.n > 1 ? Math.ceil(others * 1.5) : 0 });
        repaired = true;
      }
    }
    if (repaired) rankMaxHit = Object.values(foe).reduce((m, f) => Math.max(m, (f && f.max) || 0), 0);
    for (let i = start; i < cur.length; i++) {
      const line = cur[i], prev = i > 0 ? cur[i - 1] : "";
      const power = prev === "**POWER HIT**", running = /too fast for you/.test(prev);
      let m;
      if ((m = line.match(/^The (Level \d+ .+?) hits you with .+ for (\d+)/))) {
        const f = get(m[1]), v = Number(m[2]);
        if (running) { f.flee = Math.max(f.flee, v); continue; }
        f.rounds++; // every fight round starts with the enemy's attack
        if (power) continue;
        if (f.n >= 8 && v >= 2 * f.max && v > f.max + 2) continue; // a power hit whose label scrolled out of the box
        // 3.23: the same before eight hits are known (after a restart the first hit seen from a kind was a 4,794
        // power hit without its label, and the bot ran from that kind from then on): a hit far above everything
        // seen at this rank is a power hit; when nothing is known yet, one of 300 and more that is also a fifth of
        // the maximum health.
        const known = Math.max(f.max, rankMaxHit);
        if (f.n < 8 && (known > 0 ? v > 6 * known + 20 : (v >= 300 && hpMax > 0 && v >= 0.2 * hpMax))) continue;
        f.n++; f.sum += v; f.max = Math.max(f.max, v);
        rankMaxHit = Math.max(rankMaxHit, v);
      } else if ((m = line.match(/^The (Level \d+ .+?) misses you!/))) {
        const f = get(m[1]); f.n++; f.rounds++;
      } else if ((m = line.match(/^You hit the (Level \d+ .+?) with your .+ for (\d+)/))) {
        if (power) continue;
        const f = get(m[1]), v = Number(m[2]);
        f.myN++; f.mySum += v;
        hits = [...hits, v].slice(-40);
      } else if ((m = line.match(/^You miss the (Level \d+ .+)$/))) {
        const f = get(m[1]); f.myN++;
      } else if ((m = line.match(/^You have killed the (Level \d+ .+?)!?$/))) {
        get(m[1]).kills++;
      }
    }
    for (const f of Object.values(foe)) { // let old numbers fade so the averages follow the game
      if (f.n > 200) { f.sum *= 0.5; f.n = Math.round(f.n * 0.5); }
      if (f.myN > 200) { f.mySum *= 0.5; f.myN = Math.round(f.myN * 0.5); f.rounds = Math.round(f.rounds * 0.5); }
    }
    return { foe, hits, rankMaxHit, box: cur };
  }
  function healLine(s, hp) {
    let fightMax = 0, runMax = 0;
    for (const f of Object.values(s.foe || {})) {
      if (f.kills > 0) fightMax = Math.max(fightMax, f.max);
      else runMax = Math.max(runMax, f.flee || 0, f.max);
    }
    return Math.min(hp.max - 1, Math.max(BOT.healWhenHitsLeft * fightMax, 2 * runMax));
  }
  function typicalHit(hits) {
    if (!hits || hits.length < 5) return null;
    const v = [...hits].sort((a, z) => a - z);
    const med = v[Math.floor(v.length / 2)];
    const normal = v.filter((x) => x <= med * 3); // leave out power hits
    return normal.reduce((a, b) => a + b, 0) / normal.length;
  }
  function currentEnemy(text) {
    const m = text.match(/^\s*(Level \d+ .+?) - \w+\s*$/m);
    return m ? m[1] : null;
  }

  function readBank(text) {
    const m = text.match(BOT.bankPattern);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  }

  function readCredits(text) {
    const m = text.match(BOT.creditsPattern);
    return m ? Number(m[1].replace(/,/g, "")) : null;
  }

  // Hospital form: a dropdown of amounts ("All HP", "1 HP", "5 HP"...) and a Heal button.
  function findHealForm(docs) {
    for (const d of docs) {
      for (const sel of d.querySelectorAll("select")) {
        if (!isVisible(sel)) continue;
        const opts = [...sel.options].map((o) => {
          const t = o.text.trim();
          const n = /\ball\b/i.test(t) ? Infinity : (t.match(/^(\d[\d,]*)\s*HP\b/i) || [])[1];
          return { value: o.value, text: t, n: n === Infinity ? Infinity : n ? Number(n.replace(/,/g, "")) : null };
        }).filter((o) => o.n !== null);
        if (opts.length < 2) continue;
        // the Heal button next to it: same form, or a few levels up the page
        let scope = sel.form || sel.parentElement;
        for (let i = 0; i < 4 && scope; i++, scope = scope.parentElement) {
          const btn = findButton([{ querySelectorAll: (q) => scope.querySelectorAll(q) }], BOT.labels.heal);
          if (btn) return { sel, btn, opts };
        }
      }
    }
    return null;
  }

  // ---------- items (3.15) ----------
  // The card's Item row reads "<name> [?] [use] [drop]" outside a fight ("[?]" alone in one). Per rank and item kind
  // the bot presses [?] once, and [use]: at once for a Lottery Ticket or a kind it does not know, and for a healing
  // kind when it would otherwise walk to the hospital (so the amount healed shows in full). It never presses [drop].
  // Counts are kept in localStorage "tl-item-tests": { rank: { item: { look, use } } }.
  const ITEM_TESTS_KEY = "tl-item-tests";
  const HEAL_ITEM = /stimpak|dinner|cola/i;
  function itemClick(docs, text, s, needsHeal, rank) {
    if (BOT.useItems === false || !rank) return null;
    const m = text.match(/^\s*Item\t(.+?)\s*\[\?\]/m);
    if (!m) return null;
    const name = m[1].trim();
    const links = {};
    for (const d of docs) for (const a of d.querySelectorAll("a")) {
      const t = (a.textContent || "").trim().toLowerCase();
      if ((t === "[?]" || t === "[use]" || t === "[drop]") && !links[t] && isVisible(a)) links[t] = a;
    }
    const all = readJson(ITEM_TESTS_KEY, {});
    const R = all[rank] || (all[rank] = {});
    const T = R[name] || (R[name] = { look: 0, use: 0 });
    if (links["[?]"] && T.look < 1) {
      T.look++; writeJson(ITEM_TESTS_KEY, all);
      patchBot({ itemClickAt: Date.now(), itemBare: 0, itemBackTries: 0 });
      return { el: links["[?]"], label: "Item: look at " + name };
    }
    const tried = s.itemTry && s.itemTry.name === name ? s.itemTry.n : 0;
    const maxTry = (all._dead || 0) >= 4 ? 1 : 2;
    // 3.16: [drop] once per item kind per rank, to record what the page says. Only an item that is of no more use
    // for the tests: its kind has already been used with a result at this rank, or [use] was pressed on this very
    // item and it is still on the card (or it has no [use] at all).
    if (BOT.dropTest !== false && links["[drop]"] && (T.drop || 0) < 1 &&
        links["[use]"] && ((T.ok || 0) >= 1 || tried >= maxTry)) {   // 3.17: never an item without a [use] link
      T.drop = (T.drop || 0) + 1; writeJson(ITEM_TESTS_KEY, all);
      patchBot({ itemTry: null, itemClickAt: Date.now(), itemBare: 0, itemBackTries: 0 });
      return { el: links["[drop]"], label: "Item: drop " + name };
    }
    if (!links["[use]"]) return null;
    if (BOT.cardUse !== true) return null;   // 3.23: the card's [use] is left alone (see cardUse)
    if ((BOT.itemNoCardUse || []).some((n) => n.toLowerCase() === name.toLowerCase())) {   // 3.17
      // 3.21: one test, once per browser profile: press [use] on a single Lottery Ticket from the card, to see whether
      // that click is what makes the [use] link stop answering (the owner said yes to this on 2026-12-15).
      if (!(BOT.lotteryCardTest && /^lottery ticket$/i.test(name) && !all._lottoTest)) return null;
      all._lottoTest = { at: new Date().toISOString(), rank };
    }
    if (HEAL_ITEM.test(name) && !needsHeal) return null;
    // pressed twice and it is still on the card: leave this one alone. 3.16: once four clicks in a row brought no
    // "You use the ..." line, one click per carried item is enough to see whether [use] answers again.
    if (tried >= maxTry) return null;
    patchBot({ itemTry: { name, n: tried + 1 }, itemClickAt: Date.now(), itemBare: 0, itemBackTries: 0 });
    T.use++; all._dead = (all._dead || 0) + 1; writeJson(ITEM_TESTS_KEY, all);
    return { el: links["[use]"], label: "Item: use " + name };
  }

  // 3.16: the page after a use that worked says "You use the <item>...": count it (tl-item-tests "ok") once
  function itemUseWorked(text, s, rank) {
    const t = s.itemTry;
    if (!t || t.ok || !rank || text.indexOf("You use the " + t.name) < 0) return;
    const all = readJson(ITEM_TESTS_KEY, {});
    const R = all[rank] || (all[rank] = {});
    const T = R[t.name] || (R[t.name] = { look: 0, use: 0 });
    T.ok = (T.ok || 0) + 1; all._dead = 0; writeJson(ITEM_TESTS_KEY, all);
    s.itemTry = Object.assign({}, t, { ok: true }); patchBot({ itemTry: s.itemTry });
  }

  // ---------- deciding what to click ----------
  // ---------- 3.24: PvP probe ----------
  // localStorage "tl-pvp" = { on: true, role: "defend" | "attack", id, minutes } takes the bot out of the wastelands
  // and into the MP Arena for ONE recorded fight between the owner's own two accounts, then stops it:
  //   defend: opens the arena, presses "Wait for a challenge" and presses it again every waitMs (20 s) until the
  //           page shows a fight, the card changes (health, credits, kill count) or the marine is dead;
  //   attack: opens the arena and looks again every lookMs (10 s) until the target list holds the partner, whose
  //           user ID is in this profile's localStorage "tl-pvp-partner" (typed by the owner, Tampermonkey menu);
  //           then selects exactly that entry, presses "Attack!" once and stops on the answer page.
  // The attacker never presses "Wait for a challenge" and never selects any entry but the partner's: other
  // players are left alone. Everything is recorded by the recorder as usual. Without "tl-pvp" nothing changes.
  const PVP_KEY = "tl-pvp", PVP_PARTNER_KEY = "tl-pvp-partner";
  function arenaForm(docs) {
    for (const d of docs) {
      const sel = d.querySelector && d.querySelector("form[name=Form] select[name=TARGET]");
      if (!sel || !sel.form) continue;
      const subs = [...sel.form.querySelectorAll("input[type=submit]")];
      const attack = subs.find((el) => /^attack/i.test(el.value || ""));
      const wait = subs.find((el) => /wait for a challenge/i.test(el.value || ""));
      if (attack && wait) return { form: sel.form, sel, attack, wait };
    }
    return null;
  }
  // 3.25: a fight page whose second card is a marine's ("<name>" / Health / Weapon / Armor) and not a monster's
  // ("Level 4 Overlord - Air" / Health / ...). Recorded 2026-12-16: both the attacker and the attacked marine get
  // the ordinary COMBAT menu (Attack / Until Death / Run) on such a page.
  function marineFight(text) {
    return readEnemyHp(text) !== null && !currentEnemy(text);
  }
  function pvpDone(pv, why) {
    writeJson(PVP_KEY, Object.assign({}, pv, { on: false, doneAt: new Date().toISOString(), result: why }));
    patchBot({ pvp: null });
    return { stop: "PvP probe: " + why, now: true };
  }
  function pvpProbe(docs, text, s, pv, btn, go, hp) {
    const role = pv.role === "attack" ? "attack" : "defend";
    const arena = arenaForm(docs);
    // a wasteland fight or an item find that is under way is finished the usual way first
    const marineNow = !arena && !!btn("attack") && marineFight(text);   // 3.25
    if (!arena && !marineNow && (btn("attack") || btn("pickUp") || btn("leave"))) return null;
    const id = pv.id || 0;
    let st = s.pvp && s.pvp.id === id ? s.pvp : null;
    const save = (p) => { st = Object.assign({}, st, p); patchBot({ pvp: st }); return st; };
    if (!st) { st = { id, startedAt: Date.now(), waits: 0, looks: 0 }; save({}); }
    // 3.26: scripted fight. tl-pvp.rounds = how many times Attack is pressed on the marine fight page (one per page);
    // tl-pvp.end = "run" | "untilDeath" | "stay" (default: nothing more). Without the two fields this is 3.25: stop
    // as soon as the fight page shows. The page after the fight is recorded, then the bot stops.
    const rounds = Math.max(0, Math.min(500, Number(pv.rounds) || 0));
    const end = pv.end === "run" || pv.end === "untilDeath" ? pv.end : "stay";
    if (marineNow) {
      const fr = st.fr || 0;
      if (fr < rounds) return go(btn("attack"), "PvP: round " + (fr + 1) + " of " + rounds, { prep: () => save({ fr: fr + 1, fought: true }) });
      if (end !== "stay" && !st.endAt) {
        const e = end === "run" ? btn("run") : btn("untilDeath");
        if (e) return go(e, end === "run" ? "PvP: run" : "PvP: until death", { prep: () => save({ endAt: Date.now(), fought: true }) });
      }
      if (!rounds && end === "stay") return pvpDone(pv, st.attackedAt ? "attack sent; the answer page is recorded" : "a fight with a marine shows on the page");
      return pvpDone(pv, `scripted fight: ${fr} rounds, end "${end}"${st.endAt ? " pressed and the fight page is still there" : ""}`);
    }
    if (st.fought) return pvpDone(pv, `scripted fight over after ${st.fr || 0} rounds (${st.endAt ? end : "it ended before the script did"}); the page after it is recorded`);
    const mins = Number(pv.minutes) || 15;
    if (btn("stasis")) return pvpDone(pv, "this marine is dead (stasis page)");
    if (Date.now() - st.startedAt > mins * 60000) {
      return pvpDone(pv, role === "defend" ? `nobody attacked in ${mins} minutes` : `the partner was not in the arena in ${mins} minutes`);
    }
    if (!arena) {
      // the attacker looks into the arena, walks out again and comes back every lookMs
      if (role === "attack" && st.lastLookAt && Date.now() - st.lastLookAt < (Number(pv.lookMs) || 10000)) {
        return { wait: 2000, note: `PvP: the partner is not in the arena yet (looked ${st.looks || 0} times)` };
      }
      const a = btn("mpArena");
      if (a) return go(a, "PvP: to the MP Arena (#" + ((st.looks || 0) + 1) + ")", { prep: () => save({ looks: (st.looks || 0) + 1, lastLookAt: Date.now() }) });
      const b = btn("base");
      if (b) return go(b, "PvP: back to base (#" + ((st.looks || 0) + 1) + ")");
      return { wait: 3000, note: "PvP: looking for the way to the MP Arena" };
    }
    const kills = (text.match(/Kills\s+([\d,]+\s*-\s*[\d,]+)/) || [])[1] || "?";
    const cardNow = `${hp ? hp.hp : "?"}|${readCredits(text)}|${kills}`;
    if (role === "defend") {
      const fight = /(is attacking you|has attacked you|you have killed|has killed you|pasted the floor|walks? up to|lets fight|fightin' words)/i.test(text);
      if (st.waits > 0 && fight) return pvpDone(pv, "a fight shows on the page");
      if (st.waits > 0 && st.card && st.card !== cardNow) return pvpDone(pv, "health, credits or the kill count changed while waiting");
      if (!st.waits || Date.now() - (st.lastWaitAt || 0) >= (Number(pv.waitMs) || 20000)) {
        const n = st.waits + 1;
        return go(arena.wait, "PvP: wait for a challenge (#" + n + ")", { prep: () => save({ waits: n, lastWaitAt: Date.now(), card: st.card || cardNow }) });
      }
      return { wait: 2000, note: `PvP: waiting for a challenge (pressed ${st.waits} times)` };
    }
    // attack
    if (st.attackedAt) return pvpDone(pv, "attack sent; the answer page is recorded");
    const partner = String(localStorage.getItem(PVP_PARTNER_KEY) || "").trim();
    if (!partner) return pvpDone(pv, "no partner ID is set in this browser profile (Tampermonkey menu: PvP: set partner ID)");
    const opt = [...arena.sel.options].find((o) => o.value && o.value.toUpperCase() === partner.toUpperCase());
    if (opt) {
      return go(arena.attack, "PvP: attack the partner", { prep: () => { save({ attackedAt: Date.now() }); arena.sel.value = opt.value; opt.selected = true; } });
    }
    // Not there: leave the arena page at once. Its form carries the "wait" request, so pressing the menu's MP Arena
    // link from here would put this marine on the waiting list, open to anyone; walking out to the base does not.
    const out = btn("base") || btn("bank") || btn("hospital");   // any way out that is not the arena's own link
    if (out) return go(out, "PvP: partner not there, leaving the arena (#" + (st.looks || 0) + ")");
    return { wait: 2000, note: `PvP: the partner is not in the arena yet (looked ${st.looks || 0} times)` };
  }

  function decide(docs, text, s) {
    const L = BOT.labels;
    const hp = readHp(text);
    const low = (pct) => !!hp && hp.pct < pct;
    // "needs healing": under the % line, or not enough HP for a few of the hardest hits from the
    // enemies you fight, or for two failed escapes from the ones the bot runs from. (v3.5 used the
    // biggest hit from any enemy, Mutalisks included, and healed after nearly every fight.)
    const safeHp = hp ? healLine(s, hp) : 0;
    const needsHeal = !!hp && (hp.pct < BOT.healBelowPct || hp.hp < safeHp);
    const btn = (k) => findButton(docs, L[k]);
    const credits = readCredits(text);
    const earnedSince = credits !== null && s.healBlockedCredits != null && credits > s.healBlockedCredits;
    const healBlocked = !!s.healBlockedUntil && Date.now() < s.healBlockedUntil && !earnedSince;
    const bankFailed = !!s.bankFailAt && Date.now() - s.bankFailAt < 5 * 60000;
    const go = (el, label, extra) => Object.assign({ el, label: Array.isArray(label) ? label[0] : label }, extra || {});
    let b;
    let P = planNow(s, text);
    let need = P && P.step ? P.need : null;
    // 3.29: "waitForMoney" (on the step or on the plan): gear that cannot be paid yet is not asked for; the bot keeps
    // playing in what it wears until credits + bank reach the price (the step's clock only starts once the gear is on)
    if (need && (P.step.waitForMoney || P.plan.waitForMoney)) {
      const c0 = readCredits(text), b0 = readBank(text);
      if (c0 !== null && c0 + (b0 || 0) < need.price) need = null;
    }
    // Locker mode sold your armor but the purchase didn't go through: buy armor back at the armor shop
    const armorNow = gearParts(text).ARMOR;
    const lockerHere = findLockerForm(docs);
    if (s.lockerSold && armorNow && armorNow !== EMPTY_SLOT.ARMOR) patchBot({ lockerSold: false });
    else if (s.lockerSold && armorNow === EMPTY_SLOT.ARMOR && !lockerHere && BOT.lockerFallback) {
      if (localStorage.getItem(LOCKER_FAILED_KEY) !== BOT.lockerArmor) {
        localStorage.setItem(LOCKER_FAILED_KEY, BOT.lockerArmor);
        alertUser("Locker purchase didn't go through; buying " + BOT.lockerFallback + " back");
      }
      let st = readJson(PLAN_STATE_KEY, {});
      if (st.id !== "locker-fallback") st = { id: "locker-fallback", index: 0, tries: 0 };
      P = { st, step: {} };
      need = { slot: "ARMOR", value: BOT.lockerFallback, have: armorNow, empty: true, price: SHOP_PRICES.ARMOR[BOT.lockerFallback] || 0 };
    }

    if (BOT.captchaPattern.test(text)) {
      if (!BOT.solveCaptcha) return { captcha: true };
      if ((s.captchaFails || 0) >= 2) return { captcha: true, why: "my last two answers were wrong" };
      const r = solveCaptcha(docs);
      if (!r.answer) return { captcha: true, why: r.why };
      return go(r.button, `Captcha: typed ${r.answer}`, {
        captchaTry: true,
        prep: () => {
          r.input.focus();
          r.input.value = r.answer;
          r.input.dispatchEvent(new Event("input", { bubbles: true }));
          r.input.dispatchEvent(new Event("change", { bubbles: true }));
        },
      });
    }

    // 3.24: PvP probe (only with localStorage "tl-pvp".on)
    const pv = readJson(PVP_KEY, null);
    if (pv && pv.on) {
      const r = pvpProbe(docs, text, s, pv, btn, go, hp);
      if (r) return r;
    }
    // 3.25: with no probe on, the MP Arena page is left at once. Its form has an "Attack!" button that the rules
    // below would take for the fight's Attack (2026-12-16: 23 presses in 68 seconds after a start on that page;
    // with nobody selected each one only meant "wait for a challenge"). No button of that form is ever pressed here.
    if (arenaForm(docs)) {
      const out = btn("base") || btn("bank") || btn("hospital");
      if (out) return go(out, "Leaving the MP Arena");
      return { stop: "on the MP Arena page and no way out was found", now: true };
    }
    // 3.25: a fight against a marine with no probe on (somebody attacked this marine): never fought. Run once; if the
    // fight page is still there, stop.
    if (btn("attack") && marineFight(text)) {
      const ranAt = Number(s.marineRunAt) || 0;
      if (Date.now() - ranAt > 60000 && btn("run")) { patchBot({ marineRunAt: Date.now() }); return go(btn("run"), "Attacked by a marine: running"); }
      return { stop: "attacked by a marine (no PvP probe on)", now: true };
    }

    const savings = (readCredits(text) || 0) + (readBank(text) || 0);
    const rankHere = readRank(text);
    const expShown = text.match(/Exp\.\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const expReady = !!expShown && Number(expShown[1].replace(/,/g, "")) >= Number(expShown[2].replace(/,/g, ""));
    if (BOT.autoPromote && !s.promotePending && (BOT.promotionReadyPattern.test(text) || expReady) &&
        (!BOT.promoteFromRank || (!!rankHere && rankHere === BOT.promoteFromRank)) &&
        (s.searchesAtRank || 0) >= BOT.searchesPerRank &&
        (s.deathsAtRank || 0) <= BOT.promoteMaxDeaths && savings >= BOT.promoteMinSavings &&
        (!s.promoteTriedAt || Date.now() - s.promoteTriedAt > (BOT.promoteRetryMs || 10 * 60000))) {
      patchBot({ promotePending: true });
      s.promotePending = true;
    }

    // Item found while searching
    const pick = btn("pickUp"), leave = btn("leave");
    itemUseWorked(text, s, rankHere);
    if (s.itemTry && (pick || /^\s*Item\tNo item\s*$/m.test(text))) { patchBot({ itemTry: null }); s.itemTry = null; }
    if (!pick && !leave && s.findUseTried) { patchBot({ findUseTried: false }); s.findUseTried = false; }
    // 3.16: the find page's menu has "Use Current Item". While the card's [use] answers nothing, press it once on a
    // find page (at most findUseMax times per rank) to see whether that way of using an item works.
    if (pick && BOT.useItems !== false && rankHere && !s.findUseTried) {
      const useCur = findButton(docs, L.useCurrent);
      const all = readJson(ITEM_TESTS_KEY, {});
      const F = all._findUse || (all._findUse = {});
      const held = (text.match(/\(You already have an? (.+?)\. You can only carry one item\.\)/) || [])[1];
      const heldUsable = docs.some((d) => [...d.querySelectorAll("a")].some((a) => (a.textContent || "").trim().toLowerCase() === "[use]"));
      // 3.18: kinds listed in findUseKinds are used this way at every find, without waiting for dead [use] clicks
      const always = (BOT.findUseKinds || []).some((n) => n.toLowerCase() === String(held || "").toLowerCase());
      if (useCur && held && (heldUsable || BOT.keepPermanentItems === false) &&
          (always || ((BOT.cardUse !== true || (all._dead || 0) >= 4) && (F[rankHere] || 0) < (BOT.findUseMax == null ? 4 : BOT.findUseMax)))) {   // 3.23: with the card link off there are no dead clicks to wait for
        F[rankHere] = (F[rankHere] || 0) + 1; writeJson(ITEM_TESTS_KEY, all);
        patchBot({ findUseTried: true, itemTry: { name: held, n: 9 }, itemClickAt: Date.now(), itemBare: 0, itemBackTries: 0 });
        return go(useCur, "Item: Use Current Item (" + held + ")");
      }
    }
    // 3.17: an item with no [use] link on the card is a permanent one: keep it, walk on (the menu's Wastelands link)
    if (pick && BOT.keepPermanentItems !== false && /\(You already have an? .+?\. You can only carry one item\.\)/.test(text) &&
        /^\s*Item\t.+\[\?\]/m.test(text) &&
        !docs.some((d) => [...d.querySelectorAll("a")].some((a) => (a.textContent || "").trim().toLowerCase() === "[use]"))) {
      const on = btn("wastelands");
      if (on) return go(on, "Item: keeping the one I carry");
    }
    if (pick || leave) {
      if (BOT.pickUpItems && pick) return go(pick, L.pickUp);
      if (leave) return go(leave, L.leave);
      return go(pick, L.pickUp);
    }

    // Dead: wait out stasis, then ask once a minute
    if ((b = btn("stasis"))) {
      // 3.29: a new death: when the page states the time left ("You can not play for 4 minutess and 41 seconds.") and
      // that is less than the setting, count from it (plus 3 s). Read once per death: the line stays in the box.
      let seen = s.stasisSeenAt || Date.now();
      if (!s.stasisSeenAt) {
        const all = [...text.matchAll(/You can not play for\s+(?:(\d+)\s+minutes+\s*)?(?:and\s+)?(?:(\d+)\s+seconds?)?\s*\./g)];
        const lastM = all.length ? all[all.length - 1] : null;
        if (lastM && (lastM[1] || lastM[2])) {
          const rem = ((+lastM[1] || 0) * 60 + (+lastM[2] || 0)) * 1000 + 3000;
          if (rem < BOT.stasisWaitMs) seen = Date.now() - (BOT.stasisWaitMs - rem);
        }
      }
      if (!s.stasisSeenAt) {
        // A new death. One from an enemy POWER HIT (rare: one hit x the top of its damage range) is bad luck that better
        // gear barely changes, so it doesn't count toward the brake or the promotion rule.
        // 3.22: an "Until Death" page shows only the outcome, never the hits: a death there cannot be told from a
        // power hit (from high health it can be nothing else), so it does not count toward the brake either.
        const powerDeath = /\*\*POWER HIT\*\*\s*\n?\s*The .+? hits you with[\s\S]{0,300}has killed you/.test(text) ||
          (BOT.untilDeath && /has killed you/.test(text) && !/hits you with/.test(text));
        if (powerDeath) {
          patchBot({ stasisSeenAt: seen, powerDeaths: (s.powerDeaths || 0) + 1 });
          return { wait: 15000, note: "Killed by a power hit (bad luck), waiting out stasis" };
        }
        const at = s.searchesAtRank || 0;
        const deathLog = [...(s.deathLog || []), at].slice(-10);
        patchBot({ stasisSeenAt: seen, deathsAtRank: (s.deathsAtRank || 0) + 1, deathLog });
        const recent = deathLog.filter((x) => at - x < BOT.deathBrake.withinSearches).length;
        if (recent >= BOT.deathBrake.deaths) {
          return { stop: `died ${recent} times in the last ${BOT.deathBrake.withinSearches} searches at ${s.rank || "this rank"}. ` +
            "Your gear is too weak here: buy better weapon/armor (your bank is safe), then press Auto again.", now: true };
        }
      }
      const left = seen + BOT.stasisWaitMs - Date.now();
      if (left > 0) return { wait: Math.min(left, 15000), note: `Dead, waiting out stasis (${Math.ceil(left / 1000)}s)` };
      patchBot({ stasisSeenAt: Date.now() - BOT.stasisWaitMs + 60000 });
      return go(b, L.stasis);
    }
    if (s.stasisSeenAt) patchBot({ stasisSeenAt: null });

    // Fighting
    if ((b = btn("attack"))) {
      // Run when low, or when a few more of this enemy's biggest hits would kill you;
      // but not if your next hit will probably finish it. If you can't afford to heal
      // anyway, keep fighting: dying is then the cheapest heal.
      const run = btn("run");
      const enemy = currentEnemy(text);
      const enemyHp = readEnemyHp(text);
      const f = enemy && s.foe ? s.foe[enemy] : null;
      // your damage per round against this enemy (armor differs a lot: Zealots and Mutalisks take
      // far less; "2x" weapons fire twice a round)
      const myHit = f && f.rounds >= 3 && f.myN >= 3 ? f.mySum / f.rounds : typicalHit(s.hits);
      const biggest = f ? f.max : 0;
      const avgHit = f && f.n >= 3 ? f.sum / f.n : biggest / 2;
      const canFinish = enemyHp != null && myHit && enemyHp <= myHit * 0.8;
      // Rounds needed to kill it, and whether you'd survive its biggest hit every round until then
      const roundsToKill = enemyHp != null && myHit ? Math.ceil(enemyHp / (myHit * 0.9)) : null;
      const canOutlast = !!hp && biggest > 0 && roundsToKill != null && hp.hp > roundsToKill * biggest;
      const danger = !!hp && biggest > 0 && hp.hp <= BOT.runWhenHitsLeft * biggest;
      // A fight you'd probably lose: by the time it's dead you'd likely be in the danger zone.
      // Running now (even from full HP) beats taking those hits and running later.
      const losing = !!hp && biggest > 0 && roundsToKill != null &&
        hp.hp - roundsToKill * avgHit <= BOT.runWhenHitsLeft * biggest;
      // 3.22: fightOnly (when not empty) turns the run list around: every enemy that is not on it is run from
      const avoid = enemy && ((BOT.alwaysRunFrom || []).some((n) => n.toLowerCase() === enemy.toLowerCase()) ||
        ((BOT.fightOnly || []).length > 0 && !(BOT.fightOnly || []).some((n) => n.toLowerCase() === enemy.toLowerCase())));
      // a fight your weapon can barely scratch: not worth the clicks
      const tooLong = f && f.rounds >= 3 && f.myN >= 3 && enemyHp != null &&
        (!myHit || enemyHp / myHit > (BOT.maxRounds || 20));
      const forData = !!BOT.fightForData;
      if (run && (avoid || (tooLong && !forData)) && !canFinish) return go(run, L.run);
      if (run && !healBlocked && !canFinish && !canOutlast && (danger || (losing && !forData) || low(BOT.runBelowPct))) return go(run, L.run);
      // 3.20: "Until Death" settles the whole fight in one click (the page then shows only the outcome). Only for an
      // enemy whose numbers are known from ordinary fights, never one on the run list, and only with health to
      // spare: more than untilDeathMargin times what its biggest hit every round would cost until it is dead.
      if (BOT.untilDeath && !avoid && !tooLong && !forData && f && f.rounds >= 3 && f.myN >= 3 && f.n >= 3 &&
          !!hp && biggest > 0 && roundsToKill != null && hp.hp > (BOT.untilDeathMargin || 2) * roundsToKill * biggest) {
        const ud = btn("untilDeath");
        if (ud) return go(ud, L.untilDeath);
      }
      return go(b, L.attack);
    }

    // Items (3.15): in the wastelands, between fights, look at a new kind once per rank and use what can be used
    if (btn("search")) {
      const it = itemClick(docs, text, s, needsHeal, rankHere);
      if (it) return go(it.el, it.label);
    }

    // Bank: deposit everything above the reserve
    const amount = docs.map((d) => d.querySelector("input[name=AMMOUNT]")).find((el) => el && isVisible(el));
    if (amount) {
      const depositBtn = [...amount.form.querySelectorAll("input[type=submit]")].find((el) => /deposit/i.test(el.value));
      const withdrawBtn = [...amount.form.querySelectorAll("input[type=submit]")].find((el) => /withdraw/i.test(el.value));
      const bank = readBank(text) || 0;
      if (s.withdrawFor && withdrawBtn) {
        const want = Math.min(bank, Math.max(0, s.withdrawFor - (credits || 0)));
        patchBot({ withdrawFor: null, withdrawPending: false });
        if (want > 0) return go(withdrawBtn, `Plan: withdraw ${want}`, { prep: () => { amount.value = String(want); } });
      }
      if (s.withdrawPending && withdrawBtn) {
        const want = Math.min(bank, Math.max(0, BOT.bankKeep - (credits || 0)));
        patchBot({ withdrawPending: false });
        if (want > 0) return go(withdrawBtn, `Withdraw ${want}`, { prep: () => { amount.value = String(want); } });
      }
      const toBank = credits !== null ? Math.floor(credits - BOT.bankKeep) : 0;
      if (depositBtn && s.bankPending && toBank > 0) {
        patchBot({ bankPending: false, bankTries: 0 });
        return go(depositBtn, `Deposit ${toBank}`, { prep: () => { amount.value = String(toBank); } });
      }
      patchBot({ bankPending: false, bankTries: 0 });
      const base = btn("base");
      if (base) return go(base, L.base);
    }

    // Hospital. Try "All HP" first; if a heal changes nothing (not enough credits),
    // try the next smaller amount, down to the smallest. Then give up for a while.
    const healForm = findHealForm(docs);
    if (healForm || (b = btn("heal"))) {
      let failed = s.healFailed || [];
      if (s.healTry && hp && hp.hp === s.healTry.hp) failed = [...failed, s.healTry.value];
      else if (s.healTry && hp && hp.hp !== s.healTry.hp) failed = [];
      if (hp && hp.hp < hp.max && !healBlocked) {
        const missing = hp.max - hp.hp;
        // "A full healing injection will cost N credits" gives the price per HP
        const quotes = [...text.matchAll(/A full healing injection will cost ([\d,]+) credits/g)];
        const quoted = quotes.length ? Number(quotes[quotes.length - 1][1].replace(/,/g, "")) : null;
        // the quote is only current right after walking in; remember the price per HP then
        const justArrived = s.status === "HOSPITAL" || s.status === "Bank (withdraw)" || !s.perHp;
        const fullCost = justArrived ? quoted : null;
        if (fullCost && missing) patchBot({ perHp: fullCost / missing });
        const perHp = fullCost && missing ? fullCost / missing : s.perHp || null;
        const bank = readBank(text) || 0;
        // can't pay for a full heal but the bank can: fetch money first
        if (fullCost && credits !== null && credits < fullCost && bank > 0 && BOT.bankKeep > 0 && !s.withdrawTried) {
          patchBot({ withdrawPending: true, withdrawTried: true });
          const base = btn("base");
          if (base) return go(base, L.base);
        }
        const cost = (n) => (perHp ? Math.max(1, Math.floor((n === Infinity ? missing : n) * perHp)) : 0);
        const affordable = (o) => !perHp || credits === null || cost(o.n) <= credits;
        if (healForm) {
          const choices = healForm.opts
            .filter((o) => o.n === Infinity || o.n <= missing)
            .sort((a, z) => z.n - a.n)
            .filter((o) => !failed.includes(o.value))
            .filter(affordable);
          if (choices.length) {
            const c = choices[0];
            patchBot({ healTry: { hp: hp.hp, value: c.value }, healFailed: failed });
            return go(healForm.btn, `Heal (${c.text})`, {
              prep: () => { healForm.sel.value = c.value; healForm.sel.dispatchEvent(new Event("change", { bubbles: true })); },
            });
          }
        } else if (!failed.includes("button")) {
          patchBot({ healTry: { hp: hp.hp, value: "button" }, healFailed: failed });
          return go(b, "Heal");
        }
        patchBot({ healBlockedUntil: Date.now() + BOT.healRetryMinutes * 60000, healBlockedCredits: credits });
      }
      patchBot({ healTry: null, healFailed: [], withdrawTried: false });
      const base = btn("base");
      if (base) return go(base, L.base);
    }

    // Training center
    if ((b = btn("promote"))) {
      if (s.promotePending) {
        patchBot({ promotePending: false, promoteCashTried: false, promoteTriedAt: Date.now(),
          buyLifePending: !!BOT.buyLifeAfterPromotion, promotedFrom: readRank(text) });
        return go(b, L.promote);
      }
      const lifeBtn = btn("buyLife");
      if (s.lifePending) {
        // 3.15: a Buy Life trip asked for with the "buylife" command (health left unbought at this rank)
        patchBot({ lifePending: false, lifePendingAt: null, promoteCashTried: false, lifeSession: !!lifeBtn, lifeClicks: (s.lifeRefills ? (s.lifeClicks || 0) : 0) + 1 });
        if (lifeBtn) return go(lifeBtn, "Buy Life");
      }
      if (s.buyLifePending) {
        // only if the promotion went through (the rank on your card changed)
        const life = lifeBtn, rankNow = readRank(text);
        const promoted = !!s.promotedFrom && !!rankNow && rankNow !== s.promotedFrom;
        patchBot({ buyLifePending: false, promotedFrom: null, lifeSession: !!(life && promoted), lifeClicks: 1 });
        if (life && promoted) return go(life, "Buy Life");
      }
      if (s.lifeSession) {
        // 3.15: the last purchase left something to buy ("You can still buy N more HP for more C credits"):
        // press again while the money on hand covers it.
        // 3.30: no six-press limit any more (a Lieutenant needs about 19 presses, a Warrant Officer 11): 80 presses
        // at most, and when the money on hand runs out the bot fetches the rest from the bank and comes back (six
        // such trips at most). The page's last word counts: "You pay N credits." or "You don't have enough credits (N)."
        const pays = [...text.matchAll(/You pay [\d,]+ credits\.|You don't have enough credits \([\d,]+\)\./g)];
        const tail = pays.length ? text.slice(pays[pays.length - 1].index) : "";
        const more = tail.match(/You can still buy ([\d,]+) more HP for more ([\d,]+) credits/);
        const cost = more ? Number(more[2].replace(/,/g, "")) : 0;
        if (more && lifeBtn && (s.lifeClicks || 0) < 80 && credits !== null && credits >= cost) {
          patchBot({ lifeClicks: (s.lifeClicks || 0) + 1 });
          return go(lifeBtn, "Buy Life (more)");
        }
        const bankHere = readBank(text) || 0;
        if (more && lifeBtn && (s.lifeClicks || 0) < 80 && credits !== null && credits < cost && bankHere > 0 && (s.lifeRefills || 0) < 6) {
          // enough for twenty more presses, or whatever the bank holds
          patchBot({ lifeSession: false, lifeRefills: (s.lifeRefills || 0) + 1, lifePending: true, lifePendingAt: Date.now(),
            promoteCashTried: false, lifeCashWant: Math.min(bankHere + credits, cost * 20) });
          const baseBtn = btn("base");
          if (baseBtn) return go(baseBtn, "Buy Life: back to the bank for more money");
        }
        patchBot({ lifeSession: false, lifeClicks: 0, lifeRefills: 0, lifeCashWant: 0 });
      }
      const base = btn("base");
      if (base) return go(base, L.base);
    }

    // Wastelands
    if ((b = btn("search"))) {
      const bankTrip = BOT.bankKeep > 0 && BOT.bankTripAbove > 0 && credits !== null && credits > BOT.bankTripAbove && !bankFailed;
      if ((needsHeal && !healBlocked) || s.promotePending || s.lifePending || bankTrip || need) {
        const base = btn("base");
        if (base) return go(base, L.base);
      }
      return go(b, L.search, { search: true });
    }

    // Main base
    if ((b = btn("wastelands"))) {
      const bankNow = readBank(text) || 0;
      if (need) {
        const cash = credits || 0;
        if (cash < need.price) {
          if (cash + bankNow < need.price) skipPlanStep(P.st, `not enough money for ${need.value} (${need.price})`);
          else if (s.withdrawFor) {
            // went to the bank for it and came back without the money
            patchBot({ withdrawFor: null });
            skipPlanStep(P.st, `couldn't withdraw money for ${need.value}`);
          } else {
            const bankBtn = btn("bank");
            if (bankBtn) {
              patchBot({ withdrawFor: need.price + Math.max(BOT.bankKeep, 100) });
              return go(bankBtn, `Plan: bank (money for ${need.value})`);
            }
          }
        } else {
          const shopBtn = btn(need.slot === "WEAPON" ? "bobs" : "armorShop");
          if (shopBtn) return go(shopBtn, `Plan: shop for ${need.value}`);
          skipPlanStep(P.st, `no ${need.slot === "WEAPON" ? "Bob's Guns" : "armor shop"} button`);
        }
      }
      // On the way to a promotion: fetch money for Buy Life first, and go before any banking
      // (the bank step below would put the money straight back).
      if (s.lifePending && Date.now() - (s.lifePendingAt || 0) > 5 * 60000) { patchBot({ lifePending: false }); s.lifePending = false; }
      if ((s.promotePending || s.lifePending) && !need) {
        const cashWant = Math.max(BOT.promoteCash, s.lifeCashWant || 0);   // 3.30: a Buy Life session that ran out of money names its own amount
        if (cashWant > 0 && credits !== null && credits < cashWant && bankNow > 0 && !s.promoteCashTried) {
          const bankBtn = btn("bank");
          if (bankBtn) {
            patchBot({ withdrawFor: cashWant, promoteCashTried: true });
            return go(bankBtn, "Promotion: bank (money for Buy Life)");
          }
        }
        const t = btn("training");
        if (t) return go(t, L.training);
        patchBot({ promotePending: false, lifePending: false, promoteCashTried: false });
      }
      const recentlyWithdrew = s.lastWithdrawAt && Date.now() - s.lastWithdrawAt < 2 * 60000;
      if (BOT.bankKeep > 0 && bankNow > 0 && credits !== null && !recentlyWithdrew &&
          (s.withdrawPending || credits < BOT.withdrawBelow)) {
        const bankBtn = btn("bank");
        if (bankBtn) { patchBot({ withdrawPending: true, lastWithdrawAt: Date.now() }); return go(bankBtn, "Bank (withdraw)"); }
      }
      if (s.withdrawPending) patchBot({ withdrawPending: false });
      if (BOT.bankKeep > 0 && credits !== null && credits > BOT.bankAbove && !bankFailed) {
        const bank = btn("bank");
        if (bank) {
          // Still "pending" back here means the last click never reached the bank (a captcha took
          // its place, for one). v3.6 then never banked again. Now: try again, up to 3 times in a
          // row, then leave banking alone for 5 minutes.
          const tries = s.bankPending ? (s.bankTries || 0) + 1 : 0;
          if (tries >= 3) patchBot({ bankPending: false, bankTries: 0, bankFailAt: Date.now() });
          else { patchBot({ bankPending: true, bankTries: tries }); return go(bank, "Bank"); }
        }
      }
      if (needsHeal && !healBlocked) {
        const h = btn("hospital");
        if (h) return go(h, L.hospital);
      }
      if (s.promotePending || s.lifePending) {
        const t = btn("training");
        if (t) return go(t, L.training);
        patchBot({ promotePending: false, lifePending: false });
      }
      return go(b, L.wastelands);
    }

    // The Forbidden Armor Locker, in locker mode: sell the armor you wear, then buy the locker armor
    if (lockerHere && armorNow && lockerWanted(text)) {
      const fresh = s.lockerTriesAt && Date.now() - s.lockerTriesAt < 120000;
      const tries = (fresh ? s.lockerTries || 0 : 0) + 1;
      const opt = [...lockerHere.sel.options].find((o) => o.value === BOT.lockerArmor);
      const form = lockerHere.form;
      if (tries <= 4 && opt && credits !== null) {
        patchBot({ lockerTries: tries, lockerTriesAt: Date.now() });
        if (armorNow !== EMPTY_SLOT.ARMOR) {
          if (form.elements.ACT && credits + resaleOf("ARMOR", armorNow) >= BOT.lockerPrice) {
            patchBot({ lockerSold: true });
            return go({ click: () => { form.elements.ACT.value = "SELL"; HTMLFormElement.prototype.submit.call(form); } },
              `Locker: sell ${armorNow}`);
          }
        } else if (credits >= BOT.lockerPrice) {
          patchBot({ lockerSold: true, planBuy: { slot: "ARMOR", value: BOT.lockerArmor, at: Date.now() } });
          return go(lockerHere.buy, `Locker: buy ${opt.text.replace(/\s*-\s*\$.*$/, "")}`, {
            prep: () => { form.elements.ACT.value = "BUY"; lockerHere.sel.value = BOT.lockerArmor; lockerHere.sel.dispatchEvent(new Event("change", { bubbles: true })); } });
        }
      }
    }

    // A shop, while the test plan wants different gear: sell what you have, then buy
    const shop = findShopForm(docs);
    if (shop && need && shop.slot === need.slot) {
      const st = P.st;
      st.tries = (st.tries || 0) + 1; writeJson(PLAN_STATE_KEY, st);
      if (st.tries > 8) { skipPlanStep(st, `couldn't buy ${need.value}`); }
      else if (!need.empty) {
        const sell = btn("sell");
        const form = shop.sel.form;
        if (sell && form && form.elements.ACT && sell.tagName === "A" && /setAct\(\s*['"]SELL/i.test((sell.getAttribute("href") || "") + " " + (sell.getAttribute("onclick") || ""))) {   // 3.28: onclick too
          // The sidebar's Sell link asks "Do you really want to sell that?" in a browser dialog, which
          // stops everything until someone clicks OK. Send the same request the link sends after an OK.
          return go({ click: () => { form.elements.ACT.value = "SELL"; HTMLFormElement.prototype.submit.call(form); } },
            `Plan: sell ${need.have}`);
        }
        if (sell) return go(sell, `Plan: sell ${need.have}`);
      } else if (credits !== null && credits >= need.price) {
        const opt = [...shop.sel.options].find((o) => o.value === need.value);
        if (!opt) skipPlanStep(st, `${need.value} isn't sold here`);
        else {
          patchBot({ planBuy: { slot: need.slot, value: need.value, at: Date.now() } });
          return go(shop.buy, `Plan: buy ${opt.text.replace(/\s*-\s*\$.*$/, "")}`, {
            prep: () => { shop.sel.value = need.value; shop.sel.dispatchEvent(new Event("change", { bubbles: true })); } });
        }
      }
    }

    // Anywhere else (a shop, the Forbidden Armor Locker, a page the bot has no rule for):
    // head back to base. Nothing else on the page is ever clicked.
    const home = btn("base");
    if (home) {
      if (s.promotePending) patchBot({ promotePending: false, promoteTriedAt: Date.now() }); // no PROMOTION button here
      return go(home, L.base, { unknown: true });
    }

    return { stop: "this page has none of the buttons I know. Check BOT.labels" };
  }

  // ---------- speed ----------
  const SPEED_KEY = "tl-bot-speed";
  function currentSpeed() {
    const v = localStorage.getItem(SPEED_KEY);
    return BOT.speeds[v] ? v : BOT.defaultSpeed;
  }
  function cycleSpeed() {
    const names = Object.keys(BOT.speeds);
    localStorage.setItem(SPEED_KEY, names[(names.indexOf(currentSpeed()) + 1) % names.length]);
    refreshBadge();
  }
  function actionDelay(s) {
    // after a slow answer from the server, go easy for the next 30 actions
    const name = s.easyUntilAction && (s.actions || 0) < s.easyUntilAction ? "normal" : currentSpeed();
    const [a, b] = BOT.speeds[name];
    return rand(a, b);
  }

  // ---------- status for remote check-ins, and remote commands ----------
  let lastStatusAt = 0;
  function writeStatus(text) {
    const s = botState();
    const t = text != null ? text : (() => { try { return gameDocs().map(textOf).join("\n"); } catch (e) { return ""; } })();
    const P = planNow(s, null);
    const g = gearParts(t);
    writeJson(STATUS_KEY, {
      v: VERSION, t: new Date().toISOString(), running: !!s.running, status: s.status || "idle", hp: s.hp || null,
      credits: readCredits(t), bank: readBank(t), rank: readRank(t) || s.rank || null, weapon: g.WEAPON, armor: g.ARMOR,
      actions: s.actions || 0, searches: s.searches || 0, searchesAtRank: s.searchesAtRank || 0,
      deathsAtRank: s.deathsAtRank || 0, powerDeaths: s.powerDeaths || 0, captchaSolved: s.captchaSolved || 0,
      waitingForCaptcha: !!s.captchaAlerted, speed: currentSpeed(), timer: sleep.mode ? sleep.mode() : "plain",
      level: levelOn() ? { target: BOT.levelTarget, phase: levelPhase } : null,   // 3.17
      locker: (() => { const a = readJson(SETTINGS_KEY, {}).lockerArmor; return a ? { armor: a, failed: localStorage.getItem(LOCKER_FAILED_KEY) === a, bought: !!wornName("ARMOR", a) } : null; })(),
      plan: P ? { id: P.plan.id, step: P.st.index, of: P.plan.steps.length, name: P.step ? P.step.name || null : "done",
        gearSince: P.st.gearSince, skipped: P.st.skipped || null } : null,
      settings: readJson(SETTINGS_KEY, {}),
    });
    lastStatusAt = Date.now();
  }
  function handleCommand() {
    const c = readJson(COMMAND_KEY, null);
    if (!c || !c.id || c.id === localStorage.getItem(COMMAND_DONE_KEY)) return;
    if (c.cmd === "kick") return;   // 3.23: for the outer page's watchdog
    localStorage.setItem(COMMAND_DONE_KEY, c.id);
    if (c.cmd === "start") patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Started remotely", deathLog: [] });
    else if (c.cmd === "stop") patchBot({ running: false, status: "Stopped remotely" });
    else if (c.cmd === "export") exportAll();
    else if (c.cmd === "buylife") patchBot({ lifePending: true, lifePendingAt: Date.now(), promoteCashTried: false, lifeRefills: 0, lifeCashWant: 0 });   // 3.15
    refreshBadge();
    writeStatus();
  }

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
      /^There is nothing here/, /^<font color/, /^You have found an? /, /^Will you pickup /, /^You pickup the /];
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
    N.promo = N.promo || []; N.money = N.money || {}; N.clicks = N.clicks || {}; N.items = N.items || [];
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
      const was = cur;
      if (m) {
        cur = { rank: m[1], credits: num(m[2]), bank: num(m[3]), hp: +m[4], maxHp: +m[5], weapon: m[6].trim(), armor: m[7].trim() };
        const itm = r.text.match(/^\s*Item\t(.+?)(?:\s*\[\?\].*)?\s*$/m);
        cur.item = itm && !/^No item$/i.test(itm[1].trim()) ? itm[1].trim() : null;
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
      // 3.15: a click on the card's [?] / [use] / [drop] (or "Use Current Item"): what the page said, and what changed
      const itemAct = live && r.action ? String(r.action.text || "").trim().match(/^\[(\?|use|drop)\]$|^(use) current item$/i) : null;
      const itemSeen = (lines) => {
        const kind = itemAct[2] ? "usefind" : itemAct[1] === "?" ? "look" : itemAct[1].toLowerCase();
        const R0 = rankOf(), name = (was && was.item) || "?";
        const I = (R0.items || (R0.items = {}))[name] || (R0.items[name] = { found: 0, look: 0, use: 0, drop: 0, said: {} });
        I[kind] = (I[kind] || 0) + 1;
        const said = lines.join(" / ").slice(0, 260);
        if ((kind === "use" || kind === "usefind") && /You use the /.test(said)) I.ok = (I.ok || 0) + 1;   // 3.16: a use that worked
        I.said = I.said || {}; if (said && Object.keys(I.said).length < 6) I.said[kind + ": " + said] = (I.said[kind + ": " + said] || 0) + 1;
        if (N.items.length < 30) N.items.push(`${r.t.slice(11, 19)} ${kind} ${name}` + (was && cur ? ` hp${was.hp}->${cur.hp} cr${was.credits}->${cur.credits}` : "") + `: ${said}`);
      };
      if (!box) {
        if (itemAct) itemSeen(r.text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 8));
        continue;
      }
      if (!live) {
        for (const l of box) { const x = l.match(/^You encounter an? (Level \d+ .+?)!/); if (x) enemy = x[1]; }
        prev = box; continue;
      }
      let k = 0;
      if (prev) for (let kk = Math.min(prev.length, box.length); kk > 0; kk--) {
        if ((kk >= 2 || kk === prev.length) && prev.slice(-kk).join("\n") === box.slice(0, kk).join("\n")) { k = kk; break; }
      }
      const R = rankOf();
      if (itemAct) itemSeen(box.slice(k));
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
        else if ((x = l.match(/^You have found an? (\w+) (.+?)\.$/))) {   // 3.15: an item find is a search too
          const I = (R.items || (R.items = {}))[x[2]] || (R.items[x[2]] = { found: 0, look: 0, use: 0, drop: 0, said: {} });
          I.found++; I.rarity = x[1]; R.searches++; N.searches++; inc(N.finds, "item");
        }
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
    for (const k of ["deaths", "shop", "promo", "items"]) if (N[k] && N[k].length) out.new[k] = N[k];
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
      // 3.15: per item kind: found / looked at / used at this rank, and what the pages said
      if (R.items && Object.keys(R.items).length) {
        out.rank.items = Object.entries(R.items).map(([n, I]) => `${n} (${I.rarity || "?"}) f${I.found} l${I.look || 0} u${I.use || 0}${I.usefind ? " uf" + I.usefind : ""} ok${I.ok || 0} d${I.drop || 0}`).join(" | ");
        const said = {}; for (const [n, I] of Object.entries(R.items)) for (const [t, c] of Object.entries(I.said || {})) said[n + " " + t] = c;
        if (Object.keys(said).length) out.rank.itemSaid = said;
      }
      if (detail) {
        const dn = Object.keys(R.enc).find((n) => n === detail || short(n) === detail) || detail;
        out.detail = { enemy: dn, card: R.cards[dn] || null, foe: {}, mine: {} };
        for (const [armor, A] of Object.entries(R.foe)) if (A[dn]) out.detail.foe[armor] = A[dn];
        for (const [w, W] of Object.entries(R.mine)) if (W[dn]) out.detail.mine[w] = W[dn];
      }
    }
    return out;
  }

  const CHECKIN_REQ_KEY = "tl-checkin-request", CHECKIN_STATE_KEY = "tl-checkin-state", CHECKIN_REPORT_KEY = "tl-checkin-report";
  let checkinBusy = false;
  async function handleCheckinRequest() {
    const q = readJson(CHECKIN_REQ_KEY, null);
    if (checkinBusy || !q || !q.id || q.id === localStorage.getItem(CHECKIN_REQ_KEY + "-done")) return;
    checkinBusy = true;
    localStorage.setItem(CHECKIN_REQ_KEY + "-done", q.id);
    try {
      let state = q.reset ? null : readJson(CHECKIN_STATE_KEY, null);
      if (!state || typeof state.lastId !== "number") state = { lastId: Number(q.since) || 0, ranks: {} };
      state.new = {};
      for (let batch = 0; batch < 80; batch++) {
        const rows = await recordsAfter(Math.max(0, state.lastId - 40), 1540);
        if (!rows.some((r) => r.id > state.lastId)) break;
        tlCheckinCore(state, rows);
      }
      const report = tlCheckinReport(state, q.detail || null);
      writeJson(CHECKIN_STATE_KEY, state);
      writeJson(CHECKIN_REPORT_KEY, { id: q.id, ok: true, v: VERSION, t: new Date().toISOString(), report });
    } catch (e) {
      writeJson(CHECKIN_REPORT_KEY, { id: q.id, ok: false, v: VERSION, error: String((e && e.message) || e) });
    }
    checkinBusy = false;
  }
  // "Start when a newer copy of the bot first sees this": tl-bot-autostart {"id": "any-new-id", "until": <ms time>}.
  // For a bot that stopped on a page an older copy can't leave: after the next page load it carries on by itself.
  function handleAutostart() {
    const a = readJson("tl-bot-autostart", null);
    if (!a || !a.id || a.id === localStorage.getItem("tl-bot-autostart-done")) return;
    localStorage.setItem("tl-bot-autostart-done", a.id);
    if (a.until && Date.now() > a.until) return;
    if (!botState().running) {
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Started (autostart)", deathLog: [] });
      refreshBadge();
    }
  }

  // ---------- the loop (runs once, in the top window) ----------
  function screenSignature(docs) {
    return docs.map((d) => d.URL + "\n" + textOf(d)).join("\n----\n");
  }
  async function waitForChange(before, timeoutMs) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      await sleep(100);
      let docs;
      try { docs = gameDocs(); } catch (e) { continue; }
      if (docs.slice(1).some((d) => d.readyState === "loading")) continue;
      if (screenSignature(docs) !== before) { await sleep(150); return true; }
    }
    return false;
  }
  function hashString(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return h;
  }

  async function step() {
    const docs = gameDocs();
    // Wait until every frame's page has arrived and can be read. Not for pictures to finish:
    // the game's sidebar loads one from a long-dead website that can hang for minutes.
    const frames = rootWin.document.querySelectorAll("frame, iframe").length;
    const pending = docs.slice(1).some((d) => d.readyState === "loading" || d.URL === "about:blank") || docs.length < frames + 1;
    const ls = botState();
    if (pending) {
      const since = ls.loadingSince || Date.now();
      if (!ls.loadingSince) patchBot({ loadingSince: since });
      if (Date.now() - since < 8000) { patchBot({ status: "Waiting for the page to load..." }); return 500; }
    }
    if (ls.loadingSince) patchBot({ loadingSince: null });
    const text = docs.map(textOf).join("\n");
    const s = botState();
    const hp = readHp(text);
    const hpStr = hp ? `${hp.hp}/${hp.max}` : "?";
    const rank = readRank(text);
    const gear = readGear(text);
    // v3.5: older versions stored power hits as an enemy's normal biggest hit, which made the
    // bot run from easy enemies for good. Start the per-enemy numbers over once.
    if (s.hitModel !== 2) Object.assign(s, patchBot({ hitModel: 2, maxHit: null, foe: {}, hits: [], rankMaxHit: 0, box: null }));
    if (gear && s.gear && gear !== s.gear) Object.assign(s, patchBot({ foe: {}, hits: [], rankMaxHit: 0 }));
    const P0 = planNow(s, text);
    applySettings(P0 && P0.step && P0.step.settings);
    applyLevel(text, s);
    applyLockerCarry(text);
    // a test-plan purchase just went through: remember what the game calls the item
    if (s.planBuy) {
      const bought = [...text.matchAll(/(?:pick up your new|in your new) (.+?)\.\s*$/gm)].pop();
      if (bought && Date.now() - s.planBuy.at < 60000) {
        const names = readJson(GEAR_NAMES_KEY, {});
        names[s.planBuy.slot + ":" + s.planBuy.value] = bought[1].trim();
        writeJson(GEAR_NAMES_KEY, names);
        Object.assign(s, patchBot({ planBuy: null }));
      } else if (Date.now() - s.planBuy.at > 60000) Object.assign(s, patchBot({ planBuy: null }));
    }
    const learned = learnFromFight(text, s);
    Object.assign(s, patchBot(Object.assign({ hp: hpStr }, gear ? { gear } : {}, learned,
      rank && rank !== s.rank ? { rank, searchesAtRank: 0, deathsAtRank: 0, deathLog: [], perHp: null, rankMaxHit: 0 } : {})));
    // Did the bot's last captcha answer work? (still on a captcha page = it was wrong)
    const onCaptcha = BOT.captchaPattern.test(text);
    if (s.captchaPending) {
      Object.assign(s, patchBot({ captchaPending: false, captchaFails: onCaptcha ? (s.captchaFails || 0) + 1 : 0,
        captchaSolved: (s.captchaSolved || 0) + (onCaptcha ? 0 : 1) }));
    }
    // 3.15: the page after an item's [?] or [use] may be a bare page without the game's form (the Dark Corner's
    // error page is one): the menu is dead there until the browser goes back one page
    // 3.16: an Anti-Bot page that comes up on an item click is not a "bare" page: the captcha reader answers it
    // (3.15 went Back out of it, twice, on 2026-12-15).
    if (s.itemClickAt && onCaptcha) Object.assign(s, patchBot({ itemClickAt: null, itemBare: 0 }));
    if (s.itemClickAt) {
      const hasForm = docs.some((d) => d.querySelector && d.querySelector("form[name=Form]"));
      const age = Date.now() - s.itemClickAt;
      if (hasForm) { if (age > 2500) Object.assign(s, patchBot({ itemClickAt: null, itemBare: 0 })); }
      else if (age > 90000) Object.assign(s, patchBot({ itemClickAt: null, itemBare: 0 }));
      else {
        const n = (s.itemBare || 0) + 1;
        if (n < 3) { patchBot({ itemBare: n, status: "Item page: looking for the menu..." }); return 1500; }
        if ((s.itemBackTries || 0) < 3) {
          patchBot({ itemBare: 0, itemBackTries: (s.itemBackTries || 0) + 1, status: "Back (the item page has no menu form)" });
          try { rootWin.history.back(); } catch (e) {}
          return 3000;
        }
        Object.assign(s, patchBot({ itemClickAt: null, itemBare: 0 }));
      }
    }
    const d = decide(docs, text, s);
    writeStatus(text);

    if (d.captcha) {
      const why = d.why ? ` (${d.why})` : "";
      if (!s.captchaAlerted) alertUser(`Captcha! Type the code and the bot will carry on${why}.`);
      patchBot({ status: `Waiting for you to solve the captcha${why}`, captchaAlerted: true, hp: hpStr, stepOnce: false });
      return 3000;
    }
    if (s.captchaAlerted) { patchBot({ captchaAlerted: false, captchaFails: 0 }); clearTitleAlert(); }
    if (d.wait) { patchBot({ status: d.note, hp: hpStr, stepOnce: false }); return d.wait; }
    if (d.stop && d.now) { stopBot(d.stop); return 0; }
    if (d.stop) {
      // a page caught mid-load looks unfamiliar; only give up after seeing it three times
      const n = (s.unknownTicks || 0) + 1;
      if (n < 3) { patchBot({ unknownTicks: n, status: "Looking for buttons..." }); return 1500; }
      patchBot({ unknownTicks: 0 });
      stopBot(d.stop);
      return 0;
    }
    if (s.unknownTicks) patchBot({ unknownTicks: 0 });

    const actions = (s.actions || 0) + 1;
    if (actions > BOT.maxActions) { stopBot(`reached ${BOT.maxActions} actions`); return 0; }

    // In a fight the page looks the same every round once the numbers are blanked (above all when the
    // enemy can't hurt you and "misses" every time), so the enemy's HP and yours are part of the
    // fingerprint: a fight that is getting somewhere never counts as going round in circles.
    const foeHp = readEnemyHp(text);
    const sig = hashString(normalise(text)) + "|" + d.label + (foeHp != null ? "|" + foeHp + "|" + hpStr : "");
    const repeats = s.lastSig === sig ? (s.repeats || 0) + 1 : 1;
    if (repeats >= BOT.maxRepeats) { stopBot(`stuck clicking ${d.label} on the same page`); return 0; }
    // also catch going round in a circle (A, B, A, B...)
    const hist = [...(s.hist || []).slice(-59), sig];
    if (hist.filter((x) => x === sig).length >= 30) { stopBot(`going round in circles (${d.label})`); return 0; }

    const searches = (s.searches || 0) + (d.search ? 1 : 0);
    if (d.search) patchBot({ searchesAtRank: (s.searchesAtRank || 0) + 1 });
    patchBot({
      actions, searches, lastSig: sig, repeats, hist, hp: hpStr, stepOnce: false,
      status: d.unknown ? `${d.label} (left an unfamiliar page)` : d.label,
    });

    if (d.captchaTry) {
      patchBot({ captchaPending: true });
      await sleep(rand(800, 1600)); // a short look at the picture first
    }
    const before = screenSignature(docs);
    sessionStorage.setItem(BOT_CLICK_KEY, String(Date.now()));
    if (d.prep) d.prep();
    const clickedAt = Date.now();
    d.el.click();
    const changed = await waitForChange(before, 8000);
    if (!changed || Date.now() - clickedAt > BOT.slowResponseMs) {
      patchBot({ easyUntilAction: actions + 30, lastSlowAt: Date.now() });
    }
    return 0;
  }

  // Only a tab showing the game (its frames) plays, takes commands or reports status. Another
  // tab on the same site (Claude's, for check-ins) stays quiet.
  function isGameTab() {
    try { return !!rootWin.document.querySelector("frame[name=Feature], iframe[name=Feature]"); } catch (e) { return false; }
  }
  // ---------- 3.23: heartbeat and watchdog ----------
  // The loop lives in the game's main frame and starts over with every page. On 2026-12-16 a page came up (an
  // Anti-Bot page after an item click) on which it never started: nothing played, wrote status or took commands
  // for hours. Now the loop leaves a heartbeat in the tab's sessionStorage, and the copy of this script in the
  // game's OUTER page (which never reloads) watches it: when the bot is running and the heartbeat is older than
  // watchdogMs, or on the remote command {"cmd": "kick"}, the outer page plays the same steps itself, slowly,
  // until a new page's own loop is heard again. It also writes "tl-watchdog" to localStorage every few seconds,
  // so a check-in can tell a silent game page from a dead tab.
  const BEAT_KEY = "tl-loop-beat", WATCHDOG_KEY = "tl-watchdog";
  const beat = (who) => { try { sessionStorage.setItem(BEAT_KEY, JSON.stringify({ who, t: Date.now() })); } catch (e) {} };
  const readBeat = () => { try { return JSON.parse(sessionStorage.getItem(BEAT_KEY)) || null; } catch (e) { return null; } };
  const plainSleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function featureInfo() {
    try {
      const fr = rootWin.document.querySelector("frame[name=Feature], iframe[name=Feature]");
      if (!fr) return null;
      const d = fr.contentDocument;
      if (!d) return { reachable: false };
      const t = d.body ? (d.body.innerText || "") : "";
      return { reachable: true, ready: d.readyState, len: t.length, captcha: BOT.captchaPattern.test(t), form: !!d.querySelector("form[name=Form]") };
    } catch (e) { return { reachable: false, error: String(e).slice(0, 80) }; }
  }
  function writeWatch(takeover) {
    let b = null, s = {};
    try { b = readBeat(); s = botState(); } catch (e) {}
    writeJson(WATCHDOG_KEY, { v: VERSION, t: new Date().toISOString(), beatAge: b ? Date.now() - b.t : null, who: b ? b.who : null,
      running: !!s.running, takeover: !!takeover, runs: s.watchdogRuns || 0, feature: featureInfo() });
  }
  async function fallbackLoop(kicked) {
    let lastAct = Date.now();
    if (kicked && !botState().running) patchBot({ running: true, repeats: 0, hist: [], lastSig: null, deathLog: [] });
    patchBot({ status: kicked ? "Watchdog: kicked remotely, the outer page plays on" : "Watchdog: the game page went quiet, the outer page plays on",
      watchdogRuns: (botState().watchdogRuns || 0) + 1 });
    for (;;) {
      const b = readBeat();
      if (b && b.who === "feature" && b.t > lastAct) return;   // a page's own loop is at work again
      beat("top"); writeWatch(true);
      try { handleCommand(); } catch (e) {}
      try { writeStatus(); } catch (e) {}
      const s = botState();
      if (!s.running && !s.stepOnce) return;
      let extra = 0;
      const actStart = Date.now();
      try { extra = await step(); } catch (e) { stopBot("error: " + e.message); }
      lastAct = actStart;   // any heartbeat of a page's own loop after this click ends the takeover
      // slowly: a new page's own loop gets four seconds to report before the outer page clicks again
      await plainSleep(Math.max(4000, extra || 0));
    }
  }
  async function watchdog() {
    let since = Date.now();
    for (;;) {
      await plainSleep(5000);
      let b = null, s = {}, kick = false;
      try { b = readBeat(); s = botState(); } catch (e) {}
      try {
        const c = readJson(COMMAND_KEY, null);
        if (c && c.cmd === "kick" && c.id && c.id !== localStorage.getItem(COMMAND_DONE_KEY)) { localStorage.setItem(COMMAND_DONE_KEY, c.id); kick = true; }
      } catch (e) {}
      const game = isGameTab();
      const age = Date.now() - Math.max(b ? b.t : 0, since);
      if (game) writeWatch(false);
      if (!game) continue;
      const limit = Number(readJson(SETTINGS_KEY, {}).watchdogMs) || BOT.watchdogMs || 90000;
      if (!(kick || (s.running && age > limit))) continue;
      try { await fallbackLoop(kick); } catch (e) {}
      since = Date.now();
    }
  }

  async function botLoop() {
    for (;;) {
      if (!isGameTab()) { try { await handleCheckinRequest(); } catch (e) {} await sleep(1000); continue; }
      beat("feature");
      try { handleAutostart(); } catch (e) {}
      try { handleLevelStart(); } catch (e) {}
      try { handleCommand(); } catch (e) {}
      if (Date.now() - lastStatusAt > 5000) { try { writeStatus(); } catch (e) {} }
      const s = botState();
      if (!s.running && !s.stepOnce) { await sleep(500); continue; }
      if (s.running) await sleep(actionDelay(s));
      const now = botState();
      if (!now.running && !now.stepOnce) continue;
      let extra = 0;
      try { extra = await step(); } catch (e) { stopBot("error: " + e.message); }
      if (extra) await sleep(extra);
    }
  }

  // ---------- export / controls ----------
  async function exportAll() {
    const rows = await allRecords();
    if (!rows.length) { alert("TL recorder: nothing saved yet."); return; }
    const blob = new Blob([rows.map((r) => JSON.stringify(r)).join("\n") + "\n"], { type: "application/x-ndjson" });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `terran-legacy-log-${stamp}.jsonl`;
    (document.body || document.documentElement).appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function addNote() {
    const note = prompt("Note to save with the log (for example: 'now wearing Titanium Armor'):");
    if (!note) return;
    await addRecord({ t: new Date().toISOString(), reason: "note", url: location.href, frame: frameName(), note });
    refreshBadge();
  }
  async function clearAll() {
    if (!confirm("Delete every saved Terran Legacy page from this browser? Export first if you want to keep them.")) return;
    await clearRecords();
    refreshBadge();
  }
  function togglePause() {
    localStorage.setItem(PAUSE_KEY, isPaused() ? "0" : "1");
    refreshBadge();
  }
  function toggleAuto() {
    const s = botState();
    if (s.running) { patchBot({ running: false, status: "Stopped by you" }); }
    else {
      try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (e) {}
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Starting", deathLog: [] });
    }
    clearTitleAlert();
    refreshBadge();
  }
  function stepOnce() { patchBot({ stepOnce: true, status: "Stepping" }); }
  function resetCounters() { patchBot({ actions: 0, searches: 0, repeats: 0, healBlockedUntil: null }); refreshBadge(); }

  // 3.24: PvP probe from the Tampermonkey menu (the partner's user ID stays in this profile's localStorage)
  function pvpSetPartner() {
    const v = window.prompt("User ID (login name) of your OTHER account: the only marine this one may attack in the MP Arena.", localStorage.getItem(PVP_PARTNER_KEY) || "");
    if (v === null) return !!localStorage.getItem(PVP_PARTNER_KEY);
    if (v.trim()) localStorage.setItem(PVP_PARTNER_KEY, v.trim()); else localStorage.removeItem(PVP_PARTNER_KEY);
    return !!v.trim();
  }
  function pvpStart(role) {
    if (role === "attack" && !pvpSetPartner()) return;
    writeJson(PVP_KEY, { on: true, role, id: Date.now(), minutes: 15 });
    patchBot({ running: true, repeats: 0, hist: [], lastSig: null, pvp: null, status: "PvP probe: " + role, deathLog: [] });
    refreshBadge();
  }
  function pvpOff() { writeJson(PVP_KEY, { on: false }); patchBot({ pvp: null }); refreshBadge(); }

  if (typeof GM_registerMenuCommand === "function" && isOwner) {
    GM_registerMenuCommand("PvP probe: wait for a challenge", () => pvpStart("defend"));
    GM_registerMenuCommand("PvP probe: attack my other account", () => pvpStart("attack"));
    GM_registerMenuCommand("PvP: set partner ID", pvpSetPartner);
    GM_registerMenuCommand("PvP: off", pvpOff);
    GM_registerMenuCommand("Export log (.jsonl)", exportAll);
    GM_registerMenuCommand("Auto-play on / off", toggleAuto);
    GM_registerMenuCommand("Add a note", addNote);
    GM_registerMenuCommand("Pause / resume recording", togglePause);
    GM_registerMenuCommand("Reset bot counters", resetCounters);
    GM_registerMenuCommand("Delete all saved pages", clearAll);
  }

  // Badge lives in a shadow root so it never shows up in the saved text or HTML.
  let ui = null;
  function badgeTarget() {
    let best = null, bestArea = 0;
    for (const d of gameDocs()) {
      if (!d.body || d.body.tagName === "FRAMESET" || !d.defaultView) continue;
      const area = d.defaultView.innerWidth * d.defaultView.innerHeight;
      if (area > bestArea) { best = d; bestArea = area; }
    }
    return best;
  }
  function buildBadge() {
    const doc = badgeTarget();
    if (!doc) return;
    const host = doc.createElement("div");
    host.id = "tl-rec-host";
    host.style.cssText = "position:fixed;right:6px;bottom:6px;z-index:2147483647;";
    const root = host.attachShadow({ mode: "closed" });
    root.innerHTML = `
      <style>
        .b{font:11px/1.3 system-ui,sans-serif;background:rgba(0,0,0,.85);color:#9f9;border:1px solid #3a3;
           border-radius:4px;padding:4px 6px;opacity:.75;max-width:340px}
        .b:hover{opacity:1}
        .r{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
        .s{color:#cdc;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        button{font:inherit;background:#123;color:#cfc;border:1px solid #3a3;border-radius:3px;padding:1px 5px;cursor:pointer}
        button.on{background:#262;color:#fff}
      </style>
      <div class="b">
        <div class="r"><span id="l">TL rec</span>
          <button id="a">Auto</button><button id="st">Step</button><button id="sp"></button>
          <button id="p"></button><button id="n">Note</button><button id="e">Export</button></div>
        <div class="s" id="s"></div>
      </div>`;
    ui = {
      host, label: root.getElementById("l"), pause: root.getElementById("p"),
      auto: root.getElementById("a"), status: root.getElementById("s"), speed: root.getElementById("sp"),
    };
    ui.speed.onclick = cycleSpeed;
    ui.pause.onclick = togglePause;
    ui.auto.onclick = toggleAuto;
    root.getElementById("st").onclick = stepOnce;
    root.getElementById("n").onclick = addNote;
    root.getElementById("e").onclick = exportAll;
    doc.body.appendChild(host);
    refreshBadge();
  }
  function keepBadge() {
    let doc = null;
    try { doc = badgeTarget(); } catch (e) {}
    if (!ui || !ui.host.isConnected || (doc && ui.host.ownerDocument !== doc)) {
      if (ui && ui.host.isConnected) ui.host.remove();
      ui = null;
      buildBadge();
    } else {
      refreshBadge();
    }
  }
  async function refreshBadge() {
    if (!ui || !ui.host.isConnected) return;
    try { ui.label.textContent = `TL rec: ${await countRecords()}`; } catch (e) {}
    ui.pause.textContent = isPaused() ? "Resume rec" : "Pause rec";
    ui.label.style.color = isPaused() ? "#f99" : "#9f9";
    const s = botState();
    ui.auto.textContent = s.running ? "Auto: ON" : "Auto";
    const easy = s.easyUntilAction && (s.actions || 0) < s.easyUntilAction;
    ui.speed.textContent = `Speed: ${currentSpeed()}${easy ? " (server slow, easing off)" : ""}`;
    ui.auto.className = s.running ? "on" : "";
    const letters = new Set(Object.values(allGlyphs())).size;
    const P = planNow(s, null);
    const plan = P ? (P.step ? ` · plan step ${P.st.index + 1}/${P.plan.steps.length}${P.step.name ? " (" + P.step.name + ")" : ""}` : " · plan done") : "";
    ui.status.textContent = `v${VERSION} · HP ${s.hp || "?"} · ${s.status || "Bot idle"} · ${s.actions || 0} actions${plan} · captcha letters: ${letters}`;
  }

  snapshot("load").then(() => {
    watchForUpdates();
    if (isOwner) {
      setTimeout(keepBadge, 300);
      setInterval(keepBadge, 1000);
      botLoop();
    } else if (isTop) {
      watchdog();   // 3.23: the game's outer page watches the game page's loop
    }
  });
})();
