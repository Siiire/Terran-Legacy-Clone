TERRAN LEGACY CLASSIC — 1:1 LOCAL SINGLE-PLAYER WEB CLONE (v3.49, ZERO NODE)
==========================================================================

HOW TO RUN
----------
Extract this ZIP and double-click `index.html` in any browser.
No Node, Python, or web server required!
Default account: User ID `marine` (blank password), or click "Create a new character".
Any v1 or v2 localStorage saves are migrated automatically.

WHAT'S NEW IN v3.49 (the original's look)
-----------------------------------------
No rule of the game changes in this version. It rebuilds the pages from the original's own HTML and pictures:
- The layout of the frameset: the menu on the left (245 wide, the original striped background), the game page beside
  it on the dark blue background, the bottom bar with the Text Sidebars box and the Forums / GameQuest / Log Out
  pictures. The browser tab reads "Terran Legacy".
- Menu buttons are the original pictures (224 x 28). With Text Sidebars ticked they become plain green links in
  boxes, and - as in the original - the change shows at the next page, not at the click.
- The message box is the original 400 x 150 picture with its text in the browser's serif face; the marine's card is
  the plain 260-wide table with the original health-bar picture. Shop, bank and hospital boxes are ordinary browser
  boxes and buttons.
- Login page as recorded: the welcome lines, the blue table with ID and password, the links, and the news post always
  shown (the "news" picture does nothing more than point at it).
- Questions and answers, Top Marines, the join page ("Join The Fight..") and the account page ("Account
  Administration", in its two steps: sign in, then the form) are pages of their own, not pop-ups. "Check ID" opens
  the original's small "ID Availability Checker" window.
- The browser's Back and Forward buttons work: they move between the views that were shown (never undoing an action).
- The original's e-mail links in the FAQ and on the join page (Tom Brown) are shown and switched off.
- Shop tables, the bank's form (Amount starts at 0) and the "Transfer fees" table use the original's own markup, so
  they size and wrap as the original does (the Flak Cannon's price takes two lines).
- The anti-bot picture is drawn pixel by pixel in the original's manner: the same 8 x 10 bitmap letters 18 pixels
  apart (all 26 are the shapes the project's bot learned on the live game; I and O are in use, as there), and eight or nine one-pixel rectangles in dull colours around one
  centre, the innermost running through the row of letters and keeping one pixel clear of them.
- A join form with a mistake is answered by the original's white page ("Please use the back button on your browser,
  and re-submit..."); Back returns to the form as it was filled in.
- Links that led out of the game lead somewhere again: "Contact the admin" writes to this project's keeper, "Visit
  the forums" and the Forums button open the project on GitHub, "Netnexus Home" opens netnexus.com, and the GameQuest
  button opens an archived copy of the GameQuest site (new tabs; they need the internet).
- Top Marines is the original's page, built from its recorded HTML: "Top 25 in something...", the four lists (Most
  Experienced, $ Richest $, Most Kills, Most MP Kills), "You are ranked N with X" over each for the marine who is
  logged in, and the "active since" line. Its link opens the "Top 25 Hall of Fame". Both list the marines saved in
  this browser.
- Enter in the bank's boxes deposits; Enter in the Dark Corner's boxes sets the bounty; Enter in the casino bets.
- "Players in Terran Legacy Classic" on the login page counts the marines that played in this browser in the last
  15 minutes (the original's own rule is not known).
- Reloading the page never logs out: the tab remembers who is playing (and, during an anti-bot check, its letters).
- The questions and answers, the join page and the account page have the original's repeating background, and the
  join and account pages their white text.
- Fixed from the second preview: Back and Forward cannot leave a fight, stasis, the item-find page, a hidden shop
  or the anti-bot check, and cannot lead back into a hidden shop; a password changed on the account page can be as
  long as the login box takes; the bank's recipient box takes IDs of any allowed length; "Check ID" no longer calls
  an ID available that the join form would refuse.
- Fixed from the first preview of this version: a wrong anti-bot answer keeps the same letters; a menu click while
  Top Marines or the forums note is open leaves that page; passwords are not case sensitive, as the join page says;
  the two Text Sidebars boxes follow each other; the item-find page's four links are text links in either mode.
- Anti-bot page as recorded: 8 letters in one row on a 200 x 50 picture whose rings and colours change with every
  drawing; small letters are accepted; a wrong answer shows the red line "The text you entered does not match that in
  the database!" and the same letters drawn anew.
- The "libera manifesto" badge sits beside the login, anti-bot and stasis pages, as in the original, and links to
  liberamanifesto.com.
- The armor shop's table says "Armor: 55" for the Adamite Vest, as the original's does. What the vest does is
  unchanged: 40 off a hit, then half of the rest, as measured.
- DIFFERENCES.md lists what was changed on purpose (the outside links, the join and account pages, Check ID).

WHAT'S NEW IN v3.48 (Warrant Officer's health limit corrected; Lieutenant's card; enemy lists generated from the logs)
---------------------------------------------------------------------------------------------------------------------
- CORRECTED: a Warrant Officer can buy life up to 7,620, not 6,053. The lower figure came from the bot that did the
  buying: it stopped after six clicks. Recorded on 2026-12-18: four more clicks of 363 and a last one of 115.
- Lieutenant as measured: 97,185,894 experience to the next rank; Buy Life at 13 a point in clicks of 408 ("You pay
  5304 credits."), up to 15,295. Its enemies and pay-outs are still estimates until the rank is played out.
- Goliath Mech Suit V2 (8,732,500 in the Forbidden Armor Locker) bought and measured: armor 75, then halved - what the
  clone already assumed from old forum posts. The card calls it "Goliath Mech Suit V2"; the locker's description table
  spells it "Suite". Level 3 Energy Shield measured too: armor 20, then halved.
- The enemy list of every rank from Recruit to Warrant Officer is now GENERATED from the observation table (about
  53,000 recorded fights) instead of typed in: how often each kind is met and the lowest and highest reward seen.
  No kind was missing or extra; about 80 reward ranges widened a little (largest: a Level 1 Overlord at Recruit paid
  32-156 experience, not a flat 90).
- Checked by replaying the logs against the clone's rules: enemy hits on the marine in all 363 combinations of
  enemy kind and armor, the marine's hits on enemies in all 281 combinations of weapon, damage item and enemy kind
  (212,626 hits). (CORRECTED in v3.49: this line first said 363 of 364 and blamed a power hit. The odd one was a hit
  taken while running away that the log reader had filed as a fighting hit; the reader is fixed, the clone was right.)
- Confirmed by hand on a new account: the MP Arena and the Dark Corner open at Corporal (already so in the clone).
- An equal-rank arena kill at Warrant Officer paid 100 experience: 10 x the rank number, as coded.

WHAT'S NEW IN v3.47.1 (two more bugs of the clone fixed)
--------------------------------------------------------
Both found by an outside code review, both the clone's own mistakes.
- A Rejuvenator or Poor Rejuvenator healed while you stood in the MP Arena. Recorded live, they do not heal there,
  neither in a fight nor while waiting in the list. They no longer do here, and nothing is made up on leaving.
- A negative amount at the casino ("-100") was taken as a positive stake. It now gets "Minimum bet: $100. No
  change accepted." The Dark Corner's price field had the same slip.

WHAT'S NEW IN v3.47 (Warrant Officer as measured; "Targeting Scope"; Recruit re-measured)
--------------------------------------------------------------------------------------
Warrant Officer, played on two accounts for about 4,400 searches:
- Maximum health 6,053, not the 7,620 of an old forum post: Buy Life is 12 credits a point in six clicks of 363
  ("You pay 4356 credits."). 47,304,728 experience to the next rank, as the forum said. The hospital charges 5 a
  point. These follow the rules that held at every rank below: Buy Life costs 3 + the rank number a point, a
  click buys (rank number + 2) x (rank number + 24) points from Sergeant on, the hospital half a credit a point
  per rank.
- Enemies: the same eleven kinds as at Sergeant Major, in other shares, with the same damage ranges. Their health
  is the base x 10 (Level 3 Dragoon 1,750). Kills pay 2,600-2,703 credits and 52,020-138,940 experience; each kind
  has its own measured range.
- Enemy power hits through a halving armor: the halved hit times the top of the enemy's roll plus one (a Level 3
  Guardian's 3,648 = 32 x 114 in the Adamite Vest). The clone already worked this way.
- Bob's Guns, the armor shop and the Forbidden Armor Locker sell the same goods at the same prices as below.
- Lottery Tickets at this rank: 12 prizes read, 303 to 871. Still never 1,000 or more.
Items:
- The scope is spelled "Targeting Scope" on the live card and in the find line. The clone had "Targetting Scope"
  from old forum copies.
Recruit, measured again with two fresh accounts (about 9,000 searches):
- A new marine has 45 health, 50 credits, a Standard Weapon and Standard Armor. Buy Life: "You pay 60 credits." for
  20 health. The hospital charges half a credit a point. All as the clone had them.
- Both shops sell their whole list to a Recruit, the Vulcan Cannon and the Goliath included, and caves with the
  Forbidden Armor Locker turn up at Recruit too (about one search in sixty). No item was found in 9,000 searches.

WHAT'S NEW IN v3.46.1 (two bugs of the clone fixed)
---------------------------------------------------
Both were found by an outside code review, both were the clone's own mistakes, not the game's.
- A bank transfer to yourself was lost if you logged out or reloaded the page before your next click: the notice
  lines were shown at the next login but the amount was never credited. It is credited now in every case.
- A regeneration item (Poor Rejuvenator, Rejuvenator) did not heal while you clicked faster than once a second,
  which is any fight: every click set its clock back. It has a clock of its own now and heals during fights, as
  recorded live.

WHAT'S NEW IN v3.46 (Sergeant Major closed: the Adamite Vest, three more items, the casino's real lines)
------------------------------------------------------------------------------------------------------
From this version on there is one release per finished rank. This one closes Sergeant Major: about 9,600 searches
on the main account, every shop item of the rank worn or fired, and a second account for fights between marines.
- Adamite Vest (1,435,200 credits, bought and worn live): armor 40, then the rest of the hit is halved, rounded
  down; a hit taken while running away only loses the 40. Measured over about 2,000 enemy attacks (Level 4 Overlord
  5-14, Level 5 Mutalisk 22-26, Level 6 Hydralisk 2-8). The clone had guessed armor 55 without a halving. The
  shop page does not mention the halving.
- Defence items (Small Shield Generator, Shield Generator): their number comes off last, after a power hit's
  multiplication, and not at all from a hit taken while running away. The clone took it off first, fleeing or not.
- Three more permanent items dropped at Sergeant Major and are handed out from that rank on, all rare finds:
  Shield Generator ("uncommon", lowers damage by 20), Targeting Scope ("uncommon") and Rejuvenator (announced as
  "rare", the first kind with that word; "Restores 300 HP per second").
- Targeting Scope: its text says "Increases damage you do by 1"; every shot was 2 higher. Copied as it is: the
  text says 1, the game adds 2.
- Damage items, now verified: a shot that armor swallowed stays a miss, and a power hit multiplies the damage with
  the bonus in it.
- The find line ("You have found a ...") is blue, as in the original's page. The item-find page's sidebar carries
  the original's small note "(Forgive the lack of graphics here. It was very late when I added this)".
- Casino (Barracks > Casino): the recorded lines replace the invented ones. Under 100: "Minimum bet: $100. No
  change accepted."; more than you carry: "Here's the deal Sparky, if ya bet more than ya got, you could lose a
  lot more than your money..."; results "Sorry, Sparky. You lose!", "Lucky shot Sparky. You get your money back"
  and "Someone's on fire tonight! Double your money!". INCOMPLETE: the shares (88.5% / 8.5% / 3.1%) are one
  sample of 130 bets, and a bigger win quoted in old forum posts was never seen and is left out. They are two
  numbers in data/config.js.
- Dark Corner: two more recorded answers, "You cannot put a price on your own head, sir!" and "I must insist on
  full payment up front! Return when you can afford... my services." (a price above the credits on hand).
- Bank: "You cannot transfer money to a player of lower rank than Corporal." has the rank in italics, as recorded.
- Recorded between two marines and kept for the day the clone has opponents (see DIFFERENCES.md, C2): armor comes
  off before a power hit's multiplication and a shield's halving after it; each side fights a copy of the other
  and loses health only by the hits its own page prints; the winner takes half of the loser's credits on hand and
  experience of 10 x the loser's rank number; "Until Death" against a marine is one page with the result only;
  regeneration items do not heal in the arena; bounties (half of the price is the fee, minimum price 10,000,
  several add up, paid silently to whoever wins); the pager and its message blocking.

WHAT'S NEW IN v3.45 (Sergeant Major closed; Assisted Aim; attacking yourself in the arena)
------------------------------------------------------------------------------------------
- DIFFERENCES.md, next to this file, lists every place where the clone knowingly departs from the live game
  (bugs of the original that are fixed, display slips left out, what cannot exist offline) and the quirks that are
  copied on purpose.
- Sergeant Major's enemy list is final: 1,959 fights in 2,302 searches. Every kind has kills and its own rewards
  now, the Level 3 Dragoon (16 kills, 39,510-103,662 experience) and the Level 3 Guardian (16 kills) included.
  Kills pay 2,100-2,194 credits. Bob's Guns and the armor shop sell the same goods at the same prices as at every
  rank below. The three Hydralisk kinds were measured through a second armor and hit as at Master Sergeant.
- Assisted Aim: found in live play at Sergeant Major, announced as "uncommon", a permanent item ("[?] [drop]").
  "Increases damage you do by 5" is exact: every shot was 5 higher with two different weapons. The 5 is added after
  a halving (a shielded Dragoon, or a ground enemy hit by the Hellfire), not before it as the clone had it. It is
  handed out from Sergeant Major on and is rare (1 of 158 finds there). The Small Shield Generator dropped there too.
- "Use Current Item" on the find page with a permanent item answers "This item is not a single use item" and
  changes nothing, as recorded with two items.
- Lottery Tickets at Sergeant Major paid 2 to 937 credits in 35 tickets. Still never 1,000 or more.
- MP Arena: "Wait for a challenge" answers "You are in the Multi-Player Arena, waiting for a challenge" and puts
  your own marine in the list, as recorded. Attacking yourself prints the recorded lines ("Attacking yourself is NOT
  an option!" / "This 'll keep you from hurting yourself." / "You can not play for 30 seconds.") and puts you in
  stasis; afterwards you stand in the hospital with nothing lost. One difference on purpose: in the original the 30
  seconds are not enforced (the stasis button frees you at once); here they are. See DIFFERENCES.md, A6.
- The News words a death as the live game does: "<name> has been killed by an Level 4 Overlord." Finding the cave
  adds "<name> has found the Forbidden Armor Locker."

WHAT'S NEW IN v3.44 (Sergeant Major as recorded)
------------------------------------------------
- Sergeant Major from the live promotion: maximum health 3,875 (the clone had 4,200), 13,576,270 experience to the
  next rank (the clone had 15,000,000), Buy Life at 11 credits a point in six clicks of 320.
- The Buy Life steps recorded so far (203, 240, 279, 320 a click from Sergeant to Sergeant Major) fit one rule,
  (rank number + 2) x (rank number + 24); the 320 was predicted with it before the promotion. The rule is noted in
  the code but not used: ranks above Sergeant Major, which have not been played yet, are unchanged until a
  promotion there confirms it.
- Counts brought up to the end of Master Sergeant: 173 item finds there (3 of them the two uncommon kinds, whose
  drop weights are a little lower now), 30 Lottery prizes from 26 to 986.
- Selling a weapon or an armor asks "Do you really want to sell that?" first, in a browser dialog, as the original
  does. Cancel keeps the item.
- Sergeant Major has a first measured enemy list (485 fights in 569 searches): the same eleven kinds as at Master
  Sergeant in other shares, with the same damage ranges and nine times the base health; kills pay 2,100-2,189
  credits and about 38,000-91,000 experience. Two rows are estimates so far: the Level 3 Dragoon (no kill recorded
  at this rank yet) and the Level 3 Guardian (one kill). The list will be redone when more play is recorded.

WHAT'S NEW IN v3.43 (Master Sergeant enemies as measured)
---------------------------------------------------------
- Master Sergeant now has its own enemy list, measured in 1,774 searches and 1,503 fights of live play: eleven
  kinds, each with the share it was met at and its own reward range (kills pay 1,200-1,303 credits and about
  19,200-51,000 experience). Before, this rank used the general formula.
- New enemy levels, each measured through two armors: Level 4 Overlord (rolls 50-69), Level 6 Hydralisk (44-57),
  Level 5 Mutalisk (84-93), Level 3 Guardian (104-113). The Level 3 Wounded Dragoon (82-101) is confirmed in 700
  hits. Enemy health at this rank is the species base x 8 (a Level 3 Dragoon has 1,400).
- Two permanent items were found at Master Sergeant and are handed out from that rank on, each announced as
  "uncommon": the Poor Rejuvenator and the Small Shield Generator ("Lowers damage done to you by 5", confirmed: every
  enemy hit came in 5 lower while it was carried). They are rare: 3 of 173 finds by the end of that rank. Below Master Sergeant only the
  four common items drop, as recorded (none of the two in about 340 finds at Staff Sergeant).
- Lottery Tickets at Master Sergeant paid 26 to 986 credits in 30 tickets, the same range as at Staff Sergeant.

WHAT'S NEW IN v3.42 (bank transfers, as recorded)
------------------------------------------------
- The bank's Transfer button works between the accounts saved in this browser. Enter the other account's User ID
  and an amount. All lines are the original's, recorded from live transfers:
  "You have transfered $20 dollars to Staff Sergeant <Name> (<id>)" / "There was a 15% transfer fee ($3 dollars)" /
  "You have 3075881 credits in the bank." The fee is charged on top of the amount and the money comes out of the
  bank. The receiver reads "$20 dollars were transfered to your account from ..." on their next page.
- The refusals are the original's too: zero ("You can't transfer zero dollars!"), under 10 ("You must transfer at
  least $10 credits."), a receiver below Corporal, an unknown User ID ("Error: That username is not in our
  database!"; a marine's name does not work, only the ID), and more than the bank can pay ("There is a $N credit
  fee associated with this transaction.").
- A transfer to your own User ID goes through and prints both lines. In the original the amount never arrives
  (recorded: amount and fee are both lost); that is treated as a bug and not copied: here you lose the fee only.
- Fractions are rounded to the nearest credit, as in the original. Its card briefly shows "Bank $2925137.5.00"
  after such a transfer; the clone leaves that slip out.
- Poor Rejuvenator: confirmed in live play (permanent item, 100 HP for each second between two pages).
- Dropping a permanent item (one without "[use]", such as the Poor Rejuvenator) asks "Do you really want to drop
  that?" first. This is the clone's own addition: in the original "[drop]" did nothing for it (recorded).

WHAT'S NEW IN v3.41 (Master Sergeant as recorded)
------------------------------------------------
- Master Sergeant: maximum health 1,955 (was 2,000), 2,654,450 experience to the next rank (was 4,500,000),
  Buy Life in clicks of 279 (279, 279, 279, then 123) at 10 credits a point. All from the live promotion.
- The line after a part purchase names what the next click buys ("You can still buy 279 more HP for more 2790
  credits" with 681 points missing); v3.40 already did this as a guess, now it is confirmed.

WHAT'S NEW IN v3.40 (Buy Life in steps, and a heal at full health)
-----------------------------------------------------------------
- Buy Life buys at most a fixed number of points per click at Sergeant (203, then the last 37) and at Staff
  Sergeant (240, then 240), as recorded on two accounts. Lower ranks still get everything in one click. After a
  part purchase the page says "You can still buy 37 more HP for more 296 credits".
- Without enough credits for the click nothing is bought and the page says "You don't have enough credits
  (2160).You can still buy 240 more HP for more 2160 credits" (recorded wording).
- A healing item used at full health is spent like any other use: same two lines, no health gained. The original
  does this (recorded with a Medium Stimpak at 995/995); the refusal line of v3.35 to v3.39 was a guess and is gone.

WHAT'S NEW IN v3.39 (Lottery Ticket and Stimpaks as recorded)
------------------------------------------------------------
- Using a Lottery Ticket prints the original's lines ("You use the Lottery Ticket..." / "You feel 425 credits
  richer!") and pays the prize into the bank, as the original does. Five prizes were recorded (42 to 995); the
  clone draws 1 to 999.
- Light and Medium Stimpak print "Yummmm! Much better!" after their use line, like the Turkey Dinner.

WHAT'S NEW IN v3.38 (small fixes from a review of v3.37)
-------------------------------------------------------
- Looking at an item with "[?]" now counts as a turn, like the other item clicks.
- The four item kinds are handed out in the proportions of 254 recorded finds (Medium Stimpak 73, Lottery Ticket
  62, Turkey Dinner w/ Potatoes 60, Light Stimpak 59) instead of the first 115.
- Two unused variables removed. The refusal of a healing item at full health is marked as a guess: that case has
  not been recorded yet.

WHAT'S NEW IN v3.37 (dropping an item, and "Use Current Item")
-------------------------------------------------------------
- "[drop]" prints no line of its own, as in the original: the page shows only "You are in the wastelands." and the
  card reads "No item". (Three drops recorded. The made-up line "You dropped your ..." is gone.)
- "Use Current Item" on the item-find page is now confirmed: it uses the item you carry, adds its lines to the same
  page and leaves "Pickup" on offer for the item you found.
- One bug of the original is left out on purpose: on the live game the card's "[use]" link can stop answering for
  good on an account (it did on the recording account after three uses). In the clone "[use]" always works.

WHAT'S NEW IN v3.36 (first item texts from live play)
----------------------------------------------------
- The card shows "[?] [use] [drop]" during a fight as well, as the original does (4,016 recorded fight pages).
  v3.35 hid "[use]" and "[drop]" in a fight; that was a misreading and is undone. What the two links do during a
  fight has not been recorded yet; here they work as they do outside one.
- "[?]" now answers in the original's words: "You examine your Turkey Dinner w/ Potatoes.. Immediately restores
  750 HP". The four kinds seen so far have their recorded text (Lottery Ticket: "Cash me in, you may win a
  prize!"; Light Stimpak 250 HP; Medium Stimpak 500 HP).
- Using a Turkey Dinner prints the recorded lines ("You use the Turkey Dinner w/ Potatoes..." / "Yummmm! Much
  better!") and heals 750, capped at maximum health. A Stimpak or a Lottery Ticket being used with a result has
  not been recorded yet.

WHAT'S NEW IN v3.35 (fixes from a review of v3.34)
-------------------------------------------------
- Item finds happen on 7.7% of searches at Staff Sergeant, not 9.5%. The recording's search counter did not count
  the item finds themselves, so the earlier rate was taken over too few searches (169 finds in 2,185 searches).
- (Undone in v3.36.) The card showed "[use]" and "[drop]" only outside a fight.
- Picking up, ignoring, using and dropping an item now count as turns like every other click.
- "Until Death" also hides dodge lines, not only hits and misses.
- A level of an enemy that was never met, lying between two measured levels, now gets a range in between instead of
  the next level's. Level 3 Rogue Wraith Fighter is set to 82-101 as an estimate: the Wounded Dragoon's Level 3,
  because the two kinds have identical ranges at Levels 1, 2 and 4.
- Removed the leftovers of the old 45-second item timer.

WHAT'S NEW IN v3.34 (Staff Sergeant: every enemy kind now has kills and rewards)
-------------------------------------------------
- The Staff Sergeant enemy list is rebuilt from 1,541 fights in 1,671 searches. The four kinds the recording used
  to run from now have real rewards:
    Level 3 Dragoon              9 kills in 23 fights, 14,602-41,062 experience, 901-966 credits (the best-paying
                                 kind; with 1,225 HP it takes two Vulcan power hits, and it hits for 49-68 through
                                 armor 45: two of the rank's three deaths by ordinary hits came from it)
    Level 2 Guardian             45 kills, 12,418-34,258 experience, 882-945 credits
    Level 4 Rogue Wraith Fighter 22 kills, 12,768-33,516 experience, 881-963 credits
    Level 4 Wounded Dragoon      20 kills, 12,838-31,304 experience, 883-971 credits
- The three new enemy levels' damage ranges rest on far more hits now (Level 3 Dragoon 222, Level 4 Wounded
  Dragoon 141, Level 4 Rogue Wraith Fighter 170) and did not move.
- Kills at Staff Sergeant pay 880-971 credits.

WHAT'S NEW IN v3.33 (Staff Sergeant reached: items drop; the second account's run is finished)
-------------------------------------------------
- Staff Sergeant is in the game with measured numbers (first 1,213 searches): maximum HP 995 (not 1,000),
  836,690 on the experience line, Buy Life 9 credits a point, hospital 3.5 a point, enemy HP seven times the base,
  kills pay 880-965 credits. Its enemy list has eleven kinds, three of them new:
    Level 3 Dragoon              rolls 94-113 (61 hits; a 7,410 power hit = 65 x 114), 1,225 HP
    Level 4 Wounded Dragoon      rolls 92-111 (55 hits; a 7,168 power hit = 64 x 112), 612 HP
    Level 4 Rogue Wraith Fighter rolls 92-111 (36 hits), 700 HP
- Carried items now drop, from Staff Sergeant on (see v3.35 for the corrected rate; none in
  more than 6,000 searches at the six ranks below). The find is its own page, worded as in the original:
  "You have found a common Lottery Ticket." / "Will you pickup the Lottery Ticket or ignore it? (You already have
  a Medium Stimpak. You can only carry one item.)" with the menu Pickup / Use Current Item / Wastelands / Base, and
  "You pickup the Lottery Ticket". Only the four items seen are handed out, in the measured proportions: Medium
  Stimpak 38, Lottery Ticket 29 (the old "Lottory" spelling was wrong), Light Stimpak 27, Turkey Dinner w/
  Potatoes 21. What an item does when used has not been recorded yet; the effects are still the forum's.
- The Dark Corner and the MP Arena open at Corporal, not Sergeant: a Specialist gets "There is nothing here..."
  and the guard's "I can't let you in unless you're a commander or better"; the same marine, promoted to Corporal
  a minute later, got into both.
- Buy Life buys the whole remaining amount in one click. The "at most 80% of your current HP" idea is gone: a
  Specialist with 61 HP bought all 60 points. Two recorded purchases bought less (203 of 240 at Sergeant, 240 of
  480 at Staff Sergeant) and nothing explains them yet.
- "Until Death" now shows only the outcome of the fight, as the original does, with no line per hit.
- Private First Class was replayed on the second account with no armor (1,012 searches). Confirmed: Pair of
  Broodlings Levels 2-4 (4-7, 8-11, 10-13), Level 1-3 Hydralisk, Level 1-2 Mutalisk, Level 2 Zergling, Level 1
  Overlord. Corrected: Level 1 Zealot 12-19 (was 11-19). The enemy list there now counts both accounts' fights.

WHAT'S NEW IN v3.32 (Sergeant complete; the low ranks measured again with no armor and bare hands)
-------------------------------------------------
- Sergeant is fully measured (2,267 searches, 2,122 fights, eleven enemy kinds):
    the three kinds the recording had always run from now have kills and rewards: Level 2 Guardian (14 kills,
      6,588-17,712 experience, 499-552 credits), Level 2 Dragoon (24 kills, 9,324-23,976 experience, the best-paying
      kind again) and Level 3 Wounded Dragoon (14 kills, credits up to 575);
    Level 5 Hydralisk 38-51 is confirmed: 43 hits through the Vulture suit, 18-31, never a miss (it had been an
      estimate from the 1-6 it lands through armor 45);
    Level 2 Guardian 66-75 is confirmed through three armors (21-30, 33-40, 46-55).
- A second account replayed Recruit (706 searches) and Private (914) with no armor, so every damage roll shows in
  full. Confirmed: Zergling Levels 1-3 (3-5, 7-9, 12-14), Level 2 Hydralisk 11-24, Level 2 Rogue Marine 7-16, Pair of
  Broodlings Levels 2-3, Level 1 Overlord 5-24. Corrected low ends that armor had hidden:
    Level 1 Hydralisk          1-14 (was 2-14)
    Level 1 Pair of Broodlings 1-4  (was 2-4)
    Level 1 Drone              rolls 0-2 (was 1-3): it hits for 1 or 2, and a third of its attacks miss even with no armor
    Level 1 Rogue Marine       rolls 0-9 (was 1-9): a few of its attacks miss with no armor
- Fists (no weapon) now roll 1-5 instead of the guessed 1-3: up to 3 against Zerglings, 4 against Drones, 2 against
  Hydralisks, with power hits of x5. A hit that armor swallows reads "You miss the <enemy>".
- The enemy lists for Recruit and Private now count both accounts' fights (about 1,040 and 1,670).
- The Dark Corner's fee is half of the bounty, not a flat 5,000: 10,000 placed a bounty of 5,000 and 15,000 one of
  7,500 ("After my fee (7500), a bounty of 7500 has been placed on <Name> (<NAME>)").
- No item has dropped anywhere from Recruit to Sergeant (more than 6,000 searches), so item drops in the clone below
  Staff Sergeant are an open point: they are left as they were until the next rank shows how they behave.

WHAT'S NEW IN v3.31 (Sergeant's enemies after 1,041 searches)
-------------------------------------------------
- Sergeant's enemy list now rests on 975 fights instead of 505. Still the same eleven kinds; no twelfth appeared in
  the second 500 searches. How often each is met: Level 3 Overlord 28%, Level 3 Mutalisk 11%, Level 5 Hydralisk 9%,
  Level 2 Wounded Dragoon 9%, Level 2 Dragoon 9%, Level 2 Guardian 6%, Level 2 Rogue Wraith Fighter 6%,
  Level 4 Hydralisk 6%, Level 3 Hydralisk 5%, Level 3 Wounded Dragoon 5%, Level 4 Mutalisk 5%.
- Damage ranges unchanged, with about twice the hits behind them: Level 4 Mutalisk 65-74 (233 hits), Level 2 Rogue
  Wraith Fighter 48-67 (324 hits), Level 5 Hydralisk tops out at 51 (41 hits of 1-6 through armor 45, 42 misses),
  Level 2 Guardian 66-75 (31 hits).
- Reward ranges widened slightly (experience up to 19,044 for a Level 2 Rogue Wraith Fighter).
- Still estimates: the rewards of a Level 2 Guardian (met 62 times, never killed: the bot ran) and the low end of the
  Level 5 Hydralisk's range.
- 28 deaths in 1,041 searches at Sergeant, every one a power hit; none from ordinary damage.

WHAT'S NEW IN v3.30 (Sergeant's enemies, first list)
-------------------------------------------------
- Sergeant now has its own enemy list (data/enemies.js, rankEnemyPools[5]) from the first 532 searches there:
  eleven kinds. Level 3 Overlords are the most common by far (153 of 505 fights), then Level 3 Mutalisks,
  Level 5 Hydralisks, Level 2 Dragoons, Level 2 Wounded Dragoons, Level 2 Guardians, Level 2 Rogue Wraith Fighters,
  Level 4 and 3 Hydralisks, Level 3 Wounded Dragoons and Level 4 Mutalisks. Before this the clone made Sergeant's
  enemies up from the generic table.
- Four enemy levels seen for the first time, all measured through the Seige Tank Armor (45):
    Level 5 Hydralisk  38-51 (it lands 1-6 and misses about half the time; the low end is an estimate).
                       The clone's guess had been 32-45, which would never have got through.
    Level 4 Mutalisk   65-74 (110 hits, 20-29)
    Level 2 Guardian   66-75 (22 hits, 21-30; no kill yet, so its rewards are estimates)
    Level 2 Rogue Wraith Fighter  48-67 (171 hits, 3-22)
  The levels already known from Corporal hit exactly as before (Level 3 Overlord 43-62, Level 3 Mutalisk 58-67,
  Level 2 Dragoon 56-75, Level 2 and 3 Wounded Dragoon 48-67 and 82-101).
- Kills at Sergeant pay 495-566 credits and about 6,000-20,000 experience (Level 2 Dragoons the most, as at Corporal).
- All 14 deaths at Sergeant so far were power hits. With 515 HP, one from a Level 3 Mutalisk (up to 22 x 68) or a
  Level 3 Overlord (up to 17 x 63) is more than the whole bar, whatever armor is worn.

WHAT'S NEW IN v3.29 (the Dark Corner and the MP Arena, seen for the first time)
-------------------------------------------------
- The Dark Corner is a bounty service, not a door to the Forbidden Armor Locker as the clone had assumed:
  "A shady looking gentleman walks up to you... Man: I specialize in having people.. removed. Would you be
  interested in... my services?", then "On whose head is this bounty?", "How much is this bounty worth?" and a
  "Mark!" button. The page is titled A DARK CORNER and its only menu button is Base.
- It opens at Sergeant (a Specialist gets "There is nothing here..."; Corporal was never tried). The locker is
  now reached only through the cave in the Wastelands.
- What "Mark!" answers, all seen live:
    price under 10,000: "Sir! My minimum.. price.. is 10,000 credits!"
    target of too low a rank: "Sir, I have not the stomach for that! Mark somebody more experienced!  is only a Specialist"
    a name that does not exist: the game frame turns into a bare page, "Error: That username is not in our database!",
      and the Base button stops working until you press the browser's Back
    accepted (10,000 on a real player): "Sir, I swear that <Name> will meet an untimely end!" and
      "After my fee (5000), a bounty of 5000 has been placed on <Name> (<NAME>)"
  The first two charge nothing. Offline there are no other players, so the clone answers the minimum-price line or
  the unknown-name error (in the message box; it does not break the page as the original does).
  The fee turned out to be half of the price (v3.32). Not known: what a bounty does afterwards.
- The MP Arena lets a Sergeant in ("You look into the Multi-Player Arena."), although the guard tells lower ranks
  "unless you're a commander or better". The clone had kept it shut until Commander. The page is titled
  MULTI-PLAYER ARENA: "Select a user to attack", a list reading "No one is here", and the buttons "Attack!" and
  "Wait for a challenge" (what they answer was not tried; offline the clone says no one is here).
- Rank names as the live Top Marines board writes them: "Deity" (the clone had "Diety") and
  "Supreme Cosmic Force" (the clone showed "SCF").
- Buy Life can stop short: at Sergeant one click bought 203 of the 240 points (with 5,000 credits on hand, so
  not for lack of money) and said "You can still buy 37 more HP for more 296 credits". 203 is 80% of the 254 HP
  the marine had, and the other five recorded purchases fit "at most 80% of your current HP per click" too, so
  the clone now does that. It is a hypothesis resting on one cut-short purchase.
- Sergeant max HP 515 confirmed: after buying the last 37 points, Buy Life answers "You pay 0 credits."

WHAT'S NEW IN v3.28 (first minutes at the sixth rank, Sergeant)
-------------------------------------------------
- Sergeant measured: max HP 515 (the clone had guessed 600), 234,339 experience to the next rank (guess was 350,000).
  Buy Life cost 8 credits a point and the hospital 3, as the formulas predicted. Kills pay a little over 500 credits.
- One Buy Life click bought 203 of the 240 points and the game then offered the other 37: why it stopped there is open.
- Sergeant enemies are still the old guesses; the measured list replaces them as it is recorded. First seen:
  Level 3 Mutalisk and Level 3 Overlord, hitting as they did at Corporal.

WHAT'S NEW IN v3.27 (Corporal wrap-up: 2,378 searches)
-------------------------------------------------
- Level 3 Wounded Dragoon rewards are measured now (6 kills): 3,840-9,540 experience, 342-409 credits.
  Level 2 Dragoon from 36 kills: 4,330-15,250 experience, 330-385 credits.
- Corporal enemy list re-weighted from 2,207 fights (was 1,455). Still the same 10 kinds.
- Hellfire Missile Launcher (46-60) fired at Corporal enemies: Mutalisk L3 39-53 (59 hits), Mutalisk L2 40-52,
  Guardian 35-49, Hydralisk L4 21-28, Hydralisk L3 22-27. All as the Specialist armor values predict (Mutalisk 7,
  Guardian 11, Hydralisk 3 then halved for a ground target), so an enemy's armor does not change with its level.
  Nothing in the clone had to change for this.
- Everything bought at Corporal cost what it did at lower ranks (Vulture 2,400, Goliath 5,200, Hellfire 5,999,
  Vulcan 9,000, Seige Tank Armor 12,500 in the cave), and sold back for half.

WHAT'S NEW IN v3.26 (Corporal damage measured with nothing hidden: 271 enemy hits taken in the Vulture suit)
-------------------------------------------------
- Level 4 Hydralisk does 28-41, not the guessed 32-45 (68 hits). That is 4 above Level 3 (24-37), a far smaller
  step than Level 2 to 3.
- Level 3 Overlord 43-62 confirmed at both ends (86 hits; before, the low end was inferred from misses).
- Level 3 Hydralisk does the same 24-37 at Corporal as at Specialist: an enemy's damage goes by its level, not by
  your rank (its health is what grows with rank).
- Level 3 Wounded Dragoon 82-101 and Level 2 Dragoon 56-75 seen through a second armor; both fit.
- Every Corporal enemy's damage range is now measured. Corporal enemy list re-weighted from 1,455 fights.
- Open question: none of those 271 hits was a power hit (about 5 expected at the 1.7% seen in armor 45 today).

WHAT'S NEW IN v3.25 (Corporal, first 1,211 searches)
-------------------------------------------------
- Level 2 Dragoon rewards from 17 kills: 6,240-15,250 experience and 330-385 credits.
- First Level 3 Wounded Dragoon kill: 7,950 experience and 409 credits, the highest pay seen at this rank
  (the other nine kinds stay within 330-387). One kill only, so its ranges are still marked as estimates.
- Corporal enemy list re-weighted from 1,117 fights (was 980). Level 2 Dragoon damage 56-75 now rests on 112 hits.

WHAT'S NEW IN v3.24 (Corporal, first 1,063 searches)
-------------------------------------------------
- Corporal enemy list re-weighted from 980 fights (was 556). Still the same 10 kinds after 1,000 searches,
  so the list is taken as complete.
- First Level 2 Dragoon kills (5): they pay 7,840-15,250 experience, about twice what the other nine pay,
  and the usual 330-382 credits. A Vulcan shot does 14-18 to one (armor 13, then halved by the shield).
- Level 2 Dragoon damage 56-75 now rests on 62 hits (no misses through armor 45), so it is no longer an estimate.
- Reward ranges widened slightly where new kills fell outside (lowest pay seen is 330 credits for most kinds).
- Still to measure: Level 3 Wounded Dragoon rewards (none killed), the low rolls of Overlord L3 and all of
  Hydralisk L4 (hidden by armor 45).

WHAT'S NEW IN v3.23 (Corporal, first 607 searches)
-------------------------------------------------
- Corporal enemy list re-weighted from 556 fights (was 278); still the same 10 kinds.
  Dragoon L2 is more common than the first sample showed (50 of 556).
- Reward ranges widened where new kills fell outside: Wounded Dragoon L2 3,300-10,830 exp and 331-376 credits,
  Mutalisk L2 3,380-10,150 exp and 332-364 credits.
- Wounded Dragoon L3 has now hit for 82-101 (7 hits), the full estimated range. Dragoon L2 56-75 in 23 hits.
  Both are still marked as estimates, and neither has been killed yet, so their rewards are guesses.
- Still hidden by armor 45: the low rolls of Overlord L3 (24 misses in 209 attacks) and all of Hydralisk L4.

WHAT'S NEW IN v3.22 (Corporal, first 306 searches)
-------------------------------------------------
- Real Corporal enemy list (10 kinds) with kill rewards (330-387 credits). HP is the species' base x 5:
  Wounded Dragoon L2 437, Hydralisk L4 125, Mutalisk L3 375, Overlord L3 250, Guardian 500, Dragoon L2 875,
  Hydralisk L3 125, Mutalisk L2 375, Wounded Dragoon L3 437, Rogue Wraith Fighter 500.
- Measured damage: Mutalisk L3 58-67, Wounded Dragoon L2 48-67, Overlord L3 up to 62 (low end about 43).
  Estimates (few hits, or hidden by armor 45): Dragoon L2 56-75, Wounded Dragoon L3 82-101, Hydralisk L4 32-45.

WHAT'S NEW IN v3.21 (first minutes at the fifth rank)
-------------------------------------------------
- The fifth rank is spelled "Corporal" on the live card (the clone had "Corpral"). Max HP 275 (was a guess of 320),
  99,036 experience to the next rank (was a guess of 95,000). Buy Life cost 7 credits a point and the hospital 2.5,
  as the formulas predicted.
- Corporal enemies are still the old guesses; the measured list replaces them as it is recorded. First sightings:
  Level 3 Hydralisk, and Level 3 Mutalisk hitting 14-22 through armor 45 (rolls 59-67).

WHAT'S NEW IN v3.20 (Specialist finished: 1,320 more searches, and about 670 enemy hits taken in Firebat armor)
-------------------------------------------------
- Every Specialist enemy's damage range is now measured with nothing hidden by armor:
  Rogue Wraith Fighter 20-39 (was 18-39), Wounded Dragoon 20-39 (was 21-39). The other seven were right:
  Mutalisk L1 17-26, Mutalisk L2 35-44, Overlord L2 22-41, Hydralisk L3 24-37, Zealot L2 26-33,
  Dragoon 25-44, Guardian 35-44.
- Armor measured directly with the Hellfire (no halving): Mutalisk 7, Overlord 6, Rogue Wraith Fighter 4,
  Guardian 11. All matched.
- An air weapon on a shielded ground enemy (two halvings): the "first halving rounds up" rule of v3.17 is
  now applied to Zealots only. Hellfire on Dragoons gave 8-11 in 34 hits and never 12, which fits plain
  rounding down.
- Open question, not changed here: enemy power hits ran at about 2.4% of hits that got through on this day
  (18 of 736), against 1.1% on earlier days. The clone keeps 0.9%.

WHAT'S NEW IN v3.19
-------------------------------------------------
- Guessed damage for unmeasured levels keeps the spread of the last measured level. Before, a Zealot's
  range narrowed by 1 per level and reached 131-131 at Level 9; it is now 128-135.

WHAT'S NEW IN v3.18 (second Gemini review; all of it is about ranks past Specialist, still unmeasured)
-------------------------------------------------
- Mutalisks no longer vanish at Corpral and Sergeant.
- A measured enemy at a level nobody has measured yet (Level 3 Overlord, Level 2 Guardian, ...)
  now continues its own measured pattern, so a higher level never hits weaker than a lower one
  and a Level 2 Guardian no longer jumps to 56-99.
- Removed two unreachable Specialist special cases from the enemy spawner.

WHAT'S NEW IN v3.17 (code review by Gemini, checked against the logs)
-------------------------------------------------
- Hellfire vs Zealots (two halvings at once): the first halving now rounds .5 up. In 151 recorded
  hits, 9 came up 7 times and 13 came up 14 times; flooring twice predicted the opposite.
- Psi Enhancers vs Energy Shields did about 1/8 damage (divided by 4, then by 2). Now 1/4 in total.
  Still a guess: no Psi Enhancer has been used on the live game.
- Past Specialist (guesses until those ranks are measured): Wraiths use the measured Rogue Wraith
  Fighter numbers, Guardians stay in the enemy list, and "Wounded Dragoon" is its own species at
  full health instead of a random wounded state on any enemy.
- Not changed: the stasis message's extra spaces. A browser collapses them on the live game too,
  so the clone already looks the same.

WHAT'S NEW IN v3.16 (first purchase in the Forbidden Armor Locker)
-------------------------------------------------
- Confirmed on the live game, no behaviour change needed: in the locker you can SELL the armor
  you wear (same 50% as the armor shop) and stay in the locker, then BUY. Seige Tank Armor costs
  12500 and is worn as "Seige Tank Armor". Messages are the armor shop's.
- With armor 45, no Specialist enemy got a hit through in 330 attacks.

WHAT'S NEW IN v3.15 (Specialist, Firebat test: 177 enemy hits with nothing hidden by armor)
-------------------------------------------------
- Level 3 Hydralisk hits 24-37 (was 25-37).
- Level 2 Zealot hits 26-33 (was a guess of 20-30).
- Wounded Dragoon hits 21-39 (was 22-39).
- Confirmed unchanged: Mutalisk L1 17-26, Overlord L2 22-41, Guardian 35-44, Mutalisk L2 35-44,
  Dragoon 25-44 and Rogue Wraith 18-39 (all Firebat hits fell inside these ranges).

WHAT'S NEW IN v3.14 (Specialist, from 814 fights)
-------------------------------------------------
- Real Specialist enemy list with kill rewards (140-174 credits each).
  New species (HP at Specialist, armor):
  - Dragoon (Ground, Antimatter Cannon, Shield Battery): 700 HP, armor 13,
    and its Shield Battery halves what gets through, like a shield.
    Hits 25-44 before your armor.
  - Wounded Dragoon: same gear, 350 HP, armor 11 + shield. Hits 22-39.
  - Guardian (Air, Bio Toxins, Carapace): 400 HP, armor about 11. Hits 35-44.
  - Rogue Wraith Fighter (Air, Ground Blast Laser, Cloaking): 400 HP,
    armor 4. Hits 18-39.
  - Level 2 Overlord hits 22-41. Low ends are estimates: armor 35 hid them.
- Buying a weapon while holding one: "You can't carry two weapons at once!"
- Stasis says "1 minute" (singular), "4 minutess" otherwise.

WHAT'S NEW IN v3.13 (Vulcan Cannon, C-10 and Standard Combat Rifle runs)
------------------------------------------------------------------------
- Vulcan Cannon S-F2 (2x): two shots a round, each 41-50, power x50,
  half damage against air after armor (VERIFIED, ~1,250 shots).
- Standard Combat Rifle: once bought it's called "Standard Weapon", like
  the one you start with, but it rolls about 4-10 instead of 1-10.
- C-10 Canister Rifle re-checked at Private First Class: 6-20, power x20.
- Depositing more than you carry: "You can't deposit more than you have!"

WHAT'S NEW IN v3.12 (Bazooka and Hellfire runs)
-----------------------------------------------
- Bazooka Rocket Launcher: rolls 1-45 (the shop's 0-45 fits too), power
  x45, full damage on ground and air (VERIFIED, ~1,200 shots).
- Hellfire Missile Launcher: rolls 46-60, not 45-65; power x60 (VERIFIED,
  ~860 shots). Against ground enemies: armor first, then half - the same
  rule as ground weapons against air.
- Search finds re-measured over 4,003 searches: VISA 3.1%, sign 1.6%,
  cave 1.4%, American Express 1.3%.

WHAT'S NEW IN v3.11 (flamethrower runs)
---------------------------------------
- Ground-only weapons against air enemies: the armor is subtracted first,
  then the rest is halved (was: halved first). VERIFIED with both
  flamethrowers on Overlords and Mutalisks.
- Perdition Flame-thrower: rolls 16-35, power x35. Once bought it's called
  "Perdition Flamethrower".
- Double Perdition (2x): the game hands you a "Double Nozzle Flamethrower"
  that fires twice a round, each shot rolling 11-40 (the shop says 15-35),
  power x40, checked separately for each shot. If the first shot kills,
  the second isn't fired.
- A power hit multiplies by the weapon's highest real roll.
- Selling with no weapon: "You have nothing to sell."

WHAT'S NEW IN v3.10 (Wastelands finds, from all 16 logs)
--------------------------------------------------------
- Search finds now happen as often as in the game (2,895 searches): VISA
  2.8%, "Stop Reading" sign 1.5%, cave to the Forbidden Armor Locker 1.35%,
  American Express 1.2%. The rest are fights.
- Item finds are off: they never happened up to Private First Class.
  Set searchItemFindChance in data/config.js to turn them back on.
- New rare line (0.21% of fight rounds): "You have successfully dodged a
  blow that could have done N damage!" It changes nothing.

WHAT'S NEW IN v3.9 (45mm Laser Rifle + Goliath Mech-Armor run)
---------------------------------------------------------------
- 45mm Laser Rifle rolls 36-45, not 41-45: the "listed minimum + 1" rule
  only holds for some weapons. Its power hits are x45 (VERIFIED, 1,044 hits).
- Goliath Mech-Armor: armor 35, shown as "Goliath Mech Armor" once worn.
- Level 3 Hydralisk rolls 25-37 (it never got through armor 35 for 3).
- Kill rewards for Zealots, Mutalisks, Level 3 Hydralisks and Overlords at
  Private First Class; enemy list re-weighted from 911 fights.

WHAT'S NEW IN v3.8
------------------
- Private First Class enemy list re-weighted from 520 fights, with kill
  rewards for Level 1 Hydralisks and Level 3 Broodlings.
- Level 1 Mutalisk hits up to 26 (a Firebat run showed 26 before armor).

WHAT'S NEW IN v3.7 (Private First Class, from a 120-fight run)
---------------------------------------------------------------
- Private First Class: HP cap 95, Buy Life 5 credits/HP, next promotion at
  7,008 exp (all VERIFIED). Hospital 1.5 credits/HP, Tolorophine-A2.
- Real enemy list for Private First Class, with kill rewards (76-95 credits,
  ~500-1,400 exp). New species:
  - Mutalisk (Air, Glave Wurm, Carapace): 75 HP per rank step, armor 7.
    Level 1 hits 17-25, Level 2 hits 35-44 before your armor (estimates).
  - Zealot (Ground, Psionic Blades, Shield): 30 HP per rank step. Its Shield
    works like your Energy Shield: armor 8, then half of what's left, so a
    Laser Pistol only does 5-7. Level 1 hits 11-19.
  - Level 3 Hydralisk hits 25-38 (estimate), Level 4 Pair of Broodlings 10-13.
- Enemy power hits are about 0.9% of the hits that get through your armor
  (21 of 2,251), up from 0.4%.
- VISA cards pay 30-100 credits x (rank index + 1): 30-100 at Recruit,
  60-200 at Private, 90-300 at Private First Class (68 finds).
- Private's enemy list re-weighted from 821 fights.

WHAT'S NEW IN v3.6 (armor runs: Firebat Battle Suit and Level 1 Energy Shield)
-------------------------------------------------------------------------------
- Energy Shields: the armor is subtracted first, then the rest is halved,
  rounded down (VERIFIED on 238 hits, e.g. Level 2 Zergling 7-9 -> 1, 1, 2).
  The halving only works in a fight round: a hit you take while trying to
  run away only loses the flat 5.
- Firebat Battle Suit: plain armor 12, no other effect (VERIFIED, 458 hits).
- Enemy power hits multiply the damage that got through your armor by the
  top of the enemy's range (its highest roll + 1): x25 for a Level 1
  Overlord or Level 2 Hydralisk, x10 for a Level 2 Zergling. Fits all 10
  seen (was a flat x10, which fit only 5).
- Armor sells for half, like weapons (Firebat 800 -> 400). v3.5 wrongly
  refunded full price.
- Standard Combat Armor is listed at $15 but costs 30 and sells for 15, as
  in the game. Buying it says "...your new Standard Armor."
- Level 1 Overlord rolls 5-24 and Level 1 Pair of Broodlings 2-4.

WHAT'S NEW IN v3.5
------------------
- Stasis clicks now follow the full recorded pattern: 3 x "You are dead right
  now.", the seven lines, then 5 x "dead" + the seven lines, over and over.
  No time limit between clicks; a new death starts the count again.

WHAT'S NEW IN v3.4 (review fixes, checked against the live logs)
-----------------------------------------------------------------
- Stasis clicks: "You are dead right now." for clicks 1-3, then the seven
  lines on clicks 4-10 (was off by one). What click 11+ does was never
  recorded, so the last line still repeats (GUESS).
- Stasis times use the original's exact spacing ("  5 minutess .",
  "  4 minutess and  9 seconds", "   10 seconds").
- No weapon is called "Fist" (VERIFIED); it rolls 1-3 (damage not measured).
- VIP custom armor raised to 210, above the new best non-VIP armor (200),
  as the FAQ describes. Exact value unknown.
- Ranks without measured enemy lists (Private First Class and up) still pick
  from the old estimated table, but every species we have measured now uses its
  verified HP rule (base x rank + 1, which also matches the 200-HP Level 2
  Overlord seen at Specialist), real armor, weapon names and level damage.

WHAT'S NEW IN v3.3 (combat rebuilt on the real rules)
------------------------------------------------------
From ~2,000 recorded attacks with three weapons and two armors:
- No more hit chance. Every attack rolls damage, the target's armor is
  subtracted, and 0 or less shows as a miss ("You miss the ...",
  "The ... misses you!").
- Weapons roll from one above the shop's listed minimum up to the maximum
  (C-10 "5-20" rolls 6-20; 20mm Laser Pistol "17-22" rolls 18-22).
- Power hits (~7% of your hits) multiply the damage that got through armor by
  the weapon's top damage (x10, x20, x22...). Enemy power hits are rare (x10).
- Enemies have armor (Drone 1, Zergling 2, Broodlings 2, Hydralisk 3,
  Rogue Marine 4, Overlord 6) and roll damage by their level.
- Enemy HP = species base x (rank + 1): everything has double HP at Private.
- Real Recruit and Private enemy lists, rewards and how often each appears
  (data/enemies.js). Private: HP cap 75, promotion at 1,670 exp.
- Starting gear: Standard Weapon rolls 1-10, Standard Armor is armor 3
  (the shop's Standard Combat Armor shows as "Standard Armor" when worn).
- Shops: real messages ("You pay N credits." / "You smile maniacally as you
  pick up your new ..." / "You feel much larger in your new ..."), "You can't
  wear two types of armor at once!", armor sells back at full price, weapons
  at half. "No Armor" when nothing is worn.
- Escape chance 74%.
- Message box now works like the original: it keeps the last 3 lines from
  before, adds every new line from your action, and shows at most 7. (v3.2's
  "last 5 lines" hid the killing blow when the promotion NEWS was showing.)

WHAT'S NEW IN v3.2 (from live game logs, Dec 2026)
---------------------------------------------------
Everything below was checked against recordings of the real game.
Settings marked MEASURED in data/config.js come from small samples and
will be refined as more logs come in.

- Combat: you and enemies can now miss ("You miss the ...", "The ... misses you!").
  Hit chances are measured; each Recruit enemy has its own accuracy (Drones never hit).
- Running: real failed-escape text ("You turn around to run away, but the ... is
  too fast for you!"), and "attacks, but does not hit you!" when it misses. Escape ~55%.
- The message box shows only the last 5 lines, like the original.
- Real message colours taken from the original HTML.
- Promotion NEWS line after each kill once you have enough experience.
- New marines: 50 credits, 45 HP, "Standard Weapon" and "Standard Armor".
  Recruit: max HP 65 (Buy Life), promotion at 750 exp.
- Recruit enemies are now the real ones (data/enemies.js, rankEnemyPools):
  Zergling L1-3, Drone, Pair of Broodlings L1-2, Hydralisk, Rogue Marine,
  with measured HP, damage, accuracy, experience and credits.
- Hospital price scales with rank (0.5 credits/HP at Recruit, 2 at Specialist;
  rounded down, minimum 1). Drug name is Tolorophine-A<rank>.
- Buy Life: 3 credits/HP at Recruit (6 at Specialist), raises max HP only (no heal),
  "You pay N credits." / "You pay 0 credits." when already at the cap.
- Wastelands SEARCH finds: American Express card and "Stop Reading" sign (jokes),
  and a cave that leads into the Forbidden Armor Locker at any rank.
- Forbidden Armor Locker: real prices, order, descriptions and price formatting;
  "Goliath Mech Suite V2" spelling; added Portable Particle Disruptor and
  Atomic Refraction Engine; page title "ARMOR SHOP".

Older saves keep their old starting gear; create a new marine to get the real start.

WHAT'S NEW IN v3
----------------
- Original Artwork Bundled (`images/`): Includes all 8 original .gif assets
  (logo.gif, base.gif, wastelands.gif, hospital.gif, weapons.gif, armory.gif,
  bank.gif, barracks.gif). Other locations intentionally display no artwork.
- Original Xenotron Font Bundled (`fonts/xenotron.ttf`): Loaded via @font-face
  for sidebar buttons, NEWS pill, and Text Sidebars mode.
- Complete Erica Flirt Matrix (10/10 Outcomes + 5/5 Lockouts):
  Independent RNG rolls, exact success & rejection text, tiered lockouts
  (5m smile, 30m wink, 80m cheek/lips, 6h proposal), -2 HP lips slap, -6 HP
  groin kick, and one-time Contraband Weapons access on proposal success.
- Bob's Contraband Weapons (All 20 Weapons):
  Added Planet Cracker, Ionic Cascade Emitter (2x), Medusa Launcher (2x), and
  Genesis Device; flagged Ionic Blaster as VIP; moved yellow (VIP) tag into
  the navy card header; removed helper note line and permanent Contraband link.
- Wastelands SEARCH Item Finds:
  Moved item discovery from post-combat drops into Wastelands SEARCH alongside
  monster encounters and VISA card finds.
- Official Verbatim FAQ + VIP Features:
  Replaced Q&A modal with Tom's verbatim FAQ; added VIP name formatting parser
  ([C=color], [F=font], [B], [E]) with live preview; added VIP Custom Weapon
  and Custom Armor fields in "Change your info" and "Marine / Save / VIP".
