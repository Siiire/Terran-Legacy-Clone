// Terran Legacy Classic — Single-Player 1:1 Engine & Renderer (v3)
(function () {
  "use strict";

  const ACCOUNTS_KEY = "terran_legacy_accounts_v3";
  const LEGACY_V2_KEY = "terran_legacy_accounts_v2";
  const LEGACY_V1_KEY = "terran_legacy_local_save_v1";
  const D = window.TL_DATA;
  const CFG = D.config;

  // === HELPERS ===
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const fmtMoney = (n) => "$" + Number(Math.floor(n)).toFixed(2);
  const fmtInt = (n) => String(Math.floor(n));
  const fmtCommaInt = (n) => Math.floor(Number(n)).toLocaleString("en-US");

  // VERIFIED on the live Forbidden Armor Locker: $10000.00 and $8732500.00 have no commas,
  // $1,000,500,000.00 and up do. Its dropdown shows "$6200" (no comma, no cents).
  function fmtLockerCost(n, cents = true) {
    const val = Math.floor(Number(n));
    const digits = val >= 1e9 ? val.toLocaleString("en-US") : String(val);
    return "$" + digits + (cents ? ".00" : "");
  }

  // Matches live Contraband card formatting: <10,000 has no comma ($8900.00), >=10,000 has commas ($14,000.00)
  function fmtContrabandCost(n) {
    const val = Math.floor(Number(n));
    if (val >= 10000) {
      return "$" + val.toLocaleString("en-US") + ".00";
    }
    return "$" + val.toFixed(2);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // === VIP NAME FORMATTING PARSER ([C=color], [F=font], [B], [E]) ===
  // Case-insensitive; automatically closes any open tags at the end of the name.
  // Verified against Tom's FAQ example: [c=red][f=impact]Kid[e][b][c=AAAAFF]cool
  function sanitizeColor(raw) {
    const val = raw.trim();
    if (/^[0-9a-f]{6}$/i.test(val) || /^[0-9a-f]{3}$/i.test(val)) {
      return "#" + val;
    }
    if (/^#[0-9a-f]{3,6}$/i.test(val) || /^[a-z]{3,20}$/i.test(val)) {
      return val;
    }
    return null;
  }

  function sanitizeFont(raw) {
    const val = raw.trim();
    if (/^[a-z0-9 _-]{1,40}$/i.test(val)) {
      return val;
    }
    return null;
  }

  function formatMarineName(rawName, isVip) {
    const str = String(rawName || "");
    if (!isVip) return escapeHtml(str);

    const tokenRe = /\[(c=[^\]]+|f=[^\]]+|b|e)\]/gi;
    let out = "";
    let lastIdx = 0;
    let color = null;
    let font = null;
    let bold = false;

    const emitChunk = (chunk) => {
      if (!chunk) return;
      const safe = escapeHtml(chunk);
      const styles = [];
      if (color) styles.push(`color:${color}`);
      if (font) styles.push(`font-family:'${font}',sans-serif`);
      if (bold) styles.push("font-weight:bold");
      if (styles.length > 0) {
        out += `<span style="${styles.join(";")}">${safe}</span>`;
      } else {
        out += safe;
      }
    };

    let m;
    while ((m = tokenRe.exec(str)) !== null) {
      emitChunk(str.slice(lastIdx, m.index));
      const tag = m[1];
      const lower = tag.toLowerCase();
      if (lower === "b") {
        bold = true;
      } else if (lower === "e") {
        color = null;
        font = null;
        bold = false;
      } else if (lower.startsWith("c=")) {
        const parsedColor = sanitizeColor(tag.slice(2));
        if (parsedColor) color = parsedColor;
      } else if (lower.startsWith("f=")) {
        const parsedFont = sanitizeFont(tag.slice(2));
        if (parsedFont) font = parsedFont;
      }
      lastIdx = tokenRe.lastIndex;
    }
    emitChunk(str.slice(lastIdx));
    return out;
  }

  function stripNameTags(rawName) {
    return String(rawName || "").replace(/\[(c=[^\]]+|f=[^\]]+|b|e)\]/gi, "");
  }

  // === DYNAMIC GEAR LOOKUPS (INCLUDES VIP CUSTOM WEAPON & ARMOR) ===
  function getWeapon(id, playerState) {
    const st = playerState || state;
    if (id === "vip_custom_weapon" && st && st.vip && st.customWeaponName && st.customWeaponName.trim()) {
      const cw = CFG.vipCustomWeapon || { minDmg: 1050, maxDmg: 1950, hits: 1, targetType: "both", psiPenalty: false };
      return {
        id: "vip_custom_weapon",
        name: st.customWeaponName.trim(),
        shop: "custom",
        cost: 0,
        minDmg: cw.minDmg,
        maxDmg: cw.maxDmg,
        hits: cw.hits || 1,
        targetType: cw.targetType || "both",
        psiPenalty: Boolean(cw.psiPenalty),
        vip: true,
        isCustom: true,
        note: "Custom VIP Weapon"
      };
    }
    return D.weapons.find((w) => w.id === id) || D.weapons[0];
  }

  function getArmor(id, playerState) {
    const st = playerState || state;
    if (id === "vip_custom_armor" && st && st.vip && st.customArmorName && st.customArmorName.trim()) {
      const ca = CFG.vipCustomArmor || { armor: 160, halvesDamage: true };
      return {
        id: "vip_custom_armor",
        name: st.customArmorName.trim(),
        shop: "custom",
        cost: 0,
        armor: ca.armor,
        halvesDamage: Boolean(ca.halvesDamage),
        vip: true,
        isCustom: true,
        note: "Custom VIP Armor"
      };
    }
    return D.armors.find((a) => a.id === id) || D.armors[0];
  }

  function getItem(id) {
    if (!id) return null;
    return D.items.find((i) => i.id === id) || null;
  }

  function getRank(idx) {
    const safeIdx = Math.max(0, Math.min(idx, D.ranks.length - 1));
    return D.ranks[safeIdx];
  }

  // VERIFIED 1:1 pluralization quirk from live screenshots:
  // Singular: "1 hour", "1 minute", "1 second"
  // Plural:   "X hours", "X minutess" (authentic double-s!), "X seconds"
  // VERIFIED spacing of the original stasis lines: empty slots for days, hours and minutes
  // stay as spaces, and seconds after minutes get "and" plus two spaces:
  //   "You can not play for   5 minutess ."   "...for   4 minutess and  9 seconds."
  //   "...for    10 seconds."
  function stasisDuration(totalSec) {
    totalSec = Math.max(0, Math.ceil(totalSec));
    const d = Math.floor(totalSec / 86400), h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60;
    // VERIFIED: "1 minute", but "4 minutess". Seconds were never seen as 1.
    const D = d ? `${d} days` : "", H = h ? `${h} hours` : "", M = m ? `${m} ${m === 1 ? "minute" : "minutess"}` : "";
    const S = s ? `${D || H || M ? "and  " : ""}${s} seconds` : "";
    return `${D} ${H} ${M} ${S}`;
  }

  function formatDurationOriginal(totalSec) {
    totalSec = Math.max(0, Math.ceil(totalSec));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const parts = [];
    if (hrs > 0) parts.push(`${hrs} ${hrs === 1 ? "hour" : "hours"}`);
    if (mins > 0 || hrs > 0) {
      parts.push(`${mins} ${mins === 1 ? "minute" : "minutess"}`);
    }
    if (secs > 0 || parts.length === 0) {
      const secStr = `${secs} ${secs === 1 ? "second" : "seconds"}`;
      if (parts.length > 0) {
        return parts.join(", ") + ` and ${secStr}`;
      }
      return secStr;
    }
    return parts.join(", ") + " ";
  }

  // Exact stasis rapid-click easter-egg sequence (VERIFIED 1:1)
  const STASIS_SPAM_LINES = [
    "What are you? Some kind of tough-guy?",
    "Join the army they said",
    "See the world they said",
    "I would rather be sailing",
    "Maybe if you click enough, you'll ressurect!",
    "Maybe if you click enough, you'll ressurect!",
    "What are you? Retarded?"
  ];

  // === ACCOUNTS & STATE ===
  function nextCaptchaTurnThreshold() {
    return randInt(CFG.captchaTurnMin || 780, CFG.captchaTurnMax || 820);
  }

  function createDefaultState(userId, name, password) {
    const startRank = D.ranks[0];
    return {
      version: 3,
      userId: userId || "marine",
      password: password || "",
      name: name || userId || "Marine",
      rankIndex: 0,
      credits: 50, // VERIFIED
      bank: 0,
      hp: startRank.startHp || startRank.maxHpCap, // VERIFIED: 45 at Recruit, below the 65 cap
      maxHp: startRank.startHp || startRank.maxHpCap,
      weaponId: "std_weapon", // VERIFIED: "Standard Weapon"
      armorId: "std_armor",   // VERIFIED: "Standard Armor"
      itemId: null,
      exp: 0,
      kills: 0,
      deaths: 0,
      vip: Boolean(CFG.vipEnabled),
      customWeaponName: "",
      customArmorName: "",
      location: "base", // base | wastelands | combat | hospital | bobs | contraband | armor | forbidden | training | bank | barracks | casino | stasis
      stasisUntil: 0,
      stasisSpamCount: 0,
      stasisLastClickMs: 0,
      ericaLockoutUntil: 0,
      activeEnemy: null,
      pendingDrop: null, // { itemId } while the item-find page is open
      bankHistory: [],
      newsLog: [
        "Terran Legacy Classic (Local Edition) initialized.",
        "Tip: Always bank your credits before entering the Wastelands."
      ],
      logs: [
        { text: "You are in the colony.", color: "white" }
      ],
      textSidebars: false,
      showFlirtPanel: false,
      showBankHistory: false,
      turnsSinceCaptcha: 0,
      nextCaptchaTurns: nextCaptchaTurnThreshold(),
      stasisSelf: false,
      arenaWaiting: false,
      lastRegenMs: Date.now()
    };
  }

  let accounts = {};
  let activeUserId = null;
  let state = null;
  let screenMode = "login";   // "login" | "captcha" | "game"
  let loginSubView = "login"; // "login" | "create" | "info"
  let captchaCode = "";
  let captchaMessage = "";
  let captchaNextScreen = "game";

  function applyCustomGearSync(acct) {
    if (!acct) return;
    if (acct.vip) {
      if (acct.customWeaponName && acct.customWeaponName.trim()) {
        acct.weaponId = "vip_custom_weapon";
      } else if (acct.weaponId === "vip_custom_weapon") {
        acct.weaponId = "fists";
      }
      if (acct.customArmorName && acct.customArmorName.trim()) {
        acct.armorId = "vip_custom_armor";
      } else if (acct.armorId === "vip_custom_armor") {
        acct.armorId = "none";
      }
    } else {
      if (acct.weaponId === "vip_custom_weapon") acct.weaponId = "fists";
      if (acct.armorId === "vip_custom_armor") acct.armorId = "none";
    }
  }

  function loadAccounts() {
    accounts = {};
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          accounts = parsed;
        }
      }
      // Migrate v2 accounts seamlessly
      if (Object.keys(accounts).length === 0) {
        const v2Raw = localStorage.getItem(LEGACY_V2_KEY);
        if (v2Raw) {
          const v2 = JSON.parse(v2Raw);
          if (v2 && typeof v2 === "object") {
            for (const [uid, acct] of Object.entries(v2)) {
              accounts[uid] = Object.assign(createDefaultState(uid, acct.name, acct.password), acct, { version: 3, userId: uid });
            }
            saveAccounts();
          }
        }
      }
      // Migrate v1 single-character save cleanly
      if (Object.keys(accounts).length === 0) {
        const v1Raw = localStorage.getItem(LEGACY_V1_KEY);
        if (v1Raw) {
          const v1 = JSON.parse(v1Raw);
          if (v1 && typeof v1.name === "string") {
            const uid = v1.name.toLowerCase().replace(/[^a-z0-9_.-]/g, "") || "marine";
            accounts[uid] = Object.assign(createDefaultState(uid, v1.name, ""), v1, { version: 3, userId: uid });
            saveAccounts();
          }
        }
      }
    } catch (e) {
      console.warn("Account load failed:", e);
    }

    if (Object.keys(accounts).length === 0) {
      accounts["marine"] = createDefaultState("marine", "Marine", "");
      saveAccounts();
    }
  }

  function saveAccounts() {
    try {
      if (state) {
        accounts[activeUserId] = state;
      }
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (e) {
      console.warn("Account save failed:", e);
    }
  }

  function log(text, color = "white", isHtml = false) {
    if (!state) return;
    state.logSeq = (state.logSeq || 0) + 1;
    state.logs.push({ text, color, isHtml, seq: state.logSeq });
    if (state.logs.length > 60) {
      state.logs = state.logs.slice(-60);
    }
  }

  function addNews(text, isHtml = false) {
    if (!state) return;
    const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    state.newsLog.unshift({ text: `[${stamp}] ${text}`, isHtml });
    if (state.newsLog.length > 25) state.newsLog.pop();
  }

  // === ANTI-BOT CAPTCHA ===
  function generateCaptchaCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const len = CFG.captchaLength || 8;
    let out = "";
    for (let i = 0; i < len; i++) {
      out += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    return out;
  }

  function drawCaptchaCanvas(code) {
    const canvas = document.getElementById("tl-captcha-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#484a5e";
    ctx.fillRect(0, 0, w, h);

    const rings = [
      { inset: 7,  color: "#6b5a7d" },
      { inset: 11, color: "#526a59" },
      { inset: 15, color: "#786958" },
      { inset: 19, color: "#5b5c74" },
      { inset: 23, color: "#687a58" },
      { inset: 27, color: "#7e6858" }
    ];
    ctx.lineWidth = 2;
    for (const r of rings) {
      ctx.strokeStyle = r.color;
      ctx.strokeRect(r.inset, r.inset, w - r.inset * 2, h - r.inset * 2);
    }

    ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }

    ctx.font = "bold 20px 'Courier New', monospace";
    ctx.textBaseline = "middle";
    const startX = 34;
    const stepX = 26;
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      const jitterY = randInt(-2, 2);
      const x = startX + i * stepX + randInt(-1, 1);
      const y = Math.floor(h / 2) + jitterY;

      ctx.fillStyle = "#181a24";
      ctx.fillText(ch, x + 2, y + 2);
      ctx.fillStyle = "#d9deeb";
      ctx.fillText(ch, x, y);
    }
  }

  function triggerCaptcha(reasonMessage) {
    if (!CFG.captchaEnabled) {
      screenMode = "game";
      render();
      return;
    }
    captchaCode = generateCaptchaCode();
    captchaMessage = reasonMessage || "";
    captchaNextScreen = "game";
    screenMode = "captcha";
    render();
  }

  function submitCaptcha() {
    const inp = document.getElementById("tl-captcha-input");
    if (!inp) return;
    const typed = inp.value.trim().toUpperCase().replace(/\s+/g, "");
    if (typed === captchaCode) {
      state.turnsSinceCaptcha = 0;
      state.nextCaptchaTurns = nextCaptchaTurnThreshold();
      captchaMessage = "";
      screenMode = captchaNextScreen;
      checkStasisTransition(false);
      saveAccounts();
      render();
    } else {
      captchaMessage = "Incorrect code. Please try again.";
      captchaCode = generateCaptchaCode();
      render();
    }
  }

  function recordTurn() {
    // lines waiting for this marine (a bank transfer sent to yourself) appear on the next page, as in the original
    if (state && state.pendingNotices && state.pendingNotices.length) {
      state.pendingNotices.forEach((line) => log(line, "white"));
      state.pendingNotices = [];
    }
    // v3.46.1: credited on its own, not only when the notice lines are still waiting (see attemptLogin)
    if (state && state.pendingSelfCredit) { state.bank += state.pendingSelfCredit; state.pendingSelfCredit = 0; }
    if (!state || !CFG.captchaEnabled) return false;
    state.turnsSinceCaptcha = (state.turnsSinceCaptcha || 0) + 1;
    const limit = state.nextCaptchaTurns || 800;
    if (state.turnsSinceCaptcha >= limit) {
      saveAccounts();
      triggerCaptcha("");
      return true;
    }
    return false;
  }

  // === LOGIN / CHARACTER MANAGEMENT ===
  function attemptLogin(userIdRaw, password, useTextSidebars) {
    const uid = (userIdRaw || "").trim().toLowerCase();
    if (!uid) {
      setLoginFeedback("Please enter a User ID.", false);
      return;
    }
    const acct = accounts[uid];
    if (!acct) {
      setLoginFeedback(`User ID "${userIdRaw.trim()}" not found. Click "Create a new character" first.`, false);
      return;
    }
    if ((acct.password || "") !== (password || "")) {
      setLoginFeedback("Incorrect password.", false);
      return;
    }

    activeUserId = uid;
    state = Object.assign(createDefaultState(uid, acct.name, acct.password), acct);
    if (CFG.vipEnabled && !state.vip) state.vip = true;
    state.textSidebars = Boolean(useTextSidebars);
    // lines that arrived while this marine was away (bank transfers): shown on the first page, as in the original
    (state.pendingNotices || []).forEach((line) => log(line, "white"));
    state.pendingNotices = [];
    // v3.46.1: a transfer to yourself that was still waiting when you logged out or reloaded is credited here.
    // Before, the lines were shown and cleared and the amount was lost (against DIFFERENCES.md, A3).
    if (state.pendingSelfCredit) { state.bank = (state.bank || 0) + state.pendingSelfCredit; state.pendingSelfCredit = 0; }
    accounts[uid] = state;
    saveAccounts();

    if (CFG.captchaEnabled && CFG.captchaOnLogin) {
      triggerCaptcha("");
    } else {
      screenMode = "game";
      checkStasisTransition(false);
      render();
    }
  }

  function createCharacter(userIdRaw, marineNameRaw, password, vipChecked) {
    const uid = (userIdRaw || "").trim().toLowerCase();
    const marineName = (marineNameRaw || "").trim() || (userIdRaw || "").trim();
    if (!uid || !/^[a-z0-9_.-]{2,24}$/.test(uid)) {
      setLoginFeedback("User ID must be 2–24 letters, numbers, or _ . -", false);
      return;
    }
    if (accounts[uid]) {
      setLoginFeedback(`User ID "${uid}" already exists. Choose another or log in.`, false);
      return;
    }
    const newAcct = createDefaultState(uid, marineName.slice(0, 64), password || "");
    newAcct.vip = Boolean(vipChecked || CFG.vipEnabled);
    accounts[uid] = newAcct;
    saveAccounts();
    loginSubView = "login";
    render();
    const uidInput = document.getElementById("tl-login-uid");
    if (uidInput) uidInput.value = uid;
    setLoginFeedback(`Marine "${stripNameTags(newAcct.name)}" created! Enter your credentials and click Login.`, true);
  }

  function logoutToTitle() {
    saveAccounts();
    activeUserId = null;
    state = null;
    screenMode = "login";
    loginSubView = "login";
    render();
  }

  function setLoginFeedback(msg, isOk) {
    const el = document.getElementById("tl-login-msg");
    if (!el) return;
    el.textContent = msg;
    el.className = "tl-login-msg" + (isOk ? " ok" : "");
  }

  // === STASIS & PASSIVE REGEN TICK ===
  function checkStasisTransition(manualClick) {
    if (!state) return false;
    if (state.location !== "stasis" && state.stasisUntil === 0) return false;
    const now = Date.now();
    if (now < state.stasisUntil && state.stasisSelf) {
      // The 30 seconds for attacking yourself (see arenaAttack). CLONE'S OWN: in the original a click here leads
      // straight to the hospital; what a waiting click would print was therefore never seen. Only the time is shown.
      if (manualClick) log(`You can not play for ${stasisDuration((state.stasisUntil - now) / 1000)}.`, "white");
      state.location = "stasis";
      return true;
    }
    if (now < state.stasisUntil) {
      if (manualClick) {
        const rem = (state.stasisUntil - now) / 1000;
        // VERIFIED from two live sessions (30+ clicks): the count lasts the whole stasis (no
        // time limit; a click 3 minutes later carried on), and resets only on a new death.
        // Clicks 1-3: "You are dead right now."; clicks 4-10: the seven lines. After the
        // seventh line the count drops to -2, so later rounds are 5 x "dead" + the 7 lines.
        state.stasisSpamCount = (state.stasisSpamCount || 0) + 1;
        state.stasisLastClickMs = now;
        if (state.stasisSpamCount <= 3) {
          log("You are dead right now.", "white");
        } else {
          const idx = state.stasisSpamCount - 4;
          log(STASIS_SPAM_LINES[idx], "grey");
          if (idx >= STASIS_SPAM_LINES.length - 1) state.stasisSpamCount = -2;
        }
        log(`You can not play for ${stasisDuration(rem)}.`, "white");
      }
      state.location = "stasis";
      return true;
    } else if (state.stasisUntil > 0 && state.stasisSelf) {
      // VERIFIED (2026-12-16): out of the 30 seconds for attacking yourself you stand in the hospital with health
      // and credits as they were, and no "found and revived" line.
      state.stasisUntil = 0;
      state.stasisSelf = false;
      state.location = "hospital";
      saveAccounts();
      return false;
    } else if (state.stasisUntil > 0) {
      const robbed = Math.floor(state.credits * CFG.deathCreditLossRatio);
      state.credits = Math.max(0, state.credits - robbed);
      state.stasisUntil = 0;
      state.stasisSpamCount = 0;
      state.stasisLastClickMs = 0;
      state.hp = Math.max(1, state.maxHp - 1);
      state.activeEnemy = null;
      state.pendingDrop = null;
      state.location = "hospital";
      log("You have been found and revived, but you find that you have been robbed.", "white");
      saveAccounts();
      return false;
    }
    return false;
  }

  function tickRegenAndTimers() {
    if (screenMode !== "game" || !state) return;
    const now = Date.now();
    let dirty = false;

    const item = getItem(state.itemId);
    // VERIFIED live (Poor Rejuvenator and Rejuvenator, 2026-12-17): no healing in the MP Arena, neither in a fight nor
    // while waiting in the list. The else branch keeps the clock at "now", so nothing is paid out on leaving either.
    if (item && item.effect === "regen" && state.location !== "stasis" && state.location !== "mp_arena" && state.hp > 0 && state.hp < state.maxHp) {
      // v3.46.1: the regeneration clock is its own (lastRegenMs) and only moves on by the whole seconds that were
      // paid out. Before, every save set the shared clock back to "now", so clicking faster than once a second
      // (any fight) kept a full second from ever passing and the item never healed.
      const elapsedSec = Math.floor((now - (state.lastRegenMs || now)) / 1000);
      if (elapsedSec >= 1) {
        const healAmt = elapsedSec * item.value;
        state.hp = Math.min(state.maxHp, state.hp + healAmt);
        state.lastRegenMs = (state.lastRegenMs || now) + elapsedSec * 1000;
        dirty = true;
      }
    } else {
      state.lastRegenMs = now;
    }

    if (dirty) {
      saveAccounts();
      render();
    }
  }

  // === NAVIGATION ===
  function go(loc) {
    if (checkStasisTransition(false)) {
      render();
      return;
    }
    if (recordTurn()) return;

    state.showFlirtPanel = false;
    state.showBankHistory = false;
    if (loc !== "mp_arena") state.arenaWaiting = false; // ASSUMED: walking out of the arena ends the wait

    if (loc === "mp_arena") {
      if (state.rankIndex < (CFG.mpArenaUnlockRankIndex != null ? CFG.mpArenaUnlockRankIndex : 5)) {
        log("The guard looks at your rank and laughs ''I can't let you in unless you're a commander or better''. You walk back to the colony.", "white"); // VERIFIED wording, two single quotes each side
        state.location = "base";
        log("You are in the colony.", "white");
      } else {
        // VERIFIED live at Sergeant (2026-12-14): whatever the guard says about commanders, a Sergeant gets in.
        state.location = "mp_arena";
        log("You look into the Multi-Player Arena.", "white");
      }
      saveAccounts();
      render();
      return;
    }

    if (loc === "dark_corner") {
      if (state.rankIndex < CFG.darkCornerUnlockRankIndex) {
        log("There is nothing here...", "white");
        state.location = "base";
        log("You are in the colony.", "white");
      } else {
        // VERIFIED live at Sergeant (2026-12-14) and at Corporal (2026-12-15): the Dark Corner is a bounty service, not a way into the
        // Forbidden Armor Locker (that is only reached through the cave in the Wastelands).
        state.location = "dark_corner";
        log("A shady looking gentleman walks up to you...", "white");
        log("Man: I specialize in having people.. removed. Would you be interested in... my services?", "white");
      }
      saveAccounts();
      render();
      return;
    }

    state.location = loc;
    if (loc === "base") {
      state.pendingDrop = null;
      log("You are in the colony.", "white");
    } else if (loc === "wastelands") {
      log("You are in the wastelands.", "white");
    } else if (loc === "hospital") {
      log("Welcome to the hospital.", "white");
      const missing = Math.max(0, state.maxHp - state.hp);
      if (missing > 0) {
        log(`A full healing injection will cost ${hospitalCost(missing)} credits`, "white");
      } else {
        log("You are already at full health.", "white");
      }
    } else if (loc === "bobs") {
      log("Welcome to Bob's Guns. motto: If we don't got it, it ain't lethal!", "white");
    } else if (loc === "armor") {
      log("Welcome to the armor shop.", "white");
    } else if (loc === "training") {
      log("Welcome to the training center. May I take your order?", "white");
    } else if (loc === "bank") {
      log("Welcome to the First Federal Bank.", "white");
      log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
    } else if (loc === "barracks") {
      log("Welcome to George's Bar. Choose your poison.", "white");
    } else if (loc === "casino") {
      log("Welcome to the Vespene Nugget.. Loosest slots in town!", "white");
    }

    saveAccounts();
    render();
  }

  // === WASTELANDS & COMBAT ===
  // Enemies measured in live logs, per rank. Used instead of the scaling formula when present.
  // VERIFIED: HP = the species' base HP x (rank index + 1), rounded down; it does not
  // depend on the enemy's level. Damage depends on the enemy's level, not your rank.
  function spawnObservedEnemy(pool, rankIdx) {
    const total = pool.reduce((sum, e) => sum + e.weight, 0);
    let r = Math.random() * total;
    let e = pool[0];
    for (const cand of pool) {
      r -= cand.weight;
      if (r <= 0) { e = cand; break; }
    }
    const sp = (D.enemySpecies || {})[e.species] || {};
    const hp = Math.floor((sp.baseHp || e.hp || 10) * (rankIdx + 1));
    const dmg = (sp.damageByLevel && sp.damageByLevel[e.level]) || e.dmg || [1, 3];
    return {
      id: sp.id || e.id,
      name: `Level ${e.level} ${e.species}`,
      unitType: sp.unitType || e.unitType || "Ground",
      weapon: sp.weapon || e.weapon,
      armorName: sp.armorName || e.armorName,
      hasEnergyShield: !!sp.hasEnergyShield, // VERIFIED: Zealots halve your damage after armor
      hp,
      maxHp: hp,
      minDmg: dmg[0],
      maxDmg: dmg[1],
      armorFlat: sp.armor != null ? sp.armor : 0,
      expReward: randInt(e.exp[0], e.exp[1]),
      creditReward: randInt(e.credits[0], e.credits[1]),
      boss: false
    };
  }

  // A measured species' roll at a level. Levels above the highest measured one are a GUESS that
  // continues the pattern: each level adds the step between the last two measured levels, or, with
  // one measured level, 70% of its top roll (measured steps: Overlord 17 on a top of 24, Mutalisk 18
  // on 26, Zealot 14 on 19). This keeps a higher level from hitting weaker than a lower one.
  function speciesDamage(sp, level) {
    const t = sp.damageByLevel;
    if (!t) return null;
    if (t[level]) return t[level];
    const known = Object.keys(t).map(Number).sort((x, y) => x - y);
    const top = known[known.length - 1];
    if (level < top) {
      // A level between two measured ones (or below the first): go in a straight line between the neighbours
      // instead of jumping to the next measured level up.
      const hi = known.find((k) => k >= level), lo = [...known].reverse().find((k) => k <= level);
      if (lo == null) return t[hi];
      const f = (level - lo) / (hi - lo);
      return [Math.round(t[lo][0] + (t[hi][0] - t[lo][0]) * f), Math.round(t[lo][1] + (t[hi][1] - t[lo][1]) * f)];
    }
    const last = t[top], before = t[known[known.length - 2]];
    // One step for both ends (the average of the two), so the spread of the last measured level is kept.
    // Separate steps let a small-sample difference narrow the range level after level (Zealot: 131-131 at Level 9).
    const step = before
      ? ((last[0] - before[0]) + (last[1] - before[1])) / 2 / (top - known[known.length - 2])
      : Math.round(last[1] * 0.7);
    const shift = Math.round(step * (level - top));
    return [last[0] + shift, last[1] + shift];
  }

  function spawnEnemyForRank(rankIdx) {
    const observed = D.rankEnemyPools && D.rankEnemyPools[rankIdx];
    if (observed && observed.length) return spawnObservedEnemy(observed, rankIdx);
    const rank = getRank(rankIdx);
    const tier = rank.enemyTier;
    const pool = D.enemyTemplates.filter((e) => tier >= e.minTier && tier <= e.maxTier);
    const totalWeight = pool.reduce((sum, e) => sum + e.weight, 0);
    let r = Math.random() * totalWeight;
    let tmpl = pool[0];
    for (const cand of pool) {
      r -= cand.weight;
      if (r <= 0) {
        tmpl = cand;
        break;
      }
    }

    const span = Math.max(1, tier - tmpl.minTier);
    let level = Math.max(1, Math.min(9, Math.floor(span / 2) + randInt(1, 2)));
    if (tmpl.id === "zerg_deity") {
      level = randInt(1, 3);
    } else if (tier >= 23 && !tmpl.boss) {
      level = 9;
    }

    let maxHp, minDmg, maxDmg, armorFlat, expReward;
    {
      const effectiveTier = Math.max(0, tier - tmpl.minTier * 0.45);
      maxHp = Math.max(25, Math.round(tmpl.baseHp * Math.pow(tmpl.hpScale, effectiveTier) * (0.9 + Math.random() * 0.2)));
      const avgDmg = tmpl.baseDmg * Math.pow(tmpl.dmgScale, effectiveTier);
      minDmg = Math.max(2, Math.round(avgDmg * 0.72));
      maxDmg = Math.max(minDmg + 2, Math.round(avgDmg * 1.28));
      armorFlat = Math.round(tmpl.armorFlat * (1 + effectiveTier * 0.12));

      const baseExpForRank = rank.expNext > 0 ? rank.expNext / (16 + rankIdx * 10) : 1120000;
      expReward = Math.max(45, Math.round(baseExpForRank * tmpl.expMult * (0.92 + Math.random() * 0.16)));
    }

    // Species measured live keep their verified rules at every rank: HP = base x (rank + 1)
    // (this also gives the 200-HP Level 2 Overlord seen at Specialist), real armor, weapon
    // names, and level damage where measured. Other species keep the old estimates.
    // GUESS past Specialist: about half the Dragoons are the "Wounded Dragoon" species (71 of 149 at
    // Specialist), which is a species of its own at full health - not a random wounded state.
    let speciesName = tmpl.species;
    if (speciesName === "Dragoon" && Math.random() < 0.48) speciesName = "Wounded Dragoon";
    const sp = (D.enemySpecies || {})[speciesName] || (D.enemySpecies || {})[tmpl.statsFrom];
    let weaponName = tmpl.weapon, armorName = tmpl.armorName;
    if (sp) {
      maxHp = Math.floor(sp.baseHp * (rankIdx + 1));
      armorFlat = sp.armor;
      weaponName = sp.weapon;
      armorName = sp.armorName;
      if (sp.hasEnergyShield != null) tmpl = Object.assign({}, tmpl, { hasEnergyShield: sp.hasEnergyShield });
      const dl = speciesDamage(sp, level);
      if (dl) { minDmg = dl[0]; maxDmg = dl[1]; }
    }

    const creditReward = Math.max(
      10,
      Math.round(rank.creditBase + (Math.random() - 0.5) * rank.creditSpread)
    );

    const curHp = maxHp; // enemies always start at full health
    const displayName = `Level ${level} ${speciesName}`;

    return {
      id: tmpl.id,
      name: displayName,
      unitType: tmpl.unitType,
      weapon: weaponName,
      armorName: armorName,
      hasEnergyShield: tmpl.hasEnergyShield,
      hp: curHp,
      maxHp,
      minDmg,
      maxDmg,
      armorFlat,
      expReward,
      creditReward,
      boss: tmpl.boss
    };
  }

  function rollWeightedItem() {
    const seenOnly = CFG.itemDropOnlySeen !== false && D.items.some((it) => it.seen);
    // minRankIndex: a kind that first dropped at a higher rank than the common four (MEASURED: the two "uncommon"
    // permanent kinds first appeared at Master Sergeant) is left out below that rank.
    const ranked = D.items.filter((it) => it.minRankIndex == null || state.rankIndex >= it.minRankIndex);
    const pool = seenOnly ? ranked.filter((it) => it.seen) : ranked;
    const total = pool.reduce((s, it) => s + it.weight, 0);
    let r = Math.random() * total;
    for (const it of pool) {
      r -= it.weight;
      if (r <= 0) return it;
    }
    return pool[0];
  }

  // VERIFIED (Official FAQ + live confirmation):
  // SEARCH rolls between a monster encounter and a lucky Wastelands find (VISA card or item).
  function searchWastelands() {
    if (checkStasisTransition(false)) return render();
    if (recordTurn()) return;
    state.pendingDrop = null;

    // MEASURED/VERIFIED (Dec 2026): most searches are fights; the rest are these finds.
    const who = stripNameTags(state.name);
    const finds = [
      { chance: CFG.searchVisaCardChance, run: () => {
        // MEASURED (68 finds): 31-99 at Recruit, 60-199 at Private, 104-266 at Private First Class
        // = 30-100 credits x (rank index + 1)
        const found = randInt(30 * (state.rankIndex + 1), 100 * (state.rankIndex + 1));
        state.credits += found;
        log("You see a plastic card sticking out of the ground, and pick it up.", "grey");
        log(`It has the strange word VISA written on it. You feel ${found} credits richer!`, "grey");
      } },
      { chance: CFG.searchAmexChance, run: () => { // VERIFIED text; gives nothing
        log("You see a plastic card sticking out of the ground, and pick it up.", "grey");
        log("It has the strange words American Express written on it.", "grey");
        log(`${who}: Aw crap! No one takes these things!`, "grey");
      } },
      { chance: CFG.searchSignChance, run: () => { // VERIFIED text (typos are the original's); costs nothing
        log("If you see this. Stop Reading. This is not for you.", "grey");
        log("Of Course, You're still reading. Stop it. Just stop.", "grey");
        log(`${who}: And thats when I lost my leg. Readint that stupid sign.`, "grey");
      } },
      { chance: CFG.searchCaveChance, run: () => { // VERIFIED: leads into the Forbidden Armor Locker, at any rank
        log("You see the entrance to a cave on a hillside and finding yourself tired, you step in", "white");
        log("You find yourself inside the <i>Forbidden Armor Locker</i>. (strangely, the exit is to the town)", "white", true);
        // VERIFIED wording of the live News (2026-12-16): "<name> has found the Forbidden Armor Locker."
        addNews(`${formatMarineName(state.name, state.vip)} has found the Forbidden Armor Locker.`, true);
        state.location = "forbidden";
        return true;
      } },
      // VERIFIED wording and flow (Staff Sergeant, 2026-12-15): the find is its own page with the menu
      // Pickup / Use Current Item / Wastelands / Base. Nothing times out.
      { chance: state.rankIndex >= (CFG.itemDropMinRankIndex != null ? CFG.itemDropMinRankIndex : 6) ? CFG.searchItemFindChance : 0, run: () => {
        const drop = rollWeightedItem();
        state.pendingDrop = { itemId: drop.id };
        const held = getItem(state.itemId);
        // VERIFIED from the page's HTML (2026-12-17): this line is in <font color="blue">, the question after it is not
        log(`You have found a ${drop.rarity || "rare"} ${drop.name}.`, "blue");
        log(`Will you pickup the ${drop.name} or ignore it?` +
          (held ? ` (You already have a ${held.name}. You can only carry one item.)` : ""), "white");
        state.location = "item_find";
        return true;
      } }
    ];
    let roll = Math.random();
    for (const f of finds) {
      roll -= f.chance || 0;
      if (roll < 0) {
        const leftWastelands = f.run();
        if (!leftWastelands) log("You are in the wastelands.", "white");
        saveAccounts();
        render();
        return;
      }
    }

    const enemy = spawnEnemyForRank(state.rankIndex);
    state.activeEnemy = enemy;
    state.location = "combat";
    log(`You encounter a ${enemy.name}!`, "white");
    saveAccounts();
    render();
  }

  // ===== COMBAT RULES (VERIFIED from ~2,000 live attacks, Dec 2026) =====
  // Every attack rolls damage, the target's armor is subtracted, and 0 or less is
  // shown as a miss: there is no separate chance to miss. A power hit multiplies
  // the damage that got through armor.
  function calcEnemyHitOnPlayer(enemy, fleeing) {
    const armor = getArmor(state.armorId);
    const item = getItem(state.itemId);
    const raw = randInt(enemy.minDmg, enemy.maxDmg);
    let dmg = raw - armor.armor;
    // VERIFIED (Level 1 Energy Shield, 238 hits): subtract the armor, then halve, rounded
    // down - but only in a fight round. A hit while you run away only loses the flat armor.
    if (armor.halvesDamage && !fleeing && dmg > 0) dmg = Math.floor(dmg / 2);
    if (dmg <= 0) return { dmg: 0, isPower: false, miss: true };
    // MEASURED: rare (about 0.4% of enemy hits). VERIFIED (all 10 seen): the damage that got
    // through x the top of the enemy's range (its highest roll + 1) - so 25 for a Level 1
    // Overlord or Level 2 Hydralisk, 10 for a Level 2 Zergling.
    const isPower = Math.random() < CFG.enemyPowerHitChance;
    if (isPower) dmg *= enemy.maxDmg + 1;
    // VERIFIED (Shield Generator and Small Shield Generator, 2026-12-16): a defence item's number comes off last,
    // after a power hit's multiplication, and only in a fight round: a hit taken while running away is not lowered
    // (86 hits). Nothing left = a miss. (Before v3.46 the clone took it off first, fleeing or not.)
    if (item && item.effect === "defense" && !fleeing) {
      dmg -= item.value;
      if (dmg <= 0) return { dmg: 0, isPower: false, miss: true };
    }
    return { dmg, isPower };
  }

  // VERIFIED: most weapons roll from one above the listed minimum up to the maximum
  // (C-10 "5-20" rolls 6-20, 20mm Laser Pistol "17-22" rolls 18-22), but not all:
  // the 45mm Laser Rifle "40-45" rolls 36-45. Such weapons carry their own rollMin.
  function weaponRoll(weapon) {
    const hi = weapon.rollMax != null ? weapon.rollMax : weapon.maxDmg;
    const lo = weapon.rollMin != null ? weapon.rollMin : Math.min(weapon.minDmg + 1, hi);
    return randInt(lo, hi);
  }

  function calcPlayerSwingOnEnemy(enemy) {
    const weapon = getWeapon(state.weaponId);
    const item = getItem(state.itemId);
    const bonusDmg = item && item.effect === "damage" ? item.value : 0;

    let raw = weaponRoll(weapon);

    let dmg = raw - (enemy.armorFlat || 0);
    // VERIFIED: a ground-only weapon against an air enemy (Perdition Flamethrowers vs Overlords
    // and Mutalisks), or an air-only one against a ground enemy (Hellfire vs Broodlings and
    // Hydralisks), subtracts the armor first, then halves, rounded down - the same as a shield.
    // MEASURED, both halvings at once (Hellfire on shielded ground enemies):
    // - Zealots ("Shield"): 151 hits on Level 1 gave 9 x7, 10 x52, 11 x37, 12 x41, 13 x14, and 18 on Level 2
    //   gave 10-13 with no 9. Flooring twice predicts the lowest value twice as often as the highest; the
    //   data shows the reverse, which fits one halving rounding .5 up.
    // - Dragoons ("Shield Battery"): 34 hits gave 8 x10, 9 x11, 10 x5, 11 x8 and never 12. That fits flooring
    //   twice; the rounding rule would give a 12 once in 15 hits and fewer 8s.
    // So the rounding is applied for Zealots only. Why the two differ is not known (the two shields may be
    // coded separately). One halving alone floors (Vulcan vs Mutalisks: 17-21, never 22), and the armor of
    // air enemies measured through that halving matches Hellfire's direct hits.
    const wrongTarget = (weapon.targetType === "ground" && enemy.unitType === "Air") ||
      (weapon.targetType === "air" && enemy.unitType === "Ground");
    if (wrongTarget && enemy.hasEnergyShield && dmg > 0) {
      dmg = enemy.armorName === "Shield" ? Math.floor(Math.round(dmg / 2) / 2) : Math.floor(Math.floor(dmg / 2) / 2);
    }
    else if (wrongTarget && dmg > 0) dmg = Math.floor(dmg / 2);
    else if (enemy.hasEnergyShield && dmg > 0) dmg = Math.floor(dmg / 2); // VERIFIED vs Zealots
    // GUESS (never measured): a Psi Enhancer's "1/4 vs Energy Shields" is one more halving on top of
    // the shield's own, after armor. (Before v3.17 it was /4 before armor and /2 after: about 1/8.)
    if (weapon.psiPenalty && enemy.hasEnergyShield && dmg > 0) dmg = Math.floor(dmg / 2);
    // VERIFIED (Assisted Aim, Sergeant Major, 2026-12-16): a damage item's bonus is added after armor and after
    // every halving: Vulcan on a shielded Level 3 Dragoon did 19-23 with it (14-18 without), Hellfire on a ground
    // Level 6 Hydralisk 26-33 (21-28 without). Before v3.45 the clone added it to the roll, before the halving.
    // VERIFIED since: a shot that armor swallowed stays a miss (Targeting Scope, Standard Weapon on Dragoons: 6
    // misses of 6), and a power hit multiplies the damage with the bonus in it (35 power hits with the Assisted Aim).
    if (dmg > 0) dmg += bonusDmg;
    if (dmg <= 0) return { dmg: 0, isPower: false, miss: true };
    // VERIFIED: a power hit is the damage that got through x the weapon's highest roll
    // (x10 Standard Weapon, x20 C-10, x22 Laser Pistol, x35 Perdition, x40 Double Nozzle,
    // x45 Laser Rifle), checked for every shot of a 2x weapon. MEASURED: ~7% of hits.
    const isPower = Math.random() < CFG.playerPowerHitChance;
    if (isPower) dmg *= (weapon.rollMax != null ? weapon.rollMax : weapon.maxDmg);
    return { dmg, isPower };
  }

  function enterStasis(enemyName) {
    log(`The ${enemyName} has killed you.`, "white");
    log(`You can not play for ${stasisDuration(CFG.stasisSeconds)}.`, "white");
    state.stasisUntil = Date.now() + CFG.stasisSeconds * 1000;
    state.stasisSelf = false;
    state.stasisSpamCount = 0;
    state.stasisLastClickMs = 0;
    state.ericaLockoutUntil = 0; // VERIFIED: dying clears Erica's lockout!
    state.activeEnemy = null;
    state.location = "stasis";
    // VERIFIED wording of the live News (2026-12-16): "<name> has been killed by an Level 1 Rogue Wraith Fighter."
    // ("an" before every enemy, no rank before the name).
    addNews(`${formatMarineName(state.name, state.vip)} has been killed by an ${escapeHtml(enemyName)}.`, true);
  }

  function maybeDodge(enemy) {
    if (Math.random() < (CFG.dodgeChance || 0)) {
      log(`You have successfully dodged a blow that could have done ${randInt(enemy.minDmg, enemy.maxDmg)} damage!`, "white");
    }
  }

  function executeCombatRound() {
    const enemy = state.activeEnemy;
    if (!enemy) return "done";
    maybeDodge(enemy);

    // 1. Enemy strikes first
    const eHit = calcEnemyHitOnPlayer(enemy);
    if (eHit.miss) {
      log(`The ${enemy.name} misses you!`, "white");
    } else {
      if (eHit.isPower) {
        log("**POWER HIT**", "yellow");
      }
      state.hp = Math.max(0, state.hp - eHit.dmg);
      log(`The ${enemy.name} hits you with ${enemy.weapon} for ${eHit.dmg}.`, "red");
    }

    // 2. Player strikes back (even on lethal round)
    const weapon = getWeapon(state.weaponId);
    const hits = weapon.hits || 1;
    for (let i = 0; i < hits; i++) {
      const pHit = calcPlayerSwingOnEnemy(enemy);
      if (pHit.miss) {
        log(`You miss the ${enemy.name}`, "white"); // VERIFIED: no full stop in the original
        continue;
      }
      if (pHit.isPower) {
        log("**POWER HIT**", "blue");
      }
      enemy.hp = Math.max(0, enemy.hp - pHit.dmg);
      log(`You hit the ${enemy.name} with your ${weapon.equippedName || weapon.name} for ${pHit.dmg}.`, "blue");
      if (enemy.hp <= 0) break;
    }

    // 3. Check player death
    if (state.hp <= 0) {
      enterStasis(enemy.name);
      return "dead";
    }

    // 4. Check enemy death (items are found via SEARCH, not post-combat)
    if (enemy.hp <= 0) {
      state.kills += 1;
      state.exp += enemy.expReward;
      state.credits += enemy.creditReward;
      log(`You have killed the ${enemy.name}!`, "green");
      log(`You gain ${enemy.expReward} experience, and ${enemy.creditReward} credits.`, "green");
      const rankNow = getRank(state.rankIndex);
      if (rankNow.expNext > 0 && state.exp >= rankNow.expNext) {
        // VERIFIED: shown after every kill once you qualify, until you promote
        log("**NEWS**", "news");
        log("You have earned enough experience points for a promotion. Go to the Training center to finalize it.", "news");
      }
      state.activeEnemy = null;
      state.location = "wastelands";
      log("You are in the wastelands.", "white");
      return "won";
    }

    return "continue";
  }

  function combatAttack() {
    if (state.location !== "combat" || !state.activeEnemy) return;
    if (recordTurn()) return;
    executeCombatRound();
    saveAccounts();
    render();
  }

  function combatUntilDeath() {
    if (state.location !== "combat" || !state.activeEnemy) return;
    if (recordTurn()) return;
    // VERIFIED (2026-12-14): one click settles the whole fight and the page shows only the outcome
    // ("You have killed the Level 2 Wounded Dragoon! You gain 15444 experience, and 522 credits."), with no line
    // per hit. Only a won fight was recorded; a lost one is assumed to show the usual death lines.
    const mark = state.logSeq || 0;
    let safety = 0;
    while (safety < 500) {
      const res = executeCombatRound();
      if (res !== "continue") break;
      safety++;
    }
    const blow = /^(\*\*POWER HIT\*\*$|You hit the |You miss the |You have successfully dodged a blow|The .+ (hits you with|misses you))/;
    state.logs = state.logs.filter((l) => !(l.seq > mark && blow.test(l.text)));
    saveAccounts();
    render();
  }

  function combatRun() {
    if (state.location !== "combat" || !state.activeEnemy) return;
    if (recordTurn()) return;
    const enemy = state.activeEnemy;
    maybeDodge(enemy);
    if (Math.random() < CFG.runEscapeChance) {
      log("You successfully escape!", "white");
      state.activeEnemy = null;
      state.location = "wastelands";
      log("You are in the wastelands.", "white");
    } else {
      log(`You turn around to run away, but the ${enemy.name} is too fast for you!`, "white"); // VERIFIED
      const eHit = calcEnemyHitOnPlayer(enemy, true);
      if (eHit.miss) {
        log(`The ${enemy.name} attacks, but does not hit you!`, "white"); // VERIFIED (wording differs from a normal miss)
      } else {
        if (eHit.isPower) log("**POWER HIT**", "yellow");
        state.hp = Math.max(0, state.hp - eHit.dmg);
        log(`The ${enemy.name} hits you with ${enemy.weapon} for ${eHit.dmg}.`, "red");
        if (state.hp <= 0) {
          enterStasis(enemy.name);
        }
      }
    }
    saveAccounts();
    render();
  }

  // === ITEMS ===
  function pickupPendingDrop() {
    if (!state.pendingDrop) return;
    if (recordTurn()) return;
    const drop = getItem(state.pendingDrop.itemId);
    state.pendingDrop = null;
    if (!drop) return;
    state.itemId = drop.id; // VERIFIED: picking up replaces the item you carry
    log(`You pickup the ${drop.name}`, "white"); // VERIFIED wording, no full stop
    state.location = "wastelands";
    log("You are in the wastelands.", "white");
    saveAccounts();
    render();
  }

  // "Use Current Item" on the find page. VERIFIED: the carried item is used ("You use the Turkey Dinner w/
  // Potatoes..." / "Yummmm! Much better!" are added to the same find page), the card then reads "No item", and the
  // menu still offers Pickup for the item that was found.
  // VERIFIED with a permanent item (Assisted Aim and Small Shield Generator, Sergeant Major, 2026-12-16): the page
  // adds "This item is not a single use item" (no full stop), nothing else changes, the item stays on the card and
  // Pickup is still on offer.
  function useItemAtFind() {
    const item = getItem(state.itemId);
    if (!item) return;
    if (item.usable === false) {
      if (recordTurn()) return;
      log("This item is not a single use item", "white");
      saveAccounts();
      render();
      return;
    }
    useItem();
  }

  function leavePendingDrop() {
    if (!state.pendingDrop) return;
    if (recordTurn()) return;
    state.pendingDrop = null;
    state.location = "wastelands"; // leaving by the Wastelands link: no line of its own was recorded
    log("You are in the wastelands.", "white");
    saveAccounts();
    render();
  }

  function inspectItem() {
    const item = getItem(state.itemId);
    if (!item) return;
    // [?] is an ordinary page request on the live game (and item links do run into the Anti-Bot check there), so it
    // counts as a turn like the other item actions. (Assumed for [?] itself; seen for [use].)
    if (recordTurn()) return;
    // VERIFIED wording: "You examine your Turkey Dinner w/ Potatoes.. Immediately restores 750 HP"
    log(`You examine your ${item.name}.. ${item.description}`, "white");
    saveAccounts();
    render();
  }

  // DELIBERATE DIFFERENCE FROM THE ORIGINAL (owner's decision, 2026-12-15): on the live game the card's [use] link
  // can stop answering for good on an account (on the recording account it did after three uses: every later
  // click returned the plain page and the item stayed, while "Use Current Item" on the find page kept working).
  // That is a bug of the original and is NOT reproduced here: [use] always works.
  function useItem() {
    const item = getItem(state.itemId);
    if (!item || !item.usable) return;
    // NOT RECORDED: what [use] does during a fight (the link is there; nobody has pressed it in one yet).
    // Here it works the same as outside a fight.
    if (recordTurn()) return;
    if (item.effect === "heal") {
      // VERIFIED for all three healing items seen: "You use the Light Stimpak..." then "Yummmm! Much better!";
      // health rises by the item's amount (Light Stimpak 663 -> 913 = 250), capped at the maximum (Turkey
      // Dinner 508 -> 995 of 995), and the item is gone.
      // VERIFIED at full health too (Medium Stimpak at 995/995): the same two lines, health unchanged, item gone.
      // The original does not refuse; the item is simply spent.
      state.hp = Math.min(state.maxHp, state.hp + item.value);
      log(`You use the ${item.name}...`, "white");
      if (item.useLine) log(item.useLine, "white");
      state.itemId = null;
    } else if (item.effect === "lottery") {
      // VERIFIED (five tickets at Staff Sergeant): "You use the Lottery Ticket..." / "You feel 95 credits richer!",
      // and the prize is added to the BANK, not to the credits on hand. Prizes seen: 14 at Staff Sergeant (42 to
      // 995) and 30 at Master Sergeant (26 to 986), spread evenly, never 1,000 or more and no higher at the higher
      // rank. At Sergeant Major 100 more prizes were read, the lowest 2, again none of 1,000 or more. The range used here
      // (1 to 999, every amount equally likely) fits all 144; its exact ends are a guess.
      const prize = 1 + Math.floor(Math.random() * 999);
      state.bank = (state.bank || 0) + prize;
      log(`You use the ${item.name}...`, "white");
      log(`You feel ${prize} credits richer!`, "white");
      state.itemId = null;
    }
    saveAccounts();
    render();
  }

  function dropItem() {
    const item = getItem(state.itemId);
    if (!item) return;
    // CLONE ADDITION (owner's request, 2026-12-15): a permanent item (one without a [use] link) can be dropped, after
    // a confirmation in a browser dialog worded like the original's sale prompt ("Do you really want to sell that?").
    // In the original, [drop] did nothing at all for a carried Poor Rejuvenator (six clicks recorded, in the
    // wastelands and in the colony: the plain page came back and the item stayed); the only way to lose it there is
    // to pick up another item. Cancel leaves everything as it was and does not count as a turn.
    if (item.usable === false && !window.confirm("Do you really want to drop that?")) return;
    // NOT RECORDED: what [drop] does during a fight (the link is there). Here it works the same as outside one.
    if (recordTurn()) return;
    // VERIFIED (three drops recorded in the wastelands): [drop] prints no line of its own. The page shows only the
    // usual location line and the card reads "No item". (The line for a drop in the colony is assumed.)
    state.itemId = null;
    if (state.location === "wastelands") log("You are in the wastelands.", "white");
    else if (state.location === "base") log("You are in the colony.", "white");
    saveAccounts();
    render();
  }

  // === HOSPITAL ===
  // VERIFIED: 0.5 cr/HP at Recruit, 2 cr/HP at Specialist; rounded down, never less than 1 credit
  function hospitalCost(hp) {
    const perHp = (CFG.hospitalCostPerHpPerRank || 0.5) * (state.rankIndex + 1);
    return Math.max(1, Math.floor(hp * perHp));
  }

  function hospitalHeal(optionVal) {
    if (recordTurn()) return;
    const missing = Math.max(0, state.maxHp - state.hp);
    if (missing <= 0) {
      log("You can't heal more health than you are missing!", "white");
      saveAccounts();
      render();
      return;
    }
    const reqHp = optionVal === "all" ? missing : parseInt(optionVal, 10);
    if (reqHp > missing) {
      log("You can't heal more health than you are missing!", "white");
      saveAccounts();
      render();
      return;
    }
    const cost = hospitalCost(reqHp);
    if (state.credits < cost) {
      log(`You don't have enough credits (${cost}).`, "white");
      saveAccounts();
      render();
      return;
    }
    state.credits -= cost;
    state.hp += reqHp;
    log(`You pay ${cost} credits. (for ${reqHp} HP)`, "white");
    // VERIFIED: the drug's number is the rank (A0 at Recruit, A3 at Specialist)
    log(`You have been injected with Tolorophine-A${state.rankIndex}, and your health is now ${reqHp} higher.`, "white");
    saveAccounts();
    render();
  }

  // === SHOPS ===
  function sellEquipped(kind) {
    // VERIFIED: the original's Sell link asks "Do you really want to sell that?" in a browser dialog before anything
    // is sent, in the weapon shop and in the armor shops; Cancel leaves everything as it was. The dialog belongs to
    // the link itself, so it is shown here too when there is nothing to sell (not recorded for that case).
    if (!window.confirm("Do you really want to sell that?")) return;
    if (recordTurn()) return;
    if (kind === "weapon") {
      if (state.weaponId === "fists") {
        log("You have nothing to sell.", "white"); // VERIFIED
      } else if (state.weaponId === "vip_custom_weapon") {
        const w = getWeapon(state.weaponId);
        state.weaponId = "fists";
        log(`You put away your custom VIP weapon (${w.name}). Re-equip anytime in Settings.`, "white");
      } else {
        const w = getWeapon(state.weaponId);
        const refund = Math.floor(w.cost * CFG.sellRatio);
        state.credits += refund;
        state.weaponId = "fists";
        log(`You have sold your ${w.equippedName || w.name} for ${refund} credits.`, "white"); // VERIFIED
      }
    } else {
      if (state.armorId === "none") {
        log("You have nothing to sell.", "white"); // GUESS: same as for weapons
      } else if (state.armorId === "vip_custom_armor") {
        const a = getArmor(state.armorId);
        state.armorId = "none";
        log(`You put away your custom VIP armor (${a.name}). Re-equip anytime in Settings.`, "white");
      } else {
        const a = getArmor(state.armorId);
        const refund = Math.floor(a.cost * (CFG.armorSellRatio != null ? CFG.armorSellRatio : CFG.sellRatio));
        state.credits += refund;
        state.armorId = "none";
        log(`You have sold your ${a.equippedName || a.name} for ${refund} credits.`, "white"); // VERIFIED wording
      }
    }
    saveAccounts();
    render();
  }

  function buyGear(kind, gearId) {
    if (recordTurn()) return;
    if (kind === "weapon") {
      const w = getWeapon(gearId);
      if (!w || w.id === "fists") return;
      if (state.weaponId !== "fists") {
        log("You can't carry two weapons at once!", "white"); // VERIFIED
      } else if (w.vip && !state.vip) {
        log(`The ${w.name} requires VIP status. (Toggle VIP in data/config.js or Settings)`, "white");
      } else if (state.credits < w.cost) {
        log(`You don't have enough credits to buy the ${w.name}.`, "white");
      } else {
        state.credits -= w.cost;
        state.weaponId = w.id;
        log(`You pay ${w.cost} credits.`, "white"); // VERIFIED wording
        log(`You smile maniacally as you pick up your new ${w.equippedName || w.name}.`, "white"); // VERIFIED: "...new Double Nozzle Flamethrower."
      }
    } else {
      const a = getArmor(gearId);
      if (!a || a.id === "none") return;
      if (state.armorId !== "none") {
        log("You can't wear two types of armor at once!", "white"); // VERIFIED
      } else if (a.vip && !state.vip) {
        log(`The ${a.name} requires VIP status.`, "white");
      } else if (state.credits < a.cost) {
        log(`You don't have enough credits to buy the ${a.name}.`, "white");
      } else {
        state.credits -= a.cost;
        state.armorId = a.id;
        log(`You pay ${a.cost} credits.`, "white"); // VERIFIED wording
        log(`You feel much larger in your new ${a.equippedName || a.name}.`, "white"); // VERIFIED: "...new Standard Armor."
      }
    }
    saveAccounts();
    render();
  }

  // === TRAINING CENTER ===
  function trainingPromote() {
    if (recordTurn()) return;
    const curRank = getRank(state.rankIndex);
    if (state.rankIndex >= D.ranks.length - 1 || curRank.expNext === 0) {
      log("You have reached the highest rank (SCF)! (Post-SCF overflow bug patched)", "gold");
      saveAccounts();
      render();
      return;
    }
    if (state.exp < curRank.expNext) {
      log(`You don't have enough experience (${fmtInt(state.exp)}/${fmtInt(curRank.expNext)}).`, "white");
      saveAccounts();
      render();
      return;
    }
    state.rankIndex += 1;
    const newRank = getRank(state.rankIndex);
    log(`You have recieved a promotion! You are now a ${newRank.name}`, "green");
    addNews(`${formatMarineName(state.name, state.vip)} was promoted to ${escapeHtml(newRank.name)}!`, true);
    saveAccounts();
    render();
  }

  function trainingBuyLife() {
    if (recordTurn()) return;
    const rank = getRank(state.rankIndex);
    const remainingHp = Math.max(0, rank.maxHpCap - state.maxHp);
    if (remainingHp <= 0) {
      log("You pay 0 credits.", "white"); // VERIFIED: the original just charges nothing
      saveAccounts();
      render();
      return;
    }
    const perHp = (CFG.buyLifeCostBase || 3) + state.rankIndex; // VERIFIED at every rank up to Lieutenant (13 a point)
    // One click buys at most a fixed number of points, set by the rank (ranks.js, buyLifePerClick). VERIFIED on two
    // accounts with different health and money at the time: Sergeant 203 then 37 (of 240), Staff Sergeant 240 then
    // 240 (of 480); on one account: Master Sergeant 279, 279, 279, 123 (of 960). Up to Corporal the whole amount
    // came in one click (Specialist 60, Corporal 120), so those ranks carry no limit here. Sergeant Major: six
    // clicks of 320 (VERIFIED 2026-12-16). Warrant Officer: clicks of 363 up to 7,620, the last one 115 (VERIFIED
    // 2026-12-18). Lieutenant: clicks of 408 up to 15,295, the last one 311 (VERIFIED 2026-12-18). The six recorded
    // limits fit (n + 2) x (n + 24) for rank index n (203, 240, 279, 320, 363, 408 for n = 5 to 10); 320, 363 and 408
    // were predicted that way before they were seen. Below Sergeant the formula's limit is larger than everything
    // there is to buy, which matches the single click recorded there. How many clicks a rank takes is set by its
    // health limit alone (Warrant Officer about 10.3, Lieutenant about 18.8 from the limit below).
    // The formula is NOT used here: ranks above Lieutenant have no recorded limit and keep buying everything
    // in one click until a promotion there confirms the step (owner's decision, 2026-12-16).
    const perClick = rank.buyLifePerClick || remainingHp;
    const buyHp = Math.min(remainingHp, perClick);
    const cost = buyHp * perHp;
    if (state.credits < cost) {
      // VERIFIED at Staff Sergeant with 480 points missing and 1,533 credits: "You don't have enough credits
      // (2160).You can still buy 240 more HP for more 2160 credits" - the offer is this click's amount, and
      // nothing is bought (no part purchase with the money you do have).
      log(`You don't have enough credits (${cost}).You can still buy ${buyHp} more HP for more ${buyHp * perHp} credits`, "white");
      saveAccounts();
      render();
      return;
    }
    state.credits -= cost;
    state.maxHp += buyHp; // VERIFIED: raises max HP only, does not heal you
    log(`You pay ${cost} credits.`, "white");
    const left = remainingHp - buyHp;
    // VERIFIED: the line names what the NEXT click buys, not everything that is left. At Master Sergeant, with 681
    // points still missing, it read "You can still buy 279 more HP for more 2790 credits" (then again with 402
    // missing, then "123 more HP for more 1230 credits"). Sergeant: "37 more HP for more 296 credits".
    const next = Math.min(left, perClick);
    if (left > 0) log(`You can still buy ${next} more HP for more ${next * perHp} credits`, "white");
    saveAccounts();
    render();
  }

  // === BANK ===
  // Bank transfer to another account saved in this browser. RECORDED live 2026-12-15 (ten hand transfers and
  // refusals between two accounts):
  //  - success, sender's page: "You have transfered $10 dollars to Staff Sergeant <Name> (<id>)" / "There was a 15%
  //    transfer fee ($1.5 dollars)" / "You have 2925137.5 credits in the bank." The fee comes ON TOP of the amount
  //    (10 cost 11.5; 20 cost 23; 11 cost 12.65) and the money leaves the bank, not the credits on hand.
  //  - the bank is rounded to the nearest credit on the next page (…137.5 became …138, …459.35 became …459). The
  //    original's card reads "Bank $2925137.5.00" on the transfer page itself; that display slip is not reproduced.
  //  - receiver, on their next page: "$11 dollars were transfered to your account from Staff Sergeant <Name> (<ID>)",
  //    a plain line, and the amount is added to their bank.
  //  - "You can't transfer zero dollars!"; "You must transfer at least $10 credits."; "You cannot transfer money to a
  //    player of lower rank than Corporal."; an unknown ID (a marine's display name does not work either) replaces
  //    the page with "Error: That username is not in our database!" (printed as a line here, as in the Dark Corner);
  //    more than the bank can pay: only "There is a $149999999.85 credit fee associated with this transaction."
  //  - every refusal is followed by "You have N credits in the bank."
  // The 15% is the "User to Anybody" rate of the bank's own fee table; 7.5% (Vip to User) and 1% (Vip to Vip) are
  // taken from that table and were not seen applied.
  //  - to yourself (RECORDED, 20 sent): the same sender lines, 23 leave the bank, and the next page prints "$20
  //    dollars were transfered to your account from Master Sergeant <Name> (<ID>)" - but in the original the bank
  //    does not get the 20 back (it stayed at 3,208,811 through the following pages): amount and fee are both lost.
  //    DELIBERATE DIFFERENCE (the owner's rule: the original's bugs are noted, not copied): here the 20 does arrive
  //    with that line, so a transfer to yourself costs the fee only.
  // GUESSES: the order of the checks, and where exactly "cannot pay" begins (here: amount + fee above the bank).
  function bankTransfer(recipientRaw, amountStr) {
    const bankLine = () => log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
    const done = () => { saveAccounts(); render(); };
    const typed = String(recipientRaw || "").trim();
    const rid = typed.toLowerCase();
    const target = rid ? accounts[rid] : null;
    if (!target) {
      log("Error: That username is not in our database!", "white");
      return done();
    }
    const amt = Math.floor(Number(amountStr));
    if (!Number.isFinite(amt) || amt <= 0) {
      log("You can't transfer zero dollars!", "white");
      bankLine();
      return done();
    }
    if (amt < 10) {
      log("You must transfer at least $10 credits.", "white");
      bankLine();
      return done();
    }
    if ((target.rankIndex || 0) < 4) {
      // VERIFIED live 2026-12-17 (a Sergeant Major sending to a marine below Corporal): this line, the rank in italics, above the
      // usual "You have N credits in the bank."; nothing is taken, no fee either.
      log("You cannot transfer money to a player of lower rank than <i>Corporal</i>.", "white", true);
      bankLine();
      return done();
    }
    const pct = state.vip ? (target.vip ? 1 : 7.5) : 15;
    const fee = Math.round(amt * pct) / 100; // exact to the cent: 10 -> 1.5, 11 -> 1.65, 20 -> 3
    if (amt + fee > state.bank) {
      log(`There is a $${fee} credit fee associated with this transaction.`, "white");
      bankLine();
      return done();
    }
    const exact = Math.round((state.bank - amt - fee) * 100) / 100;
    const toRank = getRank(target.rankIndex || 0).name;
    log(`You have transfered $${amt} dollars to ${escapeHtml(toRank)} ${formatMarineName(target.name, target.vip)} (${escapeHtml(typed)})`, "white", true);
    log(`There was a ${pct}% transfer fee ($${fee} dollars)`, "white");
    log(`You have ${exact} credits in the bank.`, "white");
    state.bank = Math.round(exact); // VERIFIED: nearest credit, half up
    state.bankHistory.unshift(`Transferred $${amt}.00 to ${rid} (Balance: $${state.bank}.00)`);
    if (state.bankHistory.length > 20) state.bankHistory.pop();
    const fromRank = getRank(state.rankIndex).name;
    const notice = `$${amt} dollars were transfered to your account from ${fromRank} ${stripNameTags(state.name)} (${String(activeUserId).toUpperCase()})`;
    if (rid === activeUserId) {
      // the line comes on the next page (VERIFIED); the amount comes with it (the original loses it: see above)
      state.pendingNotices = (state.pendingNotices || []).concat([notice]);
      state.pendingSelfCredit = (state.pendingSelfCredit || 0) + amt;
    } else {
      target.bank = (target.bank || 0) + amt;
      target.pendingNotices = (target.pendingNotices || []).concat([notice]);
    }
    done();
  }

  function bankAction(type, amountStr, recipientRaw) {
    if (recordTurn()) return;
    const amt = Math.floor(Number(amountStr));
    if (type === "transfer") return bankTransfer(recipientRaw, amountStr);
    if (!Number.isFinite(amt) || amt <= 0) {
      log("Please enter a valid positive amount.", "white");
      saveAccounts();
      render();
      return;
    }
    if (type === "deposit") {
      if (amt > state.credits) {
        log("You can't deposit more than you have!", "white"); // VERIFIED
        log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
      } else {
        state.credits -= amt;
        state.bank += amt;
        log(`You have deposited ${amt} credits.`, "white");
        log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
        state.bankHistory.unshift(`Deposited $${amt}.00 (Balance: $${state.bank}.00)`);
      }
    } else if (type === "withdraw") {
      if (amt > state.bank) {
        log("You can't withdraw more than you have!", "white"); // GUESS, by analogy with deposits
        log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
      } else {
        state.bank -= amt;
        state.credits += amt;
        log(`You have withdrawn ${amt} credits.`, "white");
        log(`You have ${fmtInt(state.bank)} credits in the bank.`, "white");
        state.bankHistory.unshift(`Withdrew $${amt}.00 (Balance: $${state.bank}.00)`);
      }
    }
    if (state.bankHistory.length > 20) state.bankHistory.pop();
    saveAccounts();
    render();
  }

  // === BARRACKS (ERICA — ALL 10 VERIFIED 1:1 OUTCOMES & ONE-TIME CONTRABAND VISIT) ===
  function openFlirt() {
    if (recordTurn()) return;
    state.showFlirtPanel = true;
    log("As you stare around the room, the barmaid catches your eye.", "white");
    saveAccounts();
    render();
  }

  function flirtWithErica(choice) {
    if (recordTurn()) return;
    const now = Date.now();
    if (state.ericaLockoutUntil > now) {
      const rem = (state.ericaLockoutUntil - now) / 1000;
      log(
        `Bartender: <i>I wouldn't flirt with Erica if I were you. Not for at least ${formatDurationOriginal(rem)}</i>`,
        "white",
        true
      );
      saveAccounts();
      render();
      return;
    }

    const ec = CFG.erica;
    const ch = ec.chances;
    const lk = ec.lockouts;
    const applyLockout = (seconds) => {
      state.ericaLockoutUntil = Date.now() + seconds * 1000;
    };

    if (choice === "smile") {
      log("You smile at Erica.", "white");
      if (Math.random() < ch.smile) {
        log("Erica smiles back, shyly.", "white");
      } else {
        log("Erica frowns in your direction.", "white");
        applyLockout(lk.smile || 300);
      }
    } else if (choice === "wink") {
      log("You wink at Erica.", "white");
      if (Math.random() < ch.wink) {
        log("Erica winks at back at you.", "white");
      } else {
        log("Erica turns her back on you.", "white");
        applyLockout(lk.wink || 1800);
      }
    } else if (choice === "cheek") {
      log("You kiss Erica on the cheek.", "white");
      if (Math.random() < ch.cheek) {
        log("Erica blushes and smiles a beautiful smile right at you.", "white");
      } else {
        log("Erica: <i>Get lost!</i>", "white", true);
        log("Erica flips you off.", "white");
        applyLockout(lk.cheek || 4800);
      }
    } else if (choice === "lips") {
      log("You kiss Erica on the lips.", "white");
      if (Math.random() < ch.lips) {
        log("Erica kisses back. You can tell she enjoyed it.", "white");
      } else {
        log("Erica pulls back and slaps you.", "white");
        const slapDmg = ec.damageScalesWithHp
          ? Math.max(1, Math.round(state.maxHp * (ec.lipsSlapRatio || 0.0211)))
          : (ec.lipsSlapDamage || 2);
        state.hp = Math.max(1, state.hp - slapDmg);
        applyLockout(lk.lips || 4800);
      }
    } else if (choice === "propose") {
      log(`${formatMarineName(state.name, state.vip)}: <i>Hey missy! You wanna get married tonight?</i>`, "white", true);
      if (Math.random() < ch.propose) {
        // VERIFIED 1:1 from live screenshot — grants a one-time visit to Bob's Contraband Weapons
        log(
          "Erica: <i>Not really, but since you are my type of marine I will show you some pretty cool killing devices. What most people don't know is that Bob's Guns also sells contraband weapons.</i>",
          "white",
          true
        );
        state.showFlirtPanel = false;
        state.location = "contraband";
      } else {
        log("Erica slaps you, and kicks you squarely in the groin.", "white");
        log("Amid the laughter of the other marines, you limp outside.", "white");
        const kickDmg = ec.damageScalesWithHp
          ? Math.max(1, Math.round(state.maxHp * (ec.proposeKickRatio || 0.0632)))
          : (ec.proposeKickDamage || 6);
        state.hp = Math.max(1, state.hp - kickDmg);
        state.showFlirtPanel = false;
        applyLockout(lk.propose || 21600);
      }
    }

    saveAccounts();
    render();
  }

  // The Vespene Nugget. RECORDED live 2026-12-17 (131 hand bets by the owner at Sergeant Major):
  //  - under 100: "Minimum bet: $100. No change accepted." (nothing taken). Any amount from 100 up is accepted,
  //    multiples of 100 or not (119 was).
  //  - more than the credits on hand (the bank does not count): "Here's the deal Sparky, if ya bet more than ya
  //    got, you could lose a lot more than your money..." (nothing happens).
  //  - three results seen in 130 bets of 100: 115 x "Sorry, Sparky. You lose!" (the stake is gone), 11 x "Lucky shot
  //    Sparky. You get your money back", 4 x "Someone's on fire tonight! Double your money!" (the stake comes back
  //    with as much again).
  // INCOMPLETE (owner, 2026-12-17: no more tests until there is money for a long run): the three shares below are
  // that one small sample, not a measured rule; a bigger win quoted in old forum posts ("Big Payoff!", ten times
  // the stake) was never seen and is left out; whether the odds change with the stake, and the highest stake, are
  // unknown. Before v3.46 the clone's casino was invented (other texts, a jackpot, 44% wins).
  function gambleSlots(amountStr) {
    if (recordTurn()) return;
    // v3.47.1: only "$", commas and blanks are dropped, so "-100" stays negative and gets the minimum-bet line
    // (before, the minus sign was stripped and 100 was staked)
    const bet = Math.floor(Number(String(amountStr).replace(/[$,\s]/g, "")));
    if (!Number.isFinite(bet) || bet < 100) {
      log("Minimum bet: $100. No change accepted.", "white");
    } else if (bet > state.credits) {
      log("Here's the deal Sparky, if ya bet more than ya got, you could lose a lot more than your money...", "white");
    } else {
      const roll = Math.random();
      if (roll < (CFG.casinoDoubleChance != null ? CFG.casinoDoubleChance : 0.031)) {
        state.credits += bet;
        log("Someone's on fire tonight! Double your money!", "white");
      } else if (roll < (CFG.casinoDoubleChance != null ? CFG.casinoDoubleChance : 0.031) + (CFG.casinoPushChance != null ? CFG.casinoPushChance : 0.085)) {
        log("Lucky shot Sparky. You get your money back", "white");
      } else {
        state.credits -= bet;
        log("Sorry, Sparky. You lose!", "white");
      }
    }
    saveAccounts();
    render();
  }

  // === TOP MARINES & VERBATIM OFFICIAL FAQ MODALS ===
  function openTopMarinesModal() {
    const list = Object.values(accounts).sort((a, b) => (b.exp || 0) - (a.exp || 0));
    const rows = list
      .map(
        (m, i) => `
      <tr>
        <td>#${i + 1}</td>
        <td>${escapeHtml(getRank(m.rankIndex || 0).name)}</td>
        <td>${formatMarineName(m.name, Boolean(m.vip))}</td>
        <td style="text-align:right">${m.kills || 0}-${m.deaths || 0}</td>
      </tr>`
      )
      .join("");
    openModal(
      "Top Marines (Local Hall of Fame)",
      `<table class="tl-fee-table" style="width:100%">
        <tr><th>#</th><th>Rank</th><th>Marine</th><th>Kills</th></tr>
        ${rows}
      </table>`
    );
  }

  function openQaModal() {
    const renderedKidcool = formatMarineName("[c=red][f=impact]Kid[e][b][c=AAAAFF]cool", true);
    openModal(
      "Terran Legacy FAQ",
      `<div class="tl-faq">
        <p>I decided that TL has needed a FAQ for long enough.. So here it is! Any additions you'd like to see can be emailed to me at tom@netnexus.com</p>
        <h3>Table of contents</h3>
        <ul>
          <li><a href="#faq-play">How do I play?</a></li>
          <li><a href="#faq-customs">Can you explain custom weapons and armor?</a></li>
          <li><a href="#faq-get-customs">I'm a VIP, how do I get my customs?</a></li>
          <li><a href="#faq-colors">How do I use colors in my name?</a></li>
          <li><a href="#faq-items">What are items?</a></li>
          <li><a href="#faq-items-vip">Are items available only to VIPs?</a></li>
          <li><a href="#faq-items-list">What items are there?</a></li>
          <li><a href="#faq-more">Anymore questions?</a></li>
        </ul>

        <h3 id="faq-play">How do I play?</h3>
        <p>The "meat" of TL is its fighting. You can fight monsters in the wastelands, or other marines in the MP arena. You have to be a commander before you can enter the MP arena.</p>

        <h3 id="faq-customs">Can you explain custom weapons and armor?</h3>
        <p>Custom weapons and armor can be renamed by the person who owns them. To get a custom, you must be a netnexus VIP (for a small monthly fee). The weapons and armor are slightly better than the best armor and weapons available to all other players.</p>

        <h3 id="faq-get-customs">I'm a VIP, how do I get my customs?</h3>
        <ol>
          <li>Click on the "change your info online" link and login with your TL username and password.</li>
          <li>Towards the bottom there is a section entitled "Netnexus account information"; Enter your netnexus username and password and hit "save".</li>
          <li>You should see two boxes labeled "Custom Weapon" and "Custom Armor"; Name your weapons and armor here, and your character will automatically be equiped with the customs you specified.</li>
        </ol>

        <h3 id="faq-colors">How do I use colors in my name?</h3>
        <p>Colors are only available to VIP members at this time. Changing colors and fonts is similar to using HTML. The codes are not case sensitive. Any tags open at the end of your name will be automatically closed. The following codes are accepted by Terran Legacy:</p>
        <ul>
          <li>[C=color] = Changes the color to "color".</li>
          <li>[F=font] = Sets the font. Available fonts are whatever you have installed on your system.</li>
          <li>[B] = Makes text bold.</li>
          <li>[E] = Ends any of the other tags.</li>
        </ul>
        <p><strong>Example:</strong></p>
        <div class="tl-faq-code">[c=red][f=impact]Kid[e][b][c=AAAAFF]cool<br>${renderedKidcool}</div>

        <h3 id="faq-items">What are items?</h3>
        <p>Items when equipped, will provide benefits and mods to your character. They can be found in the wasteland when you are searching for monsters to fight.</p>

        <h3 id="faq-items-vip">Are items available only to VIPs?</h3>
        <p>No.</p>

        <h3 id="faq-items-list">What items are there?</h3>
        <p>There are too many items to list here.</p>

        <h3 id="faq-more">Anymore questions?</h3>
        <p>If you have any questions that you need answered, and they're not on this list or answered in the forums, just email me!</p>
      </div>`
    );
  }

  // === RENDER LOGIN SCREEN ===
  function renderLoginScreen() {
    const host = document.getElementById("tl-login-screen");
    const count = Object.keys(accounts).length;
    const savedIds = Object.keys(accounts);

    let leftPaneHtml = "";
    if (loginSubView === "login") {
      leftPaneHtml = `
        <div class="tl-login-pane-title">Login</div>
        <div class="tl-login-online">Players in Terran Legacy Classic: ${count}</div>
        <form id="tl-login-form">
          <div class="tl-login-form-row">
            <label for="tl-login-uid">Your User ID</label>
            <input id="tl-login-uid" type="text" list="tl-saved-uids" value="${escapeHtml(savedIds[0] || "")}" autocomplete="username">
            <datalist id="tl-saved-uids">
              ${savedIds.map((id) => `<option value="${escapeHtml(id)}">`).join("")}
            </datalist>
          </div>
          <div class="tl-login-form-row">
            <label for="tl-login-pw">Your Password</label>
            <input id="tl-login-pw" type="password" autocomplete="current-password">
          </div>
          <div class="tl-login-form-row">
            <label for="tl-login-textsb">Text Sidebars</label>
            <input id="tl-login-textsb" type="checkbox">
          </div>
          <div class="tl-login-submit-row">
            <button type="submit" class="tl-btn">Login</button>
          </div>
          <div class="tl-login-msg" id="tl-login-msg"></div>
        </form>
      `;
    } else if (loginSubView === "create") {
      leftPaneHtml = `
        <div class="tl-login-pane-title">Create a new character</div>
        <div class="tl-login-online">Local offline Marine profile</div>
        <form id="tl-create-form">
          <div class="tl-login-form-row">
            <label for="tl-new-uid">User ID</label>
            <input id="tl-new-uid" type="text" placeholder="e.g. jimraynor">
          </div>
          <div class="tl-login-form-row">
            <label for="tl-new-name">Marine Name</label>
            <input id="tl-new-name" type="text" placeholder="Displayed in HUD">
          </div>
          <div class="tl-login-form-row">
            <label for="tl-new-pw">Password</label>
            <input id="tl-new-pw" type="password" placeholder="(optional)">
          </div>
          <div class="tl-login-form-row">
            <label for="tl-new-vip">Enable VIP</label>
            <input id="tl-new-vip" type="checkbox" ${CFG.vipEnabled ? "checked" : ""}>
          </div>
          <div class="tl-login-submit-row">
            <button type="submit" class="tl-btn">Create</button>
            <button type="button" class="tl-btn" id="tl-back-login" style="margin-left:6px;">Back</button>
          </div>
          <div class="tl-login-msg" id="tl-login-msg"></div>
        </form>
      `;
    } else if (loginSubView === "info") {
      const firstAcct = accounts[savedIds[0]];
      leftPaneHtml = `
        <div class="tl-login-pane-title">Change your info</div>
        <div class="tl-login-online">Local Marine &amp; Netnexus VIP Options</div>
        <div class="tl-login-form-row">
          <label for="tl-info-uid">Account</label>
          <select id="tl-info-uid" class="tl-select" style="width:142px">
            ${savedIds.map((id) => `<option value="${escapeHtml(id)}">${escapeHtml(id)} (${escapeHtml(stripNameTags(accounts[id].name))})</option>`).join("")}
          </select>
        </div>
        <div class="tl-login-form-row">
          <label for="tl-info-name">Marine Name</label>
          <input id="tl-info-name" type="text" value="${escapeHtml(firstAcct.name)}">
        </div>
        <div class="tl-login-form-row">
          <label for="tl-info-pw">New Password</label>
          <input id="tl-info-pw" type="password" value="${escapeHtml(firstAcct.password || "")}">
        </div>
        <div class="tl-login-form-row">
          <label for="tl-info-vip">Netnexus VIP</label>
          <input id="tl-info-vip" type="checkbox" ${firstAcct.vip ? "checked" : ""}>
        </div>
        <div id="tl-info-vip-box" class="tl-vip-section" style="display:${firstAcct.vip ? "block" : "none"};">
          <div class="tl-login-form-row">
            <label for="tl-info-cweapon">Custom Weapon</label>
            <input id="tl-info-cweapon" type="text" placeholder="Auto-equips if set" value="${escapeHtml(firstAcct.customWeaponName || "")}">
          </div>
          <div class="tl-login-form-row">
            <label for="tl-info-carmor">Custom Armor</label>
            <input id="tl-info-carmor" type="text" placeholder="Auto-equips if set" value="${escapeHtml(firstAcct.customArmorName || "")}">
          </div>
          <div style="font-size:11px;color:#aaccff;margin-bottom:4px;">
            VIP Name Tags: [C=color], [F=font], [B], [E]<br>
            Preview: <span id="tl-info-preview" class="tl-vip-preview">${formatMarineName(firstAcct.name, Boolean(firstAcct.vip))}</span>
          </div>
        </div>
        <div class="tl-login-submit-row">
          <button type="button" class="tl-btn" id="tl-info-save">Save</button>
          <button type="button" class="tl-btn" id="tl-back-login" style="margin-left:6px;">Back</button>
        </div>
        <div class="tl-login-msg" id="tl-login-msg"></div>
      `;
    }

    host.innerHTML = `
      <div class="tl-title-banner-img-wrap">
        ${window.TL_ART.getTitleBanner()}
      </div>

      <h1 class="tl-welcome-h1">Welcome to Terran Legacy Classic.</h1>
      <div class="tl-welcome-sub">The only RPG based in the StarCraft Universe that you can play in your browser.</div>

      <div class="tl-login-outer">
        <div class="tl-login-grid">
          <div class="tl-login-pane">${leftPaneHtml}</div>
          <div class="tl-login-links">
            <a id="tl-link-qa">Questions/Answers</a>
            <a id="tl-link-create">Create a new character</a>
            <a id="tl-link-info">Change your info</a>
            <a id="tl-link-top">Top Marines</a>
            <a id="tl-link-contact">Contact the admin</a>
            <a id="tl-link-forums">Visit the forums</a>
            <a id="tl-link-home">Netnexus Home</a>
          </div>
        </div>
      </div>

      <div class="tl-news-pill" id="tl-news-pill">
        <span>NEWS</span>
        <span>&#9660;</span>
      </div>

      <div class="tl-news-block" id="tl-news-block">
        <div class="tl-news-bar">07/29/2003 - Welcome to Terran Legacy Classic</div>
        <div class="tl-news-body">
          Welcome to the new Terran Legacy Classic! This version will no longer be
          updated (except to fix the worst bugs). I have modified the bounty feature to
          work properly. I have also deleted some of the money on the accounts with the
          most claimed bounties.
        </div>
      </div>
    `;

    if (loginSubView === "login") {
      document.getElementById("tl-login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        attemptLogin(
          document.getElementById("tl-login-uid").value,
          document.getElementById("tl-login-pw").value,
          document.getElementById("tl-login-textsb").checked
        );
      });
    } else if (loginSubView === "create") {
      document.getElementById("tl-create-form").addEventListener("submit", (e) => {
        e.preventDefault();
        createCharacter(
          document.getElementById("tl-new-uid").value,
          document.getElementById("tl-new-name").value,
          document.getElementById("tl-new-pw").value,
          document.getElementById("tl-new-vip").checked
        );
      });
      document.getElementById("tl-back-login").addEventListener("click", () => {
        loginSubView = "login";
        render();
      });
    } else if (loginSubView === "info") {
      const sel = document.getElementById("tl-info-uid");
      const nameInp = document.getElementById("tl-info-name");
      const pwInp = document.getElementById("tl-info-pw");
      const vipCb = document.getElementById("tl-info-vip");
      const vipBox = document.getElementById("tl-info-vip-box");
      const cwInp = document.getElementById("tl-info-cweapon");
      const caInp = document.getElementById("tl-info-carmor");
      const previewEl = document.getElementById("tl-info-preview");

      const refreshPreview = () => {
        vipBox.style.display = vipCb.checked ? "block" : "none";
        previewEl.innerHTML = formatMarineName(nameInp.value, vipCb.checked);
      };

      sel.addEventListener("change", () => {
        const a = accounts[sel.value];
        if (!a) return;
        nameInp.value = a.name;
        pwInp.value = a.password || "";
        vipCb.checked = Boolean(a.vip);
        cwInp.value = a.customWeaponName || "";
        caInp.value = a.customArmorName || "";
        refreshPreview();
      });
      nameInp.addEventListener("input", refreshPreview);
      vipCb.addEventListener("change", refreshPreview);

      document.getElementById("tl-info-save").addEventListener("click", () => {
        const a = accounts[sel.value];
        if (!a) return;
        const nm = nameInp.value.trim();
        if (nm) a.name = nm.slice(0, 120);
        a.password = pwInp.value;
        a.vip = vipCb.checked;
        a.customWeaponName = cwInp.value.trim().slice(0, 48);
        a.customArmorName = caInp.value.trim().slice(0, 48);
        applyCustomGearSync(a);
        saveAccounts();
        setLoginFeedback("Character info & custom gear updated.", true);
      });
      document.getElementById("tl-back-login").addEventListener("click", () => {
        loginSubView = "login";
        render();
      });
    }

    document.getElementById("tl-link-qa").addEventListener("click", openQaModal);
    document.getElementById("tl-link-create").addEventListener("click", () => {
      loginSubView = "create";
      render();
    });
    document.getElementById("tl-link-info").addEventListener("click", () => {
      loginSubView = "info";
      render();
    });
    document.getElementById("tl-link-top").addEventListener("click", openTopMarinesModal);
    document.getElementById("tl-link-contact").addEventListener("click", () => {
      openModal("Contact the Admin", "Running in local single-player mode. Edit <code>data/config.js</code> or other files in <code>data/</code> to customize your colony!");
    });
    document.getElementById("tl-link-forums").addEventListener("click", () => {
      openModal("NetNexus Forums", "Offline mode — the original NetNexus forums are archived externally.");
    });
    document.getElementById("tl-link-home").addEventListener("click", () => {
      loginSubView = "login";
      render();
    });
    document.getElementById("tl-news-pill").addEventListener("click", () => {
      const nb = document.getElementById("tl-news-block");
      nb.style.display = nb.style.display === "none" ? "block" : "none";
    });
  }

  // === RENDER ANTI-BOT CAPTCHA SCREEN ===
  function renderCaptchaScreen() {
    const host = document.getElementById("tl-captcha-screen");
    host.innerHTML = `
      <div class="tl-terminal-frame">
        <div class="tl-terminal" style="justify-content: flex-end; height: 174px;">
          <div class="tl-terminal-inner">
            <div class="tl-captcha-terminal-title">Anti-Bot</div>
            <div class="tl-log-line tl-log-white">
              To prevent the use of bots in Terran Legacy, this new 'bot-killer' has been installed. You should see an image below, containing some text. Enter that text into the box below it and press 'submit'. If you have any problems, contact Kidcool and they will be resolved. This check will occur on login and every ~800 turns.
            </div>
            ${captchaMessage ? `<div class="tl-log-line tl-log-red" style="margin-top:4px;">${escapeHtml(captchaMessage)}</div>` : ""}
          </div>
        </div>
      </div>

      <canvas id="tl-captcha-canvas" class="tl-captcha-canvas" width="272" height="74"></canvas>

      <form id="tl-captcha-form" class="tl-captcha-prompt">
        <label for="tl-captcha-input">There are ${CFG.captchaLength || 8} characters to enter.</label>
        <input id="tl-captcha-input" class="tl-captcha-input" type="text" maxlength="${CFG.captchaLength || 8}" autocomplete="off" autofocus>
        <button type="submit" class="tl-btn">Compare</button>
      </form>
    `;

    drawCaptchaCanvas(captchaCode);
    const inp = document.getElementById("tl-captcha-input");
    if (inp) inp.focus();
    document.getElementById("tl-captcha-form").addEventListener("submit", (e) => {
      e.preventDefault();
      submitCaptcha();
    });
  }

  // === RENDER GAME SCREEN ===
  function renderSidebar() {
    const titleEl = document.getElementById("tl-location-title");
    const navEl = document.getElementById("tl-nav-stack");
    const artEl = document.getElementById("tl-scene-art");
    const footerEl = document.getElementById("tl-sidebar-footer");
    navEl.innerHTML = "";

    const loc = state.location;
    if (loc === "stasis") {
      titleEl.textContent = "";
      artEl.classList.add("hidden");
      footerEl.style.visibility = "hidden";
      return;
    }
    footerEl.style.visibility = "visible";

    const titles = {
      base: "MAIN BASE",
      wastelands: "WASTELANDS",
      combat: "COMBAT",
      hospital: "HOSPITAL",
      bobs: "BOB'S GUNS",
      contraband: "BOB'S GUNS",
      armor: "ARMOR SHOP",
      forbidden: "ARMOR SHOP", // VERIFIED: the locker uses the armor shop's title
      training: "TRAINING CENTER",
      bank: "FIRST FEDERAL BANK",
      barracks: "BARRACKS",
      dark_corner: "A DARK CORNER", // VERIFIED
      mp_arena: "MULTI-PLAYER ARENA", // VERIFIED
      casino: "VESPENE NUGGET"
    };
    titleEl.textContent = titles[loc] || "MAIN BASE";

    const menus = {
      base: [
        { label: "WASTELANDS", action: () => go("wastelands") },
        { label: "HOSPITAL", action: () => go("hospital") },
        { label: "BOB'S GUNS", action: () => go("bobs") },
        { label: "ARMOR", action: () => go("armor") },
        { label: "TRAINING", action: () => go("training") },
        { label: "BANK", action: () => go("bank") },
        { label: "MP ARENA", action: () => go("mp_arena") },
        { label: "BARRACKS", action: () => go("barracks") },
        { label: "DARK CORNER", action: () => go("dark_corner") }
      ],
      wastelands: [
        { label: "SEARCH", action: searchWastelands },
        { label: "BASE", action: () => go("base") }
      ],
      // VERIFIED menu of the item-find page (its title really reads MAIN BASE)
      item_find: [
        { label: "PICKUP", action: pickupPendingDrop },
        { label: "USE CURRENT ITEM", action: useItemAtFind },
        { label: "WASTELANDS", action: leavePendingDrop },
        { label: "BASE", action: () => go("base") }
      ],
      combat: [
        { label: "ATTACK", action: combatAttack },
        { label: "UNTIL DEATH", action: combatUntilDeath },
        { label: "RUN", action: combatRun }
      ],
      hospital: [
        { label: "HEAL ME", action: () => hospitalHeal("all") },
        { label: "BASE", action: () => go("base") }
      ],
      // VERIFIED 1:1: Bob's Guns only has SELL and BASE (Contraband is a one-time visit via Erica)
      bobs: [
        { label: "SELL", action: () => sellEquipped("weapon") },
        { label: "BASE", action: () => go("base") }
      ],
      contraband: [
        { label: "SELL", action: () => sellEquipped("weapon") },
        { label: "BASE", action: () => go("base") }
      ],
      armor: [
        { label: "SELL", action: () => sellEquipped("armor") },
        { label: "BASE", action: () => go("base") }
      ],
      forbidden: [
        { label: "SELL", action: () => sellEquipped("armor") },
        { label: "BASE", action: () => go("base") }
      ],
      dark_corner: [
        { label: "BASE", action: () => go("base") } // VERIFIED: the only button
      ],
      mp_arena: [
        { label: "BASE", action: () => go("base") } // VERIFIED: the only button
      ],
      training: [
        { label: "BUY LIFE", action: trainingBuyLife },
        { label: "PROMOTION", action: trainingPromote },
        { label: "BASE", action: () => go("base") }
      ],
      bank: [
        { label: "DEPOSIT", action: () => bankAction("deposit", state.credits) },
        { label: "WITHDRAW", action: () => bankAction("withdraw", state.bank) },
        {
          label: "HISTORY",
          action: () => {
            state.showBankHistory = !state.showBankHistory;
            render();
          }
        },
        { label: "BASE", action: () => go("base") }
      ],
      barracks: [
        { label: "FLIRT", action: openFlirt },
        {
          label: "NEWS",
          action: () =>
            openModal(
              "Colony News",
              state.newsLog
                .map((n) => {
                  if (typeof n === "string") return `<div>${escapeHtml(n)}</div>`;
                  return `<div>${n.isHtml ? n.text : escapeHtml(n.text)}</div>`;
                })
                .join("")
            )
        },
        { label: "TOP MARINES", action: openTopMarinesModal },
        {
          label: "PAGER",
          action: () => {
            log("Pager is offline in single-player mode.", "white");
            saveAccounts();
            render();
          }
        },
        { label: "CASINO", action: () => go("casino") },
        { label: "BASE", action: () => go("base") }
      ],
      casino: [
        {
          label: "GAMBLE",
          action: () => {
            const inp = document.getElementById("tl-casino-bet");
            gambleSlots(inp ? inp.value : 0);
          }
        },
        { label: "BARRACKS", action: () => go("barracks") }
      ]
    };

    for (const item of menus[loc] || menus.base) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tl-nav-btn";
      btn.textContent = item.label;
      btn.addEventListener("click", item.action);
      navEl.appendChild(btn);
    }

    // VERIFIED from the sidebar's HTML (2026-12-17): under the four links of the item-find page the original prints
    // this apology in small Arial type (the four are text links there, not picture buttons).
    if (loc === "item_find") {
      const note = document.createElement("div");
      note.className = "tl-nav-note";
      note.textContent = "(Forgive the lack of graphics here. It was very late when I added this)";
      navEl.appendChild(note);
    }

    const artHtml = window.TL_ART.get(loc);
    if (artHtml) {
      artEl.innerHTML = artHtml;
      artEl.classList.remove("hidden");
    } else {
      artEl.innerHTML = "";
      artEl.classList.add("hidden");
    }
  }

  // VERIFIED from ~1,860 live page changes: the message box keeps the last 3 lines
  // from before, adds every new line from your action, then keeps the last 7.
  // (So a kill with the promotion NEWS shows all 7 new lines; an attack shows 3 + 2.)
  function messageBoxLines() {
    if (!state.boxLines) { // first look (or an older save): start from the latest lines
      state.boxLines = state.logs.slice(-5);
      state.boxShownSeq = state.logSeq || 0;
      return state.boxLines;
    }
    const shownSeq = state.boxShownSeq || 0;
    const fresh = state.logs.filter((e) => (e.seq || 0) > shownSeq);
    if (fresh.length) {
      const old = (state.boxLines || []).slice(-(CFG.messageBoxKeepOld || 3));
      state.boxLines = [...old, ...fresh].slice(-(CFG.messageBoxMax || 7));
      state.boxShownSeq = state.logSeq || 0;
    }
    return state.boxLines;
  }

  function renderTerminal() {
    const inner = document.getElementById("tl-terminal-inner");
    const box = document.getElementById("tl-terminal");
    inner.innerHTML = messageBoxLines()
      .map((entry) => {
        const content = entry.isHtml ? entry.text : escapeHtml(entry.text);
        return `<div class="tl-log-line tl-log-${entry.color || "white"}">${content}</div>`;
      })
      .join("");
    box.scrollTop = box.scrollHeight;
  }

  function renderHudAndContext() {
    const host = document.getElementById("tl-workspace");
    host.innerHTML = "";
    const rank = getRank(state.rankIndex);
    const formattedName = formatMarineName(state.name, Boolean(state.vip));

    // STASIS SCREEN
    if (state.location === "stasis") {
      const wrap = document.createElement("div");
      wrap.innerHTML = `
        <div class="tl-stasis-box">
          <div class="tl-stasis-header">${escapeHtml(rank.name)} ${formattedName}</div>
          <div class="tl-stasis-body">You are in stasis. Check the status screen for more information.</div>
        </div>
        <button type="button" class="tl-btn" id="tl-stasis-check">Am I out of stasis yet?</button>
      `;
      host.appendChild(wrap);
      document.getElementById("tl-stasis-check").addEventListener("click", () => {
        checkStasisTransition(true);
        saveAccounts();
        render();
      });
      return;
    }

    const weapon = getWeapon(state.weaponId);
    const armor = getArmor(state.armorId);
    const item = getItem(state.itemId);
    const hpPct = state.maxHp > 0 ? Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100)) : 0;
    const expNextText = rank.expNext > 0 ? fmtInt(rank.expNext) : "MAX";

    let itemCellHtml = "No item";
    if (item) {
      itemCellHtml = `${escapeHtml(item.name)} <a class="tl-item-link" id="tl-item-info">[?]</a>`;
      // VERIFIED (4,016 recorded fight pages): the card reads "Lottery Ticket [?] [use] [drop]" during a fight
      // exactly as outside one. (v3.35 hid [use] and [drop] in a fight: that was a misreading.)
      if (item.usable) {
        itemCellHtml += `<a class="tl-item-link" id="tl-item-use">[use]</a>`;
      }
      itemCellHtml += `<a class="tl-item-link" id="tl-item-drop">[drop]</a>`;
    }

    const hudRow = document.createElement("div");
    hudRow.className = "tl-hud-row";

    hudRow.innerHTML = `
      <table class="tl-hud-table">
        <tr><th colspan="2">${escapeHtml(rank.name)} ${formattedName}</th></tr>
        <tr><td class="label-col">Credits</td><td class="value-col">${fmtMoney(state.credits)}</td></tr>
        <tr><td class="label-col">Bank</td><td class="value-col">${fmtMoney(state.bank)}</td></tr>
        <tr>
          <td class="label-col">Health</td>
          <td class="value-col">
            <div class="tl-hp-wrap">
              <div class="tl-hp-bar-track"><div class="tl-hp-bar-fill" style="width:${hpPct}%"></div></div>
              <span class="tl-hp-text">(${fmtInt(state.hp)}/${fmtInt(state.maxHp)})</span>
            </div>
          </td>
        </tr>
        <tr><td class="label-col">Weapon</td><td class="value-col">${escapeHtml(weapon.equippedName || weapon.name)}</td></tr>
        <tr><td class="label-col">Armor</td><td class="value-col">${escapeHtml(armor.equippedName || armor.name)}</td></tr>
        <tr><td class="label-col">Item</td><td class="value-col">${itemCellHtml}</td></tr>
        <tr><td class="label-col">Exp.</td><td class="value-col">${fmtInt(state.exp)}/${expNextText}</td></tr>
        <tr><td class="label-col">Kills</td><td class="value-col">${state.kills}-${state.deaths}</td></tr>
      </table>
      <div class="tl-inline-panel" id="tl-inline-panel"></div>
    `;
    host.appendChild(hudRow);

    if (item) {
      document.getElementById("tl-item-info").addEventListener("click", inspectItem);
      const useBtn = document.getElementById("tl-item-use");
      if (useBtn) useBtn.addEventListener("click", useItem);
      const dropBtn = document.getElementById("tl-item-drop");
      if (dropBtn) dropBtn.addEventListener("click", dropItem);
    }

    const inline = document.getElementById("tl-inline-panel");

    if (state.location === "combat" && state.activeEnemy) {
      const e = state.activeEnemy;
      const ePct = e.maxHp > 0 ? Math.max(0, Math.min(100, (e.hp / e.maxHp) * 100)) : 0;
      const eCard = document.createElement("div");
      eCard.className = "tl-enemy-card";
      eCard.innerHTML = `
        <table class="tl-hud-table">
          <tr><th colspan="2">${escapeHtml(e.name)} - ${escapeHtml(e.unitType)}</th></tr>
          <tr>
            <td class="label-col">Health</td>
            <td class="value-col">
              <div class="tl-hp-wrap">
                <div class="tl-hp-bar-track"><div class="tl-hp-bar-fill" style="width:${ePct}%"></div></div>
                <span class="tl-hp-text">(${fmtInt(e.hp)}/${fmtInt(e.maxHp)})</span>
              </div>
            </td>
          </tr>
          <tr><td class="label-col">Weapon</td><td class="value-col">${escapeHtml(e.weapon)}</td></tr>
          <tr><td class="label-col">Armor</td><td class="value-col">${escapeHtml(e.armorName)}</td></tr>
        </table>
      `;
      host.appendChild(eCard);
    }

    if (state.location === "hospital") {
      inline.innerHTML = `
        <label for="tl-heal-select">How many hit points do you want healed?</label>
        <div class="tl-inline-controls">
          <select id="tl-heal-select" class="tl-select">
            <option value="all">All HP</option>
            <option value="1">1 HP</option>
            <option value="5">5 HP</option>
            <option value="10">10 HP</option>
            <option value="50">50 HP</option>
            <option value="100">100 HP</option>
            <option value="500">500 HP</option>
          </select>
          <button type="button" class="tl-btn" id="tl-heal-btn">Heal</button>
        </div>
      `;
      document.getElementById("tl-heal-btn").addEventListener("click", () => {
        hospitalHeal(document.getElementById("tl-heal-select").value);
      });
    }

    if (state.location === "bobs" || state.location === "contraband") {
      const isContraband = state.location === "contraband";
      const list = D.weapons.filter((w) => w.shop === state.location);
      inline.innerHTML = `
        <label for="tl-buy-select">The following items are for sale:</label>
        <div class="tl-inline-controls">
          <select id="tl-buy-select" class="tl-select">
            ${list
              .map((w) => {
                const priceTxt = isContraband ? fmtCommaInt(w.cost) : fmtInt(w.cost);
                return `<option value="${w.id}">${escapeHtml(w.name)} - $${priceTxt}</option>`;
              })
              .join("")}
          </select>
          <button type="button" class="tl-btn" id="tl-buy-btn">Buy</button>
        </div>
      `;
      document.getElementById("tl-buy-btn").addEventListener("click", () => {
        buyGear("weapon", document.getElementById("tl-buy-select").value);
      });

      // VERIFIED 1:1: Helper note appears on Bob's Guns only (not on Contraband)
      if (!isContraband) {
        const note = document.createElement("div");
        note.className = "tl-shop-note";
        note.textContent = "A '2x' beside a weapon name means the weapon fires twice.";
        host.appendChild(note);
      }

      const grid = document.createElement("div");
      grid.className = "tl-shop-grid";
      for (const w of list) {
        const tbl = document.createElement("table");
        tbl.className = "tl-shop-card";
        const vipBadge = w.vip ? ` <span class="tl-vip-tag">(VIP)</span>` : "";
        const costStr = isContraband ? fmtContrabandCost(w.cost) : fmtMoney(w.cost);
        tbl.innerHTML = `
          <tr><th colspan="2">${escapeHtml(w.name)}${vipBadge}</th></tr>
          <tr><td>Cost: ${costStr}</td><td>Damage: ${w.minDmg}-${w.maxDmg}</td></tr>
          <tr><td colspan="2">${w.note}</td></tr>
        `;
        grid.appendChild(tbl);
      }
      host.appendChild(grid);
    }

    if (state.location === "armor" || state.location === "forbidden") {
      const list = D.armors.filter((a) => a.shop === state.location);
      inline.innerHTML = `
        <label for="tl-buy-select">The following items are for sale:</label>
        <div class="tl-inline-controls">
          <select id="tl-buy-select" class="tl-select">
            ${list.map((a) => `<option value="${a.id}">${escapeHtml(a.name)} - ${state.location === "forbidden" ? fmtLockerCost(a.cost, false) : "$" + fmtCommaInt(a.listedCost != null ? a.listedCost : a.cost)}</option>`).join("")}
          </select>
          <button type="button" class="tl-btn" id="tl-buy-btn">Buy</button>
        </div>
      `;
      document.getElementById("tl-buy-btn").addEventListener("click", () => {
        buyGear("armor", document.getElementById("tl-buy-select").value);
      });

      const grid = document.createElement("div");
      grid.className = "tl-shop-grid";
      for (const a of list) {
        const tbl = document.createElement("table");
        tbl.className = "tl-shop-card";
        const vipBadge = a.vip ? ` <span class="tl-vip-tag">(VIP)</span>` : "";
        tbl.innerHTML = `
          <tr><th colspan="2">${escapeHtml(a.name)}${vipBadge}</th></tr>
          <tr><td>Cost: ${state.location === "forbidden" ? fmtLockerCost(a.cost) : fmtMoney(a.listedCost != null ? a.listedCost : a.cost)}</td><td>Armor: ${a.armor}</td></tr>
          ${a.note ? `<tr><td colspan="2">${escapeHtml(a.note)}</td></tr>` : ""}
        `;
        grid.appendChild(tbl);
      }
      host.appendChild(grid);
    }

    if (state.location === "mp_arena") {
      // VERIFIED layout: a list whose first entry reads "Select a user to attack", then the marines who are waiting
      // ("<Rank> <name>"), or "No one is here"; and two buttons.
      // VERIFIED (2026-12-16, Staff Sergeant): "Wait for a challenge" prints "You are in the Multi-Player Arena,
      // waiting for a challenge" (no full stop) and your own marine is then in the list.
      const mp = document.createElement("div");
      mp.className = "tl-bank-panel";
      const me = state.arenaWaiting
        ? `<option value="__self">${escapeHtml(rank.name)} ${escapeHtml(stripNameTags(state.name))}</option>`
        : `<option value="">No one is here</option>`;
      mp.innerHTML = `
        <div class="tl-bank-row">
          <select id="tl-mp-target" class="tl-input"><option value="">Select a user to attack</option>${me}</select>
        </div>
        <div class="tl-bank-buttons">
          <button type="button" class="tl-btn" id="tl-mp-attack">Attack!</button>
          <button type="button" class="tl-btn" id="tl-mp-wait">Wait for a challenge</button>
        </div>
      `;
      host.appendChild(mp);
      document.getElementById("tl-mp-wait").addEventListener("click", () => {
        if (recordTurn()) return;
        state.arenaWaiting = true;
        log("You are in the Multi-Player Arena, waiting for a challenge", "white");
        saveAccounts();
        render();
      });
      document.getElementById("tl-mp-attack").addEventListener("click", () => {
        const target = document.getElementById("tl-mp-target").value;
        if (recordTurn()) return;
        if (target === "__self") {
          // VERIFIED lines (2026-12-16): attacking your own entry.
          // DELIBERATE DIFFERENCE (DIFFERENCES.md A6): in the original these 30 seconds are not enforced - "Am I
          // out of stasis yet?" seven seconds later led straight to the hospital. Here they last 30 seconds. As
          // recorded, nothing is lost: health and credits stay, and there is no "found and revived" line.
          log("Attacking yourself is NOT an option!", "white");
          log("This 'll keep you from hurting yourself.", "white");
          log(`You can not play for ${stasisDuration(30)}.`, "white");
          state.stasisUntil = Date.now() + 30 * 1000;
          state.stasisSelf = true;
          state.arenaWaiting = false;
          state.activeEnemy = null;
          state.location = "stasis";
        } else {
          // Offline there is nobody else to attack. What the original answers with nobody selected was not recorded.
          log("No one is here. (Single-player offline mode)", "white");
        }
        saveAccounts();
        render();
      });
    }

    if (state.location === "dark_corner") {
      // VERIFIED layout: two questions and a "Mark!" button under the status card.
      const dc = document.createElement("div");
      dc.className = "tl-bank-panel";
      dc.innerHTML = `
        <div class="tl-bank-row">
          <label for="tl-bounty-name">On whose head is this bounty?</label>
          <input id="tl-bounty-name" class="tl-input" type="text" style="width:165px">
        </div>
        <div class="tl-bank-row">
          <label for="tl-bounty-amount">How much is this bounty worth?</label>
          <input id="tl-bounty-amount" class="tl-input" type="text" style="width:165px">
        </div>
        <div class="tl-bank-buttons">
          <button type="button" class="tl-btn" id="tl-bounty-mark">Mark!</button>
        </div>
      `;
      host.appendChild(dc);
      document.getElementById("tl-bounty-mark").addEventListener("click", () => {
        // VERIFIED 2026-12-14 (all four answers seen live at Sergeant):
        //  - price under 10,000: "Sir! My minimum.. price.. is 10,000 credits!" (nothing charged)
        //  - target of too low a rank: "Sir, I have not the stomach for that! Mark somebody more experienced!  is only a
        //    Specialist" (the original leaves the name out; nothing charged)
        //  - a name that does not exist: the game frame is replaced by a bare page "Error: That username is not in our
        //    database!" plus a "Time: ..." line; the Base button is dead after that and only the browser's Back helps
        //  - accepted (10,000 on a real player): "Sir, I swear that <Name> will meet an untimely end!" and
        //    "After my fee (5000), a bounty of 5000 has been placed on <Name> (<NAME>)"
        // Offline there are no other players, so every name is unknown. The clone prints the error line in the
        // message box instead of breaking the page.
        // RECORDED 2026-12-17 (hand tests with three accounts):
        //  - your own ID as the target: "You cannot put a price on your own head, sir!"
        //  - a price above the credits on hand (the bank does not count): "I must insist on full payment up front!
        //    Return when you can afford... my services."
        //  - half of the price is the man's fee, the other half is the bounty; no rank limit upward or downward
        //    between Corporal and Sergeant Major; several bounties on one marine add up.
        // The order in which the original checks these is a GUESS (each was seen alone).
        const price = parseInt(String(document.getElementById("tl-bounty-amount").value).replace(/[$,\s]/g, ""), 10) || 0; // v3.47.1: a minus sign is kept
        const who = String(document.getElementById("tl-bounty-name").value || "").trim().toLowerCase();
        if (recordTurn()) return; // a click like any other: counts toward the bot-killer and is saved
        if (who && who === String(activeUserId || "").toLowerCase()) log("You cannot put a price on your own head, sir!", "white");
        else if (price < 10000) log("Sir! My minimum.. price.. is 10,000 credits!", "white");
        else if (price > state.credits) log("I must insist on full payment up front! Return when you can afford... my services.", "white");
        else log("Error: That username is not in our database!", "white");
        saveAccounts();
        render();
      });
    }

    if (state.location === "bank") {
      const bankDiv = document.createElement("div");
      bankDiv.className = "tl-bank-panel";
      bankDiv.innerHTML = `
        <div class="tl-bank-row">
          <label for="tl-bank-recip">Transfer recipient</label>
          <input id="tl-bank-recip" class="tl-input" type="text" style="width:165px" placeholder="User ID">
        </div>
        <div class="tl-bank-row">
          <label for="tl-bank-amount">Amount</label>
          <input id="tl-bank-amount" class="tl-input" type="number" min="0" value="0" style="width:92px">
        </div>
        <div class="tl-bank-buttons">
          <button type="button" class="tl-btn" id="tl-bank-dep">Deposit</button>
          <button type="button" class="tl-btn" id="tl-bank-wit">Withdraw</button>
          <button type="button" class="tl-btn" id="tl-bank-trf">Transfer</button>
        </div>
        <table class="tl-fee-table">
          <tr><th colspan="2">Transfer fees</th></tr>
          <tr><td>Vip to Vip</td><td>1%</td></tr>
          <tr><td>Vip to User</td><td>7.5%</td></tr>
          <tr><td>User to Anybody</td><td>15%</td></tr>
        </table>
      `;
      host.appendChild(bankDiv);

      if (state.showBankHistory) {
        const hist = document.createElement("div");
        hist.style.marginTop = "10px";
        hist.innerHTML = `<strong>Recent Transactions:</strong><br>` +
          (state.bankHistory.length ? state.bankHistory.map((h) => `<div>${escapeHtml(h)}</div>`).join("") : "<div>No transactions yet.</div>");
        host.appendChild(hist);
      }

      document.getElementById("tl-bank-dep").addEventListener("click", () => {
        bankAction("deposit", document.getElementById("tl-bank-amount").value);
      });
      document.getElementById("tl-bank-wit").addEventListener("click", () => {
        bankAction("withdraw", document.getElementById("tl-bank-amount").value);
      });
      document.getElementById("tl-bank-trf").addEventListener("click", () => {
        bankAction("transfer", document.getElementById("tl-bank-amount").value, document.getElementById("tl-bank-recip").value);
      });
    }

    if (state.location === "barracks" && state.showFlirtPanel) {
      inline.innerHTML = `
        <label for="tl-flirt-select">How do you want to flirt?</label>
        <div class="tl-inline-controls">
          <select id="tl-flirt-select" class="tl-select">
            <option value="smile">Smile at Erica</option>
            <option value="wink">Wink at Erica</option>
            <option value="cheek">Kiss Erica on the cheek</option>
            <option value="lips">Kiss Erica on the lips</option>
            <option value="propose">Propose to Erica</option>
          </select>
          <button type="button" class="tl-btn" id="tl-flirt-btn">Flirt!</button>
        </div>
      `;
      document.getElementById("tl-flirt-btn").addEventListener("click", () => {
        flirtWithErica(document.getElementById("tl-flirt-select").value);
      });
    }

    if (state.location === "casino") {
      inline.innerHTML = `
        <label for="tl-casino-bet">How much do you want to bet?</label>
        <div class="tl-inline-controls">
          <input id="tl-casino-bet" class="tl-input" type="text" style="width:165px">
          <button type="button" class="tl-btn" id="tl-casino-btn">Gamble!</button>
        </div>
      `;
      document.getElementById("tl-casino-btn").addEventListener("click", () => {
        gambleSlots(document.getElementById("tl-casino-bet").value);
      });
    }
  }

  function render() {
    const loginEl = document.getElementById("tl-login-screen");
    const captchaEl = document.getElementById("tl-captcha-screen");
    const gameEl = document.getElementById("tl-game-shell");

    document.body.classList.toggle("login-mode", screenMode === "login");

    loginEl.classList.toggle("hidden", screenMode !== "login");
    captchaEl.classList.toggle("hidden", screenMode !== "captcha");
    gameEl.classList.toggle("hidden", screenMode !== "game");

    if (screenMode === "login") {
      document.body.classList.remove("text-sidebars");
      renderLoginScreen();
      return;
    }

    if (screenMode === "captcha") {
      document.body.classList.remove("text-sidebars");
      renderCaptchaScreen();
      return;
    }

    document.body.classList.toggle("text-sidebars", Boolean(state.textSidebars));
    const cb = document.getElementById("tl-text-sidebars-cb");
    if (cb) cb.checked = Boolean(state.textSidebars);
    renderSidebar();
    renderTerminal();
    renderHudAndContext();
  }

  // === MODALS ===
  function openModal(title, bodyHtml) {
    document.getElementById("tl-modal-title").textContent = title;
    document.getElementById("tl-modal-body").innerHTML = bodyHtml;
    document.getElementById("tl-modal-backdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("tl-modal-backdrop").classList.add("hidden");
  }

  function openSettingsModal() {
    if (!state) return;
    openModal(
      "Local Character, VIP & Save",
      `
      <div style="margin-bottom:8px;">
        <label>Marine Name: <input id="tl-set-name" class="tl-input" style="width:240px" value="${escapeHtml(state.name)}"></label>
      </div>
      <div style="margin-bottom:8px;">
        <label style="cursor:pointer;">
          <input type="checkbox" id="tl-set-vip" ${state.vip ? "checked" : ""}> Enable Netnexus VIP (Contraband VIP weapons, Custom Gear &amp; Name Colors)
        </label>
      </div>
      <div id="tl-set-vip-box" class="tl-vip-section" style="display:${state.vip ? "block" : "none"}; margin-bottom:10px;">
        <div style="margin-bottom:6px;">
          <label>Custom Weapon: <input id="tl-set-cweapon" class="tl-input" style="width:200px" placeholder="Leave blank to disable" value="${escapeHtml(state.customWeaponName || "")}"></label>
        </div>
        <div style="margin-bottom:6px;">
          <label>Custom Armor: <input id="tl-set-carmor" class="tl-input" style="width:210px" placeholder="Leave blank to disable" value="${escapeHtml(state.customArmorName || "")}"></label>
        </div>
        <div style="font-size:12px;color:#aaccff;">
          Name Tags: <code>[C=color]</code>, <code>[F=font]</code>, <code>[B]</code>, <code>[E]</code><br>
          Preview: <span id="tl-set-preview" class="tl-vip-preview">${formatMarineName(state.name, Boolean(state.vip))}</span>
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <button type="button" class="tl-btn" id="tl-set-save">Save Options</button>
        <button type="button" class="tl-btn" id="tl-set-reset" style="margin-left:6px;">Reset This Marine</button>
      </div>
      <hr style="border-color:#223377;">
      <div style="margin-bottom:6px;"><strong>Backup / Restore Save JSON:</strong></div>
      <textarea id="tl-save-json">${escapeHtml(JSON.stringify(state))}</textarea>
      <div style="margin-top:6px;">
        <button type="button" class="tl-btn" id="tl-import-btn">Import JSON</button>
        <button type="button" class="tl-btn" id="tl-copy-btn">Copy Save</button>
      </div>
      `
    );

    const nameInp = document.getElementById("tl-set-name");
    const vipCb = document.getElementById("tl-set-vip");
    const vipBox = document.getElementById("tl-set-vip-box");
    const previewEl = document.getElementById("tl-set-preview");

    const refreshPreview = () => {
      vipBox.style.display = vipCb.checked ? "block" : "none";
      previewEl.innerHTML = formatMarineName(nameInp.value, vipCb.checked);
    };
    nameInp.addEventListener("input", refreshPreview);
    vipCb.addEventListener("change", refreshPreview);

    document.getElementById("tl-set-save").addEventListener("click", () => {
      const nm = nameInp.value.trim();
      if (nm) state.name = nm.slice(0, 120);
      state.vip = vipCb.checked;
      state.customWeaponName = document.getElementById("tl-set-cweapon").value.trim().slice(0, 48);
      state.customArmorName = document.getElementById("tl-set-carmor").value.trim().slice(0, 48);
      applyCustomGearSync(state);
      saveAccounts();
      closeModal();
      render();
    });

    document.getElementById("tl-set-reset").addEventListener("click", () => {
      if (confirm(`Reset Marine "${stripNameTags(state.name)}" back to Recruit?`)) {
        state = createDefaultState(activeUserId, state.name, state.password);
        accounts[activeUserId] = state;
        saveAccounts();
        closeModal();
        render();
      }
    });

    document.getElementById("tl-copy-btn").addEventListener("click", () => {
      const ta = document.getElementById("tl-save-json");
      ta.select();
      document.execCommand("copy");
    });

    document.getElementById("tl-import-btn").addEventListener("click", () => {
      try {
        const parsed = JSON.parse(document.getElementById("tl-save-json").value);
        if (!parsed || typeof parsed.name !== "string") throw new Error("Invalid save");
        state = Object.assign(createDefaultState(activeUserId, parsed.name, state.password), parsed, { version: 3, userId: activeUserId });
        accounts[activeUserId] = state;
        saveAccounts();
        closeModal();
        render();
      } catch (e) {
        alert("Invalid save JSON.");
      }
    });
  }

  // === INIT ===
  window.addEventListener("DOMContentLoaded", () => {
    loadAccounts();

    document.getElementById("tl-text-sidebars-cb").addEventListener("change", (e) => {
      if (!state) return;
      state.textSidebars = e.target.checked;
      saveAccounts();
      render();
    });

    document.getElementById("tl-open-settings").addEventListener("click", openSettingsModal);
    document.getElementById("tl-logout-btn").addEventListener("click", logoutToTitle);
    document.getElementById("tl-modal-close").addEventListener("click", closeModal);
    document.getElementById("tl-modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "tl-modal-backdrop") closeModal();
    });

    render();
    setInterval(tickRegenAndTimers, 1000);
  });
})();
