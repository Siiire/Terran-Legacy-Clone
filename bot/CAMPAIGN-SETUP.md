# New-account campaign: setup

The campaign bot (3.14) takes a brand-new account from Recruit to Corporal by itself and records every page.
It runs in a second Chrome profile, so the main account's bot is not touched.

## Once

1. In Chrome, click your profile picture (top right) > **Add** > continue without an account. A new window opens:
   that is the second profile. Do everything below in that window.
2. Install **Tampermonkey** from the Chrome Web Store.
3. Open `chrome://extensions`, switch on **Developer mode** (top right), then Tampermonkey > **Details** > switch on
   **Allow access to file URLs** (and **Allow user scripts**, if that switch is shown).
   Each Chrome profile has its own Tampermonkey with its own switches. If the bot's panel does not appear on the game
   page, open the browser console there: the line "couldn't load @require from URL 'file:///...': Access to this or all
   local files is forbidden!" means **Allow access to file URLs** is off in that profile.
4. Tampermonkey icon > **Create a new script**, delete what is there, paste the whole content of
   `Documents\Terran Legacy\bot\tampermonkey-loader-campaign.user.js`, and save (Ctrl+S).
5. Open the game and **create the new account**. From this point every page is recorded, the signup pages included.
6. Log in. Within a few seconds the badge in the corner reads "campaign: Recruit, tour ..." and the bot is playing.
   You can let Chrome save the password for this account; the bot never touches the login page.

## While it runs

- Leave that tab open. The window can be behind other windows or minimised; the PC must not go to sleep.
- Captchas are read by the bot. If it cannot read one twice in a row it beeps and waits for you to type it.
- To pause, press **Auto** on the badge. Press it again to go on. After a browser restart, log in and it carries on
  where it was.
- At each promotion the bot saves that rank's pages as a file in your Downloads folder
  (`terran-legacy-campaign-<rank>-<date>.jsonl`). Chrome may ask once whether this site may download several files:
  allow it.
- Do not log in to the main account in this profile. The bot would notice and stop, but there is no reason to.

## What it does at each rank

Expect the whole run to take roughly 10 to 15 hours of play (about 2,800 searches, plus stasis after deaths).

1. Opens every base page once and looks: A Dark Corner, MP Arena, Barracks (Flirt, News, Top Marines, Pager, Casino),
   Training, both shops, Bank, Hospital. It only follows menu links there and never presses a button inside a page.
2. Saves up a little with its gear on, then sells its armor and fights with none until every enemy kind has landed
   30 hits (with no armor every roll shows in full).
3. Sells its weapon too and fights bare-handed, still with no armor, until 40 of its own fist hits are recorded
   (it gives up after 80 searches or 4 deaths, or when money runs low).
4. Buys the best weapon and armor it can pay for and fights on, for kills and rewards, up to the rank's search count
   (Recruit 700, Private 900, Private First Class 1,000).
5. Promotes itself. Where it can it goes in hurt, so that one Buy Life click cannot buy everything, and clicks again
   while the game says "You can still buy N more HP".

It also buys the HP each rank sells (a new Recruit starts 20 short of the cap), and it never spends its last heal
money on gear. If it runs low while fighting with no armor it goes back to ordinary play until it has saved up again.

Specialist is only passed through (tour, then promotion: that rank is already measured). At Corporal it does the tour
and stops for good; the badge then reads "campaign finished".

## What has and has not been tested

The whole run (Recruit to Corporal, every phase above) passes on a local imitation of the game. It has not run
against the real game at Recruit yet: the first pages after signup, the starting gear and the low-rank prices are
only known from older logs. If the bot meets something it has no rule for it goes back to base, presses the
browser's Back on a dead page, or stops and tries again five minutes later. If the badge shows "Stopped: ..." for
longer than that, tell Claude what it says.

## When it is finished

Tampermonkey icon > **Export log**, and move that file (and the per-rank files from Downloads) into
`Documents\Terran Legacy\logs\`. Then tell Claude.
