# Terran Legacy check-in runbook

For Claude's 30-minute check-ins while the owner is away. Owner's standing instruction (2026-12-13 13:51):
keep gathering data, move up ranks when needed, and **do not move ranks until all data is gathered**.

## Each check-in

1. Open a new Claude-in-Chrome tab on `http://www.netnexus.com/tlclassic/navbar.html` (never the game itself;
   never log in; never type the password). The bot (3.13+) is loaded in that tab too and answers requests.
2. Run this (keep any wait under 40 s; results over ~1,000 characters are cut, so read in 900-character slices;
   never return URLs):

   ```js
   const id = "q" + Date.now();
   const s = JSON.parse(localStorage.getItem("tl-bot-status"));
   const set = JSON.parse(localStorage.getItem("tl-bot-settings") || "{}");
   set.maxActions = (s.actions || 0) + 6000; localStorage.setItem("tl-bot-settings", JSON.stringify(set));
   if (!s.running) localStorage.setItem("tl-bot-command", JSON.stringify({ id: "start-" + Date.now(), cmd: "start" }));
   localStorage.setItem("tl-checkin-request", JSON.stringify({ id }));   // add  detail: "L1 Guardian"  for one enemy's full tallies
   let rep = null;
   for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 1000)); rep = JSON.parse(localStorage.getItem("tl-checkin-report") || "null"); if (rep && rep.id === id) break; }
   window.__r = JSON.stringify({ st: { v: s.v, t: s.t, run: s.running, status: s.status, hp: s.hp, timer: s.timer, actions: s.actions, speed: s.speed, plan: s.plan, set: s.settings }, rep });
   window.__r.length + "|" + window.__r.slice(0, 900)
   ```
   Then `window.__r.slice(900, 1800)` and so on. If `rep` has no answer, the bot isn't loaded in the tab: reload the tab once.
3. Report format: `new` = since the last request; `rank.enemies` = running totals for the current rank:
   `e<met> k<kills> x<exp range> c<credit range> F[<armor> <enemy attacks>/<misses> <lowest>-<highest hit> p<power hits> f<while fleeing> | ...] M[<weapon> <my hits> <low>-<high> p<my power hits>]`.
   `rank.gaps` = attacks/landed/power hits by click spacing. Totals live in localStorage `tl-checkin-state`
   (they started 2026-12-13 11:06 local, record 1; before that Specialist had 876 searches in logs 20-21).
4. If `st.run` was false: the start command above restarts it (3.13 clears the stuck-detector). Say why it stopped.
   If the status time `st.t` is more than 2 minutes old, the game tab is gone or frozen: nothing can be done
   remotely; tell the owner (SendUserMessage + PushNotification).
5. Close the tab. Save a short `.md` (and the raw report `.json`) to `/home/claude/work/remote/digests/` and, staged under
   `/mnt/user-data/outputs/tl/checkins/`, to `C:\Users\YOU\Documents\Terran Legacy\logs\checkins\` (device_commit_files).
6. Publish: `/home/claude/work/remote/publish.sh "<what changed>" "<why, in a sentence or two>"` (pushes to main of
   Siiire/Terran-Legacy-Clone; scrubs personal details; no commit if nothing changed).
7. Post a short update with SendUserMessage: outcome first, plain language, numbers that matter, what happens next.
8. Schedule the next check-in in 30 minutes with send_later; the message only needs to say "follow
   /home/claude/work/remote/RUNBOOK.md" plus the current phase. Do not edit existing scheduled tasks (that prompts the owner).

## Never

- Never promote outside the rule below. Never set `autoPromote` without `promoteFromRank`.
- Never log in, type the password, or solve a captcha in your own tab. If the bot waits on a captcha, tell the owner.
- Never change bot code while away from the mock tests: `cd /home/claude/test` and run promo_test.py, misc313_test.py,
  sampleplan_test.py, plan311_test.py, locker_test.py and the older tests against the new file first.
  Bot source: `/home/claude/out/terran-legacy-recorder-<version>.user.js`; live file
  `C:\Users\YOU\Documents\Terran Legacy\bot\terran-legacy-bot.js` (stage under `/mnt/user-data/outputs/tl/bot/`).

## Phases

### Phase 1: Specialist sampling (plan `specialist-sampling-1`, step 1: Hellfire + Firebat, started 14:28 local)

Why: the Seige Tank Armor (45) hides every enemy roll at Specialist, and several enemies' lowest rolls rest on a
handful of hits. Firebat (12) shows every roll (roll = hit + 12). Hellfire (air weapon, 46-60) also checks air
enemies' armor directly (hit = roll - armor) and the two-halvings rounding on shielded ground enemies.

Quota per enemy, hits taken in Firebat (the `F[Firebat <attacks>/<misses> ...]` attack count; all land):

| Enemy | Quota | At 14:27 |
|---|---|---|
| L2 Overlord, L1 Dragoon, L1 Wounded Dragoon, L1 Rogue Wraith Fighter | 50 each | 15, 7, 11, 5 |
| L3 Hydralisk | 35 | 16 |
| L1 Guardian, L2 Mutalisk, L2 Zealot | 25 each | 4, 4, 18 |
| L1 Mutalisk | done | 140 |

Also wanted (comes with the fights): at least 30 Hellfire hits on each of L1 Mutalisk, L2 Overlord, L1 Guardian,
L1 Rogue Wraith Fighter (15 on L2 Mutalisk), and 60 Hellfire hits on L1 Dragoon (rounding test: with armor 13 a hit
of 12 can only happen if the first halving rounds up).

At each check-in during this phase:
- Put every enemy that has met its quotas into the step's run-on-sight list (keeps the bot on the ones still needed):
  edit `tl-bot-plan` -> `steps[0].settings.alwaysRunFrom` (full names, e.g. "Level 1 Mutalisk"); keep the plan `id`.
- Alternate the speed each check-in: `localStorage.removeItem("tl-bot-speed")` = fast, or set it to `"normal"`.
  The gap tallies will show whether click spacing changes the power-hit rate (so far it does not clearly:
  under 1 s 6/217 landed, 1-1.8 s 2/63, slower 2/156).
- Deaths are expected here (about one per 90 hits from power hits, plus some ordinary ones). Each costs 5 minutes and
  at most ~200 credits. If the bot stops on the death brake, the start command resumes it.
- When all quotas are met: move the plan on:
  `localStorage.setItem("tl-bot-plan-state", JSON.stringify({ id: "specialist-sampling-1", index: 1, gearSince: null, searchesAtStart: null, tries: 0 }))`
  and set `tl-bot-speed` to `"normal"` (the bot will carry 13,100 credits until it finds a cave).
- Update the clone with the measured ranges (new version folder under `/home/claude/work/`, README note, zip to the
  owner's `clone\` folder, publish).

### Phase 2: back to the Seige Tank Armor (plan step 2: Vulcan + Goliath, locker mode)

The bot buys Vulcan and Goliath, carries the armor's price, sells Goliath and buys the Seige Tank Armor at the next
cave (about 1 search in 55). Done when `st` shows armor "Seige Tank Armor". Then remove the speed key (fast is safe:
nothing gets through armor 45 at Specialist). If `status.locker.failed` is true, read what happened and report.

### Phase 3: promotion to the next rank

Only when ALL of these hold for the current rank (write each line's evidence in the check-in note):

1. At least 1,000 searches at this rank, and the enemy list is stable: no new enemy type in the last 300 searches.
2. Every enemy type: card recorded (type, HP, weapon and armor names), at least 15 kills with reward ranges
   (if the standing gear cannot kill a type, note it and use what there is), at least 25 of my hits with one weapon.
3. Every enemy type: damage range complete: its quota of visible hits in an armor that shows its lowest roll
   (no misses in that armor), as in Phase 1.
4. Hospital price, stasis time, VISA amounts seen at this rank; armor shop, Bob's Guns, bank and Training pages
   visited at this rank (gear swaps do this); no unexplained messages outstanding.
5. The bot is wearing its best armor (Seige Tank Armor now), is running, and has not died in the last 300 searches in it.
6. The clone has been updated with this rank's numbers and published.

Specialist on 2026-12-13 14:27: 1 (1,836 searches, 9 types) yes; 2 yes except L1 Dragoon kills (76 in total with
yesterday's log; fine); 3 **no** (Phase 1); 4 yes; 5 after Phase 2; 6 after Phase 1.

To promote (one rank, never more): in one go set
`tl-bot-settings` += `{ autoPromote: true, promoteFromRank: "<current rank exactly as on the card>", searchesPerRank: 1, promoteMaxDeaths: 9999 }`
and `tl-bot-speed` = `"normal"`. The bot withdraws 5,000, goes to Training, clicks Promotion once, clicks Buy Life
once, heals and carries on. `promoteFromRank` makes a second promotion impossible. At the next check-in set
`autoPromote: false`, record the new rank's name as spelled on the card, max HP, Buy Life price, exp needed, and
start that rank's checklist from zero.

### Phase 4: a new rank

- Start at normal speed in the best armor. The bot's own brakes apply (3 ordinary deaths in 50 searches stops it;
  the start command resumes, but if it keeps dying, leave it stopped and tell the owner: the armor is not enough).
- First goal: 1,000 searches for the enemy list, rewards, cards, and which enemies get through armor 45.
- Then design this rank's sampling like Phase 1: for each enemy with misses in the standing armor, use an armor
  below its lowest roll. Enemies that never miss in the standing armor already show their whole range.
- Then Phase 2 (if armor was swapped) and Phase 3 again.

## Known facts for decisions

- Armor values: Standard 3, Advanced 6, Firebat 12, L1 Energy Shield 5 + halves, Vulture 20, Goliath 35, Seige Tank 45.
  Shop codes: STANDARD, ADVANCED, FIREBAT, SHIELD01, VULTURE, GOLIATH; locker: TANKA (12,500), SHIELD03 (10,000).
  Weapons: VULCAN (ground, 2 x 41-50), MISSILE = Hellfire (air, 46-60), 45MMLASER (36-45), BAZOOKA (1-45).
- A power hit = damage through armor x (enemy's top roll + 1); about 1% of hits that get through. At Specialist any
  power hit kills unless at most 3 points get through.
- Dying costs 5 minutes of stasis and half the credits on hand. The bank is safe.
- The game tab's page only changes when the bot (or the owner) clicks. A bot that refuses to click cannot be
  unstuck from Claude's tab unless its code on that page handles the start command.

## Status log

- 2026-12-13 16:38 local: Phase 1 done. All nine Specialist enemies met their quotas (Firebat hits: Mutalisk L1 220,
  Overlord 72, Rogue Wraith 70, Hydralisk 69, Dragoon 67, Wounded Dragoon 58, Guardian 43, Zealot 38, Mutalisk L2 35).
  Clone v3.20 published. Plan moved to step 2 (Phase 2), speed normal.
  Specialist checklist: 1 yes (2,196 searches with yesterday's, 9 types), 2 yes, 3 yes, 4 yes, 6 yes;
  5 pending: Seige Tank Armor back on and no deaths in it. Promote (Phase 3) once Phase 2 is done and the bot has
  run at least 150 searches in the Seige Tank Armor without dying.
- 2026-12-13 17:21 local: Seige Tank Armor rebought at a cave. 17:47: 152 searches in it without a death, checklist
  complete, promotion triggered. 17:47:57: "You have recieved a promotion! You are now a Corporal". Buy Life paid
  840 credits (+120 HP at 7 each); max HP 275; exp to next rank 99,036; heal 2.5 a point. autoPromote switched off
  and promoteFromRank cleared at 17:48. Plan specialist-sampling-1 is finished (still on its last step: Vulcan +
  Goliath with locker armor TANKA, which the Seige Tank Armor satisfies; leave it).
- Phase 4 at Corporal started 17:48, fast speed. First fights: Level 3 Mutalisk hits 14-22 THROUGH armor 45
  (rolls 59-67; 8 of 8 attacks landed, about 150 HP lost in one fight); Level 3 Hydralisk missed. A power hit
  from a Level 3 Mutalisk kills (18 x 68). Expect power-hit deaths; they do not trip the brake. Corporal checklist
  starts from zero: needs 1,000 searches first. Enemies that never miss in armor 45 already show their whole range.
  If ordinary deaths stop the bot repeatedly, add the worst enemy to tl-bot-settings.alwaysRunFrom and report.
  NO promotion from Corporal while the owner is away unless every checklist line holds (1,000+ searches etc.).
- 2026-12-13 22:04 local: Corporal at 607 searches, 10 types, 21 deaths (20 power hits). Clone v3.23 published with
  the pool re-weighted from 556 fights. Next pool rebuild at 1,000 searches. Still to design before any promotion:
  a weaker-armor pass for Overlord L3 and Hydralisk L4, and a way to kill Dragoon L2 and Wounded Dragoon L3 for rewards.
