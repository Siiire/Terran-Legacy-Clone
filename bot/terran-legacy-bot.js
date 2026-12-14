// ==UserScript==
// @name         Terran Legacy Recorder + Autoplayer
// @namespace    tl-clone-research
// @version      3.14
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
    autoPromote: false,            // true = go to TRAINING > PROMOTION when the game says you've earned one,
    searchesPerRank: 300,          // but only after this many searches at your current rank (for data at every rank),
    promoteMaxDeaths: 0,           // no more than this many deaths at your current rank,
    promoteMinSavings: 5000,       // and at least this many credits (on hand + bank) to buy better gear if the next rank is harder
    promoteFromRank: "",           // and only while your rank is exactly this (e.g. "Specialist"), so one go-ahead can
                                   // never promote twice. Empty = no such check
    promoteCash: 5000,             // credits to carry into the Training center (Buy Life after the promotion costs money)
    buyLifeAfterPromotion: true,   // after a promotion, click Buy Life once: it raises your max HP to the new rank's cap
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
      run: ["RUN", "RUN AWAY", "DO RUN"],
      heal: ["HEAL ME", "HEAL", "RECIEVE A HEALING INJECTION", "ACT HEAL"],
      promote: ["PROMOTION", "ADVANCE RANK", "ACT PROMO", "ACT PROMOTE", "ACT PROMOTION"],
      buyLife: ["BUY LIFE", "BUY MORE HIT POINTS"],
      pickUp: ["PICK UP"], leave: ["LEAVE IT"], stasis: ["AM I OUT OF STASIS YET"],
      bank: ["BANK", "FIRST FEDRAL BANK", "DO BANK"],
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
  const VERSION = "3.14";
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
      SHIELD01: "Level 1 Energy Shield", VULTURE: "Vulture Combat Suit", GOLIATH: "Goliath Mech Armor" },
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
      if (want === "NONE") {
        if (have[slot] === EMPTY_SLOT[slot]) continue;
        return { slot, value: "NONE", have: have[slot], empty: false, price: 0 };
      }
      if (slot === "ARMOR") {
        // locker mode in this step: once the locker armor is on, the step's own armor has done its job
        const locker = step.settings && "lockerArmor" in step.settings ? step.settings.lockerArmor : readJson(SETTINGS_KEY, {}).lockerArmor;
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
    patchBot({ running: false, stepOnce: false, status: "Stopped: " + reason, campStoppedAt: Date.now() });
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

  // ---------- deciding what to click ----------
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
    const campRankNow = campaignOn() ? readRank(text) : null;
    const tourPending = !!campRankNow && campaignRank(campaignState(), campRankNow).tour < CAMPAIGN.tour.length;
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

    const savings = (readCredits(text) || 0) + (readBank(text) || 0);
    const rankHere = readRank(text);
    const expShown = text.match(/Exp\.\s*([\d,]+)\s*\/\s*([\d,]+)/);
    const expReady = !!expShown && Number(expShown[1].replace(/,/g, "")) >= Number(expShown[2].replace(/,/g, ""));
    if (BOT.autoPromote && !s.promotePending && (BOT.promotionReadyPattern.test(text) || expReady) &&
        (!BOT.promoteFromRank || (!!rankHere && rankHere === BOT.promoteFromRank)) &&
        (s.searchesAtRank || 0) >= BOT.searchesPerRank &&
        (s.deathsAtRank || 0) <= BOT.promoteMaxDeaths && savings >= BOT.promoteMinSavings &&
        (!s.promoteTriedAt || Date.now() - s.promoteTriedAt > 10 * 60000)) {
      patchBot({ promotePending: true });
      s.promotePending = true;
    }

    // Item found while searching
    const pick = btn("pickUp"), leave = btn("leave");
    if (pick || leave) {
      if (BOT.pickUpItems && pick) return go(pick, L.pickUp);
      if (leave) return go(leave, L.leave);
      return go(pick, L.pickUp);
    }

    // Dead: wait out stasis, then ask once a minute
    if ((b = btn("stasis"))) {
      const seen = s.stasisSeenAt || Date.now();
      if (!s.stasisSeenAt) {
        // A new death. One from an enemy POWER HIT (rare: one hit x the top of its damage range) is bad luck that better
        // gear barely changes, so it doesn't count toward the brake or the promotion rule.
        const powerDeath = /\*\*POWER HIT\*\*\s*\n?\s*The .+? hits you with[\s\S]{0,300}has killed you/.test(text);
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
      const avoid = enemy && (BOT.alwaysRunFrom || []).some((n) => n.toLowerCase() === enemy.toLowerCase());
      // a fight your weapon can barely scratch: not worth the clicks
      const tooLong = f && f.rounds >= 3 && f.myN >= 3 && enemyHp != null &&
        (!myHit || enemyHp / myHit > (BOT.maxRounds || 20));
      const forData = !!BOT.fightForData;
      if (run && (avoid || (tooLong && !forData)) && !canFinish) return go(run, L.run);
      if (run && !healBlocked && !canFinish && !canOutlast && (danger || (losing && !forData) || low(BOT.runBelowPct))) return go(run, L.run);
      return go(b, L.attack);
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
      if (s.buyLifePending || s.campLife) {
        // one click, and only if the promotion went through (the rank on your card changed).
        // Campaign mode clicks again (up to five more times) while the newest line reads "You can still buy N more HP",
        // and also comes here by itself when the rank's HP is not all bought yet (s.campLife).
        const life = btn("buyLife"), rankNow = readRank(text);
        const promoted = !!s.promotedFrom && !!rankNow && rankNow !== s.promotedFrom;
        const n = s.buyLifeClicks || 0;
        const again = campaignOn() && n > 0 && n < 6 && /^You can still buy [\d,]+ more HP/.test(lastBoxLine(text));
        if (life && ((n === 0 && (promoted || s.campLife)) || again)) { patchBot({ buyLifeClicks: n + 1 }); return go(life, "Buy Life"); }
        patchBot({ buyLifePending: false, promotedFrom: null, buyLifeClicks: 0, campLife: null, campLifeBank: false });
      }
      const base = btn("base");
      if (base) return go(base, L.base);
    }

    // Wastelands
    if ((b = btn("search"))) {
      const bankTrip = BOT.bankKeep > 0 && BOT.bankTripAbove > 0 && credits !== null && credits > BOT.bankTripAbove && !bankFailed;
      if ((needsHeal && !healBlocked) || s.promotePending || bankTrip || need || tourPending || s.campLife) {
        const base = btn("base");
        if (base) return go(base, L.base);
      }
      return go(b, L.search, { search: true });
    }

    // Main base
    if (campaignOn()) {
      // the tour of the base pages comes before everything else at base (and inside the Barracks)
      const t = campaignTourClick(docs, text);
      if (t) return go(t.el, t.label);
    }
    if ((b = btn("wastelands"))) {
      const bankNow = readBank(text) || 0;
      if (campaignState().finished && campaignFinished(text)) {
        return { stop: "campaign finished: every rank up to this one is recorded. Export the log from the Tampermonkey menu.", now: true };
      }
      if (campaignOn() && s.campLife && !need && !s.promotePending) {
        // the rank's HP is not all bought: fetch the money, then the training center
        if (credits !== null && credits < s.campLife && bankNow > 0 && !s.campLifeBank) {
          const bankBtn = btn("bank");
          if (bankBtn) { patchBot({ withdrawFor: s.campLife, campLifeBank: true }); return go(bankBtn, "Buy Life: bank"); }
        }
        const t = btn("training");
        if (t) return go(t, L.training);
        patchBot({ campLife: null, campLifeBank: false });
      }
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
      if (s.promotePending && !need) {
        if (BOT.promoteCash > 0 && credits !== null && credits < BOT.promoteCash && bankNow > 0 && !s.promoteCashTried) {
          const bankBtn = btn("bank");
          if (bankBtn) {
            patchBot({ withdrawFor: BOT.promoteCash, promoteCashTried: true });
            return go(bankBtn, "Promotion: bank (money for Buy Life)");
          }
        }
        const t = btn("training");
        if (t) return go(t, L.training);
        patchBot({ promotePending: false, promoteCashTried: false });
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
      if (s.promotePending) {
        const t = btn("training");
        if (t) return go(t, L.training);
        patchBot({ promotePending: false });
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
        if (sell && form && form.elements.ACT && sell.tagName === "A" && /setAct\(\s*['"]SELL/i.test(sell.getAttribute("href") || "")) {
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
      if (s.promotePending && !shop) patchBot({ promotePending: false, promoteTriedAt: Date.now() }); // no PROMOTION button here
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
      locker: (() => { const a = readJson(SETTINGS_KEY, {}).lockerArmor; return a ? { armor: a, failed: localStorage.getItem(LOCKER_FAILED_KEY) === a, bought: !!wornName("ARMOR", a) } : null; })(),
      plan: P ? { id: P.plan.id, step: P.st.index, of: P.plan.steps.length, name: P.step ? P.step.name || null : "done",
        gearSince: P.st.gearSince, skipped: P.st.skipped || null } : null,
      settings: readJson(SETTINGS_KEY, {}),
      campaign: campaignOn() ? { note: s.campNote || null, state: campaignState() } : null,
    });
    lastStatusAt = Date.now();
  }
  function handleCommand() {
    const c = readJson(COMMAND_KEY, null);
    if (!c || !c.id || c.id === localStorage.getItem(COMMAND_DONE_KEY)) return;
    localStorage.setItem(COMMAND_DONE_KEY, c.id);
    if (c.cmd === "start") patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Started remotely", deathLog: [] });
    else if (c.cmd === "stop") patchBot({ running: false, status: "Stopped remotely" });
    else if (c.cmd === "export") exportAll();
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
      if (cfg.stop) {
        cr.phase = "done";
        if (!C.finished) { C.finished = true; await campaignExport(C, rank + "-end"); }
      }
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
    applyLockerCarry(text);
    if (campaignOn() && outsideGame(docs)) {
      // the login or signup page: nothing here is the bot's business
      if (s.status !== "Waiting for you to log in") patchBot({ status: "Waiting for you to log in" });
      return 3000;
    }
    if ((await campaignStep(s, text)) === false) return 0;
    if (campaignOn() && s.rank && !rank && /^\s*Error:/m.test(text) && !docs.some((d) => d.forms && d.forms.length) && (s.backTries || 0) < 3) {
      // the game answered with a bare error page (seen live in the Dark Corner): the menu is dead until the
      // browser goes back one page
      patchBot({ backTries: (s.backTries || 0) + 1, status: "Back (the game answered with a bare error page)" });
      try { rootWin.history.back(); } catch (e) {}
      return 3000;
    }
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
      rank && rank !== s.rank ? { rank, searchesAtRank: 0, deathsAtRank: 0, deathLog: [], perHp: null, rankMaxHit: 0, promoteTriedAt: null } : {})));
    // Did the bot's last captcha answer work? (still on a captcha page = it was wrong)
    const onCaptcha = BOT.captchaPattern.test(text);
    if (s.captchaPending) {
      Object.assign(s, patchBot({ captchaPending: false, captchaFails: onCaptcha ? (s.captchaFails || 0) + 1 : 0,
        captchaSolved: (s.captchaSolved || 0) + (onCaptcha ? 0 : 1) }));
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
      if (campaignOn() && s.rank && (s.backTries || 0) < 3) {
        patchBot({ backTries: (s.backTries || 0) + 1, status: "Back (a page with no buttons I know)" });
        try { rootWin.history.back(); } catch (e) {}
        return 2500;
      }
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
    if (campaignOn() && s.rank && repeats >= 5 && repeats % 5 === 0 && (s.backTries || 0) < 3 && readEnemyHp(text) == null) {
      // the same click does nothing (a broken page, like the Dark Corner's error page): press Back
      patchBot({ backTries: (s.backTries || 0) + 1, repeats, lastSig: sig, status: `Back (${d.label} does nothing here)` });
      try { rootWin.history.back(); } catch (e) {}
      return 2500;
    }
    if (repeats === 1 && s.backTries) patchBot({ backTries: 0 });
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
  async function botLoop() {
    for (;;) {
      if (!isGameTab()) { try { await handleCheckinRequest(); } catch (e) {} await sleep(1000); continue; }
      try { handleAutostart(); } catch (e) {}
      try { campaignAutostart(); } catch (e) {}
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
    if (s.running) { patchBot({ running: false, status: "Stopped by you", campUserStop: true }); }
    else {
      try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (e) {}
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Starting", deathLog: [], campUserStop: false, campStoppedAt: null });
    }
    clearTitleAlert();
    refreshBadge();
  }
  function stepOnce() { patchBot({ stepOnce: true, status: "Stepping" }); }
  function resetCounters() { patchBot({ actions: 0, searches: 0, repeats: 0, healBlockedUntil: null }); refreshBadge(); }

  if (typeof GM_registerMenuCommand === "function" && isOwner) {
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
    const camp = campaignOn() ? ` · ${campaignState().finished ? "campaign finished" : s.campNote || "campaign on"}` : "";
    ui.status.textContent = `v${VERSION} · HP ${s.hp || "?"} · ${s.status || "Bot idle"} · ${s.actions || 0} actions${plan}${camp} · captcha letters: ${letters}`;
  }

  snapshot("load").then(() => {
    watchForUpdates();
    if (isOwner) {
      setTimeout(keepBadge, 300);
      setInterval(keepBadge, 1000);
      botLoop();
    }
  });
})();
