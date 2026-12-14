"""Build bot 3.14 (campaign mode) from 3.13 + campaign.js. Every replacement must match exactly once."""
import re, sys
SRC = "/home/claude/out/terran-legacy-recorder-3.13.user.js"
OUT = "/home/claude/out/terran-legacy-recorder-3.14.user.js"
s = open(SRC, encoding="utf-8").read()
camp = open("/home/claude/work/remote/campaign.js", encoding="utf-8").read()


def rep(old, new, count=1):
    global s
    assert s.count(old) == count, (s.count(old), old[:80])
    s = s.replace(old, new)


rep("// @version      3.13", "// @version      3.14")
rep('const VERSION = "3.13";', 'const VERSION = "3.14";')

# the Vulture suit's worn name (seen live 2026-12-14)
rep('SHIELD01: "Level 1 Energy Shield", GOLIATH: "Goliath Mech Armor" },',
    'SHIELD01: "Level 1 Energy Shield", VULTURE: "Vulture Combat Suit", GOLIATH: "Goliath Mech Armor" },')

# a plan step may ask for an empty slot: armor "NONE" = sell what you wear and buy nothing
rep('''      const want = step[slot.toLowerCase()];
      if (!want || !have[slot]) continue;
''', '''      const want = step[slot.toLowerCase()];
      if (!want || !have[slot]) continue;
      if (want === "NONE") {
        if (have[slot] === EMPTY_SLOT[slot]) continue;
        return { slot, value: "NONE", have: have[slot], empty: false, price: 0 };
      }
''')

# stopping: remember when (campaign mode restarts by itself five minutes later)
rep('''    patchBot({ running: false, stepOnce: false, status: "Stopped: " + reason });''',
    '''    patchBot({ running: false, stepOnce: false, status: "Stopped: " + reason, campStoppedAt: Date.now() });''')

# decide(): wastelands -> walk back for a pending tour
rep('''      if ((needsHeal && !healBlocked) || s.promotePending || bankTrip || need) {
        const base = btn("base");
        if (base) return go(base, L.base);
      }
      return go(b, L.search, { search: true });''',
    '''      if ((needsHeal && !healBlocked) || s.promotePending || bankTrip || need || tourPending || s.campLife) {
        const base = btn("base");
        if (base) return go(base, L.base);
      }
      return go(b, L.search, { search: true });''')
rep('''    let b;
    let P = planNow(s, text);
    let need = P && P.step ? P.need : null;''',
    '''    let b;
    let P = planNow(s, text);
    let need = P && P.step ? P.need : null;
    const campRankNow = campaignOn() ? readRank(text) : null;
    const tourPending = !!campRankNow && campaignRank(campaignState(), campRankNow).tour < CAMPAIGN.tour.length;''')

# decide(): training center, Buy Life (campaign: click again while the game says more can be bought)
rep('''      if (s.buyLifePending) {
        // one click, and only if the promotion went through (the rank on your card changed)
        const life = btn("buyLife"), rankNow = readRank(text);
        const promoted = !!s.promotedFrom && !!rankNow && rankNow !== s.promotedFrom;
        patchBot({ buyLifePending: false, promotedFrom: null });
        if (life && promoted) return go(life, "Buy Life");
      }''',
    '''      if (s.buyLifePending || s.campLife) {
        // one click, and only if the promotion went through (the rank on your card changed).
        // Campaign mode clicks again (up to five more times) while the newest line reads "You can still buy N more HP",
        // and also comes here by itself when the rank's HP is not all bought yet (s.campLife).
        const life = btn("buyLife"), rankNow = readRank(text);
        const promoted = !!s.promotedFrom && !!rankNow && rankNow !== s.promotedFrom;
        const n = s.buyLifeClicks || 0;
        const again = campaignOn() && n > 0 && n < 6 && /^You can still buy [\\d,]+ more HP/.test(lastBoxLine(text));
        if (life && ((n === 0 && (promoted || s.campLife)) || again)) { patchBot({ buyLifeClicks: n + 1 }); return go(life, "Buy Life"); }
        patchBot({ buyLifePending: false, promotedFrom: null, buyLifeClicks: 0, campLife: null, campLifeBank: false });
      }''')

# decide(): main base -> campaign finished? tour?
rep('''    if ((b = btn("wastelands"))) {
      const bankNow = readBank(text) || 0;
      if (need) {''',
    '''    if (campaignOn()) {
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
      if (need) {''')

# step(): unknown page / stuck in campaign mode -> the browser's Back, like a person would
rep('''      patchBot({ unknownTicks: 0 });
      stopBot(d.stop);
      return 0;
    }
    if (s.unknownTicks) patchBot({ unknownTicks: 0 });
''',
    '''      patchBot({ unknownTicks: 0 });
      if (campaignOn() && s.rank && (s.backTries || 0) < 3) {
        patchBot({ backTries: (s.backTries || 0) + 1, status: "Back (a page with no buttons I know)" });
        try { rootWin.history.back(); } catch (e) {}
        return 2500;
      }
      stopBot(d.stop);
      return 0;
    }
    if (s.unknownTicks) patchBot({ unknownTicks: 0 });
''')
rep('''    const repeats = s.lastSig === sig ? (s.repeats || 0) + 1 : 1;
    if (repeats >= BOT.maxRepeats) { stopBot(`stuck clicking ${d.label} on the same page`); return 0; }''',
    '''    const repeats = s.lastSig === sig ? (s.repeats || 0) + 1 : 1;
    if (campaignOn() && s.rank && repeats >= 5 && repeats % 5 === 0 && (s.backTries || 0) < 3 && readEnemyHp(text) == null) {
      // the same click does nothing (a broken page, like the Dark Corner's error page): press Back
      patchBot({ backTries: (s.backTries || 0) + 1, repeats, lastSig: sig, status: `Back (${d.label} does nothing here)` });
      try { rootWin.history.back(); } catch (e) {}
      return 2500;
    }
    if (repeats === 1 && s.backTries) patchBot({ backTries: 0 });
    if (repeats >= BOT.maxRepeats) { stopBot(`stuck clicking ${d.label} on the same page`); return 0; }''')

# step(): the campaign's overrides, after the ordinary settings
rep('''    applySettings(P0 && P0.step && P0.step.settings);
    applyLockerCarry(text);
''', '''    applySettings(P0 && P0.step && P0.step.settings);
    applyLockerCarry(text);
    if (campaignOn() && outsideGame(docs)) {
      // the login or signup page: nothing here is the bot's business
      if (s.status !== "Waiting for you to log in") patchBot({ status: "Waiting for you to log in" });
      return 3000;
    }
    if ((await campaignStep(s, text)) === false) return 0;
    if (campaignOn() && s.rank && !rank && /^\\s*Error:/m.test(text) && !docs.some((d) => d.forms && d.forms.length) && (s.backTries || 0) < 3) {
      // the game answered with a bare error page (seen live in the Dark Corner): the menu is dead until the
      // browser goes back one page
      patchBot({ backTries: (s.backTries || 0) + 1, status: "Back (the game answered with a bare error page)" });
      try { rootWin.history.back(); } catch (e) {}
      return 3000;
    }
''')
# a new rank: the ten-minute wait after a promotion attempt is over (it guards against retrying a refused one)
rep('''      rank && rank !== s.rank ? { rank, searchesAtRank: 0, deathsAtRank: 0, deathLog: [], perHp: null, rankMaxHit: 0 } : {})));''',
    '''      rank && rank !== s.rank ? { rank, searchesAtRank: 0, deathsAtRank: 0, deathLog: [], perHp: null, rankMaxHit: 0, promoteTriedAt: null } : {})));''')

# the campaign marks itself finished (and exports) once the stop rank's tour is done
rep('''    cr.phase = "tour";
    if (cr.tour >= CAMPAIGN.tour.length) {
      if (cfg.stop) cr.phase = "done";''',
    '''    cr.phase = "tour";
    if (cr.tour >= CAMPAIGN.tour.length) {
      if (cfg.stop) {
        cr.phase = "done";
        if (!C.finished) { C.finished = true; await campaignExport(C, rank + "-end"); }
      }''', count=0)  # (applied to campaign.js below, not to the 3.13 source)

# status and badge
rep('''      settings: readJson(SETTINGS_KEY, {}),
    });
    lastStatusAt = Date.now();''',
    '''      settings: readJson(SETTINGS_KEY, {}),
      campaign: campaignOn() ? { note: s.campNote || null, state: campaignState() } : null,
    });
    lastStatusAt = Date.now();''')
rep('''    ui.status.textContent = `v${VERSION} · HP ${s.hp || "?"} · ${s.status || "Bot idle"} · ${s.actions || 0} actions${plan} · captcha letters: ${letters}`;''',
    '''    const camp = campaignOn() ? ` · ${campaignState().finished ? "campaign finished" : s.campNote || "campaign on"}` : "";
    ui.status.textContent = `v${VERSION} · HP ${s.hp || "?"} · ${s.status || "Bot idle"} · ${s.actions || 0} actions${plan}${camp} · captcha letters: ${letters}`;''')

# Auto button: stopping by hand keeps campaign mode from restarting it in this tab
rep('''    if (s.running) { patchBot({ running: false, status: "Stopped by you" }); }
    else {
      try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (e) {}
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Starting", deathLog: [] });
    }''',
    '''    if (s.running) { patchBot({ running: false, status: "Stopped by you", campUserStop: true }); }
    else {
      try { if (window.Notification && Notification.permission === "default") Notification.requestPermission(); } catch (e) {}
      patchBot({ running: true, repeats: 0, hist: [], lastSig: null, status: "Starting", deathLog: [], campUserStop: false, campStoppedAt: null });
    }''')

# the loop: campaign autostart
rep('''      try { handleAutostart(); } catch (e) {}
      try { handleCommand(); } catch (e) {}''',
    '''      try { handleAutostart(); } catch (e) {}
      try { campaignAutostart(); } catch (e) {}
      try { handleCommand(); } catch (e) {}''')

# leaving a shop with a promotion pending is not "no PROMOTION button here" (gear is bought on the way to one)
rep("""      if (s.promotePending) patchBot({ promotePending: false, promoteTriedAt: Date.now() }); // no PROMOTION button here""",
    """      if (s.promotePending && !shop) patchBot({ promotePending: false, promoteTriedAt: Date.now() }); // no PROMOTION button here""")

# campaign.js: the finished flag + final export
old = '''      if (cfg.stop) cr.phase = "done";
'''
assert camp.count(old) == 1
camp = camp.replace(old, '''      if (cfg.stop) {
        cr.phase = "done";
        if (!C.finished) { C.finished = true; await campaignExport(C, rank + "-end"); }
      }
''')
anchor = "  // ---------- the loop (runs once, in the top window) ----------\n"
assert s.count(anchor) == 1
s = s.replace(anchor, camp + anchor)
open(OUT, "w", encoding="utf-8").write(s)
print("built", OUT, len(s))
