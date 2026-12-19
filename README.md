# Terran Legacy Classic: preservation clone

**This is a preservation project.** Its purpose is to keep a faithful record
of how Terran Legacy Classic plays, so that the game can still be studied and
played if the original ever goes offline.

Terran Legacy Classic is a browser RPG by NetNexus, set in the StarCraft
universe and online since about 1998. It is still running and still has a
small community, but it gets little upkeep: the last game update announced
on its forum dates from 2020.

The result is a local, single-player clone that runs by opening index.html,
with no server needed. It is a record of the original, not a replacement for
it.

The clone is not a guess at how the game works. A browser userscript records
every page of the live game while it is played, and an analyzer turns those
logs into measured rules: damage ranges, armor and shields, power hits, enemy
lists and rewards per rank, shop prices, find rates and messages. Each clone
version is checked against the latest data.

## Built with AI, updated automatically

This project is AI-assisted. Claude wrote most of the
code: the recorder and autoplayer, the analyzer and the clone's updates.

It is also automated. While the autoplayer plays the live game, Claude checks
the recorded data every 30 minutes, updates the clone when a measurement
changes, and commits the result here. Commits authored by "Claude" are made
that way, without a manual review of each one. See logs/checkins/ for a
recap of the recorded play with each clone update.

## What's here

- clone/   the playable clone (HTML and JavaScript, no dependencies). See clone/README.txt for the change history.
- bot/     the recorder and autoplayer userscript used to gather data, and a Tampermonkey loader for it
- tools/   the log analyzer (tl_analyze.py), the check-in scripts, and tools/obs: the observation table built from the logs, the generator for the clone's enemy lists and the replay tests
- logs/    summaries of each data-gathering session

## Play the clone

Download the repository and open `clone/index.html` in a browser.

## Status

Updated 2026-12-18. Clone version: 3.49 (the original's look: frame layout, button pictures, pages, anti-bot picture, Top Marines; no rule of the game changed). One release per finished rank, plus corrections like this one when a published number proves wrong.

Where the clone knowingly departs from the live game (bugs of the original that are fixed, what cannot exist
offline) is listed in [DIFFERENCES.md](DIFFERENCES.md).

| Rank | State of the measurements |
|---|---|
| Recruit | Measured twice: a first run in armor, and a second account that fought 706 searches with no armor and bare hands, which shows every damage roll in full. |
| Private | Measured twice in the same way (914 searches on the second account). |
| Private First Class | Measured twice in the same way (1,012 searches on the second account). |
| Specialist | Measured, in several armors. |
| Corporal | Measured: 2,669 searches, ten enemy kinds, every kind with kills, rewards and damage range. |
| Sergeant | Measured: 2,350 searches, eleven enemy kinds, every kind with kills, rewards and damage range. |
| Staff Sergeant | Measured: about 2,200 searches, eleven enemy kinds (three new: Level 3 Dragoon, Level 4 Wounded Dragoon, Level 4 Rogue Wraith Fighter), every kind with kills, rewards and damage range. Maximum HP 995, Buy Life 9 credits a point, hospital 3.5 a point, enemy HP seven times the base, 880-971 credits a kill. Last checks before the promotion. |
| Master Sergeant | Measured: 2,236 searches in all (the enemy list was built from the first 1,503 fights), eleven enemy kinds (four new levels: Level 4 Overlord, Level 6 Hydralisk, Level 5 Mutalisk, Level 3 Guardian), every kind with kills, rewards and damage range, the weaker kinds checked in a second armor. Maximum HP 1,955, Buy Life 10 credits a point in clicks of 279, hospital 4 a point, enemy HP eight times the base, 1,200-1,303 credits a kill, 2,654,450 experience to the next rank. Two "uncommon" permanent items first dropped here. Bob's Guns checked (same ten weapons and prices). Closed at 2,236 searches. |
| Sergeant Major | Measured: 2,338 searches, 1,959 fights, 15 deaths (all power hits). Maximum HP 3,875, Buy Life 11 credits a point in six clicks of 320, hospital 4.5 a point, 13,576,270 experience to the next rank, enemy HP nine times the base. Eleven enemy kinds, the same as at Master Sergeant and in the same damage ranges (checked through two armors); every kind has kills and its own rewards; kills pay 2,100-2,194 credits. Bob's Guns and the armor shop unchanged. 158 item finds, 35 Lottery prizes (2 to 937). New item: Assisted Aim. |
| Warrant Officer | Measured on two accounts: about 6,100 fights, the same eleven enemy kinds as Sergeant Major with ten times their base health. Maximum HP 7,620, Buy Life 12 credits a point in clicks of 363, hospital 5 a point, 47,304,728 experience to the next rank. Kills pay 2,600 to 2,703 credits. |
| Lieutenant | Reached 2026-12-18. Card numbers measured (97,185,894 experience to the next rank; maximum HP 15,295, Buy Life 13 credits a point in clicks of 408). Enemies and pay-outs are still estimates. |
| Commander and above | Not reached yet. The clone uses estimates there. |

Measured from live play and built into the clone:

- which enemies appear at each rank and how often, their HP, armor and shields, and the damage range of every
  enemy level met (the newest, from Master Sergeant: Level 4 Overlord 50-69, Level 6 Hydralisk 44-57, Level 5
  Mutalisk 84-93, Level 3 Guardian 104-113);
- experience and credits per kill for every enemy kind up to Warrant Officer, including the ones the recording used to run from;
- weapons up to the Vulcan Cannon and armor up to the Goliath Mech Suit V2 (also the Adamite Vest and the Level 1 and Level 3 Energy Shields), including energy shields, weapons that are
  weak against ground or air targets, and power hits in both directions;
- hospital and Buy Life prices, maximum HP per rank up to Lieutenant (15,295), experience needed per rank;
- what the Wastelands hand out besides fights (Visa and Amex cards, signs, the cave to the Forbidden Armor Locker)
  and how often;
- the base pages: the Dark Corner is a bounty service and opens at Corporal, as does the MP Arena; the Barracks
  with its Flirt, News, Top Marines, Pager and Casino pages.

New in version 3.49: the look of the original. The clone's pages are rebuilt from the original's own HTML and
pictures: the frame layout with the menu on the left, the picture buttons, the message box, the login, join and
account pages, the questions and answers, Top Marines and the Hall of Fame, and the anti-bot picture, drawn pixel by
pixel with the 26 letter shapes the bot learned on the live game. The browser's Back button works, a reload does not
log out, and the links that led out of the game lead somewhere again. No rule of the game changed. What was changed
on purpose is listed in DIFFERENCES.md.

New in version 3.48: a correction and a new way of building the data. A Warrant Officer can buy life up to 7,620
(the old forum post was right): the 6,053 of version 3.47 came from the bot, which stopped buying after six clicks.
Lieutenant's card is measured (97,185,894 experience to the next rank; Buy Life in clicks of 408 at 13 credits a
point, up to 15,295); its enemies are still estimates. The Goliath Mech Suit V2 was bought and measured: armor 75,
then halved. The enemy list of every rank from Recruit to Warrant Officer is now generated from an observation
table built from all recorded logs (about 53,000 fights), and the clone's damage rules are checked by replaying those
logs against them: see `tools/obs/` (the table, the generator, the replay tests and their reports).

New in version 3.47: Warrant Officer as measured on two accounts. Maximum health is 6,053, not the 7,620 of an old
forum post (Buy Life: six clicks of 363 at 12 credits a point). The same eleven enemies as at Sergeant Major, with
ten times their base health; kills pay 2,600 to 2,703 credits. The scope is spelled "Targeting Scope", as on the live
card. Recruit was measured again with two fresh accounts: a new marine starts with 45 health and 50 credits, both
shops sell their whole list to a Recruit, and caves turn up there too. (3.46.1 fixed two bugs of the clone itself: a
transfer to yourself lost on reload, and regeneration items that did not heal during fast clicking.)

New in version 3.46: Sergeant Major is finished (about 9,600 searches). The Adamite Vest was bought and measured:
armor 40, then the rest of a hit is halved; running away, only the 40 comes off. Defence items come off after a power
hit's multiplication and not at all while running away. Three more permanent items dropped and are handed out from
Sergeant Major on: Shield Generator, Targeting Scope (its text says 1, it adds 2) and Rejuvenator (announced as
"rare"). The casino prints the recorded lines; its odds rest on 130 bets and are marked incomplete. The Dark Corner
has two more recorded answers, the find line is blue, and the find page carries the original's sidebar note.
Fights between two marines, bounties and the pager were recorded with a second account; they are written down in
the clone's README and DIFFERENCES.md and not built, because the clone has no other players.

New in version 3.45: Sergeant Major is closed, with a final enemy list (the Level 3 Dragoon and Level 3 Guardian
have real rewards now). The Assisted Aim was found in live play: a permanent item that adds exactly 5 to every shot,
after any halving. "Use Current Item" with a permanent item answers "This item is not a single use item". In the MP
Arena, "Wait for a challenge" and attacking yourself work as recorded, except that the 30 seconds of stasis are
enforced here (in the original the stasis button frees you at once). The News words a death as the live game does.
DIFFERENCES.md is new.

New in version 3.44: Sergeant Major as recorded at the live promotion: maximum HP 3,875, 13,576,270 experience to
the next rank, Buy Life at 11 credits a point in six clicks of 320. Selling a weapon or an armor asks "Do you really
want to sell that?" first, as the original does. Item and Lottery Ticket counts brought up to the end of Master
Sergeant.

New in version 3.43: Master Sergeant has its own measured enemy list (eleven kinds with the share each was met at,
its health, its damage range and its own reward range) in place of the general formula; four new enemy levels; and
the two permanent items found at that rank, the Poor Rejuvenator and the Small Shield Generator, are handed out from
Master Sergeant on as rare "uncommon" finds (the Small Shield Generator's 5 points off every enemy hit is confirmed).

New in version 3.42: the bank's Transfer button works between the accounts saved in the browser, with the original's
lines recorded from live transfers: the 15% fee charged on top of the amount, the minimum of 10 credits, the
refusals (zero, a receiver below Corporal, an unknown User ID, more than the bank can pay) and the line the receiver
reads on their next page. The Poor Rejuvenator (a permanent item, 100 HP a second) is confirmed in live play. A permanent item can be
dropped after a confirmation; that is the clone's own addition (in the original its [drop] link did nothing).

New in version 3.41: Master Sergeant as recorded at the live promotion: maximum HP 1,955 (the clone had 2,000),
2,654,450 experience to the next rank, Buy Life in clicks of 279.

New in version 3.40: Buy Life comes in steps at the higher ranks, as recorded on two accounts (Sergeant 203 points,
then the last 37; Staff Sergeant 240, then 240), with the original's lines for a part purchase and for too little
money. A healing item used at full health is spent without effect, as in the original (the clone used to refuse it).

New in version 3.39: the Lottery Ticket and the Stimpaks as recorded. A ticket prints "You use the Lottery
Ticket..." / "You feel 425 credits richer!" and pays its prize into the bank (five prizes recorded, 42 to 995);
a Light Stimpak heals exactly 250.

New in version 3.38, after a review of 3.37: looking at an item counts as a turn, and the four item kinds are
handed out in the proportions of 254 recorded finds.

New in version 3.37: dropping an item prints no line of its own, as in the original (the page shows only "You
are in the wastelands." and the card reads "No item"), and "Use Current Item" on the item-find page is confirmed:
it uses the item you carry and leaves the found one on offer.

One bug of the original is left out on purpose: on the live game the [use] link on the character card can stop
answering for good on an account (it did on the recording account after three uses). In the clone [use] always
works.

New in version 3.36: the first item texts from live play. Looking at an item answers in the original's words
("You examine your Turkey Dinner w/ Potatoes.. Immediately restores 750 HP"), a Turkey Dinner heals 750 up to the
maximum with its recorded lines, and the card shows [?] [use] [drop] during a fight as the original does
(version 3.35 hid two of them; that was a misreading of the recordings).

New in version 3.35, after a review of 3.34: the item-find rate corrected to 7.7% of searches (the recording had
not counted item finds as searches) and an in-between estimate for enemy levels that were never met.

New in version 3.34: the Staff Sergeant enemy list rebuilt from 1,541 fights, with kills and rewards for the
four kinds the recording used to run from (the Level 3 Dragoon pays best and is the most dangerous).

New in version 3.33: Staff Sergeant with its measured numbers and enemy list; carried items, which drop from
Staff Sergeant on; the Dark Corner and MP Arena opening at Corporal (a second account showed both closed at
Specialist and open one promotion later); "Until Death" showing only the outcome of a fight; and the second
account's no-armor pass through Private First Class, which confirmed the ranges there and corrected one
(Level 1 Zealot 12-19).

Carried items start to drop at Staff Sergeant, about one search in thirteen (none dropped in more than 6,000
searches from Recruit to Sergeant). Seen so far: Medium Stimpak, Light Stimpak, Lottery Ticket and Turkey Dinner w/
Potatoes; a marine carries one at a time. The clone hands out these four in the measured proportions. The Stimpaks and
the Turkey Dinner heal 250, 500 and 750; a Lottery Ticket pays a prize into the bank. From Master Sergeant on, about
one find in sixty is a permanent item instead: a Poor Rejuvenator (100 HP for each second between two pages) or a
Small Shield Generator (5 off every enemy hit); from Sergeant Major on also an Assisted Aim (5 on every shot of
yours), a Targeting Scope (2 on every shot), a Shield Generator (20 off every enemy hit) and a Rejuvenator (300 HP
a second). A permanent item has no [use] link and is replaced by the next pickup.

Recorded in live play but not built, because the clone has no other players: fights between marines in the MP
Arena, bounties being placed and claimed, the pager and its message blocking. Not seen in live play yet: the hidden
weapon shop, a casino win bigger than double, and every rank above Sergeant Major.

Open questions: whether the Buy Life step sizes keep following the rule that fits the four recorded ones (203 a click
at Sergeant, 240 at Staff Sergeant, 279 at Master Sergeant, 320 at Sergeant Major: (rank number + 2) x (rank number + 24);
everything in one click below Sergeant), the range of the Lottery Ticket's prize (144
recorded at three ranks, never 1,000 or more), the casino's odds, why the card's [use] link stopped answering on the recording account after three uses while
"Use Current Item" on the find page still works, what [use] and [drop] do during a fight, and how often enemy power hits come. Settled by a second test: the Dark Corner keeps half of the bounty as its fee.

This is a fan preservation project and is not affiliated with NetNexus or
Blizzard Entertainment.

[![libera manifesto](clone/images/libera-manifesto.svg)](https://liberamanifesto.com)

The original shows this badge beside its login page; the project follows the [Libera Manifesto](https://liberamanifesto.com).

## License

The MIT license in this repository covers the project's own code. The game's
images, text, names and the xenotron font belong to their respective owners
and are included only so the clone looks and reads like the original.
