# Second account: levelling, then money

The levelling bot (3.20, level mode) takes the second account from Corporal to Staff Sergeant by itself and then
farms money there. It runs in the second Chrome profile; the main account's bot is not touched.

## Once (two minutes, in the second profile's window)

1. Tampermonkey icon > **Dashboard**. Switch **off** the script "Terran Legacy Campaign (new account)".
2. Tampermonkey icon > **Create a new script**, delete what is there, paste the whole content of
   `Documents\Terran Legacy\bot\tampermonkey-loader-level.user.js`, and save (Ctrl+S).
3. Open the game and log in to the second account. Within a few seconds the badge in the corner shows the bot
   running. Nothing else to press. (If it ever shows it stopped, press **Auto**.)

Only one of the two scripts may be on in that profile. Never install this one in the main account's profile.

## What it does

1. **Health first.** Buys the 120 health the account never bought at Corporal (840 credits).
2. **Armor.** Stays at Corporal, with 12,500 on hand, until a cave turns up (about one search in a hundred), and
   buys the Seige Tank Armor there. It does not promote without it.
3. **Promotions.** With the armor on it promotes to Sergeant and, a minute later, to Staff Sergeant, buying all the
   health each time (1,920 and 4,320 credits). The account already has the experience for both.
4. **Money.** At Staff Sergeant it stops promoting for good and plays like the main account does: Vulcan Cannon and
   Seige Tank Armor, runs from the Level 3 Dragoon, heals at the hospital, banks everything above a small float.
   Once it knows an enemy kind from a few ordinary fights it settles those fights with one **Until Death** click,
   but only with health to spare (more than twice what that enemy's biggest hit every round would cost); otherwise
   it fights click by click and can still run.

It uses healing items it finds when it is hurt. It never presses [use] on a Lottery Ticket (on the main account the
[use] link died right after the first ticket), never drops an item, and keeps an item that has no [use] link.

## While it runs

- Leave that tab open; the window can be minimised; the PC must not go to sleep.
- Captchas are read by the bot. If it cannot read one twice in a row it beeps and waits for you to type it.
- Dying costs the credits on hand, never the bank. While it waits for the cave it has to carry the armor's price,
  so a death in that stretch costs about half of it; it then saves up again by itself.
- The rank to stop at is the setting `levelTarget` ("Staff Sergeant"). Do not raise it before the main account has
  measured the next rank.

## What has and has not been tested

The whole run (cave, armor, both promotions, then no further promotion and money going to the bank) passes on a
local imitation of the game that starts from this account's real state. Its first real run (3.17) obeyed a gear plan
the old campaign had left in the profile and sold the new armor again three times; 3.19 ignores such plans. If the badge shows "Stopped: ..." for more than a few minutes, tell Claude what it says.
