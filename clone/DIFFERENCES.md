# Differences from the live game

The clone copies Terran Legacy Classic as it was recorded in live play, down to its spelling. This file lists
every place where the clone knowingly does something else, and why. It is updated with every clone version.

Last updated for clone v3.49 (2026-12-18).

Three kinds of entry:

- **A. Bugs of the original that are fixed.** The rule of this project: a bug of the live game is written down,
  not copied, unless it is asked for.
- **B. Display slips that are left out.**
- **C. Things that cannot exist offline**, and the few extras the clone adds because it runs in one browser.

Two lists at the end are not differences: quirks that look like mistakes but are copied on purpose (D), and what
is still a guess (E).

"Recorded" means the behaviour of the live game was captured in the play logs. "Forum" means it comes from the
old forum or the FAQ only and was not seen in play.

## A. Bugs of the original that are fixed

### A1. The card's "[use]" link always works
- **Live game:** on an account, the "[use]" link on the status card can stop answering for good. On the recording
  account it did after three uses; every later click only reloaded the page. "Use Current Item" on the item-find
  page kept working. Recorded.
- **Clone:** "[use]" always uses the item.
- **Since:** the clone never had the bug; stated from v3.37.

### A2. A permanent item can be dropped
- **Live game:** "[drop]" does nothing for a permanent item (one whose card has no "[use]"). Six clicks on a Poor
  Rejuvenator left it on the card. The only way to lose it is to pick up another item. Recorded.
- **Clone:** "[drop]" drops it, after asking "Do you really want to drop that?". The question is the clone's own.
- **Since:** v3.42.

### A3. A bank transfer to yourself does not lose the amount
- **Live game:** a transfer to your own User ID prints the sender lines and, on the next page, the "transfered to
  your account" line, but the amount never arrives: amount and fee are both gone. Recorded (20 sent, 23 lost).
- **Clone:** the amount arrives with that line; you lose the fee only.
- **Since:** v3.42.

### A4. An unknown name does not break the page
- **Live game:** a bounty on a name that does not exist, or a bank transfer to an unknown User ID, replaces the
  game frame with a bare page ("Error: That username is not in our database!" and a time stamp). Recorded in
  both places. In the Dark Corner the menu was dead after that and only the browser's Back button helped.
- **Clone:** the same error line is printed in the message box and the page stays usable.
- **Since:** v3.29 (Dark Corner), v3.42 (bank).

### A5. Promotion past the highest rank
- **Live game:** promoting beyond the last rank is said to overflow into negative numbers. Forum only; not seen
  in play.
- **Clone:** the last rank is the end: the Training Center says so and nothing changes.
- **Since:** the first v3 builds.

### A6. The 30 seconds for attacking yourself are real
- **Live game:** after "Wait for a challenge" your own marine is in the arena's list. Attacking it prints
  "Attacking yourself is NOT an option!", "This 'll keep you from hurting yourself." and "You can not play for 30
  seconds.", and shows the stasis page. The 30 seconds are not enforced: "Am I out of stasis yet?" seven seconds
  later led straight to the hospital, with health and credits untouched. Recorded.
- **Clone:** the same lines and a stasis that lasts the 30 seconds; then the hospital, with nothing lost. A click
  on the button before the time is up shows the time left (what the original would print there was never seen,
  because its button frees you at once).
- **Since:** v3.45.

### A7. The bounty News line without its template words
- **Live game:** when a bounty is claimed the News reads "ENEMY LOSER <Rank> <Name> has claimed the bounties on
  <Name> worth 15000 credits!" (kill by the attacker) or "USERHASH LOSER <Rank> <Name> has claimed ..." (kill by
  the defender). The capital words are placeholders the original never filled in. Recorded.
- **Clone:** nobody can claim a bounty offline (C2). The line is recorded here so that it is printed without those
  words on the day it exists: "<Rank> <Name> has claimed the bounties on <Name> worth N credits!".
- **Since:** noted with v3.46.

### A8. "Check ID" tells the truth
- **Live game:** the "ID Availability Checker" window says "is available" for every ID, also for one that is
  taken; the join then fails on the error page ("Your ID is already in use. Please choose another.").
- **Clone:** the same window says "is not available" for an ID that is taken or that the join form would refuse.
  That wording is the clone's.
- **Since:** v3.49.

## B. Display slips that are left out

### B1. The bank figure with two decimal points
- **Live game:** after a transfer whose fee has a fraction, the card shows the bank as "$2925137.5.00" for one
  page; the next page shows the rounded figure. Recorded on two accounts.
- **Clone:** the card always shows the rounded figure.
- **Since:** v3.42.

### B2. One mistake, two complaints on the join page
- **Live game:** a password equal to the ID is answered with two lines for the one mistake: "Your password cannot
  be the same as your username" and "Username and password cannot be the same".
- **Clone:** the same rule, said once, with the first line.
- **Since:** v3.49.

## C. Offline: what cannot exist without the server, and the clone's own extras

### C1. Accounts are local
- **Live game:** accounts live on the server; you log in with a User ID and a password.
- **Clone:** accounts are saved in this browser only. A default account `marine` (no password) exists. A password
  here keeps nobody out who can open the browser's storage.

### C2. There are no other players
- **Live game:** the login page shows "Players in Terran Legacy Classic: N", a figure that moved between 1 and 12
  while about 140 marines were active: players seen lately, by a rule the page does not show.
  **Clone:** the marines that played in this browser in the last 15 minutes.
- **Live game:** other marines appear in Top Marines, the News, the Pager, the MP Arena and as bounty or transfer
  targets.
- **Clone:**
  - Top Marines is a hall of fame of the accounts in this browser.
  - The News shows this browser's own events.
  - The Pager answers "Pager is offline in single-player mode."
  - The MP Arena lets you in and shows the recorded page. "Wait for a challenge" works as recorded and lists
    your own marine, but nobody else ever comes: "Attack!" on anything but yourself answers "No one is here.
    (Single-player offline mode)".
  - In the Dark Corner every name but your own is unknown, so "Mark!" can only answer with the recorded refusals
    (your own head, the minimum price, not enough credits on hand) or the unknown-name error. No bounty can be
    placed. How bounties work between marines is recorded (half of the price is the fee; they add up; they are
    paid silently to the winner of the fight, attacker or defender) and waits for opponents.
  - Fights between marines are recorded in detail (see README, v3.46) and are not built: the clone has nobody to
    fight.
  - Bank transfers work between the accounts saved in this browser, with the recorded lines and fee.

### C3. The anti-bot check is drawn by the clone
- **Live game:** an image with 8 characters, at login and about every 800 turns. Small letters are accepted. A wrong
  answer shows the same characters again, drawn differently, under a red line.
- **Clone:** the same rule and the same page, with an image the clone draws itself. It can be switched off in
  `data/config.js`.

### C4. VIP is a switch
- **Live game:** VIP was a paid status of the site (FAQ: "for a small monthly fee").
- **Clone:** VIP can be turned on per marine (a box on the join page and on the account page) or for everyone in
  `data/config.js`. The custom weapon and armor values follow the FAQ's description; the exact figures are unknown.

### C5. Links that led outside the game
- **Live game:** "Contact the admin" is an e-mail link to the author. **Clone:** an e-mail link to the keeper of
  this project.
- **Live game:** "Visit the forums" and the Forums button opened the forums, a separate part of the site.
  **Clone:** both open this project's page on GitHub, in a new tab.
- **Live game:** "Netnexus Home" led to the site's front page. **Clone:** the same link, in a new tab.
- **Live game:** the GameQuest button was a vote link to another site, which is gone. **Clone:** the button opens
  a copy of that site kept by the Internet Archive (2004), in a new tab.
- **Live game:** the address in the questions and answers and "Tom Brown" on the join page are e-mail links to
  the author. **Clone:** they are shown as links and do nothing: a copy should not send mail to its author.
- **Live game:** the "libera manifesto" badge beside the login, anti-bot and stasis pages linked to a page that no
  longer exists. **Clone:** the badge links to the manifesto's present home, liberamanifesto.com.

### C6. The clone's own panel
- **Clone only:** "Marine / Save / VIP", a small link under the bottom buttons (reset a marine, export and import a
  save as JSON), and every number of the game can be edited in the files under `data/`.

### C7. One page instead of a frameset
- **Live game:** a frameset (menu, game page, bottom bar), with the questions and answers, the join page and the
  account page as pages of their own.
- **Clone:** one page laid out the same way, with the original backgrounds, button pictures and message box. Those
  pages open in place of the game page and a "TL Home" link leads back. The browser's Back and Forward buttons
  move between the views that were shown; they bring back a view, never an action (no fight, purchase or turn is
  undone). They do nothing in a fight, in stasis, in a hidden shop and on the item-find and anti-bot pages, and
  they never lead back into a hidden shop. Reloading the page does not log out: the tab remembers who is playing
  and, during an anti-bot check, its letters. A click in the menu
  while Top Marines is open leaves that page; in the original the menu does nothing until you go back. Top
  Marines and the Hall of Fame list the marines saved in this browser (active: played in the last 90 days;
  Hall of Fame: everybody); "Richest" counts credits and bank together (assumed), and every "MP Kills" figure is 0
  because this copy has no arena opponents. Neither page has a link back, as in the original: the browser's Back
  button or a click in the menu leaves it. Eight of the scene pictures were saved (logo,
  base, wastelands, hospital, Bob's Guns, armor shop, bank, barracks); other places show none.

### C8. The join page and the account page
- **Live game:** joining asked for a name and an e-mail address; the account page first asked for the username and
  password, then showed the real name and e-mail address as well.
- **Clone:** the join page shows the same boxes and keeps only the character name, the ID and the password. The
  account page has the same two steps and boxes; real name, e-mail address and the Netnexus boxes are shown and
  not kept, and a "VIP" tick box (marked as this copy's own) stands in for attaching a paying Netnexus user.
  The lines for a wrong password and for two new passwords that differ are guesses. A join form with a mistake
  gets the original's white error page; the original also refuses an e-mail address without an "@", which this
  copy does not ask for.

## D. Not differences: quirks copied on purpose

These look like mistakes. They are the live game's, recorded, and kept:

- Spelling: "5 minutess", "ressurect", "Seige Tank Armor", "transfered", "You have recieved a promotion!",
  "You have found a uncommon ...".
- Selling a weapon or an armor asks "Do you really want to sell that?" in a browser dialog.
- Standard Combat Armor is listed at $15, costs 30 and sells for 15.
- A healing item used at full health is spent and heals nothing.
- A Lottery Ticket's prize goes to the bank, not to the credits on hand.
- "[drop]" prints no line of its own.
- The extra spaces in the stasis time ("for   5 minutess .").
- The stasis button leads to the hospital page (its form is a hospital request). Clicking it early does not add
  time.
- The guard at the MP Arena speaks of "a commander or better" but lets a Corporal in. The FAQ says the same and
  is just as outdated.
- The Targeting Scope's text says "Increases damage you do by 1"; it adds 2.
- The Adamite Vest halves what gets through its armor, and its shop line does not say so.
- "You have found a rare Rejuvenator." next to "a uncommon ..." for the other permanent kinds.
- The casino's "No change accepted." is only talk: any amount from 100 up is taken.
- The lines for clicking again and again while in stasis.

## E. Not differences: what is still a guess

Numbers and texts that have not been recorded yet are estimates, not decisions. They are marked GUESS or ESTIMATE
in the code and named in `README.txt` under the version that introduced them (for example ranks above the highest
one played, or items that have not been found in play). They are replaced as play confirms them.

The casino is the one place marked INCOMPLETE rather than guessed: its lines are recorded, its odds rest on 130
bets, and a bigger win known only from old forum posts is left out until it is seen.
