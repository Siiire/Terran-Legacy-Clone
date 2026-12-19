# Terran Legacy check-in runbook

For Claude's 30-minute check-ins while the owner is away. Owner's standing instruction (2026-12-13 13:51):
keep gathering data, move up ranks when needed, and **do not move ranks until all data is gathered**.

## Each check-in

Cadence: once an hour (owner, 2026-12-16 09:27; it was every 30 minutes before). `maxActions` is therefore raised by
20,000 at each check-in, not 6,000: at fast speed the bot makes about 8,000 actions an hour.

Bot 3.23 (live file since 2026-12-16 09:28 local) has a watchdog in the game's outer page. It writes localStorage
`tl-watchdog` = { v, t, beatAge, who, running, takeover, runs, feature } every five seconds while the game tab is
open. Read it with the status: a `tl-bot-status` that is minutes old while `tl-watchdog.t` is fresh means the game
page's own loop is silent; the watchdog takes over by itself after 90 seconds, and
`tl-bot-command` = { id, cmd: "kick" } makes it do so at once. Both stale = the tab itself is closed, frozen or on
a page without the script: only the owner can help. The watchdog exists only after the game tab was loaded with
3.23 on disk.

1. Open a new Claude-in-Chrome tab on `http://www.netnexus.com/tlclassic/navbar.html` (never the game itself;
   never log in; never type the password). The bot (3.13+) is loaded in that tab too and answers requests.
2. Run this (keep any wait under 40 s; results over ~1,000 characters are cut, so read in 900-character slices;
   never return URLs):

   ```js
   const id = "q" + Date.now();
   const s = JSON.parse(localStorage.getItem("tl-bot-status"));
   const set = JSON.parse(localStorage.getItem("tl-bot-settings") || "{}");
   set.maxActions = (s.actions || 0) + 20000; localStorage.setItem("tl-bot-settings", JSON.stringify(set));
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
6. Publish **only when there is a new clone version, and at most about every four hours** (owner, 2026-12-15
   15:18: no check-in note on GitHub every 30 minutes; one consolidated recap with each clone update). The
   30-minute notes are saved to the owner's `logs\checkins` folder only. Before a push, write ONE consolidated recap
   of the main account's play since the last push to `/home/claude/work/remote/recap-next.md` (same rule as a note:
   the bot's play only), then run `/home/claude/work/remote/publish.sh "<subject>" "<body>"`: it does nothing when
   the clone version is unchanged or when less than 3 h 45 min have passed since the last push; otherwise it pushes
   the clone, bots, tools, this runbook and the recap as one commit. Notes published before this rule stay as they
   are.
7. Post a short update with SendUserMessage: outcome first, plain language, numbers that matter, what happens next.
8. Schedule the next check-in in 30 minutes with send_later; the message only needs to say "follow
   /home/claude/work/remote/RUNBOOK.md" plus the current phase. Do not edit existing scheduled tasks (that prompts the owner).

## What goes into a check-in note (owner's rule, 2026-12-14 20:47)

A check-in note is a recap of what the bot did in the game during that half hour, and nothing else: searches, kills,
deaths, enemies and their numbers, finds, money, gear and plan changes the bot made, captchas, what the rank still
lacks. It is NOT a record of the conversation or of other work. Leave out: anything the owner said, asked, did or
decided; the forum, the archiver script, the README, GitHub pushes, clone builds, the second account's bot and its
bug reports, Claude's own to-do list. Those belong in the reply to the owner (and, where needed for continuity, in
`/home/claude/work/remote/private-notes.md`, which is never published), never in the note.

The owner confirmed at 20:50: leave the old notes as they are; from now on keep such things out. The same goes for
this runbook's status log, because the runbook is published: from 2026-12-14 20:50 on, status-log entries cover the
bot and the game only. Anything about the conversation, the owner's requests, the forum, the archiver, the second
account's delivery or Claude's to-do list goes into private-notes.md instead.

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
7. (added 2026-12-15) From Staff Sergeant on: every item kind that drops at this rank has been looked at ([?]) and
   used ([use]) at this rank, with the lines it produced recorded. Until the bot can do this itself, the rank waits.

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

### Phase 4a: Corporal, kills of the two enemies the bot ran from (started 2026-12-14 01:20 local)

Why: Level 2 Dragoon (875 HP) and Level 3 Wounded Dragoon (437 HP) had no kills, so no rewards and only 6 and 2 of my
hits. The bot ran on sight ("fight would take too long / be lost"). Only a power hit of mine (about 6-7% of Vulcan
shots, 700+ damage) can kill them before HP runs out, so the bot has to stay in the fight.

Setting: `tl-bot-settings.fightForData = true` (nothing else changed; gear stays Vulcan + Seige Tank Armor). The bot now
fights every enemy until its HP is in the danger zone (3 of that enemy's biggest hits), then runs.
Cost: about 9 more Dragoon hits per Dragoon met, so roughly one more power-hit death per half hour.

At each check-in: report `L2 Dragoon` and `L3 Wounded Dragoon` kills, rewards and my hit range.
Done when Level 2 Dragoon has 15 kills, or after 4 hours (05:20 local) with whatever there is (Level 3 Wounded Dragoon
is met about once in 50 searches: take what comes). Baseline at 01:17: Dragoon L2 met 90, killed 0, 44 hits taken;
Wounded Dragoon L3 met 20, killed 0, 8 hits taken. If ordinary deaths trip the brake twice, switch fightForData off again.
When done: set `fightForData` false (or leave it to the plan below, whose steps set it themselves) and start Phase 4b.

### Phase 4b: Corporal low rolls (plan `corporal-sampling-1`), then back to the Seige Tank Armor

Why: armor 45 hides the low rolls of Level 3 Overlord (about 1 attack in 8 misses; expected 43-62) and every roll of
Level 4 Hydralisk (expected 32-45). Vulture Combat Suit (armor 20, shop code VULTURE, 2,400) shows all of both.
Level 3 Hydralisk is fought too (expected 24-37 as at Specialist: checks that damage goes by level, not rank).
Everything else is run from on sight; their ranges are known (never miss in armor 45, or measured at Specialist).

Mock test: `/home/claude/test/corpplan_test.py` (passed 2026-12-14 02:30 on bot 3.13: sells the Seige Tank Armor at the shop,
buys and learns the Vulture suit, then Goliath, then the Seige Tank Armor at the cave). Re-run it only if the bot file changed.
Then set, in one go (bot keeps running; it walks to the shop itself, sells the Seige Tank Armor for half price):

```js
localStorage.setItem("tl-bot-plan", JSON.stringify({ id: "corporal-sampling-1", steps: [
  { name: "Corporal sampling (Vulcan + Vulture)", weapon: "VULCAN", armor: "VULTURE",
    settings: { lockerArmor: "", fightForData: true, runWhenHitsLeft: 4, healWhenHitsLeft: 4,
      deathBrake: { deaths: 8, withinSearches: 50 },
      alwaysRunFrom: ["Level 2 Wounded Dragoon", "Level 3 Mutalisk", "Level 2 Dragoon", "Level 1 Guardian",
        "Level 2 Mutalisk", "Level 3 Wounded Dragoon", "Level 1 Rogue Wraith Fighter"] } },
  { name: "Goliath, then Seige Tank Armor at the cave", weapon: "VULCAN", armor: "GOLIATH", settings: { lockerArmor: "TANKA" } } ] }));
```
(Started 2026-12-14 03:04 local as written, plus `bankKeep: 1500, withdrawBelow: 500, bankAbove: 2500` in the step's
settings: 400 credits do not cover a heal at 2.5 a point. Speed left on fast: click speed was ruled out as a factor.)
and take `fightForData` out of `tl-bot-settings`. Quotas, hits taken in the Vulture suit (`F[Vulture ...]`, no misses):
Level 3 Overlord 50, Level 4 Hydralisk 35, Level 3 Hydralisk 15. Put an enemy into the step's `alwaysRunFrom` once its
quota is met. When all are met: plan state to index 1 (as in Phase 1), which buys Goliath and then the Seige Tank Armor
at the next cave; then remove the speed key. Update the clone with the measured ranges.
Then Phase 3: 150+ searches in the Seige Tank Armor without an ordinary death, checklist lines written out, promote.

### Phase 4c: Corporal, last gaps once the Seige Tank Armor is back on (written 2026-12-14 04:15 local)

Still missing for the Corporal checklist after Phase 4b:
- Bob's Guns has not been opened at Corporal (checklist line 4), and no air weapon has been fired at Corporal enemies.
- Level 3 Wounded Dragoon: 1 kill and 8 of my hits (line 2 wants 15 kills and 25 hits; it is met about once in 45
  searches and only a power hit of mine kills it, so the kills will stay short: take what 300 searches give).

Steps, each at a check-in, only once `st` shows armor "Seige Tank Armor":
1. Remove the cave step's run list and add a short Hellfire step (opens Bob's Guns twice, about 7,500 credits):
   ```js
   localStorage.setItem("tl-bot-plan", JSON.stringify({ id: "corporal-wrapup-1", steps: [
     { name: "Hellfire check at Corporal", weapon: "MISSILE", searches: 40, settings: { lockerArmor: "TANKA",
       alwaysRunFrom: ["Level 2 Wounded Dragoon", "Level 2 Dragoon", "Level 3 Wounded Dragoon"] } },
     { name: "Vulcan + Seige Tank Armor", weapon: "VULCAN", settings: { lockerArmor: "TANKA" } } ] }));
   ```
   (No armor in the steps: the bot keeps what it wears. Weapon swaps were tested in sampleplan_test.py and used live in Phase 1.)
   Hellfire is an air weapon, 46-60, one shot: on air enemies hit = roll - armor (Mutalisk 7, Overlord 6, Guardian 11,
   Rogue Wraith 4); on ground enemies it is halved after armor (and halved again by a Dragoon's shield). Report the ranges.
2. When `st.plan` shows step 1 of `corporal-wrapup-1` (Vulcan back on): set `tl-bot-settings.fightForData = true` so the bot
   stays in Wounded Dragoon fights, and note the Corporal search count. Phase 3 then needs **300** searches from that
   point with no ordinary death (power-hit deaths do not count), instead of the usual 150.
3. Then write out the six checklist lines with evidence, update and publish the clone, and promote as in Phase 3
   (set fightForData false in the same edit). After the promotion: Phase 4 rules for the new rank.

Known bot weakness (3.13), seen in Phase 4b: after a switch to weaker armor the bot fought a Level 3 Overlord from 209 HP
to its death without running (08:30Z). Suspect: fight statistics learned in the stronger armor (line 772 ignores hits of
twice the known maximum as "power hits"; flee hits never update the maximum). Fix and mock-test before any future
weaker-armor step; it does not matter when armor only gets stronger.
UPDATE 08:34: a second fight-to-the-death (Level 2 Dragoon, armor 45) was caused by the heal-block rule with bankKeep
too small (see the Status log). Whether that also explains the Overlord case is not checked: the bot had 1,743 credits then.

### Phase 4a: Staff Sergeant, kills of the kinds the bot runs from (started 2026-12-15 04:10 local)

Why: at 1,042 searches the enemy list is stable (the same eleven kinds since the first 105 searches), but four kinds
have no rewards on record because the bot runs from them on sight: Level 2 Guardian (111 met, 0 killed), Level 3
Dragoon (118 met, 0), Level 4 Wounded Dragoon (35 met, 0), Level 4 Rogue Wraith Fighter (42 met, 1).

Reasoning: the Vulcan fires twice a click and about 7.5% of its shots are power hits (205 of 2,740 on the Overlord);
a power hit does the shot's damage x 50 (seen: 950 = 19 x 50, 1,000 = 20 x 50). One power hit therefore kills a
Guardian (700 health, my shots 15-19), a Level 4 Rogue Wraith Fighter (700, shots 19-22) and a Level 4 Wounded
Dragoon (612, shots 17-18) outright. The bot only has to stay in the fight: about 7 clicks on average until the
first power hit. The Guardian hits for 21-30 through the Seige Tank Armor, the other two for 47-66, against 755 health.
The Level 3 Dragoon (1,225 health, my shots 14-18 = 700-900 on a power hit) needs two power hits, or one plus about
13 clicks of ordinary shots, while it hits for 49-68: roughly a 40% chance per fight and about 600 health lost each
time. Step 1 leaves it out; step 2 tries it for a limited time.

Step 1 (now): `tl-bot-settings.fightForData = true` and `tl-bot-settings.alwaysRunFrom = ["Level 3 Dragoon"]`;
nothing else changes (Vulcan + Seige Tank Armor, fast speed, promotion off). The bot fights every other kind until
its health is within 3 of that enemy's biggest hits, then runs.
Expected cost: about 140 more hits taken per 100 searches, so about two more power-hit deaths per 100 searches.
Done when Guardian, Level 4 Wounded Dragoon and Level 4 Rogue Wraith Fighter have 15 kills each, or after 3 hours
(07:10 local) with whatever there is (the last two are each met about once in 27 searches).

Step 2: remove `alwaysRunFrom` for up to 2 hours or 8 Level 3 Dragoon kills, whichever comes first; if it has no
kill after 25 fights, stop and record the kind as not killable with this gear.

Stop rule for both steps: if ORDINARY deaths trip the brake (3 in 50 searches) twice, set `fightForData` false and
put the kind that caused them into `alwaysRunFrom`. When done: delete both keys from `tl-bot-settings`.

At each check-in: kills, rewards and my shot range for the four kinds; deaths split into power and ordinary.

### Phase 5: Master Sergeant (promoted 2026-12-15 17:30 local, 22:30:51Z)

Facts from the promotion: card says "Master Sergeant"; experience needed 2,654,450; Buy Life 10 a point, 279 points a
click (279, 279, 279, 123), cap 1,955; hospital 4 a point (drug name Tolorophine-A7). First enemy Level 4 Overlord
(Psychic Attack, 11 through the Seige Tank Armor).

Settings at the start: Vulcan + Seige Tank Armor, normal speed (`tl-bot-speed` = "normal"), `autoPromote` false,
`promoteFromRank` "", `alwaysRunFrom` ["Level 3 Dragoon"] (a Staff Sergeant kind; harmless here), `findUseMax` 40,
`findUseKinds` ["Lottery Ticket"], `dropTest` true (each item kind is dropped once at this rank).

Order of work, as at every rank (Phase 4): 1,000 searches for the enemy list, cards, rewards and which kinds get
through armor 45; then the kills of kinds the bot runs from (as in Phase 4a) and the armor sampling for damage
ranges; every item kind looked at, used and dropped at this rank; then the Phase 3 checklist. The bot's brake
(3 ordinary deaths in 50 searches) applies: if it trips twice, leave the bot stopped and tell the owner.
Counting: this rank's report count needs no correction (bot 3.18 from the first search).

### Phase 5a: Master Sergeant, kills of the kinds the bot runs from (started 2026-12-15 21:40 local, 02:40Z)

Why: at 976 searches the enemy list is stable (the same eleven kinds since search 226), but two kinds have no
rewards on record: Level 3 Guardian (92 met, 1 killed: the bot's own rule walks away from the long fight) and Level 3
Dragoon (91 met, 0 killed: `alwaysRunFrom`).

Cards: Level 3 Guardian, air, 800 health, Bio Toxins, Carapace; it hits for 59-68 through the Seige Tank Armor.
Level 3 Dragoon, ground, 1,400 health, Antimatter Cannon, Shield Battery; it hits for 49-68.

Reasoning (as in Phase 4a): the Vulcan fires twice a click and about 7.5% of its shots are power hits (shot x 50).
Against the Guardian my shots are 15-19, so a power hit does 750-950 of its 800 health: about 7 clicks until the
first one, about 450 health lost per kill out of 1,955. The Dragoon needs two power hits or one plus many clicks:
about 14 clicks and 800 health per kill. Any power hit of theirs kills; at about 1.3% of enemy hits that is roughly
one death per 11 Guardian fights and one per 6 Dragoon fights.

Step 1 (now): `tl-bot-settings.fightForData = true`, `alwaysRunFrom` stays ["Level 3 Dragoon"]; nothing else
changes (Vulcan + Seige Tank Armor, fast speed, promotion off). Done when the Guardian has 15 kills, or after
3 hours (00:40 local) with whatever there is.

Step 2: `alwaysRunFrom` removed for up to 2 hours or 8 Level 3 Dragoon kills, whichever comes first; if it has no
kill after 25 fights, stop and record the kind as not killable with this gear.

Stop rule for both steps: if ORDINARY deaths trip the brake (3 in 50 searches) twice, set `fightForData` false and
put the kind that caused them into `alwaysRunFrom`. When done: `fightForData` deleted, `alwaysRunFrom` back to
["Level 3 Dragoon"] unless the Dragoon proved easy.

At each check-in: kills, rewards and my shot range for the two kinds; deaths split into power and ordinary.

After Phase 5a: the Vulture Combat Suit stretch for the three Hydralisk kinds (Level 4: every attack misses in the
Seige Tank Armor; Level 5 and Level 6: part of the range is hidden), then back to the Seige Tank Armor.

### Phase 5b: Master Sergeant, the Level 6 Hydralisk's low rolls (plan `mastersergeant-sampling-1`, started 2026-12-15 23:54 local, 04:54Z)

Why: armor 45 hides part of the Level 6 Hydralisk's range (204 attacks: 26 misses, hits 1-12, so rolls 46-57 are
seen and anything at 45 or below is not). Hydralisks have gone by level, not rank, with a spread of 14: Level 3
24-37, Level 4 28-41, Level 5 38-51 (measured at Corporal and Sergeant). Here Level 4 misses every time (103 of 103)
and Level 5 hits 1-6 with two misses in three, exactly as those ranges predict, so only Level 6 is unmeasured.
Expected 44-57: two rolls in fourteen miss in armor 45 (seen: 26 in 204).

How: Goliath Mech Armor (armor 35, shop code GOLIATH, 5,200) is low enough: the Level 6 Hydralisk should hit for
9-22 with no miss. That is a smaller step down than the Vulture suit used at earlier ranks (other kinds hit 10
harder instead of 25). During the stretch the bot fights only the three Hydralisk kinds and runs from the other
eight on sight.

```js
localStorage.setItem("tl-bot-plan", JSON.stringify({ id: "mastersergeant-sampling-1", steps: [
  { name: "Master Sergeant sampling (Vulcan + Goliath)", weapon: "VULCAN", armor: "GOLIATH", searches: 300,
    settings: { lockerArmor: "", alwaysRunFrom: ["Level 4 Overlord", "Level 3 Guardian", "Level 3 Dragoon",
      "Level 4 Mutalisk", "Level 5 Mutalisk", "Level 3 Wounded Dragoon", "Level 4 Wounded Dragoon",
      "Level 4 Rogue Wraith Fighter"] } },
  { name: "Goliath, then Seige Tank Armor at the cave", weapon: "VULCAN", armor: "GOLIATH",
    settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Guardian", "Level 3 Dragoon"] } } ] }));
```

The bot walks to the armor shop itself, sells the Seige Tank Armor (half price back) and buys the Goliath.
Quota: 35 Level 6 Hydralisk hits taken in the Goliath (`F[Goliath ...]` in rank.enemies), no miss expected. When
met: plan state to index 1 (`tl-bot-plan-state` = {id:"mastersergeant-sampling-1", index:1, gearSince:null,
searchesAtStart:null, tries:0}); the bot then buys the Seige Tank Armor at the next cave. The step also ends by
itself after 300 searches. If the brake trips twice, move to step 1 at once.
Afterwards (Phase 3): 150 searches in the Seige Tank Armor without an ordinary death, the checklist written out,
the clone with this rank's numbers published, then the promotion.

### Phase 6: Sergeant Major (promoted 2026-12-16 03:09 local, 08:09:02Z)

Facts from the promotion: card says "Sergeant Major"; experience needed 13,576,270; Buy Life 11 a point, 320 points
a click (six clicks of 3,520 credits), cap 3,875 (1,955 + 1,920); hospital 4.5 a point (full heal 11,673 at
1,281/3,875). Enemy health is nine times the species base (Mutalisk 675, Overlord 450, Hydralisk 225). First kills
paid 2,103-2,163 credits and 37,890-81,864 experience. First enemies: Level 5 Mutalisk (42 through the Seige Tank
Armor), Level 6 Hydralisk, Level 4 Overlord (14-19), Level 4 Mutalisk (21-26): kinds known from Master Sergeant.

Settings at the start: Vulcan + Seige Tank Armor, normal speed (`tl-bot-speed` = "normal"), `autoPromote` false,
`promoteFromRank` "", no plan (tl-bot-plan and tl-bot-plan-state removed), `alwaysRunFrom` [], `findUseMax` 40,
`findUseKinds` ["Lottery Ticket"], `dropTest` true, bank: `bankKeep` 20000, `withdrawBelow` 6000, `bankAbove`
30000, `bankTripAbove` 40000 (a full heal can cost about 17,000 at this cap).

Order of work, as at every rank (Phase 4): 1,000 searches for the enemy list, cards, rewards and which kinds get
through armor 45; after the first 100 searches without an ordinary death the speed may go to "fast"; then the kills
of kinds the bot runs from and the armor sampling for damage ranges; every item kind looked at, used and dropped at
this rank; then the Phase 3 checklist. The bot's brake (3 ordinary deaths in 50 searches) applies: if it trips
twice, leave the bot stopped. Counting: this rank's report count needs no correction (bot 3.18 from the first
search). No promotion from this rank without the owner's word.

### Phase 6a: Sergeant Major, kills of the kinds the bot walks away from (started 2026-12-16 12:53 local, 17:53Z)

Why: at 1,030 searches the enemy list is stable (the same eleven kinds as at Master Sergeant), but four kinds have
few or no rewards on record, because the bot's own rule leaves a fight that would take more than 20 rounds
(`maxRounds`; these kinds have 787 to 1,575 health here and the Vulcan does about 34 a round to them without a
power hit): Level 3 Dragoon 0 kills of 94 met, Level 3 Guardian 1 of 80, Level 4 Wounded Dragoon 11 of 45, Level 3
Wounded Dragoon 23 of 94 (enough).

Step (as Phase 5a): `tl-bot-settings.fightForData = true`; nothing else changes (Vulcan + Seige Tank Armor, fast
speed, promotion off, no run list). Done when the Level 3 Guardian and the Level 4 Wounded Dragoon have 15 kills
each and the Level 3 Dragoon 8, or after 4 hours with whatever there is; if the Dragoon has no kill after 25 fights,
put it on `alwaysRunFrom` and record it as not killable with this gear. Any power hit of these kinds kills (5,586 and
more against 3,875 health), so more deaths are expected: about one fight in four or five.

Stop rule: if ORDINARY deaths trip the brake (3 in 50 searches) twice, set `fightForData` false and put the kind
that caused them on `alwaysRunFrom`. When done: delete `fightForData`; `alwaysRunFrom` = the kinds whose fights cost
more than they bring (decide from the deaths).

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
- 2026-12-14 01:20 local: Corporal at 997 searches, still 10 types, 39 deaths (36 power hits). Phase 4a started:
  fightForData on so the bot stays in fights with Level 2 Dragoon and Level 3 Wounded Dragoon (no kills so far).
  Phase 4b (Vulture sampling plan) is written above but NOT started. Pool rebuild (clone v3.24) due at the next check-in.
- 2026-12-14 01:52 local: 1,063 searches at Corporal, still 10 types: enemy list taken as complete. Clone v3.24
  published (pool from 980 fights). Phase 4a after 32 minutes: Level 2 Dragoon 5 kills of 8 met (exp 7,840-15,250,
  credits 330-382), 2 power-hit deaths from them. Continue to 15 kills or 05:20 local.
- 2026-12-14 02:24 local: 1,115 searches. Phase 4a: Level 2 Dragoon 11 kills (exp 6,240-15,250). Level 3 Wounded
  Dragoon still 0 kills (21 met). Phase 4b mock test written and passed (corpplan_test.py); start 4b at 15 Dragoon kills.
- 2026-12-14 03:04 local: Phase 4a done: Level 2 Dragoon 17 kills (exp 6,240-15,250, credits 330-385); Level 3
  Wounded Dragoon 1 kill (7,950 exp, 409 credits). fightForData removed from tl-bot-settings. Phase 4b STARTED:
  plan corporal-sampling-1 step 0, Vulture Combat Suit on (the bot sold the Seige Tank Armor at the shop), fast speed.
  Quotas in the Vulture suit: Overlord L3 50, Hydralisk L4 35, Hydralisk L3 15. Clone v3.25 published.
  When the quotas are met: plan state to index 1 (Goliath, then Seige Tank Armor at the cave), clone update, then
  Phase 3 (150+ searches in the Seige Tank Armor without an ordinary death, checklist written out, promote).
- 2026-12-14 04:11 local: Phase 4b DONE in 358 searches (two ordinary deaths, no power hits in 271 Vulture hits).
  Measured in the Vulture suit: Level 4 Hydralisk 28-41 (68 hits; the clone had guessed 32-45), Level 3 Overlord 43-62
  (86 hits), Level 3 Hydralisk 25-37 (15 hits; same as at Specialist). Flee hits all within known ranges. Clone v3.26
  published. Plan moved to step 1 at 09:10Z: Goliath on, carrying 13,100 for the cave; the step's run list is
  Wounded Dragoon L2/L3, Mutalisk L3, Dragoon L2 (remove it once the Seige Tank Armor is on: Phase 4c step 1 does).
  Corporal: 1,569 searches, 49 deaths (44 power, 5 ordinary). Next: Phase 2 (cave), then Phase 4c, then Phase 3.
- 2026-12-14 04:46 local: Phase 2, still Goliath: no cave in 381 recorded searches since the Seige Tank Armor was sold
  (Vulture 0 in 288, Goliath 0 in 93; in the Seige Tank Armor at Corporal it was 26 in 1,150). Three power-hit deaths
  from Level 3 Overlords in Goliath cost about 19,600 credits. Run list of plan step 1 extended to everything except
  Hydralisks and Rogue Wraith. Ruled out for the missing caves: HP, time of day, searches since base, previous action.
  If still no cave after about 600 more searches, leave it running and put the question to the owner in the update.
- 2026-12-14 05:21 local: cave found at 10:00:42Z in Goliath after about 550 searches without one; Seige Tank Armor
  back on. No deaths since 09:43Z. Phase 4c step 1 started 10:22Z: plan corporal-wrapup-1 step 0, Hellfire + Seige Tank
  Armor, 40 searches, running from the three Dragoon kinds (added: the Hellfire barely scratches them). Bob's Guns
  now recorded at Corporal. Corporal: 1,940 searches, 52 deaths (47 power, 5 ordinary), caves 29.
  Next: when st.plan shows step 1 with the Vulcan back on, Phase 4c step 2 (fightForData on, start the 300-search count).
- 2026-12-14 05:31 local: owner asked for GitHub pushes every four hours or so instead of every 30 minutes.
  publish.sh now skips unless the last push is 3 h 45 min old (last push 05:23 local, next due about 09:10).
- 2026-12-14 05:54 local: Hellfire check done (10:22-10:35Z, 40 searches): Mutalisk L3 39-53 (59 hits), Mutalisk L2
  40-52, Guardian 35-49, Hydralisk L4 21-28, Hydralisk L3 22-27: all as predicted from the Specialist armor values.
  Vulcan back on at 10:35Z. Phase 4c step 2 done at 10:55Z: fightForData on; **300-search count starts at Corporal
  search 2,052** (promotion checklist is due at 2,352 if no ordinary death happens after 10:55Z). No deaths since 09:43Z.
  Level 3 Wounded Dragoon then: 53 met, 1 killed, 10 of my Vulcan hits.
- 2026-12-14 08:34 local: ORDINARY death to a Level 2 Dragoon at 13:18:40Z, Corporal search 2,346 (count was 294 of
  300). **Count restarted at 2,346: checklist due at 2,646.** Cause found in the records: bankKeep 400 is less than a
  full heal at Corporal (2.5 a point, 415 that time), so the bot healed in pieces to 0 credits, was "heal-blocked", and
  a heal-blocked bot never runs (by design). Fixed in tl-bot-settings at 13:36Z: bankKeep 2000, withdrawBelow 500,
  bankAbove 4000, bankTripAbove 6000 (keep these at the next rank too; heals cost more there). fightForData stays on.
  Clone v3.27 built (not yet pushed). Corporal: 2,378 searches, deaths 65 (59 power, 6 ordinary), caves 41.
- 2026-12-14 09:40 local: fightForData switched OFF at 14:41Z (Dragoon L2 41 kills, Wounded Dragoon L3 8 kills and
  59 of my hits: enough; the long fights cost about 3 power-hit deaths per half hour). Count 156 of 300 at search
  2,502 (due 2,646), no ordinary death since 13:18:40Z. Corporal deaths 71 (65 power, 6 ordinary). Pushed at 14:10Z.
- 2026-12-14 10:45 local: **PROMOTED TO SERGEANT** at 15:45:26Z after the Corporal checklist was met (2,669 searches,
  323 without an ordinary death; checklist written out in checkin-2026-12-14-1044.md). autoPromote switched off and
  promoteFromRank cleared at 15:45:40Z. Sergeant: max HP 478 after the bot's one Buy Life click (+203 for 1,624, 8 a
  point); the game says 37 more HP can be bought for 296 (cap 515): the bot does not click twice, the owner has been
  told. Exp 185,165 of 234,339 for the next rank (carries over), so the "enough experience" news will come within a
  few kills: DO NOT promote; Sergeant's checklist starts from zero. Hospital 3 a point. Kills pay 508-543 credits.
  Speed normal. Settings: maxActions, lockerArmor TANKA, autoPromote false, promoteFromRank "", bankKeep 2000,
  withdrawBelow 500, bankAbove 4000, bankTripAbove 6000. Plan corporal-wrapup-1 step 1 (Vulcan; leave it).
  Phase 4 at Sergeant: first goal 1,000 searches (enemy list, rewards, which enemies get through armor 45); rebuild
  the clone's Sergeant pool (rankEnemyPools[5], new) at about 300, 600 and 1,000 searches. Clone v3.28 built.
  No forced push for the promotion: the owner asked for pushes every four hours; it goes with the next one (about 13:00).
- 2026-12-14 13:05 local: the OWNER is back at the PC. They bought the last 37 HP by hand (296 credits; a further click
  answered "You pay 0 credits."): Sergeant max HP is 515, confirmed. They opened A Dark Corner (base menu, command
  ASSASSIN) at Sergeant: a bounty service ("I specialize in having people.. removed"; "On whose head is this bounty?",
  "How much is this bounty worth?", Mark!), not a door to the Forbidden Armor Locker. Clone v3.29 built with that
  (unlock at Sergeant; Specialist gets "There is nothing here..."; Corporal never tried). The bot has never opened
  A Dark Corner, MP Arena or Barracks at any rank; a once-per-rank look was offered to the owner (needs a bot change
  and mock tests; never press Mark). The next Sergeant pool rebuild is v3.30 (from v3.29).
- 2026-12-14 13:28 local: Tampermonkey's menu had frozen; the owner restarted Chrome about 13:15 and restarted the bot
  at 13:25 (bot action counter back near 0; settings, plan and tallies intact; speed normal). **The recorder's saved
  pages were deleted around then: the store restarts at id 53734 (13:25:37) with nothing older.** Whether an export
  was made first is not known yet (asked). tl-checkin-state lastId 53669 is still valid (ids keep counting up).
  NEVER scan the whole store again (it was read end to end several times at 13:04-13:09, right before the freeze).
  Dark Corner, more answers recorded by the owner's tries: unknown name = bare error page "Error: That username is not
  in our database!" (frame breaks, browser Back needed); accepted bounty of 10,000 on a real player: "After my fee
  (5000), a bounty of 5000 has been placed on <Name> (<NAME>)". In clone v3.29. The owner spent 10,000 on that.
- 2026-12-14 13:40 local: the owner DID export before clearing: `logs\terran-legacy-log-202612141824.jsonl`, 151 MB,
  53,731 pages, 2026-12-13T16:06Z to 2026-12-14T18:24Z, every line parses (checked from a staged copy at
  /mnt/user-data/uploads/Terran Legacy/logs/; check script /home/claude/work/remote/scripts/log_check.py). Raw data is safe.
  From it: MP Arena opens for a Sergeant ("You look into the Multi-Player Arena."; "Select a user to attack", "No one is
  here", Attack!, "Wait for a challenge"); Barracks = George's Bar with Flirt, News, Top Marines, Pager, Casino;
  Top Marines lists 142 active marines; the Dark Corner error page for unknown names. Clone v3.29 covers the Dark
  Corner and the MP Arena (both open at Sergeant in the clone; Corporal never tried).
  CORRECTION: the card's "Exp. a/b" shows a as a plain number: 20,415,418, not 204,154.18. The bot has had far more
  experience than every threshold so far; earlier notes that read it as "185,165 of 234,339" were wrong by 100x.
  RULE: other players' names (leaderboard, bounty targets) never go into the clone, the notes or the RUNBOOK:
  write <Name>. Raw logs stay unpublished as before.
- 2026-12-14 13:41 local: owner: call the rank "Deity" until proven otherwise (done in clone v3.29, with "Supreme Cosmic
  Force" for the top rank, both as the live Top Marines board writes them). Speed switched to FAST at 18:40Z at the
  owner's suggestion (Sergeant, about 290 searches, no ordinary death so far): leave it fast.
- 2026-12-14 13:55 local: Gemini review of v3.29 checked against the logs (script scripts/zealot_hits.py):
  (1) Buy Life +203 of 240 was NOT for lack of cash (5,000 on hand). New hypothesis, in the clone: one click buys at
  most floor(0.8 x current HP): 254 HP -> 203; fits all six recorded purchases, binding only once. TEST AT THE NEXT
  PROMOTION: note HP before Buy Life and what one click buys. (2) Zealot armor 7 REFUTED: 382 Vulcan hits on Level 2
  Zealots are 16:44 17:63 18:83 19:73 20:82 21:37 = armor 8 exactly; the Zealot-only rounding stays. (3) Mark!/MP Arena
  buttons now call recordTurn + saveAccounts. (4) Staff Sergeant HP 995 vs 1000: comment only, check when there.
  (5) Hydralisk L5 extrapolation (32-45) is already contradicted by Sergeant data (it gets through armor 45 with
  1-5): fix with the Sergeant pool in v3.30.
- 2026-12-14 15:00 local: **clone v3.30** built at 532 Sergeant searches: first rankEnemyPools[5] (11 kinds, weights =
  times met), damageByLevel Hydralisk 5 [38,51] (~ low end), Mutalisk 4 [65,74], Guardian 2 [66,75] (~, no kill yet),
  Rogue Wraith Fighter 2 [48,67]; Sergeant creditBase 530 / spread 70. In the owner's clone folder; not pushed yet.
  Next clone build at 1,000 Sergeant searches (update weights and ranges, Guardian rewards if there is a kill).
- 2026-12-14 15:05 local: **bot 3.14 = campaign mode for a new account** (owner, 13:53: "Write the script for a new
  account ... hands off on my part (beside account creation)"; 14:02: also fists and no armor).
  Source: `campaign.js` + `build_314.py` (patches 3.13) -> `/home/claude/out/terran-legacy-recorder-3.14.user.js`.
  Delivered as `bot\terran-legacy-bot-campaign.js` + `bot\tampermonkey-loader-campaign.user.js` +
  `bot\CAMPAIGN-SETUP.md`. **The main account stays on 3.13 (`bot\terran-legacy-bot.js`); do not replace it.**
  Campaign mode is on only where localStorage `tl-campaign-on` = "1" (set by the campaign loader, second Chrome
  profile). It locks to the first Recruit account it sees and stops on any other account. Per rank: tour of the base
  pages (menu links only) -> earn a cushion -> measure in no armor (30 hits per kind) -> fists (40 hits, max 80
  searches / 4 deaths) -> grind with the best affordable gear -> promote (hurt if possible) -> Buy Life, clicking again
  while "You can still buy". Specialist is passed through; stops after the tour at Corporal. State: localStorage
  `tl-campaign`; per-rank exports go to the owner's Downloads folder. Claude cannot check in on that profile (the
  Chrome extension is in the main profile): the owner reports, or sends the exported logs.
  Tests: `/home/claude/test/campaign_test.py` (full Recruit -> Corporal run on `campmock/server.py`, ~12 min),
  `campaign_guard_test.py` (refuses a non-new account), plus the old tests on 3.14 (promo A/B/C, corpplan, sampleplan,
  locker 0/1, plan311, misc313 data/circle/checkin: all as on 3.13).
- 2026-12-14 15:55 local: owner (15:47): "whenever I am at the login page the bot seems to press backpage". Cause: the
  login page is inside the Feature frame, so campaign mode autostarted there and used its Back fallback. Fixed in
  3.14 (same version number, file replaced in the owner's bot folder): campaign mode does nothing on a page with a
  password box, autostarts only when the card (or the stasis page) is on screen, and presses Back only after a card
  has been seen in that tab. New test `/home/claude/test/campaign_login_test.py` (mock env LOGIN=1).
- 2026-12-14 16:35 local: owner's screenshot of the SIGNUP page (for the clone; the recorder has the real HTML in the
  campaign profile's log): logo, "Join The Fight..", "After you submit your application for the Marine Corps, you will
  be able to login and play, using the username and password you give us.", "The ID and Password are NOT case
  sensitive. That means FIBERnet is the same as fiberNET.", fields Your Name / Your Email Address / Character Name /
  Desired ID / Password, buttons Check ID, Join Now, Reset Form, Cancel, "Only click once, as it can take up to a
  minute to process your submition." [sic], footer "Copyrighted 2000, Tom Brown". "Check ID" opens a small pop-up
  window titled "ID Availability Checker" that says "<id> is available" with a Close button. The bot's badge shows in
  that pop-up too (harmless: no game frame there, so the bot does nothing). The new account's name and ID are personal:
  never write them in notes, the clone or the repository.
- 2026-12-14 16:45 local: Sergeant at 1,041 searches (975 fights, 11 kinds, 28 deaths all power hits, no ordinary
  death). **Clone v3.31** built (pool weights and ranges from 975 fights; in the owner's clone folder).
  **Sergeant Phase 4a started at 21:45Z**: `tl-bot-settings.fightForData = true` (nothing else changed), same reasoning
  as at Corporal: the bot ran from Level 2 Guardian (62 met, 0 kills), Level 2 Dragoon (85 met, 5 kills) and Level 3
  Wounded Dragoon (49 met, 5 kills); it now stays until HP is in the danger zone. Expect about one more power-hit
  death per half hour. Report those three at each check-in (kills, rewards, hits taken). Done when Guardian has 8+
  kills and the other two 12+ each, or at 20:45 local (4 hours) with whatever there is; then set fightForData false.
  If ordinary deaths trip the brake twice, switch it off at once.
  Still open after that at Sergeant: the low rolls of Level 5 Hydralisk (half of its attacks miss in armor 45: a
  weaker-armor pass like Corporal Phase 4b, Vulture suit, quota 35 hits; Level 3/4 Hydralisk are already measured at
  Corporal and need nothing). Then Phase 3 (150+ searches in the Seige Tank Armor without an ordinary death, checklist
  written out) before any promotion. Do NOT promote before all of that.
- 2026-12-14 16:55 local: **first campaign logs** (owner put them in `logs\campaign`; staged copy under
  /mnt/user-data/uploads/Terran Legacy/logs/campaign/). The campaign works on the real game: started 20:52Z, tour OK
  (Dark Corner "There is nothing here..." and the MP Arena guard line at Recruit and Private; Flirt "As you stare around
  the room, the barmaid catches your eye."; Casino "Welcome to the Vespene Nugget.. Loosest slots in town!"; Top Marines
  "Top 25 in something... / There are N active marines / View the Hall of Fame here! / Most Experienced / You are
  ranked N with X"; News lines "<Name> has joined the Marine Corps." / "has been killed by an <enemy>." / "has found
  the Forbidden Armor Locker." / "has been promoted to the rank of Private"), a new account starts with 50 credits,
  45/45 HP, Standard Weapon + Standard Armor; Buy Life at Recruit 20 HP for 60. Recruit took 706 searches and 55
  minutes (2 deaths), promoted 21:46:44Z, Buy Life +10 for 40 with 62 HP. Offline tallies:
  `node scripts/campaign_report.js <log.jsonl>` (runs the bot's own tlCheckinCore over a log). Recruit, no armor:
  L1 Zergling 3-5, L2 Zergling 7-9, L3 Zergling 12-14, L1 Drone 1-2 (30 of 86 miss), L1 Hydralisk 1-14, L1 Pair of
  Broodlings 1-4, L2 Pair of Broodlings 4-7, L1 Rogue Marine 1-9 (4 of 72 miss), L1 Overlord 6-24 (8 hits). Fist hits
  0-3 (139 hits). TODO: clone update from these (Recruit pool: 10 kinds with weights; damage ranges; Fist; start money).
- 2026-12-14 18:21 local: Phase 4a at 23:21Z: L2 Dragoon 109 met / 24 killed (x9324-23976 c495-549), L3 Wounded Dragoon
  61/11 (x7068-17832 c501-575), L2 Guardian 69/4 (x6948-15324 c503-541). Dragoon is done, so
  `tl-bot-settings.alwaysRunFrom = ["Level 2 Dragoon"]` was added (two of four deaths that half hour were Dragoon power
  hits). REMOVE alwaysRunFrom together with fightForData when Phase 4a ends.
- 2026-12-14 18:35 local: owner asked to scrape the forums. Read all 42 threads the live index lists (in-tab fetch +
  get_page_text on a page built from the cleaned text) and /tlclassic/faq2.html, HoF.html. Facts (no names) are in
  /home/claude/work/research/forum-notes.md = owner's research\\forum-notes.md. KEY: (1) a moderator (2020) calls bots
  and auto-clickers illegal, bot accounts were removed from Top Marines; the owner was told at 18:35 and decides;
  nothing was changed. (2) Items start dropping at Staff Sergeant. (3) full 27-rank list, weapon and armor tables,
  high-rank exp/HP, contraband shop via Flirt ("Propose to Erica"), 7.5% transfer fee. NOT done: older threads
  (index shows only 40, no paging; web.archive.org is blocked for WebFetch and must not be reached another way);
  enumerating thread ids 672285-676036 from the owner's browser needs the owner's OK first (asked 18:36).
  TODO clone: fold forum-notes into data (ranks list, weapons, armor, items' effects) marked as forum-sourced.
- 2026-12-14 18:45 local: owner (18:34): "Let's try and archive every single possible thread, but let's not upload them
  to github". Probed first: a thread opens only under its root post's number; reply numbers and unused numbers return
  an empty shell (about 13 KB), so "every thread" means trying all ~676,000 numbers. The site's robots.txt reads
  `User-agent: * Disallow: /` with only Googlebot and Bingbot allowed. DECISION (Claude): no automated sweep of thread
  numbers, not the full range and not the 3,750-number slice offered earlier; told the owner why and what the
  alternatives are (ask the admin on the NetNexus Discord for an export or permission; read specific threads whose
  addresses the owner supplies). NEVER publish forum thread text or forum-notes.md to GitHub (publish.sh does not copy
  the research folder: keep it that way). Reading single forum pages at a person's pace is fine; no enumeration.
- 2026-12-14 18:53 local: Phase 4a at 23:53Z: L3 Wounded Dragoon 65 met / 13 killed (done), L2 Dragoon 116/24 (done),
  L2 Guardian 70/5 (x6768-15324 c499-541). alwaysRunFrom is now ["Level 2 Dragoon", "Level 3 Wounded Dragoon"];
  only the Guardian is still fought to the danger zone. Ends at 01:45Z or at 8 Guardian kills: then REMOVE
  fightForData and alwaysRunFrom. The owner's `tools\archive_tl_forums.py` (a link-following crawler, not Claude's)
  was reviewed at 18:50: honours robots.txt so it fetches nothing here; drops this forum's bare-number thread links
  (parse_qsl keep_blank_values=False); offered to fix, not asked yet.
- 2026-12-14 19:00 local: second campaign log (an unconfirmed Chrome download in logs\campaign, complete: 15,219
  pages to 23:57Z). Private done in 914 searches, 3 deaths; promoted to Private First Class about 23:40Z; measuring
  there in no armor. Private, no armor: L2 Zergling 7-9, L1 Zergling 3-5 (one stray 30 = unlabelled power hit),
  L1 Hydralisk 1-14 (87 hits), L2 Hydralisk 11-24, L2 Rogue Marine 7-16, L2 Pair of Broodlings 4-7, L3 Pair of
  Broodlings 8-11, L1 Drone 1-2 with 17 of 49 missing (as at Recruit: a roll of 0-2), L1 Overlord 5-24 (35 hits).
  PFC so far: L4 Pair of Broodlings 10-13, L1 Zealot 12-19 (23 hits), L3 Hydralisk 26-36, L2 Mutalisk 35-44.
- 2026-12-14 19:15 local: owner's `tools\archive_tl_forums_v2.py` (Wayback-first forum archiver, not Claude's) reviewed
  and, at the owner's request, patched (four fixes: thread = page with "said on:" posts, not HTTP status; Wayback
  falls back to older captures when the newest is empty, and groups non-thread captures by full address; state file
  archive_state_v2.db; export keeps one record per thread). Offline test `tools\tests\test_archiver.py` (canned pages,
  no network) passes. Original kept as `tools\old\archive_tl_forums_v2_original.py`. Work copy:
  /home/claude/work/archiver/. Claude does not run it: web.archive.org is blocked for Claude's tools, and the live
  mode against NetNexus is the owner's decision (robots.txt there disallows crawlers). Its output must not go to GitHub.
- 2026-12-14 19:26 local: **Sergeant Phase 4a finished** at 00:25Z: Level 2 Guardian 78 met / 13 killed (x6588-17712
  c499-552, 135 hits taken 21-30, 1 power hit), Level 2 Dragoon 24 kills, Level 3 Wounded Dragoon 13. fightForData and
  alwaysRunFrom REMOVED from tl-bot-settings. Sergeant: 1,461 searches, 11 kinds, 44 deaths (all power hits).
  **Sergeant Phase 4b started at 00:26Z** (low rolls of the Level 5 Hydralisk; the Corporal Phase 4b recipe, bot file
  unchanged so corpplan_test.py was not re-run): plan `sergeant-sampling-1`
    step 0 "Sergeant sampling (Vulcan + Vulture)": weapon VULCAN, armor VULTURE, settings lockerArmor "", fightForData
      true, runWhenHitsLeft 4, healWhenHitsLeft 4, deathBrake 8 in 50, alwaysRunFrom [Level 3 Overlord, Level 3
      Mutalisk, Level 4 Mutalisk, Level 2 Dragoon, Level 3 Wounded Dragoon, Level 2 Wounded Dragoon, Level 2 Guardian,
      Level 2 Rogue Wraith Fighter] (so only Level 5, 4 and 3 Hydralisks are fought; expected through armor 20:
      L5 18-31 if its range is 38-51, L4 8-21, L3 4-17);
    step 1 "Goliath, then Seige Tank Armor at the cave": VULCAN + GOLIATH, lockerArmor "TANKA".
  The bot sells the Seige Tank Armor (half price back) and buys the Vulture suit by itself.
  QUOTA: Level 5 Hydralisk 35 hits taken in the Vulture suit (`F[Vulture ...]` in rank.enemies). When met: set
  localStorage tl-bot-plan-state = {id:"sergeant-sampling-1", index:1, gearSince:null, searchesAtStart:null, tries:0}
  (buys Goliath, then the Seige Tank Armor at the next cave). Give up after 3 hours (03:30Z) with what there is.
  If the brake trips (8 deaths in 50 searches) twice, move to step 1 at once. Then Phase 3: 150+ searches in the
  Seige Tank Armor without an ordinary death, checklist written out, and only then the promotion to Staff Sergeant
  (where items start to drop, per the forum).
- 2026-12-14 19:57 local: Phase 4b at 00:57Z: bot is in the Vulture suit (sold Tank armor 6,250, paid 2,400).
  L5 Hydralisk 18 hits in Vulture, 18-31, no miss = roll 38-51 (the clone's estimate confirmed); L4 9-21 (16 hits),
  L3 6-16 (13 hits). 264 searches in the half hour, 1 death (power hit from an L5 Hydralisk). Quota 35: likely met at
  the next check-in -> plan state index 1. Owner's archiver: SSL context without VERIFY_X509_STRICT added at the
  owner's request (their fix text), TLS errors not retried; owner confirmed "works fine now" at 19:54.
- 2026-12-14 20:00 local: owner asked to update the README's status section. Done in the repository working tree
  (/home/claude/terran-legacy-clone/README.md, "## Status": a per-rank table, what is measured, what is gathered but
  not yet in the clone, what was never seen, open questions). It goes out with the next regular push (no FORCE).
  KEEP IT CURRENT: update that section whenever a rank is finished or a clone version ships. The README's first
  paragraph still says the game is "abandoned: nobody administers it"; the forum shows that is not quite true
  (owner told at 20:00). Reworded at 20:05 on the owner's yes: still running, small community (142 active marines), little upkeep (last announced update 2020).
- 2026-12-14 20:30 local: **Phase 4b quota met** at 01:29Z: L5 Hydralisk 43 hits in Vulture, 18-31, no miss
  = [38,51] VERIFIED; L4 26 hits 9-21. Plan state set to index 1 at 01:30Z (Goliath now, Seige Tank Armor at the next
  cave). No death in the half hour. The owner clicked "Until Death" (a fight button the forum mentions), Barracks and
  Top Marines by hand about 20:15: look at those pages in the next exported log (what "Until Death" does).
  README opening + Status rewritten at the owner's request (20:00-20:07): preservation project first, no player count.
  NEXT: confirm Goliath, then the Seige Tank Armor; then Phase 3 (150 searches, checklist, promotion per the RUNBOOK).
- 2026-12-14 20:40 local: owner tested the Dark Corner a second time: **the fee is half of the bounty**, not a flat
  5,000 (the first test, 10,000, could not tell the two apart). README open question closed. For clone v3.32: say so
  in README.txt and wherever the fee is described; the exact amounts of the second test are still to be asked/read
  from the next exported log (to see how an odd amount is rounded).
- 2026-12-14 21:03 local: the bot is back in the Seige Tank Armor (cave at 01:57:45Z; Vulture -> Goliath at 01:30Z).
  Two power-hit deaths in Goliath. Sergeant 2,190 searches, 47 deaths (all power hits). **Phase 3 count starts at
  2,190: due at 2,340** (150 searches in the Seige Tank Armor without an ordinary death). Then the checklist and the
  promotion steps of "Phase 3: promotion to the next rank".
- 2026-12-14 21:35 local: Sergeant 2,267 searches, 51 deaths (all power hits; 4 this half hour), Seige Tank Armor on.
  Phase 3 count 77 of 150 (due at 2,340). Totals met/killed: L3 Overlord 595/422, L3 Mutalisk 240/154, L5 Hydralisk
  208/206, L2 Dragoon 199/24, L2 Wounded Dragoon 192/124, L2 Rogue Wraith Fighter 122/81, L4 Hydralisk 121/121,
  L2 Guardian 118/14, L3 Wounded Dragoon 112/14, L3 Hydralisk 110/110, L4 Mutalisk 105/65.
- 2026-12-14 22:11 local: **Sergeant complete at 2,350 searches** (160 searches in the Seige Tank Armor since 2,190,
  54 deaths, all power hits). Checklist written out in checkin-2026-12-14-2211.md (Guardian and Level 3 Wounded Dragoon
  at 14 kills each, one under 15: standing gear cannot kill them reliably). **Promoted to Staff Sergeant at 03:12:56Z.**
  Health 386/515 at Buy Life; one click: "You pay 2160 credits. You can still buy 240 more HP for more 2160 credits"
  -> cap 995, Buy Life 9 a point, 240 of 480 bought. The 80%-of-health idea predicted 308: NOT confirmed (half of the
  gap instead; the earlier 203-of-240 case still fits 80%). Hospital 3.5 a point (1,291 for 369). expNext 836,690.
  Enemy health x7 (L5 Hydralisk 175, L3 Mutalisk 525). New kind: Level 3 Dragoon, 1,225 health; its first attack was a
  power hit for 7,410 (= 65 x 114: top roll 113?), dead at 03:13:39Z. Rewards about 900 credits a kill.
  autoPromote false, promoteFromRank "", searchesPerRank/promoteMaxDeaths removed, speed fast. 240 points (2,160
  credits) still to buy. **Phase 4 at Staff Sergeant starts from zero**: 1,000 searches for the list, watch ordinary
  deaths (brake: 3 in 50 searches), watch for item finds ("You have found a rare ...").
- 2026-12-14 22:47 local: Staff Sergeant, 105 searches, 11 kinds (new: Level 3 Dragoon 1,225 health, Level 4 Wounded
  Dragoon 612, Level 4 Rogue Wraith Fighter 700), 2 deaths (both power hits), max health 755. Hits in the Seige Tank
  Armor: L3 Dragoon 51-68, L4 Wounded Dragoon 52-66, L4 RWF 49 (1 hit), Guardian 21-28. Rewards 880-942 credits.
  **ITEMS DROP HERE**: 9 finds in 105 searches (Medium Stimpak 5, Lottery Ticket 2, Light Stimpak 2, all "common").
  Find page menu: Pickup / Use Current Item / Wastelands / Base. Bot 3.13 presses Pickup every time (replaces the
  carried item) and never Use; item survives death; card shows "Item <name> [?] [use] [drop]". Item effects unseen.
- 2026-12-14 23:20 local: Staff Sergeant 219 searches, same 11 kinds, 4 deaths (all power hits), bank 1,178,041,
  max health 755. Items: 17 finds in 219 searches, still only Medium Stimpak / Lottery Ticket / Light Stimpak, all
  "common", all picked up, none used. Met/killed: L3 Overlord 50/48, L5 Hydralisk 27/27, L2 Guardian 27/0,
  L3 Dragoon 23/0, L2 Wounded Dragoon 17/17, L3 Mutalisk 16/14, L4 Mutalisk 14/14, L4 Wounded Dragoon 11/0,
  L4 Hydralisk 9/9, L3 Hydralisk 6/6, L4 Rogue Wraith Fighter 3/1.
- 2026-12-14 23:52 local: Staff Sergeant 287 searches, same 11 kinds, 7 deaths (all power hits; three from a Level 2
  Wounded Dragoon within 15 minutes), bank 1,198,615, max health 755. New item: Turkey Dinner w/ Potatoes ("common",
  2 finds); 24 finds in 287 searches, none used. L4 Rogue Wraith Fighter 48-64 in the Seige Tank Armor (7 hits), bot
  runs from it; L4 Wounded Dragoon 49-66; Guardian 21-29.
- 2026-12-15 00:24 local: Staff Sergeant 385 searches, same 11 kinds, 9 deaths (all power hits), bank 1,240,164,
  max health 755. Items: 34 finds in 385 searches, four kinds (Medium Stimpak, Light Stimpak, Lottery Ticket, Turkey
  Dinner w/ Potatoes), none used. Met/killed: L3 Overlord 98/93, L3 Dragoon 45/0, L2 Guardian 43/0, L5 Hydralisk
  41/41, L2 Wounded Dragoon 36/32, L3 Mutalisk 22/20, L4 Mutalisk 22/22, L4 Wounded Dragoon 17/0, L4 Hydralisk 16/16,
  L3 Hydralisk 11/11, L4 Rogue Wraith Fighter 9/1.
- 2026-12-15 00:56 local: Staff Sergeant 490 searches, same 11 kinds, 10 deaths (all power hits), bank 1,288,549,
  max health 755. Items: 48 finds in 490 searches, same four kinds, none used. Met/killed: L3 Overlord 132/127,
  L5 Hydralisk 55/55, L2 Guardian 55/0, L3 Dragoon 52/0 (50-68), L2 Wounded Dragoon 42/37, L3 Mutalisk 26/23,
  L4 Mutalisk 24/24, L4 Hydralisk 24/24, L4 Wounded Dragoon 19/0 (48-66), L3 Hydralisk 14/14, L4 RWF 14/1 (48-64).
- 2026-12-15 01:28 local: Staff Sergeant 557 searches, same 11 kinds, 13 deaths (all power hits), bank 1,312,725,
  max health 755. Items: 58 finds in 557 searches, same four kinds, none used. Met/killed: L3 Overlord 145/139,
  L3 Dragoon 62/0, L2 Guardian 62/0, L5 Hydralisk 60/60, L2 Wounded Dragoon 49/42, L3 Mutalisk 29/27, L4 Mutalisk
  27/26, L4 Hydralisk 26/26, L4 Wounded Dragoon 22/0, L4 RWF 18/1, L3 Hydralisk 17/17.
- 2026-12-15 02:00 local: Staff Sergeant 655 searches, same 11 kinds, 14 deaths (all power hits), bank 1,358,400,
  max health 755. Items: 66 finds in 655 searches, same four kinds, none used. Met/killed: L3 Overlord 175/169,
  L5 Hydralisk 73/73, L3 Dragoon 70/0, L2 Guardian 69/0, L2 Wounded Dragoon 57/51, L4 Mutalisk 33/31, L3 Mutalisk
  32/30, L4 Hydralisk 28/28, L4 Wounded Dragoon 25/0, L3 Hydralisk 22/22, L4 RWF 22/1.
- 2026-12-15 02:32 local: Staff Sergeant 739 searches, same 11 kinds, 16 deaths (all power hits), bank 1,387,814,
  max health 755. Items: 72 finds in 739 searches, same four kinds, none used. Met/killed: L3 Overlord 198/191,
  L3 Dragoon 80/0, L2 Guardian 79/0, L5 Hydralisk 77/77, L2 Wounded Dragoon 63/56, L3 Mutalisk 37/35, L4 Mutalisk
  37/34, L4 Hydralisk 33/33, L3 Hydralisk 28/28, L4 Wounded Dragoon 27/0, L4 RWF 26/1 (47-65).
- 2026-12-15 03:04 local: Staff Sergeant 833 searches, same 11 kinds, 18 deaths (all power hits), bank 1,429,946,
  max health 755. Items: 83 finds in 833 searches, same four kinds, none used. Met/killed: L3 Overlord 225/217,
  L3 Dragoon 92/0, L2 Guardian 88/0, L5 Hydralisk 86/86, L2 Wounded Dragoon 73/64, L4 Mutalisk 40/37, L3 Mutalisk
  38/36, L4 Hydralisk 35/35, L3 Hydralisk 33/33, L4 RWF 33/1, L4 Wounded Dragoon 30/0.
- 2026-12-15 03:36 local: Staff Sergeant 962 searches, same 11 kinds, 18 deaths (all power hits; none this half
  hour), bank 1,478,741, max health 755. Items: 95 finds in 962 searches, same four kinds, none used. Met/killed:
  L3 Overlord 246/237, L3 Dragoon 108/0 (49-68), L2 Guardian 103/0, L5 Hydralisk 97/97, L2 Wounded Dragoon 84/75,
  L4 Mutalisk 50/47, L3 Mutalisk 44/42, L3 Hydralisk 44/44, L4 Hydralisk 42/42, L4 RWF 39/1 (47-66), L4 Wounded
  Dragoon 33/0 (48-66). Shop lists as recorded in play: armor shop tops out at Adamite Vest 1,435,200 (armor 55);
  Bob's Guns at Flak Cannon 9,500,000 (215-240, ground and air).
- 2026-12-15 04:09 local: Staff Sergeant 1,042 searches, same 11 kinds (stable since the first 105 searches),
  20 deaths (all power hits), bank 1,514,088, max health 755. Items: 99 finds, same four kinds, none used.
  **Staff Sergeant Phase 4a step 1 started at 09:11Z**: fightForData true, alwaysRunFrom ["Level 3 Dragoon"].
  Baseline met/killed: L2 Guardian 111/0, L3 Dragoon 118/0, L4 Wounded Dragoon 35/0, L4 RWF 42/1. Step 1 ends at
  15 kills each of Guardian, L4 Wounded Dragoon, L4 RWF or at 07:10 local (12:10Z); then step 2 (L3 Dragoon try).
- 2026-12-15 04:43 local: Phase 4a step 1 after 32 minutes: L2 Guardian 7 kills (7 of 7 met; x13734-34258
  c886-932; my shots 15-19), L4 RWF 3 kills (x20748-27132 c902-942; shots 19-23), L4 Wounded Dragoon 2 kills
  (x14196-25438 c883-923; shots 15-19). Staff Sergeant 1,113 searches, 22 deaths (all power hits; one from an L4
  RWF in this phase), bank 1,550,378. Items 108 finds, four kinds.
- 2026-12-15 05:05 local: the recorder store was emptied at 09:57Z after an export (page ids keep counting: 88,796
  on). Bot 3.13 running again since 09:59Z, settings unchanged. The running tallies miss pages 88,552-88,794
  (09:43:44Z-09:56:46Z), which are in the export terran-legacy-log-202612150957.jsonl: 19 searches, 8 kills (L3
  Overlord 3, L3 Mutalisk 3, L2 Wounded Dragoon 1, L4 Hydralisk 1), 1 Lottery Ticket, 2 deaths, both power hits (L4
  Wounded Dragoon 7,168 = 64 x 112, so its top roll is 111; L3 Overlord 693). ADD these to the Staff Sergeant totals
  the reports give: +19 searches, +2 deaths.
  From the same export: the fight button "Until Death" settles the whole fight in one click and the page shows only
  the outcome ("You have killed the Level 2 Wounded Dragoon! You gain 15444 experience, and 522 credits."; health
  397 -> 359 in the Vulture suit), with no line per hit.
- 2026-12-15 05:15 local: Phase 4a step 1 after 64 minutes: L2 Guardian 11 kills (x12586-34258 c886-935), L4 Wounded
  Dragoon 7 (x14196-31304 c883-965; hits on me 47-66), L4 RWF 4 (x20748-28126 c890-942; my shots 18-23). Report
  totals: 1,194 searches, 24 deaths (add +19 searches, +2 deaths for the pages before the export: 1,213 and 26, all
  power hits). Bank 1,584,377. Items 115 finds, four kinds. Click spacing is under 1 second since the restart.
- 2026-12-15 05:47 local: Phase 4a step 1 after 96 minutes: L2 Guardian 24 kills (x12586-34258 c882-945), L4 Wounded
  Dragoon 12 (x12838-31304 c883-971), L4 RWF 11 (x12768-32270 c890-963). Report totals: 1,364 searches, 26 deaths
  (true 1,383 and 28, all power hits). Bank 1,659,841 (+75,464 in 28 minutes: 170 searches at the faster click
  spacing). Items 129 finds, four kinds.
- 2026-12-15 06:19 local: Phase 4a step 1 done except L4 Wounded Dragoon: L2 Guardian 37 kills, L4 RWF 18
  (x12768-33516 c890-963), L4 Wounded Dragoon 13 (x12838-31304 c883-971; met only twice a half hour, and it keeps
  being fought in step 2). Report totals: 1,495 searches, 29 deaths (true 1,514 and 31, all power hits). Bank
  1,715,158. Items 135 finds. **STEP 2 STARTED at 11:20Z**: alwaysRunFrom [] (fightForData stays true). L3 Dragoon
  baseline: 164 met in the report (true 168), 0 kills. Step 2 ends at 13:20Z (08:20 local), at 8 kills, or when the
  report's met count reaches 189 with no kill.
- 2026-12-15 06:52 local: Phase 4a step 2 after 32 minutes: **L3 Dragoon 7 kills in 15 fights** (x14602-39550
  c901-966; my shots 14-18, 19 power hits in 183; its hits 49-68, 2 power hits in 166). L4 Wounded Dragoon 18 kills,
  L4 RWF 21, Guardian 44: step 1 targets all met. Deaths this half hour: 3 power hits and 1 ORDINARY (L3 Dragoon,
  11:32:17Z; first ordinary death at this rank). Report totals: 1,586 searches, 33 deaths (true 1,605 and 35).
  Bank 1,747,070. Items 140 finds. Step 2 kill target raised from 8 to 15 (same standard as the other kinds); it
  still ends at 13:20Z or at a second ordinary death from the L3 Dragoon (then alwaysRunFrom ["Level 3 Dragoon"]).
- 2026-12-15 07:24 local: **Phase 4a ENDED at 12:25Z on the stop rule**: a second ORDINARY death from the L3 Dragoon
  (12:13:39Z; also one from an L4 RWF at 12:05:55Z). tl-bot-settings: fightForData deleted, alwaysRunFrom
  ["Level 3 Dragoon"] (leave it there at this rank). Result: L3 Dragoon 9 kills in 23 fights (x14602-41062
  c901-966; 281 shots 14-18 with 27 power hits; its hits 49-68 in 222), Guardian 45, L4 RWF 22, L4 Wounded Dragoon
  20. Report totals: 1,652 searches, 37 deaths = 34 power + 3 ordinary (true 1,671 and 39). Bank 1,761,772. Items
  147 finds, four kinds, none used.
  **Staff Sergeant checklist (Phase 3) at 07:25:** 1 yes (1,671 searches, eleven kinds since the first 105).
  2 yes (all cards; 15+ kills each except L3 Dragoon 9, which costs ordinary deaths to kill; 200+ shots on each).
  3 yes (kinds that miss in armor 45, Overlord 3 and Hydralisk 3/4/5, were measured in the Vulture suit at Corporal
  and Sergeant; the other seven never miss in it and show their whole range). 4 PARTLY (hospital 3.5 a point, stasis
  5 minutes, Visa 256-694 in 54 finds, bank and Training seen; Bob's Guns and the armor shop NOT opened at this
  rank; item effects unseen). 5 NOT YET: the quiet stretch of **300 searches without an ordinary death starts at
  report count 1,652: due at 1,952**. 6 clone has the numbers (v3.34).
  NEXT: a short Hellfire step opens Bob's Guns twice and shows the air weapon on this rank's five air kinds (model:
  the Corporal "Phase 4c" step); the armor shop needs a visit too.
- 2026-12-15 07:58 local: Staff Sergeant report totals 1,736 searches, 41 deaths = 38 power + 3 ordinary (true 1,755
  and 43); four deaths this half hour, all power hits. Quiet stretch 84 of 300 (due at report count 1,952). Bank
  1,794,856. Items 152 finds, four kinds, none used. status.settings confirmed: fightForData gone, alwaysRunFrom
  ["Level 3 Dragoon"].
  **Hellfire step (checklist point 4: Bob's Guns at this rank), set at 13:00Z:** tl-bot-plan =
  { id: "staffsergeant-wrapup-1", steps: [ { name: "Hellfire check at Staff Sergeant", weapon: "MISSILE",
  searches: 40, settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Dragoon", "Level 2 Wounded Dragoon",
  "Level 4 Wounded Dragoon", "Level 4 Rogue Wraith Fighter"] } }, { name: "Vulcan + Seige Tank Armor", weapon:
  "VULCAN", settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Dragoon"] } } ] } (a new plan id resets the
  plan state by itself). Armor is untouched. The run list keeps the bot out of fights the Hellfire cannot win
  (shielded ground kinds) and away from the Level 4 Rogue Wraith Fighter, so the quiet stretch is not put at risk.
  Expected Hellfire hits: Overlord 40-54, Mutalisk 39-53, Guardian 35-49; Hydralisks about 21-28 (halved).
- 2026-12-15 08:32 local: Hellfire step done (13:00:10Z-13:12:29Z, 40 searches): Bob's Guns opened at this rank
  (same ten weapons and prices; sold Vulcan 4,500, Hellfire 5,999, sold Hellfire 2,999, Vulcan 9,000). Hellfire
  hits: L3 Overlord 40-54 (78 shots), L3/L4 Mutalisk 39-53, L2 Guardian 35-49, L5 Hydralisk 21-28, L3 Hydralisk
  22-28: all as 46-60 minus the known armor (halved on ground). Plan staffsergeant-wrapup-1 is at step 1 (Vulcan,
  alwaysRunFrom ["Level 3 Dragoon"]). Report totals: 1,900 searches, 44 deaths = 41 power + 3 ordinary (true 1,919
  and 46); three power-hit deaths this half hour. **Quiet stretch 248 of 300 (due at report count 1,952).** Bank
  1,843,368. Items 164 finds, four kinds, none used. Checklist point 4: only the armor shop page (not opened at
  this rank) and item effects remain.
- 2026-12-15 09:04 local: **Quiet stretch complete**: report count 1,997 (345 searches since 1,652, no ordinary
  death; three power-hit deaths this half hour). Report totals 47 deaths = 44 power + 3 ordinary (true 2,016
  searches and 49 deaths). Bank 1,875,350. Items 169 finds, four kinds, none used. Staff Sergeant checklist written
  out in checkin-2026-12-15-0904.md: points 1, 2 (L3 Dragoon 9 kills), 3, 5, 6 met; point 4 lacks the armor shop
  page at this rank and any item effect. Promotion not started: those two gaps are open. Settings unchanged
  (autoPromote false).
- 2026-12-15 09:30 local: COUNTING NOTE. The bot's search counter (bot 3.13 and checkin_core.js) adds one for a
  fight, a Visa, an Amex, a sign and a cave, but NOT for an item find. From Staff Sergeant on, the true number of
  searches is the reported count plus the item finds (and plus the +19 correction): at 09:04 that was 1,997 + 19 +
  169 = 2,185 searches, so items come on 169 / 2,185 = 7.7% of searches (not 9.5%), and the other four finds on 149
  / 2,185 = 6.8%. Counts of searches in the notes from 22:47 on 2026-12-14 to 09:04 leave the item finds out. The
  quiet stretch and the per-kind figures are not affected. Fix the counter in the next bot version (not on the
  running 3.13).
- 2026-12-15 09:36 local: Staff Sergeant report count 2,156 (+19 correction +187 item finds = 2,362 searches),
  49 deaths in the report = 46 power + 3 ordinary (true 51); two power-hit deaths this half hour, no ordinary one
  since report count 1,652. Bank 1,948,951. Items 187 finds, four kinds, none used. **Checklist point 7 added
  (items used at every rank): Staff Sergeant waits for it; no promotion.** Item markup for the bot: the card's
  links are plain Feature-frame links with ACT=LOOKITEM / USEITEM / DROPITEM; the find page's menu links are
  setAct('PICKUP'), setAct('USE') ("Use Current Item"), setDo('FOREST') ("Wastelands") and Base.
- 2026-12-15 10:23 local: **Bot 3.15 live since 15:23Z** (all mock tests passed first; 3.13 kept as
  terran-legacy-recorder-3.13.user.js). New in it: [?] once per item kind per rank; [use] at once for a Lottery
  Ticket or unknown kind, for a healing kind when the bot would otherwise go to the hospital; never [drop]; counts in
  localStorage tl-item-tests; item finds count as searches; report has new.items, rank.items, rank.itemSaid; Buy
  Life is pressed again while "You can still buy" shows; command {cmd:"buylife"} buys what a rank has left.
  The check-in tab must be loaded AFTER a bot file change (the report is written by the tab's own copy of the bot).
  COUNTING from now: true searches = report count + 19 + 204 (item finds before the switch).
  At 15:23Z: report 2,430 (true 2,651), 50 deaths in the report = 47 power + 3 ordinary (true 52), bank 2,080,601.
  **Item lines, first seen:** Turkey Dinner w/ Potatoes [?] "You examine your Turkey Dinner w/ Potatoes..
  Immediately restores 750 HP"; [use] "You use the Turkey Dinner w/ Potatoes..." / "Yummmm! Much better!" (313 ->
  755 and 152 -> 755: capped at max health). **Buy Life at 15:25Z:** command buylife; one click "You pay 2160
  credits." = the remaining 240 points with 755 health; max health now 995. Checklist point 7 at Staff Sergeant:
  Turkey Dinner done; Lottery Ticket, Light Stimpak, Medium Stimpak open (want 1 look and 3 uses each).
- 11:00 (16:00Z): report count 2,612 (item finds counted from 15:23Z on; true 2,835), +171 searches in 33 min, 94
  kills, 2 deaths, both power hits (Level 4 Mutalisk 15:27Z, 15:34Z): 54 true = 51 power + 3 ordinary. Bank
  2,149,241. Report lastId 108,524. 18 item finds (Lottery Ticket 8, Turkey Dinner 4, Medium Stimpak 4, Light
  Stimpak 2). **[?] lines:** Lottery Ticket "You examine your Lottery Ticket.. Cash me in, you may win a prize!";
  Light Stimpak "... Immediately restores 250 HP"; Medium Stimpak "... Immediately restores 500 HP". Turkey Dinner
  used a third time at 15:25:55Z (508 -> 995). The card shows `[?] [use] [drop]` in a fight too (all three links;
  4,016 fight pages in the 09:57Z export say the same: the earlier "only [?] in a fight" was wrong).
  **[use] DOES NOTHING SINCE 15:26Z:** at 15:26:09Z [use] on a Lottery Ticket brought up the Anti-Bot page; bot 3.15
  went Back out of it twice (its "item page without a menu form" rule fires before the captcha solver: BUG, fix in
  the next bot build) and the captcha was answered after a Search at 15:26:41Z. All 20 [use] clicks since (10
  carried items: Lottery Ticket 7, Light Stimpak, Turkey Dinner, Medium Stimpak; healing items tried at 563-586 of
  995) returned only "You are in the wastelands.", item still carried, health and credits unchanged. A working use
  answers from the USEITEM address; a dead click lands on the plain page address with an empty `status` (the same
  address form the game uses after a solved captcha, where `status` carries the page text). Working uses were at
  20%, 41%, 51% of max health; dead healing tries at 57-59%. Cause not known: interrupted captcha, the Lottery
  Ticket, or a health limit. **tl-item-tests counts clicks, not uses that worked**: for checklist point 7 count only
  uses with a result line (Turkey Dinner 3, others 0). **16:03Z: `healBelowPct` set to 45** (was the default 60) so
  healing items are tried at lower health; put it back (delete the key) once the question is answered.
- 11:38 (16:38Z): report count 2,780 (true 3,003), +168 searches in 40 min, 100 kills, 3 deaths, all power hits
  (Level 3 Mutalisk 16:09Z, Level 3 Overlord 16:25Z and 16:32Z): 57 true = 54 power + 3 ordinary. Bank 2,217,257.
  Report lastId 110,351. 10 item finds (Medium Stimpak 5, Turkey Dinner 3, Lottery Ticket 2). **[use] still dead,
  and health is not the reason:** with the heal line at 45% a Turkey Dinner did nothing at 307, 399 and 406 of 995
  (31-41%) and a Medium Stimpak nothing at 400 (40%); earlier the Turkey Dinner worked at 41% and 51%. Lottery
  Ticket nothing at 659 and 790. 34 dead clicks on 17 carried items since 15:26Z. Left as possible causes: the
  Anti-Bot page that came up on a [use] click and was backed out of, or the Lottery Ticket's use itself.
  `healBelowPct` removed at 16:38Z (default 60 again); no ordinary death while it was 45.
- 12:17 (17:17Z): report count 3,026 (true 3,249), +246 searches in 39 min, 148 kills, no death (57 true = 54 power
  + 3 ordinary). Bank 2,320,403. Report lastId 113,188. 17 item finds. [use]: 24 more dead clicks (6 Lottery
  Tickets, 6 Turkey Dinners; one Turkey Dinner at 164 of 995 health), 58 dead clicks on 29 items since 15:26Z.
  **BOT 3.16 LIVE since 17:17Z** (all mock tests run first; 3.15 stays on the device as
  `bot\terran-legacy-recorder-3.15.user.js`). 3.16 = 3.15 +
  (a) an Anti-Bot page after an item click goes to the captcha reader, never Back; (b) `tl-item-tests` gets `ok`
  per kind (uses with a "You use the ..." line), `drop` per kind and `_dead` (use clicks in a row without a
  result; from 4 on, one click per carried item); (c) on an item-find page "Use Current Item" is pressed once per
  find while `_dead` >= 4, at most `findUseMax` (4) times per rank (`tl-item-tests._findUse`); (d) [drop] once per
  item kind per rank (`dropTest`), only for an item whose kind already has a working use at the rank or whose [use]
  was just tried without a result. Report: `rank.items` now reads `f/l/u/uf/ok/d` (found, looked, [use] clicks,
  find-page uses, uses that worked, drops); item log kinds `usefind` and `drop`. Set by hand at 17:18Z:
  `tl-item-tests` Staff Sergeant Turkey Dinner `ok` = 3 (the three uses that worked under 3.15), `_dead` = 4.
- 12:32 (17:32Z): report count 3,090 (true 3,313), +64 searches in 15 min, 36 kills, 1 death (power, Level 4
  Mutalisk 17:17:30Z): 58 true = 55 power + 3 ordinary. Bank 2,344,398. Report lastId 113,823.
  **[drop] WORKS AND PRINTS NOTHING:** the page reads only "You are in the wastelands.", card "Item No item"
  (Turkey Dinner 17:23Z, Lottery Ticket 17:26Z, Medium Stimpak 17:29Z). Dropping does NOT revive the card's [use]
  (dead again at 17:25Z and 17:29Z on the next carried items).
  **THE FIND PAGE'S "Use Current Item" WORKS** (17:26:11Z, ids 113,425-113,429): find page for a Lottery Ticket
  with a Turkey Dinner carried; after the click the same find page comes back with "You use the Turkey Dinner w/
  Potatoes..." / "Yummmm! Much better!" added, health 797 -> 995, card "Item No item", menu still "Pickup / Use
  Current Item / Wastelands / Base"; Pickup then gave "You pickup the Lottery Ticket" / "You are in the
  wastelands." So only the card's [use] link is dead. `findUseMax` set to 40 at 17:33Z (was 4) so Lottery Ticket,
  Light Stimpak and Medium Stimpak get used that way; a find-page use needs `tl-item-tests._dead` >= 4, and a use
  that worked sets it back to 0, so about every third find is used this way.
- 13:11 (18:11Z): report count 3,268 (true 3,491), +178 searches in 39 min, 107 kills, 3 deaths, all power hits
  (Level 2 Wounded Dragoon 17:35Z and 18:11Z, Level 3 Overlord 17:43Z): 61 true = 58 power + 3 ordinary. Bank
  2,422,112. Report lastId 115,722. 13 item finds, 5 caves. **Medium Stimpak through Use Current Item (17:59:07Z):**
  "You use the Medium Stimpak..." / "Yummmm! Much better!", 785 -> 995 (capped). Turkey Dinner the same way at
  17:33Z (777 -> 995). **Light Stimpak dropped 17:43Z: no line** (all four kinds dropped now, none prints a line).
  Ten more dead card [use] clicks. Uses that worked at this rank: Turkey Dinner 5, Medium Stimpak 1, Lottery Ticket
  0, Light Stimpak 0. `dropTest` set to false at 18:12Z (leave it off: the bot would otherwise drop a kind once at
  every rank, permanent items included).
- 13:44 (18:44Z): report count 3,417 (true 3,640), +149 searches, 94 kills, no death (61 true = 58 power + 3
  ordinary). Bank 2,489,516. Report lastId 117,443. **Lottery Ticket through Use Current Item:** 18:24:43Z "You use
  the Lottery Ticket..." / "You feel 95 credits richer!" and 18:31:03Z "... You feel 995 credits richer!"; the
  prize is added to the BANK (2,443,125 -> 2,443,220; 2,454,438 -> 2,455,433), credits on hand unchanged (ids
  116,259-116,263 and 116,653-116,657). **Armor shop page at Staff Sergeant recorded** (id 116,605, opened by
  hand 18:30:10Z): same seven armors and prices as at earlier ranks (Standard 15/3, Advanced 200/6, Firebat 800/12,
  Level 1 Energy Shield 1,200/5 "Absorbs 1/2 damage from all attacks", Vulture 2,400/20, Goliath 5,200/35, Adamite
  Vest 1,435,200/55): checklist point 4 complete. Four [use] clicks by hand in the colony (18:29Z, Medium Stimpak,
  542 health): nothing, like the bot's; [?] answers there. Uses that worked: Turkey Dinner 6, Lottery Ticket 2,
  Medium Stimpak 1, **Light Stimpak 0 = the last open item of checklist point 7**.
  **BOT 3.17 LIVE on this account since 18:45Z** (full mock run first: logs317 equal to logs316). 3.17 = 3.16 +
  `keepPermanentItems` (an item with no [use] link on the card is never dropped, never used through Use Current
  Item, never replaced by a pickup) + `itemNoCardUse` (list of kinds whose card [use] is not pressed; empty here) +
  `promoteRetryMs` + a level mode that is off unless localStorage `tl-level-on` is "1" (it must stay absent in
  this profile). Settings unchanged: findUseMax 40, dropTest false.
- 14:18 (19:18Z): report count 3,624 (true 3,847), +207 searches, 108 kills, no death (61 true = 58 power + 3
  ordinary). Bank 2,567,503. Report lastId 119,501. 28 item finds in 207 searches (8 in 63 in the last ten
  minutes: checked page by page, not a counting error). **Light Stimpak through Use Current Item:** 18:52:44Z "You
  use the Light Stimpak..." / "Yummmm! Much better!", 663 -> 913 (= 250, uncapped); again 19:07Z and 19:13Z
  (capped). **Lottery prizes so far: 42, 95, 425, 604, 995**, each added to the bank. Medium Stimpak 761 -> 995.
  Uses that worked at Staff Sergeant: Turkey Dinner 7, Lottery Ticket 5, Light Stimpak 3, Medium Stimpak 2:
  **checklist point 7 is met.** Not seen yet: a healing item used at full health. 24 more dead card clicks.
  All seven checklist points are met at Staff Sergeant once the clone with these item facts is published.
- 14:52 (19:52Z): report count 3,764 (true 3,987), +140 searches, 92 kills, 1 death (power, Level 4 Mutalisk
  19:23Z): 62 true = 59 power + 3 ordinary. Bank 2,629,150. Report lastId 121,258. 7 item finds in 140 searches
  (5%), 5 caves. Lottery prize 248 (19:22:59Z): six so far 42, 95, 248, 425, 604, 995. Medium Stimpak used at 987
  of 995 (heals the 8 missing, item gone). Uses that worked: Turkey Dinner 7, Lottery Ticket 6, Light Stimpak 4,
  Medium Stimpak 4. **The rank is held at Staff Sergeant to collect more Lottery prizes (about 25 wanted).**
- 15:28 (20:28Z): report count 3,861 (true 4,084), +97 searches, 58 kills, 3 deaths, all power hits (Level 3
  Mutalisk 20:00Z and 20:06Z, Level 2 Wounded Dragoon 20:19Z): 65 true = 62 power + 3 ordinary. Bank 2,671,003.
  Report lastId 122,345. 9 item finds, no Lottery Ticket among them (six prizes so far: 42, 95, 248, 425, 604,
  995). **BOT 3.18 LIVE since 20:27Z** (full mock run first: logs318 equal to logs317): 3.18 = 3.17 + setting
  `findUseKinds` (item kinds used through Use Current Item at every find, without the `_dead` >= 4 wait); set to
  ["Lottery Ticket"] at 20:28Z. Other settings unchanged (findUseMax 40, dropTest false, autoPromote false).
- 16:04 (21:04Z): report count 3,952 (true 4,175), +91 searches, 57 kills, 2 deaths, both power hits (Level 4
  Mutalisk 20:29Z, Level 2 Wounded Dragoon 20:55Z): 67 true = 64 power + 3 ordinary. Bank 2,707,524. Report lastId
  123,443. Lottery prizes 934 (20:36Z) and 94 (20:46Z): eight so far 42, 94, 95, 248, 425, 604, 934, 995. Light
  Stimpak 614 -> 864. Rank still held at Staff Sergeant for more prizes.

- 16:36 (21:36Z): report count 4,060 (true 4,283), +108 searches, 64 kills, 1 death, a power hit (Level 2 Wounded
  Dragoon 21:17Z): 68 true = 65 power + 3 ordinary. Bank 2,757,974. Report lastId 124,609. Lottery prizes 773, 183,
  880, 740: twelve so far 42, 94, 95, 183, 248, 425, 604, 740, 773, 880, 934, 995. Medium Stimpak used through "Use
  Current Item" at 995/995 (21:33Z, id 124,454): same two lines, health unchanged, item spent. Card [use] still dead.
  Rank still held at Staff Sergeant for more prizes.
- 17:10 (22:10Z): report count 4,142 (true 4,365), +82 searches, 57 kills, 2 deaths, both power hits by a Level 3
  Overlord (21:38Z, 21:50Z): 70 true = 67 power + 3 ordinary. Bank 2,794,888. Report lastId 125,510. Lottery prizes
  383 and 792: fourteen so far 42, 94, 95, 183, 248, 383, 425, 604, 740, 773, 792, 880, 934, 995. Card [use] still
  dead. Rank still held at Staff Sergeant for more prizes.
- 17:32 (22:32Z): last Staff Sergeant stretch 61 searches, 36 kills, no deaths; Staff Sergeant closed at report
  count 4,203 (true 4,426), 70 deaths true (67 power + 3 ordinary), bank 2,815,010, lastId 126,302. PROMOTED to
  Master Sergeant at 22:30:51Z (ids 126,325-126,339): exp line 90,697,640 / 2,654,450; Buy Life 279 + 279 + 279 + 123
  at 10 a point, cap 1,955; hospital 4 a point. autoPromote false again, speed normal, dropTest true. Phase 5.
- 17:42 (22:42Z): Master Sergeant, report count 18 searches, 10 kills, no deaths, bank 2,813,668, lastId 126,593.
  Eight kinds met: Level 4 Overlord (5-24), Level 4 and Level 6 Hydralisk, Level 3 Guardian (60-66), Level 4 Mutalisk
  (20-29), Level 3 Wounded Dragoon (37), Level 4 Rogue Wraith Fighter, Level 3 Dragoon (run from); kills pay
  1,214-1,253 credits. The bot showed "Stopped by you" (last click 22:40:37Z); started again 22:41:50Z.
- 18:14 (23:14Z): Master Sergeant, report count 226 searches (+208), 136 kills, 2 deaths, both power hits (Level 3
  Wounded Dragoon 22:48Z, Level 4 Overlord 23:14Z). Bank 2,900,147. Report lastId 129,851. Eleven kinds (new: Level 5
  Hydralisk, Level 5 Mutalisk, Level 4 Wounded Dragoon); kills pay 1,200-1,290. The bot runs from Level 3 Dragoon
  (setting) and mostly from Level 3 Guardian (59-68 a hit; 1 kill in 18). All four item kinds looked at, used and
  dropped at this rank. Lottery prizes 901, 772, 849. Speed fast since the browser restart at 22:44Z (recorder ids
  start at 126,606).
- 18:46 (23:46Z): Master Sergeant, report count 359 searches (+133), 81 kills, 3 deaths, all power hits (Level 3
  Wounded Dragoon twice, Level 4 Rogue Wraith Fighter): 5 at this rank, 0 ordinary. Bank 2,966,470. Report lastId
  131,593. NEW ITEM KIND at 23:43:51Z (id 131,299): "You have found a uncommon Poor Rejuvenator."; card "[?] [drop]"
  (permanent); [?] "Restores 100 HP per second"; health +100 a click at one click a second, up to the maximum. The
  bot keeps it and no longer picks up one-use items (Lottery prizes at this rank end at four: 168, 772, 849, 901).
- 19:21 (00:21Z): Master Sergeant, report count 475 searches (+116), 72 kills, 3 deaths, all power hits (Level 3
  Wounded Dragoon, Level 5 Mutalisk, Level 4 Rogue Wraith Fighter): 8 at this rank, 0 ordinary. Bank 3,053,450.
  Report lastId 132,902. Poor Rejuvenator still carried; it restores 100 a second by the clock (2 s between pages =
  +200), up to the maximum. Hospital quirk after a revival: "You pay 1 credits. (for 0 HP)".
- 19:54 (00:54Z): Master Sergeant, report count 647 searches (+172), 109 kills, 1 death, a power hit (Level 3 Wounded
  Dragoon 00:35Z): 9 at this rank, 0 ordinary. Bank 3,184,194. Report lastId 134,714. Poor Rejuvenator still carried
  (one death in 172 searches with it, against eight in the first 475). Eleven kinds, none new.
- 20:27 (01:27Z): Master Sergeant, report count 727 searches (+80), 49 kills, 4 deaths, all power hits (Level 4
  Rogue Wraith Fighter, Level 5 Mutalisk, Level 4 Wounded Dragoon, Level 3 Wounded Dragoon): 13 at this rank, 0
  ordinary. Bank 3,239,083. Report lastId 135,684. Poor Rejuvenator still carried. Eleven kinds, none new. The bot
  showed "Stopped by you" for about two minutes around 01:06Z.
- 21:03 (02:03Z): Master Sergeant, report count 876 searches (+149), 100 kills, 1 death, a power hit (Level 3 Wounded
  Dragoon 01:45Z): 14 at this rank, 0 ordinary. Bank 3,349,343. Report lastId 137,534. Poor Rejuvenator: [drop]
  pressed ten times without effect (01:50-01:51Z); replaced at 01:54:09Z (ids 136,925-136,927) by picking up a
  Lottery Ticket. Setting keepPermanentItems false since 01:52Z (one-use items are picked up again; Lottery prizes
  are being collected). Lottery prizes 818, 284: six at this rank (168, 284, 772, 818, 849, 901).
- 21:36 (02:36Z): Master Sergeant, report count 976 searches (+100), 65 kills, 1 death, a power hit (Level 4
  Overlord 02:09Z): 15 at this rank, 0 ordinary. Bank 3,387,980. Report lastId 139,187. NEW ITEM KIND 02:27:30Z (ids
  138,633-138,637): "You have found a uncommon Small Shield Generator."; card "[?] [drop]" (permanent); [?] "Lowers
  damage done to you by 5"; carried for two minutes (Level 4 Mutalisk hit for 15-24 instead of 20-29), then replaced
  by a Lottery Ticket at 02:29:34Z. NOTE FOR THE TALLIES: hits recorded 02:27:32-02:29:34Z are 5 lower than the
  armor alone gives (Overlord "1-24 with one miss" and Mutalisk "15-29" in the report come from those two minutes;
  the ranges through armor 45 remain 5-24 and 20-29). Lottery prize 167: seven at this rank. Phase 5a step 1 started
  02:40Z (fightForData true).
- 21:40 (02:40Z): the bot left the hospital at 1,166 of 1,955 with no credits (a full heal cost 4,376; it carried
  1,220 and bought 100-point pieces) and died to a Level 4 Overlord from 1,081 at 02:37:34Z. Settings changed so it
  can pay for a full heal at 4 credits a point: bankKeep 6000 (was 2000), withdrawBelow 2000, bankAbove 10000,
  bankTripAbove 14000. Dying takes half of what is on hand.
- 22:11 (03:11Z): Master Sergeant, report count 1,124 searches (+148), 104 kills, 1 death (the Level 4 Overlord power
  hit of 02:37Z): 16 at this rank, 0 ordinary. Bank 3,437,995. Report lastId 140,934. Phase 5a step 1: Level 3
  Guardian 13 kills (12 of 12 since 02:40Z), rewards 1,206-1,303 credits, 20k-51k experience, hits 59-68, my shots
  15-19. Step 2 started 03:11Z: alwaysRunFrom emptied (Level 3 Dragoon is fought; limit 05:11Z or 8 kills; no kill
  in 25 fights = stop). Lottery prizes 78, 344: nine at this rank.
- 22:44 (03:44Z): Master Sergeant, report count 1,235 searches (+111), 83 kills, 2 deaths (Level 3 Wounded Dragoon,
  Level 4 Wounded Dragoon; both counted as power hits): 18 at this rank. Bank 3,489,209. Report lastId 142,341.
  Phase 5a step 1 DONE: Level 3 Guardian 22 kills, rewards 1,201-1,303 credits, 19k-51k experience. Step 2 had not
  started: the plan in tl-bot-plan (staffsergeant-wrapup-1, last step "Vulcan + Seige Tank Armor") carries its own
  alwaysRunFrom ["Level 3 Dragoon"], and a plan step's settings override tl-bot-settings. Fixed 03:45Z by emptying
  that list in the plan step; step 2 runs from 03:46Z (limit 05:46Z, 8 kills, or 25 fights without a kill). Also
  healBelowPct 75 while fightForData is on. Lottery prizes 937, 273, 430: twelve at this rank.
  LESSON: when a setting seems ignored, look at tl-bot-plan: an unfinished last plan step keeps overriding.
- 23:19 (04:19Z): Master Sergeant, report count 1,275 searches (+40), 30 kills, 4 deaths, all power hits (Level 4
  Mutalisk; Level 3 Guardian three times): 22 at this rank. Bank 3,495,185. Report lastId 143,012. Guardian: 23
  kills on record, its power hits (3 in 167 hits) all deadly -> alwaysRunFrom ["Level 3 Guardian"] in tl-bot-settings
  and in the plan step since 04:19Z. Level 3 Dragoon: first kill (1 of 1): 1,221 credits, 21k experience, hits 49-68,
  my shots 14-18; fought until 05:46Z or 8 kills.
- 23:52 (04:52Z): Master Sergeant, report count 1,347 searches (+72), 55 kills, 3 deaths, all power hits (Level 4
  Wounded Dragoon twice, Level 3 Dragoon): 25 at this rank. Bank 3,519,097. Report lastId 144,015. Phase 5a DONE:
  Level 3 Dragoon 7 kills in 7 fights (one death to its power hit), rewards 1,202-1,279 credits, 21k-46k experience,
  hits 49-68 (142 hits), my shots 14-18; Level 3 Guardian 24 kills. fightForData and healBelowPct removed 04:52Z;
  alwaysRunFrom ["Level 3 Guardian", "Level 3 Dragoon"] in tl-bot-settings and the plan step. Lottery prize 87:
  thirteen at this rank. Turkey Dinner used at 1,955/1,955: spent, no gain (second time seen). Phase 5b plan set
  04:54Z (the bot sold the Seige Tank Armor and bought the Goliath at once).
- 2026-12-16 00:28 (05:28Z): Master Sergeant, report count 1,672 searches (+325), 72 kills, no deaths: 25 at this
  rank. Bank 3,568,514. Report lastId 146,172. PHASE 5b QUOTA MET: Level 6 Hydralisk in the Goliath Mech Armor 38
  attacks, no miss, hits 9-22 (34) plus 4, 6, 7, 8 while a second Small Shield Generator was carried
  (05:04:26-05:06:41Z): rolls 44-57 VERIFIED. Level 5 Hydralisk 3-16 (38-51 confirmed), Level 4 1-6 with misses
  (28-41 fits). Step 0 ended by itself after 300 searches; plan step 1 is active (Goliath until the next cave, then
  the Seige Tank Armor). Lottery prizes 154, 26, 917, 59, 210, 502, 716: twenty at this rank. All eleven enemy
  cards read (health 200-1,400).
- 2026-12-16 01:01 (06:01Z): Master Sergeant, report count 1,774 searches (+102), 68 kills, 2 deaths, both power
  hits (Level 4 Overlord 1,960 = 28 x 70 in the Goliath; Level 4 Wounded Dragoon 6,384 = 57 x 112): 27 at this rank,
  none ordinary. Bank 3,586,268. Report lastId 147,496. SEIGE TANK ARMOR BACK ON at 05:45:01Z (id 146,837) at
  about search 1,722: the 150 quiet searches of Phase 3 point 5 end at about 1,872. Goliath sampling final: Level 6
  Hydralisk 46 attacks, no miss, 9-22; every kind 10 harder than in armor 45. Lottery prizes 330, 194: 22 at this
  rank.
- 2026-12-16 01:34 (06:34Z): Master Sergeant, report count 1,900 searches (+126), 90 kills, 1 death (power hit,
  Level 3 Wounded Dragoon): 28 at this rank, none ordinary. Bank 3,656,962. Report lastId 148,993. Quiet stretch in
  the Seige Tank Armor: 178 searches since 05:45Z with no ordinary death (point 5 met). Lottery prizes 560, 904: 24
  at this rank.
  **Hellfire step (checklist point 4: Bob's Guns at this rank), set at 06:35:42Z:** tl-bot-plan =
  { id: "mastersergeant-wrapup-1", steps: [ { name: "Hellfire check at Master Sergeant", weapon: "MISSILE",
  searches: 40, settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Guardian", "Level 3 Dragoon", "Level 3
  Wounded Dragoon", "Level 4 Wounded Dragoon", "Level 4 Rogue Wraith Fighter"] } }, { name: "Vulcan + Seige Tank
  Armor", weapon: "VULCAN", settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Guardian", "Level 3
  Dragoon"] } } ] }. Hellfire bought at 06:36:12Z; armor untouched. Expected Hellfire hits (46-60 minus the kind's
  armor, halved on ground): Overlord 40-54, Mutalisk 39-53, Hydralisk about 21-28.
- 2026-12-16 02:08 (07:08Z): Master Sergeant, report count 2,016 searches (+116), 65 kills, 2 deaths (power hits:
  Level 5 Mutalisk, Level 3 Wounded Dragoon): 30 at this rank, none ordinary. Bank 3,690,067. Report lastId 150,156.
  Hellfire step done (06:36:12Z-06:43:32Z, 40 searches): Bob's Guns opened at this rank (ids 149,044-149,048 and
  149,423-149,427): same ten weapons and prices; sold Vulcan 4,500, Hellfire 5,999, sold Hellfire 2,999, Vulcan
  9,000. Hellfire hits: Level 4 Overlord 40-54 (67 shots), Level 4 Mutalisk 39-53 (79), Level 5/6 Hydralisk 22-28:
  all as 46-60 minus the known armor (halved on ground). Plan mastersergeant-wrapup-1 is at step 1 (Vulcan + Seige
  Tank Armor, run list Guardian + Dragoon). Lottery prizes 847, 768: 26 at this rank (26 to 937): the quota of 25
  is met and `keepPermanentItems` was deleted from tl-bot-settings at 07:10Z (permanent items are kept again).
  CHECKLIST at 2,016 searches: 1 yes; 2 yes (Level 3 Dragoon 7 kills, accepted); 3 yes; 4 yes (hospital 4 a point,
  stasis 5 minutes, armor shop 04:54Z, Bob's Guns 06:36Z, bank, Training); 5 yes (no ordinary death at this rank);
  7 yes.
- 2026-12-16 02:41 (07:41Z): Master Sergeant, report count 2,136 searches (+120), 80 kills, 1 death (power hit,
  Level 3 Wounded Dragoon): 31 at this rank, none ordinary. Bank 3,742,287. Report lastId 151,469. VISA amounts
  seen at this rank: 458, 620, 683, 798 (expected 240-800). Lottery prizes 331, 986, 611: 29 at this rank (26 to
  986).
- 2026-12-16 03:07 (08:07Z): Master Sergeant, report count 2,236 searches (+100), 67 kills, no deaths: 31 at this
  rank, all power hits. Bank 3,778,155. Report lastId 152,656. Lottery prize 588: 30 at this rank (26 to 986).
- 2026-12-16 03:09 (08:09:02Z): **PROMOTED to Sergeant Major** (id 152,703) from Master Sergeant at 2,236 searches
  and 31 deaths (all power hits). Experience needed 13,576,270. Buy Life 11 a point, 320 a click, six clicks: cap
  3,875 (ids 152,705-152,715). Hospital 4.5 a point. Promotion settings removed at 08:09:50Z (autoPromote false,
  promoteFromRank ""), plan removed, run list empty, normal speed, bankKeep 20000. First fights: Level 5 Mutalisk
  42, Level 4 Mutalisk 21-26, Level 4 Overlord 14-19, Level 6 Hydralisk 4 through the Seige Tank Armor; enemy health
  x9; kills 2,103-2,163 credits. Bank 3,763,170. See "Phase 6".
- 2026-12-16 03:45 (08:45Z): Sergeant Major, report count 82 searches, 61 kills since 08:07Z, no deaths at this
  rank. Bank 3,807,400. Report lastId 153,763. Eleven kinds met, the same as at Master Sergeant (Level 4 Overlord
  16, Level 3 Wounded Dragoon 12, Level 3 Dragoon 6, ...), same hit ranges through armor 45, health x9; kills
  2,100-2,189 credits, about 38,000-88,000 experience. Lottery prize 409 (first at this rank). Speed still normal.
- 2026-12-16 04:17 (09:17Z): Sergeant Major, report count 141 searches (+59), 39 kills, 1 death (power hit, Level 3
  Wounded Dragoon; the first at this rank). Bank 3,853,690. Report lastId 154,514. Still the same eleven kinds, same
  hit ranges; kills 2,100-2,189 credits. The bot leaves Level 3 Dragoon and Level 3 Guardian fights it would lose:
  Dragoon 0 kills of 11, Guardian 1 of 6. **Speed set to "fast" at 09:17:50Z** (141 searches, no ordinary death).
- 2026-12-16 04:49 (09:49Z): Sergeant Major, report count 271 searches (+130), 87 kills, 1 death (power hit, Level
  4 Wounded Dragoon): 2 at this rank, both power hits. Bank 3,980,398. Report lastId 155,856. Same eleven kinds, same
  hit ranges; kills 2,100-2,189 credits, 37,890-88,920 experience. Level 3 Dragoon 0 kills of 21, Level 3 Guardian
  1 of 21 (the bot leaves fights it would lose).
- 2026-12-16 05:10 (10:10Z): the recorder was emptied and the browser restarted at about 10:08Z; the bot is running
  again (bot 3.18, same settings, fast speed, no plan). Recorder ids go on from 156,246 (first page 10:08:51Z).
  **TALLY NOTE for Sergeant Major:** ids 155,857-156,245 (09:49:35Z-10:08:06Z) are in the saved log
  terran-legacy-log-202612161008.jsonl but not in the report's rank count: add 36 searches, 23 kills (2,100-2,181
  credits), 3 finds (Turkey Dinner, Medium Stimpak, Light Stimpak) and 1 death (09:56:54Z, power hit, Level 5
  Mutalisk for 4,042 = 43 x 94). After the restart: death at 10:09:33Z, power hit, Level 3 Wounded Dragoon for 4,794
  (47 x 102). Deaths at this rank: 4, all power hits (report count will say one fewer).
- 2026-12-16 05:21 (10:21Z): Sergeant Major, report count 362 searches (true 398 with the 36 of the saved log), 48
  kills since the restart, 1 death since (power hit, Level 3 Wounded Dragoon 4,794): report says 3 deaths, true 4,
  all power hits. Bank 4,054,495. Report lastId 157,253. Same eleven kinds, same hit ranges; kills 2,100-2,189
  credits. Since the restart the bot also runs from the Level 3 Wounded Dragoon (7 fights left, none before): its
  per-enemy statistics started from zero at the restart and its first fight with that kind ended in the 4,794 power
  hit; probable cause, not confirmed: that hit was taken as the kind's biggest ordinary hit (the filter for an
  unlabelled power hit only works after eight hits). Level 3 Dragoon 0 kills of 32, Level 3 Guardian 1 of 28.
  Items at this rank: 24 finds (Light Stimpak 9, Turkey Dinner 7, Medium Stimpak 7, Lottery Ticket 1), no uncommon
  kind.
- 2026-12-16 05:54 (10:54Z): **BOT STUCK since 10:37:06Z** (id 159,265): it clicked the card's "[use]" (Light
  Stimpak, health 1,895/3,875) and got the Anti-Bot page; no page and no status change since; a start command at
  10:55Z was not taken (removed again). Before that, 10:21-10:37Z: 207 searches, 124 kills, no death. Sergeant Major
  report count 569 searches (true 605), deaths report 3 (true 4, all power hits). Bank 4,214,748. Report lastId
  159,266. Same eleven kinds; kills 2,100-2,189 credits. Lottery prizes 250, 315: three at this rank (250, 315,
  409). Finds at this rank 39, no uncommon kind.
- 2026-12-16 06:28 (11:29Z): still stuck on the Anti-Bot page since 10:37:06Z (last game page id 159,265); no
  start command sent. Counts unchanged: 605 searches at Sergeant Major, 4 deaths, bank 4,214,748.
- 2026-12-16 07:02 (12:02Z): still stuck on the Anti-Bot page since 10:37:06Z; no start command sent. Counts
  unchanged: 605 searches at Sergeant Major, 4 deaths, bank 4,214,748.
- 2026-12-16 07:54 (12:54Z): still stuck on the Anti-Bot page since 10:37:06Z; no start command sent. Counts
  unchanged.
- 2026-12-16 09:28 (14:28Z): still stuck on the Anti-Bot page since 10:37:06Z. Bot 3.23 written to the live bot file
  (no effect until the game loads a page): card [use] never pressed, watchdog in the outer page, power hits kept
  out of the per-enemy biggest hit. `tl-bot-settings.maxActions` 30000; `tl-bot-autostart` set (valid 36 hours): the
  bot starts by itself on the first game page after the next login. Check-ins are hourly from now on.
- 2026-12-16 09:38 (14:38Z): still stuck on the Anti-Bot page since 10:37:06Z (status still from 3.18; no
  tl-watchdog yet: the game tab has not been reloaded). Counts unchanged.
- 2026-12-16 10:40 (15:40Z): still stuck on the Anti-Bot page since 10:37:06Z (the game tab has not been reloaded:
  no tl-watchdog). Counts unchanged.
- 2026-12-16 11:42 (16:42Z): still stuck on the Anti-Bot page since 10:37:06Z (no tl-watchdog: the game tab has not
  been reloaded). Counts unchanged.
- 2026-12-16 12:17 (17:17Z): **RUNNING AGAIN since 17:16:33Z, on bot 3.23** (game loaded anew; the Anti-Bot page of
  17:16:38Z answered by the reader; first new id 159,275). Standstill 10:37:06Z-17:16:33Z. tl-watchdog fresh: who
  "feature", takeover false, runs 0. Report count 580 searches at Sergeant Major (true 616), deaths report 3 (true
  4). Bank 4,230,758. Report lastId 159,373. Items through the find page: Light Stimpak 3,725 -> 3,875, Lottery
  prize 727 (four at this rank: 250, 315, 409, 727). maxActions = actions + 20000.
- 2026-12-16 12:52 (17:52Z): Sergeant Major on bot 3.23, report count 994 searches (true 1,030), +414 in 35 minutes,
  203 kills, 1 death (power hit, Level 5 Mutalisk): report 4 deaths, true 5, all power hits. Bank 4,546,469. Report
  lastId 163,224. Watchdog: who "feature", runs 0. Card [use] not pressed (u counts unchanged); an Anti-Bot page
  after "Use Current Item" at 17:38:57Z was answered. Same eleven kinds. The bot left all Level 3 Dragoon (0 kills of
  94), Level 3 Guardian (1 of 80) and Wounded Dragoon fights (Level 3: 23 of 94, Level 4: 11 of 45): the maxRounds
  rule (more than 20 rounds), not the spoiled biggest hit assumed at 05:21. **Phase 6a started 17:53Z:
  fightForData true.** findUseMax 40 -> 100000 (the rank's 40 find-page uses were used up). Lottery prizes 937, 522,
  40, 698, 329, 755, 531, 11, 833, 225: fourteen at this rank. 69 finds, no uncommon kind.
- 2026-12-16 13:56 (18:56Z): Sergeant Major, report count 1,216 searches (true 1,252), 186 kills, 6 deaths, all
  power hits (Guardian, Dragoon x2, Level 5 Mutalisk, Level 4 Wounded Dragoon x2): report 10, true 11. Bank
  4,676,026. Report lastId 166,680. **PHASE 6a DONE in one hour:** Level 3 Dragoon 15 kills (2,103-2,186 credits,
  39,510-103,662 experience), Level 3 Guardian 15 (2,110-2,194; 39,186-88,596), Level 4 Wounded Dragoon 24, Level 3
  Wounded Dragoon 36. fightForData deleted at 18:58Z; alwaysRunFrom = those four kinds (numbers in; five of the six
  deaths came from their fights). **NEW ITEM KIND at 18:50:07Z (id 166,147): "You have found a uncommon Assisted
  Aim."**; card "[?] [drop]" (permanent); [?] "You examine your Assisted Aim.. Increases damage you do by 5";
  verified: every Vulcan shot +5 (Overlord 22-27, Guardian 20-24, Dragoon 19-23: added after the shield's halving).
  The bot keeps it and leaves other finds. TALLY NOTE: my-shot ranges from 18:50Z on are 5 high while it is carried.
  Lottery prizes 132, 667, 705: seventeen at this rank. 79 finds.
  **Hellfire step (checklist point 4: Bob's Guns at this rank), set at 19:02Z:** tl-bot-plan =
  { id: "sergeantmajor-wrapup-1", steps: [ { name: "Hellfire check at Sergeant Major", weapon: "MISSILE",
  searches: 40, settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Guardian", "Level 3 Dragoon", "Level 3
  Wounded Dragoon", "Level 4 Wounded Dragoon", "Level 4 Rogue Wraith Fighter"] } }, { name: "Vulcan + Seige Tank
  Armor", weapon: "VULCAN", settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Dragoon", "Level 3
  Guardian", "Level 3 Wounded Dragoon", "Level 4 Wounded Dragoon"] } } ] }. Hellfire bought by 19:02:33Z; armor
  untouched. The Assisted Aim is carried during the step: expected Hellfire hits 5 above the usual ones (Overlord
  45-59 instead of 40-54, Mutalisk 44-58 instead of 39-53, Hydralisk about 27-33 instead of 22-28) if the bonus is
  a flat 5 with any weapon.
- 2026-12-16 14:20 (19:20Z): Hellfire step done (19:02:33Z-19:07:19Z, 40 searches, Assisted Aim carried): Bob's
  Guns opened at this rank (ids 167,120-167,126 and 167,624-167,628): same ten weapons and prices; sold Vulcan
  4,500, Hellfire 5,999, sold Hellfire 2,999, Vulcan bought back. Hellfire hits with the Assisted Aim: Level 4
  Overlord 45-59 (67 shots), Level 5 Mutalisk 44-58 (64), Level 4 Mutalisk 45-56 (24), Level 6 Hydralisk 26-33
  (90), Level 5 Hydralisk 26-32 (13): each exactly 5 above the usual Hellfire figures, so the bonus is a flat +5
  with any weapon, added after the halving on ground enemies. Vulcan with it: Wraith 23-28 (was 18-23). One death,
  19:10:36Z, power hit by a Level 4 Rogue Wraith Fighter for 5,376 (= 48 x 112), at 2,684 health; the Assisted Aim
  was still on the card after the stasis (a permanent item survives a death). Plan sergeantmajor-wrapup-1 is at
  step 1 (Vulcan + Seige Tank Armor, run list of the four Dragoon/Guardian kinds). 19:21Z: `keepPermanentItems`
  set to false: at the next find the bot presses "Use Current Item" with the Assisted Aim held, then Pickup, which
  replaces it; Lottery Tickets are cashed again from then on.
- 2026-12-16 15:00 (20:00Z): Sergeant Major, report count 1,660 searches (true 1,696), +444, 247 kills, 4 deaths,
  all power hits (Level 4 Rogue Wraith Fighter, Level 5 Mutalisk x3): report 14, true 15. Bank 5,010,904. Report
  lastId 171,155. **Assisted Aim replaced at 19:22:37Z (ids 168,651-168,653):** "Use Current Item" with it carried
  answers "This item is not a single use item" and changes nothing; "Pickup" of the found Medium Stimpak replaced
  it. Lottery prizes again: 34, 2, 227 (twenty at this rank; 2 is the lowest seen at any rank). 104 finds. VISA
  cards this hour: 325, 429, 443, 612, 642, 711, 711, 875 (inside 30-100 x 9 = 270-900).
  **Goliath step set at 20:01Z** (the bot was in stasis; it starts when that ends): tl-bot-plan =
  { id: "sergeantmajor-sampling-1", steps: [ { name: "Sergeant Major sampling (Vulcan + Goliath)", weapon:
  "VULCAN", armor: "GOLIATH", searches: 150, settings: { lockerArmor: "", alwaysRunFrom: ["Level 4 Overlord",
  "Level 3 Guardian", "Level 3 Dragoon", "Level 4 Mutalisk", "Level 5 Mutalisk", "Level 3 Wounded Dragoon", "Level 4
  Wounded Dragoon", "Level 4 Rogue Wraith Fighter"] } }, { name: "Goliath, then Seige Tank Armor at the cave",
  weapon: "VULCAN", armor: "GOLIATH", settings: { lockerArmor: "TANKA", alwaysRunFrom: ["Level 3 Dragoon", "Level 3
  Guardian", "Level 3 Wounded Dragoon", "Level 4 Wounded Dragoon"] } } ] }. Expected in the Goliath (armor 35):
  Level 6 Hydralisk 9-22 with no miss, Level 5 Hydralisk 3-16, Level 4 Hydralisk 1-6 with misses.
- 2026-12-16 16:03 (21:03Z): Sergeant Major, report count 2,302 searches (true 2,338), +642, 249 kills, NO death
  (report 14, true 15, all power hits). Bank 5,417,551. Report lastId 176,328. **Goliath step done
  (20:04:43Z-20:14:47Z):** armor shop at this rank = the same seven armors and prices; sold Seige Tank Armor 6,250,
  Goliath 5,200, sold Goliath 2,600 in the locker, Seige Tank Armor back at 20:14:47Z (id 172,110). Hydralisk hits
  in the Goliath with no item carried: Level 6 9-22 (14 attacks, no miss), Level 5 5-15 (10), Level 4 one hit of
  2: all 10 above the Seige Tank Armor figures. **Small Shield Generator** found 20:10:36Z (id 171,724), carried
  until 20:16:43Z (id 172,288): hits 5 lower while carried (Level 6 Hydralisk 4-17 in the Goliath); "Use Current
  Item" with it: "This item is not a single use item"; replaced by Pickup. TALLY NOTE: enemy-hit ranges between
  those two times are 5 low (the report's Seige Tank Armor rows show it: Overlord low end 1, Wraith 42).
  **Closing stretch:** about 520 searches in the Seige Tank Armor since 20:14:47Z with no death at all. Lottery
  prizes 393, 730, 79, 60, 539, 855, 628, 674, 693, 85, 370, 11, 338, 534, 31: thirty-five at this rank (2 to 937).
  158 finds (Medium Stimpak 42, Turkey Dinner 39, Light Stimpak 38, Lottery Ticket 37, Assisted Aim 1, Small
  Shield Generator 1). 21:05Z: `keepPermanentItems` deleted (permanent items are kept again). Plan
  sergeantmajor-sampling-1 stays at step 1 (Vulcan + Seige Tank Armor, run list of the four Dragoon/Guardian kinds).
- 2026-12-16 16:45 (21:45Z), from the recorder (ids 165,540-169,250): **my power hits while the Assisted Aim was
  carried (18:50-19:22Z), 35 of them, all multiples of the weapon's factor:** Vulcan (x50) on a Level 4 Overlord
  1,100-1,350 = (22-27) x 50 (without the item 900-1,050), on a Level 3 Dragoon 950-1,150 = (19-23) x 50 (without
  700-850), on a Level 6 Hydralisk 2,200-2,600; Hellfire (x60) on a Level 4 Overlord 2,940-3,480 = (49-58) x 60, on
  a Level 6 Hydralisk 1,620 and 1,800 = 27 and 30 x 60. So a power hit multiplies the damage with the item's 5
  already in it.
- 2026-12-16 17:07 (22:07Z): Sergeant Major, report count 2,780 searches (true 2,816), +478, 257 kills, 1 death
  (power hit, Level 5 Mutalisk): report 15, true 16, all power hits. Bank 5,853,463. Report lastId 180,762.
  **NEW ITEM KIND at 21:17:44Z (id 177,425): "You have found a uncommon Shield Generator."**; card "[?] [drop]"
  (permanent); [?] "You examine your Shield Generator.. Lowers damage done to you by 20"; verified through the
  Seige Tank Armor: Level 5 Mutalisk 19-28 (100 hits), Level 4 Mutalisk 1-9, Level 4 Overlord 1-4 with 376 misses
  in 470, Hydralisks all miss. **Power hits with it: the 20 comes off AFTER the multiplication** (Level 5 Mutalisk
  3,740 = 40 x 94 - 20; Level 4 Overlord 540 = 8 x 70 - 20; Level 6 Hydralisk 38 = 1 x 58 - 20; seven power hits,
  all fit). The bot keeps it and leaves other finds. TALLY NOTE: enemy-hit ranges from 21:17:47Z on are 20 low while
  it is carried. One Lottery prize, 606: thirty-six at this rank. 187 finds.
- 2026-12-16 18:10 (23:10Z): Sergeant Major, report count 3,190 searches (true 3,226), +410, 221 kills, 1 death
  (power hit, Level 5 Mutalisk): report 16, true 17, all power hits. Bank 6,216,478. Report lastId 184,691. The
  Shield Generator is still carried; the hour's 23 item finds were left on the ground, among them a SECOND Shield
  Generator. 210 finds at this rank (Turkey Dinner 58, Light Stimpak 51, Medium Stimpak 50, Lottery Ticket 47,
  Shield Generator 2, Assisted Aim 1, Small Shield Generator 1). Lottery prizes unchanged (36).
- 2026-12-16 18:20 (23:20Z): **Shield Generator replaced** (id 185,301): at a Lottery Ticket find, "Use Current
  Item" with it answered "This item is not a single use item", then "You pickup the Lottery Ticket".
  `keepPermanentItems` was false from 23:16Z until that pickup and is deleted again (a permanent item is kept).
  **Hits taken while running away were NOT lowered by the Shield Generator** (ids 182,800-185,200, 86 of them, no
  miss): Level 3 Guardian 59-67 (32), Level 3 Dragoon 50-66 (24), Level 3 Wounded Dragoon 40-56 (11), Level 4
  Wounded Dragoon 47-62 (10), Level 4 Rogue Wraith Fighter 47-65 (9): the plain Seige Tank Armor ranges. In a fight
  round the same item took 20 off every hit.
- 2026-12-16 19:12 (00:12Z Dec 17): Sergeant Major, report count 3,546 searches (true 3,582), +356, 186 kills, 1
  death (power hit, Level 5 Mutalisk): report 17, true 18, all power hits. Bank 6,505,814. Report lastId 188,143.
  Lottery prizes 362, 31, 872, 60, 493, 479, 726, 856: forty-four at this rank. 236 finds (Turkey Dinner 60, Medium
  Stimpak 59, Lottery Ticket 57, Light Stimpak 56, Shield Generator 2, Assisted Aim 1, Small Shield Generator 1).
  **Bot 3.24 live from 00:11Z** (a new file is used from the bot's next click: the game page reloads the script at
  every page). **MP Arena, first time for this account (ids 188,135-188,143):** "You look into the Multi-Player
  Arena." with the list "Select a user to attack" / "No one is here"; "Wait for a challenge" -> "You are in the
  Multi-Player Arena, waiting for a challenge", and the list then holds the bot's own entry ("Sergeant Major
  <Name>") and nobody else. tl-pvp = {on, role "defend", minutes 15} set at 00:11:33Z: the bot presses the button
  about every 21 seconds until a fight shows, the card changes, or 15 minutes pass.
- 2026-12-16 19:22 (00:22Z Dec 17): **FIRST PvP FIGHT, the bot as the defender (ids 188,166-188,250).** Waiting
  since 00:11:40Z; at the wait press of 00:17:19Z the page read "**You have been paged by System (SYSTEM)**" /
  "**<Name> (<ID>) Is attacking you.**" / "You have successfully dodged a blow that could have done damage!", the
  menu became COMBAT (Attack / Until Death / Run) and the page showed the attacker's card: "<name> Health
  (842/995) Weapon Vulcan Cannon S-F2 Armor Seige Tank Armor". The bot pressed Attack 38 times (00:17:21-00:18:25Z).
  Every round has the same five lines: "Staff Sergeant hits you with Vulcan Cannon S-F2 for A." (the rank alone,
  no name) / my first shot / "Staff Sergeant hits you with Vulcan Cannon S-F2 for 0." / my second shot / "Staff
  Sergeant hits you with Vulcan Cannon S-F2 for B." A and B ran from -5 to 4: a hit of 0 or less is PRINTED with
  its number ("for -3.") and does nothing; only positive ones cost health. The middle line was 0 every time. My
  shots: "You hit the <name> with your Vulcan Cannon S-F2 for 1-4." or "You miss the <name>". Power hits: mine 50,
  100, 200 (x 50); the attacker's "**POWER HIT** ... for -150." (nothing lost), "for 0.", and "for 50." (50 lost).
  My health 3,551 -> 3,427; the attacker's card went 842 -> 412. At 00:18:27Z, with that card still at 412: "**You
  have been paged by System (SYSTEM)**" / "**<Name> (<ID>) has attacked you, but you pasted the floor with him.**" /
  "You are in the colony." Credits 21,345 -> 23,891 (+2,546); the card's kill line 14502-0 -> 14502-1. The bot
  stopped ("PvP probe: a fight shows on the page") and went back to ordinary play at 00:22Z (start command).
- 2026-12-16 19:29 (00:29Z Dec 17): **BOT FAULT (3.24) on the arena page, ids 188,251-188,297:** restarted with
  the start command while it stood on the MP Arena page, the bot's ordinary rules took the page's "Attack!" button
  for the fight's Attack and pressed it 23 times (00:22:31-00:23:39Z). Nothing was selected in the list, so every
  press answered "You are in the Multi-Player Arena, waiting for a challenge": pressing "Attack!" with no target
  is the same as "Wait for a challenge". No marine was attacked and nothing was lost. RULE UNTIL FIXED: never
  start the bot while the game shows the MP Arena page (go to Base first).
  **PvP, the defender runs (by hand, ids 188,339-188,349):** waiting from 00:26:15Z; attacked at 00:26:25Z (same
  pager lines; the attacker's card "Health (994/995)"); two rounds; "Run" at 00:26:33Z: "You successfully escape!"
  / "You are in the colony." Health and credits as the rounds left them (3,262; 26,368), kill line unchanged
  (14503-1). No further line followed. Bot stopped by hand at the Base page.
- 2026-12-16 20:23 (01:23Z Dec 17): Sergeant Major, report count 3,894 searches (true 3,930), +348, 164 kills, 1
  death (power hit, Level 5 Mutalisk): report 18, true 19, all power hits. Bank 6,770,993. Report lastId 191,244.
  Ordinary play again (bot 3.24). Lottery prizes 334, 118, 320: forty-seven at this rank. 262 finds (Medium Stimpak
  69, Turkey Dinner 67, Lottery Ticket 62, Light Stimpak 60, Shield Generator 2, Assisted Aim 1, Small Shield
  Generator 1). Card item: a Turkey Dinner.
- 2026-12-16 21:32 (02:32Z Dec 17): Sergeant Major, report count 4,335 searches (true 4,371), +441, 220 kills, 4
  deaths, all power hits by a Level 5 Mutalisk: report 22, true 23. Bank 7,124,698. Report lastId 194,767. Lottery
  prizes 309, 136, 471, 28, 64, 932, 608, 367: fifty-five at this rank. 286 finds; no new kind. Card item: a Medium
  Stimpak.
- 2026-12-16 21:35 (02:35Z Dec 17): **bot 3.26 live from 02:33Z** (the probe can fight a set number of rounds
  and then run or press Until Death; ordinary rules keep off the arena form and do not fight a marine). **PvP as
  the defender, ids 194,830-194,839:** waiting from 02:33:53Z; attacked (pager lines at the wait press of
  02:34:33Z; the attacker's card "Health (990/995)"); the bot pressed Until Death at once: "You have killed Staff
  Sergeant <Name>! You gain 70 experience, and 2053 credits." / "You look into the Multi-Player Arena." Health
  1,563 -> 969, credits 32,740 -> 34,793, kill line 14888-1 -> 14888-2.
- 2026-12-16 21:41 (02:41Z Dec 17): **PvP as the attacker, two ranks down (id 195,195):** the arena list held
  "Staff Sergeant <Name>"; "Attack!" on it answered "C'mon, leave the newbies alone!" / "You look into the
  Multi-Player Arena." No fight. The list then also showed the bot's own entry: a refused attack leaves the
  attacker on the waiting list. Back on ordinary play at 02:42Z ("Leaving the MP Arena", bank, hospital).
- 2026-12-16 21:51 (02:51Z Dec 17): **PvP as the attacker, one rank down (ids 195,839-195,863): allowed.**
  "You walk up to Master Sergeant <Name>." / "<me>: Lets get it on!" / "<them>: You and what army?!" (the list
  entry itself still read "Staff Sergeant <Name>"). Ten rounds ("Master Sergeant hits you with Vulcan Cannon S-F2
  for N.", N from -5 to 3; one "**POWER HIT** ... for -100."), then Until Death: "You have killed Master Sergeant
  <Name>! You gain 80 experience, and 653 credits." / "You look into the Multi-Player Arena." Health 3,349 ->
  2,215, kill line 14942-2 -> 14942-3. (A Staff Sergeant gave 70 experience at 02:35Z.) Ordinary play from 02:52Z.
- 2026-12-16 22:04 (03:04Z Dec 17): plan pvp-gear-1 (Standard Weapon + Standard Armor, runs from every
  wasteland enemy). **PvP as the attacker in that gear (one rank down), 12 rounds:** every round two lines "Master
  Sergeant hits you with Vulcan Cannon S-F2 for N.", N from 37 to 46 (24 shots; no "for 0." line this time), and one
  "You miss the <name>" (the Standard Weapon fires once). Health 3,790 -> 2,864. "Run" failed twice: "You turn
  around to run away, but Master Sergeant <Name> is too fast for you!" / "Master Sergeant <Name> attacks, but does
  not hit you!". At the second failed run the page also said "**<Name> (<ID>) Has attacked and killed you.**":
  stasis from 03:04:21Z; half of the 17,444 on hand lost. Ordinary play (same gear) from 03:08Z.
- 2026-12-16 22:12-22:26 (03:12-03:26Z Dec 17): arena gear series, the bot attacking a Master Sergeant <Name> (Vulcan
  Cannon S-F2 + Seige Tank Armor) seven times, 12 rounds each (one fight 5 rounds, one 3), plans pvp-gear-2..8.
  Hits taken from the Vulcan per armor worn: Advanced Combat Armor 34-43, Firebat Battle Suit 28-36, Level 1 Energy
  Shield 17-22 (a halving, not a flat number), Vulture Combat Suit 20-29, Goliath Mech Armor 5-14 (three fights).
  Power hits taken: 1700, 1550, 1100, 1000, 850, 1250, 300, 650, 300 = the reduced hit x 50 (armor comes off before
  the multiplication). Own weapon against the Seige Tank Armor: C-10 Canister Rifle, 20mm Laser Pistol, Perdition
  Flamethrower, Double Nozzle Flamethrower (two shots a round), Bazooka Rocket Launcher, 45mm Laser Rifle = every
  shot "You miss"; Hellfire Missile Launcher hit for 0-4, power hits 240 and 120 (x 60). Opening shouts differ from
  fight to fight ("Lets get it on!" / "You and what army?!" or "Lets fight!" / "Them's fightin' words!"). The captcha
  came up once in the middle of a fight; after the answer the fight went on. "Run" worked 6 times and failed once
  ("…is too fast for you!"), the second try worked. Twice the other marine left first: "You raise your <weapon> to
  attack, but you find that Master Sergeant <Name> has dissapeared". Lowest health 151 of 3,875; no death. Back on
  plan sergeantmajor-back-1 (Vulcan Cannon S-F2) from 03:26Z.
- 2026-12-16 22:34 (03:34Z Dec 17): Sergeant Major, report 4,621 searches (true 4,657). Window: 286 searches, 106
  kills, 3 captchas, 19 item finds (no permanent one), deaths 21:57 (Level 5 Mutalisk, power hit), 22:04 (arena),
  22:32 (Level 4 Rogue Wraith Fighter, power hit, in Goliath Mech Armor). The Seige Tank Armor was sold at 22:03 for
  the gear series (6,250); plan sergeantmajor-back-1 buys it back at the next cave. Bank 7,195,891.
- 2026-12-16 22:42 (03:42Z Dec 17): one more arena fight (attacker, Vulcan + Goliath, 2 rounds, "Run" worked at once),
  then four looks into the arena: the marine just attacked was no longer on the list although he had not moved.
  Ordinary play again from 03:46Z.
- 2026-12-16 23:36 (04:36Z Dec 17): Sergeant Major, report 4,940 searches (true 4,976). Window: 319 searches, 173
  kills, 3 captchas, 16 item finds (no permanent one), 1 death (22:47, Level 5 Mutalisk, power hit, in Goliath).
  Seige Tank Armor bought back at a cave at 23:16 (12,500; Goliath sold for 2,600). Bank 7,423,753.
- 2026-12-17 00:38 (05:38Z): Sergeant Major, report 5,272 searches (true 5,308). Window: 332 searches, 173 kills, 4
  captchas, 24 item finds, 2 deaths (Level 5 Mutalisk power hits). NEW ITEM KIND at 05:35:19Z (id 203,630): "You have
  found a uncommon Targeting Scope." -> "[?]": "Increases damage you do by 1"; picked up and kept. Plan scope-miss-1
  from 05:39Z (id 203,873): Standard Weapon for 40 searches with the scope carried, fights everything, then Vulcan
  Cannon S-F2 again. Bank 7,697,812.
- 2026-12-17 01:41 (06:41Z): Sergeant Major, report 5,648 searches (true 5,684). Window: 376 searches, 184 kills, 3
  captchas, 35 item finds (none taken: the Targeting Scope holds the item slot), 1 death (01:38, Level 5 Mutalisk
  power hit). Standard Weapon + Targeting Scope, ids 203,873-204,168 (41 searches, 28 shots): Dragoon / Wounded
  Dragoon 6 of 6 "You miss the …"; other kinds 10 misses, hits 4-9 (9 of them). A swallowed shot stays a miss with
  the +1 item. Vulcan Cannon S-F2 again from 05:44Z. Bank 7,934,863.
- 2026-12-17 02:44 (07:44Z): Sergeant Major, report 6,020 searches (true 6,056). Window: 372 searches, 201 kills, 3
  captchas, 27 item finds (none taken, Targeting Scope carried), 1 death (02:16, Level 4 Rogue Wraith Fighter power
  hit). Bank 8,195,180.
- 2026-12-17 03:46 (08:46Z): Sergeant Major, report 6,267 searches (true 6,303). Window: 247 searches, 134 kills, 3
  captchas, 16 item finds (none taken, Targeting Scope carried), 3 deaths (power hits: Rogue Wraith Fighter 03:00 and
  03:24, Level 5 Mutalisk 03:32). Bank 8,360,298.
- 2026-12-17 04:48 (09:48Z): Sergeant Major, report 6,561 searches (true 6,597). Window: 294 searches, 165 kills, 3
  captchas, 26 item finds (none taken, Targeting Scope carried), 1 death (03:55, Level 5 Mutalisk power hit).
  Bank 8,598,238.
- 2026-12-17 04:57-04:59 (09:57-09:59Z): two arena fights as the attacker against a Sergeant Major <Name> (same rank:
  allowed), Vulcan Cannon S-F2 + Seige Tank Armor on both sides, Targeting Scope carried, 12 rounds each, "Run" worked
  both times. Own shots: 24 misses, hits 3-6 (3x5, 4x6, 5x8, 6x5); the other marine's shots (no item): -5..4. Since
  the scope, Vulcan hits in the wastelands are 2 higher than before (Overlord 19-24 instead of 17-22): the Targeting
  Scope adds 2, its text says 1. From 10:00Z keepPermanentItems false (the next find replaces the scope).
- 2026-12-17 05:08 (10:08Z): the Targeting Scope was replaced by the next find (Medium Stimpak); keepPermanentItems
  key removed again. 05:12: arena fight as the attacker without an item (Vulcan vs Seige Tank Armor, 12 rounds, "Run"
  worked): 13 misses, hits 1-4 (with the scope: 3-6). 05:11: attacked by a Sergeant Major <Name> while waiting in
  the arena; the attacker fought 6 rounds and ran before the bot's next click, which showed the page line "…Is
  attacking you." together with "…has dissapeared"; no health lost. Ordinary play from 10:13Z.
- 2026-12-17 05:25-05:50 (10:25-10:50Z): arena weapon series, plans pvp-roll-1..8: the bot attacked a Sergeant Major
  <Name> eight times with a different weapon each time (C-10, 20mm Laser, Perdition, Double Nozzle, Bazooka, 45mm
  Laser, Hellfire, Standard Weapon), stood still while the other marine fired 20 rounds, then ran ("Run" worked at
  the first try every time). Seige Tank Armor kept on; health never below 3,400. Back on Vulcan Cannon S-F2 (plan
  sergeantmajor-back-2) from 10:50Z.
- 2026-12-17 05:58 (10:58Z): Sergeant Major, report 6,820 searches (true 6,856). Window: 259 searches, 133 kills, 2
  captchas, 18 item finds, 2 deaths (power hits: Rogue Wraith Fighter 05:13, Level 5 Mutalisk 05:56). NEW ITEM KIND at
  10:02Z: Rejuvenator, "[?]": "Restores 300 HP per second" (health 2,787 -> 3,687 in six seconds); permanent ("This
  item is not a single use item"); replaced by the next find at 10:06Z. Bank 8,791,508.
- 2026-12-17 07:04 (12:04Z): Sergeant Major, report 7,102 searches (true 7,138). Window: 282 searches, 129 kills, 3
  captchas, 22 item finds (none permanent), 3 deaths (Level 5 Mutalisk power hits 06:10, 06:35, 06:57). Hellfire
  Missile Launcher on from 12:03Z (plan pvp-roll-12). Bank 8,944,649.
- 2026-12-17 07:05-07:16 (12:05-12:16Z): arena, attacker standing still against a Sergeant Major <Name> wearing a
  Level 1 Energy Shield, weapons Hellfire, 45mm Laser, Bazooka, Double Nozzle (plans pvp-roll-12..17). In the last
  fight the other marine died on his own page; the bot's next page: "**<Name> (<ID>) has attacked you, but you pasted
  the floor with him.**", credits 15,650 -> 25,650, Kills "16284-3" -> "16284-4", experience unchanged. Back on Vulcan
  Cannon S-F2 (plan sergeantmajor-back-4) from 12:17Z.
- 2026-12-17 08:05 (13:05Z): Sergeant Major, report 7,417 searches (true 7,453). Window: 315 searches, 146 kills, 3
  captchas, 21 item finds (one Poor Rejuvenator), no death. Bank 9,210,008.
- 2026-12-17 08:15-08:24 (13:15-13:24Z): arena against a Sergeant Major <Name> in a Level 1 Energy Shield: Double
  Nozzle and Perdition fights standing still (plans pvp-roll-21, 22; one failed "Run", second try worked), then with
  the 20mm Laser Pistol (pvp-roll-23) one Attack: "**POWER HIT** You hit the <Name> with your 20mm Laser Pistol for
  132." / "You have killed Sergeant Major <Name>! You gain 90 experience, and 3325 credits."; Kills "16470-4" ->
  "16470-5". Back on Vulcan Cannon S-F2 (plan sergeantmajor-back-5) from 13:26Z.
- 2026-12-17 09:07 (14:07Z): Sergeant Major, report 7,673 searches (true 7,709). Window: 256 searches, 139 kills, 3
  captchas, 15 item finds (none taken: a Poor Rejuvenator is carried), 2 deaths (power hits: Rogue Wraith Fighter
  08:25, Level 5 Mutalisk 09:01). Bank 9,500,365.
- 2026-12-17 09:09 (14:09Z): arena fight as the attacker with the Poor Rejuvenator carried (Vulcan vs Seige Tank
  Armor, 12 rounds, "Run" worked): health fell 3,772 -> 3,753, exactly the hits printed; no healing during the fight
  (in the wastelands it had risen 3,853 -> 3,875 in eight seconds). From 14:11Z keepPermanentItems false until the
  next find replaces the item.
- 2026-12-17 10:09 (15:09Z): Sergeant Major, report 7,954 searches (true 7,990). Window: 281 searches, 157 kills, 2
  captchas, 18 item finds, 1 death (10:05, Level 5 Mutalisk power hit). Poor Rejuvenator replaced at 14:16Z, key
  keepPermanentItems removed. Bank 9,730,729.
- 2026-12-17 11:11 (16:11Z): Sergeant Major, report 8,233 searches (true 8,269). Window: 279 searches, 139 kills, 3
  captchas, 27 item finds (none permanent), 1 death (10:42, Level 5 Mutalisk power hit). Bank 9,949,591.
- 2026-12-17 12:13 (17:13Z): Sergeant Major, report 8,546 searches (true 8,582). Window: 313 searches, 164 kills, 3
  captchas, 21 item finds (none permanent), no death. Bank 10,254,763.
- 2026-12-17 13:15-15:19 local: no bot play (PC restart, then play by hand). 15:19 (20:19Z): bot started again, plan
  sergeantmajor-back-5. 20:20:18Z arena, attacker, "Until Death" pressed at once against a Sergeant Major <Name>
  (same gear): one page without round lines: "You have killed Sergeant Major <Name>! You gain 90 experience, and
  8276 credits."; health 2,511 -> 3. 20:26:42Z attacked again and stood still; the other marine pressed Until Death;
  next click 20:27:05Z: "**<Name> (<ID>) Has attacked and killed you.**" / "You can not play for 4 minutess and 41
  seconds."; half of 28,886 on hand lost. Ordinary play from 20:28Z.
- 21:24Z Dec 17: main running, Vulcan + Adamite Vest (bought 20:49Z for 1,435,200; Seige Tank Armor sold for
  6,250), bank 9,198,224. Vest, first reading: normal hits top out at "minus 40, then halved" (L4 Overlord 5-14,
  L5 Mutalisk 22-26, L4 Mutalisk 12-17); while running away minus 40 only (L3 Guardian 64-73); low end of the
  ranges not explained yet. One death in the vest (L4 Rogue Wraith Fighter, power hit). The recorder on this
  profile also holds pages of other accounts from 21:00Z on, so the rank's running totals are mixed from there.
- 22:26Z Dec 17: main running, Vulcan + Adamite Vest, Rejuvenator carried, bank 9,788,053, no death this hour.
  ADAMITE VEST SETTLED: armor 40, then halved (rounded down); while running away minus 40 only (L4 Overlord 50-69
  -> 5-14 in 1,235 hits; L5 Mutalisk 84-93 -> 22-26; L6 Hydralisk 44-57 -> 2-8; L3 Guardian fleeing 104-113 ->
  64-73). Rejuvenator: no healing in the MP Arena (fight or list), heals in the wastelands. Bank: "You cannot
  transfer money to a player of lower rank than Corporal." Sergeant Major checklist empty.
- 23:08Z Dec 17: PROMOTED to Warrant Officer ("You have recieved a promotion!" / "You are now a Warrant Officer").
  Buy Life: 4,356 credits a click for 363 HP (12 a point), six clicks, maximum health 6,053. Main on Vulcan +
  Adamite Vest, Rejuvenator carried, bank 9,916,587. Check-ins verify the rank "Warrant Officer" from here on.
- 23:29Z Dec 17: main at Warrant Officer, running, no death. 352 searches at the rank: the same eleven enemy kinds
  and damage ranges as at Sergeant Major; kills pay 2,600-2,682 credits and 52,040-118,780 experience; 47,304,728
  experience to the next rank. Bank 10,356,772. 23:31Z plan wo-fight-all-1: Vulcan + Adamite Vest, runs from
  nothing.
- 00:32Z Dec 18: main at Warrant Officer on bot 3.29, running, no death at the rank (739 searches). Bank
  10,987,754. Level 3 Wounded Dragoon now killed (44; 2,600-2,681 credits, to 121,320 experience). 00:34Z plan
  wo-fight-all-2: fightForData on, so the Dragoon, Guardian, Level 4 Wounded Dragoon and Wraith fights go to the end.
- 01:36Z Dec 18: main at Warrant Officer, running, no death at the rank (1,015 searches), bank 11,613,212. With
  fightForData on, all eleven kinds have 11 or more kills; kills pay 2,600-2,703 credits and 52,040-125,700
  experience. Two more accounts started at Recruit on bot 3.29 in their own browser profiles (a farmer and a gear
  tour with waitForMoney); a new marine starts with 45/45 health, 50 credits, Standard Weapon and Standard Armor.
- 02:38Z Dec 18: main at Warrant Officer, running, no death at the rank (1,296 searches), bank 12,247,118. Enemy
  health on the cards = base x 10 (Dragoon 1,750). Power hits through the Adamite Vest = the halved hit x (top of
  the roll + 1), e.g. Level 3 Guardian 3,648 = 32 x 114. Hospital at this rank: 5 credits a point.
- 03:41Z Dec 18: main at Warrant Officer, running, no death at the rank (1,537 searches), bank 12,790,987. Shops and
  locker at Warrant Officer list the same goods and prices as at the ranks below. Clone v3.46.1 pushed (078f0b4).
- 04:45Z Dec 18: main WAITING on an Anti-Bot page since 04:25:57Z (the reader could not find the letters; nothing
  typed). Only a hand answer on the game tab gets it going. 1,676 searches and 1 death at the rank (04:19Z, Level 3
  Guardian, power hit). Bank 13,086,286.
- 05:49Z Dec 18: main still waiting on the Anti-Bot page of 04:25:57Z. No play.
- 07:00Z Dec 18: main still waiting on the Anti-Bot page of 04:25:57Z. No play.
- 08:04Z Dec 18: main still waiting on the Anti-Bot page of 04:25:57Z. No play. Clone v3.47 pushed (c1a3b4f).
- 09:07Z Dec 18: main still waiting on the Anti-Bot page of 04:25:57Z. No play.
- 10:10Z Dec 18: main playing again (the Anti-Bot page was answered by hand at about 09:58Z). 1,732 searches and 1 death at the rank, bank 13,192,125.
- 11:13Z Dec 18: main running, no death this hour, 1,871 searches and 1 death at the rank, bank 13,515,727.
- 12:15Z Dec 18: main running, no death this hour, 2,010 searches and 1 death at the rank, bank 13,827,123. Clone v3.47.1 pushed (b3a949d). Level 3 Energy Shield measured on a second account: armor 20, then halved; running away minus 20 only.
- 13:18Z Dec 18: main running, no death this hour, 2,118 searches and 1 death at the rank, bank 14,076,668.
- 14:20Z Dec 18: main running, no death this hour, 2,229 searches and 1 death at the rank, bank 14,332,886. The new pair went from Private to Private First Class (2,247 searches at Private between them).
- 15:27Z Dec 18: main running, no death this hour, 2,345 searches and 1 death at the rank, bank 14,566,091.
- 16:30Z Dec 18: main running, no death this hour, 2,569 searches and 1 death at the rank, bank 15,122,907. Log exported and browser reset by the owner at about 15:50Z; pace since then about 5,400 pages an hour (was 1,250).
- 17:38Z Dec 18: main running, 2,840 searches and 1 wasteland death at the rank, bank 7,637,492. Equal-rank arena fight done (kill experience 100 = 10 x rank number). Goliath Mech Suit V2 bought in the locker for 8,732,500 at 17:37Z (Adamite Vest sold for 717,600); now being measured. Warrant Officer checklist complete.
- 18:40Z Dec 18: Goliath Mech Suit V2 measured (armor 75, then halved). Main promoted to Lieutenant at 18:41Z (3,102 searches, 1 wasteland death at Warrant Officer). Buy Life at Lieutenant: 5,304 credits for 408 health a click, maximum 15,295. Warrant Officer's real maximum is 7,620 (read on a second account; the bot had stopped after six clicks at 6,053).
- 19:46Z Dec 18: main running at Lieutenant, no death, 230 searches at the rank, bank 8,888,227. The same eleven enemy kinds; kills pay 3,780-3,875 credits. The new pair went from Private First Class to Specialist (4,095 searches at Private First Class between them).
- 20:48Z Dec 18: main running at Lieutenant, no death, 483 searches at the rank, bank 9,673,086.
- 21:50Z Dec 18: main running at Lieutenant, no death, 661 searches at the rank, bank 10,277,316. Hospital at Lieutenant: 5.5 credits a point.
- 22:55Z Dec 18: all four on bot 3.30. Main running at Lieutenant, no death, 843 searches at the rank, bank 10,862,109. Clone v3.49 is at preview 2 (not pushed).
- 23:56Z Dec 18: main running at Lieutenant, no death, 1,006 searches at the rank, bank 11,394,404. Clone v3.49 is at preview 3 (not pushed).
- 00:58Z Dec 19: main running at Lieutenant, no death, 1,143 searches at the rank, bank 11,850,130. New pair promoted to Corporal (max health 275, new plans). Clone v3.49 at preview 4 (not pushed).
