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

This project is AI-assisted. Claude (Anthropic's AI model) wrote most of the
code under the owner's direction: the recorder and autoplayer, the analyzer
and the clone's updates.

It is also automated. While the autoplayer plays the live game, Claude checks
the recorded data every 30 minutes, updates the clone when a measurement
changes, and commits the result here. Commits authored by "Claude" are made
that way, without a manual review of each one. See logs/checkins/ for what
each check-in found.

## What's here

- clone/   the playable clone (HTML and JavaScript, no dependencies). See clone/README.txt for the change history.
- bot/     the recorder and autoplayer userscript used to gather data, and a Tampermonkey loader for it
- tools/   the log analyzer (tl_analyze.py) and the check-in scripts
- logs/    summaries of each data-gathering session

## Play the clone

Download the repository and open `clone/index.html` in a browser.

## Status

Updated 2026-12-14. Clone version: 3.31.

| Rank | State of the measurements |
|---|---|
| Recruit | Measured twice: a first run in armor, and a second account that fought 706 searches with no armor and bare hands, which shows every damage roll in full. |
| Private | Measured twice in the same way (914 searches on the second account). |
| Private First Class | Measured in armor; the no-armor pass on the second account is in progress. |
| Specialist | Measured, in several armors. |
| Corporal | Measured: 2,669 searches, ten enemy kinds, every kind with kills, rewards and damage range. |
| Sergeant | Measured: 1,725 searches so far, eleven enemy kinds, every kind with kills, rewards and damage range. Last checks before the promotion. |
| Staff Sergeant and above | Not reached yet. The clone uses estimates there. |

Measured from live play and built into the clone:

- which enemies appear at each rank and how often, their HP, armor and shields, and the damage range of every
  enemy level met (the newest: Level 5 Hydralisk 38-51, Level 4 Mutalisk 65-74, Level 2 Guardian 66-75,
  Level 2 Rogue Wraith Fighter 48-67);
- experience and credits per kill for every enemy kind up to Sergeant;
- weapons up to the Vulcan Cannon and armor up to the Seige Tank Armor, including energy shields, weapons that are
  weak against ground or air targets, and power hits in both directions;
- hospital and Buy Life prices, maximum HP per rank up to Sergeant (515), experience needed per rank;
- what the Wastelands hand out besides fights (Visa and Amex cards, signs, the cave to the Forbidden Armor Locker)
  and how often;
- the base pages: the Dark Corner is a bounty service and opens at Sergeant, as does the MP Arena; the Barracks
  with its Flirt, News, Top Marines, Pager and Casino pages.

Gathered but not in the clone yet (next version): the second account's no-armor numbers for Recruit and Private
(the low ends that armor used to hide, such as Level 1 Hydralisk 1-14 and the Drone's 1-2 with a third of its
attacks missing), fist damage (0-3), what a new account starts with, and the rewards of the Level 2 Guardian.

Not seen in live play yet: carried items (none dropped in more than 6,000 searches from Recruit to Sergeant; players
report that they start at Staff Sergeant), the hidden weapon shop, betting in the Casino, sending pages, fights in
the MP Arena, and every rank above Sergeant.

Open questions: whether one Buy Life click really buys at most 80% of current HP (it fits all recorded purchases
but has been decisive only once), whether the Dark Corner's fee is a flat 5,000 or half the bounty, and how
often enemy power hits come.

This is a fan preservation project and is not affiliated with NetNexus or
Blizzard Entertainment.

## License

The MIT license in this repository covers the project's own code. The game's
images, text, names and the xenotron font belong to their respective owners
and are included only so the clone looks and reads like the original.
