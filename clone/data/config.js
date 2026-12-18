// Terran Legacy Classic — Core Game Configuration (v3)
// Edit any value here to tune mechanics or toggle options. No build step required.
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.config = {
  // Authentic timers (in seconds)
  stasisSeconds: 300,               // VERIFIED 1:1 — 5 minutes ("5 minutess")
  stasisRapidWindowSeconds: 15,     // Rapid-fire click window for stasis easter-egg sequence

  // Anti-Bot ("Bot-Killer") CAPTCHA settings (VERIFIED 1:1 — login & every ~800 turns)
  captchaEnabled: true,
  captchaOnLogin: true,
  captchaLength: 8,
  captchaTurnMin: 780,
  captchaTurnMax: 820,

  // Economy & Combat constants
  sellRatio: 0.5,                   // VERIFIED: weapons sell for half (Laser Pistol 275, C-10 60, Standard Weapon 50)
  armorSellRatio: 0.5,              // VERIFIED: armor sells for half too (Firebat 800 -> 400, Standard 30 -> 15)
  deathCreditLossRatio: 0.5,        // VERIFIED 1:1 — $574.00 -> $287.00 on revive
  // Hospital price per HP = hospitalCostPerHpPerRank x (rank index + 1), rounded down, minimum 1 credit.
  // VERIFIED at Recruit (0.5/HP: 36 HP = 18 cr, 10 HP = 5, 5 HP = 2, 1 HP = 1) and Specialist (2/HP).
  hospitalCostPerHpPerRank: 0.5,
  // Buy Life price per HP = buyLifeCostBase + rank index.
  // VERIFIED at Recruit (20 HP = 60 cr, 3/HP) and Specialist (6/HP). Straight line through two points: check at other ranks.
  buyLifeCostBase: 3,

  // Message box (VERIFIED): keeps the last 3 lines from before + all new lines, then the last 7
  messageBoxKeepOld: 3,
  messageBoxMax: 7,

  // VIP default setting (can also be toggled per Marine in "Change your info" or "Marine / Save / VIP")
  vipEnabled: false,

  // VIP Custom Weapon & Custom Armor stats (per official FAQ: slightly better than top non-VIP gear)
  // Fully editable here.
  vipCustomWeapon: {
    minDmg: 1050,
    maxDmg: 1950,
    hits: 1,
    targetType: "both",
    psiPenalty: false
  },
  vipCustomArmor: {
    armor: 210, // FAQ: "slightly better than the best" non-VIP armor; best is now 200 (Atomic Refraction Engine). Exact value unknown.
    halvesDamage: true
  },

  // Dark Corner (a bounty service: "I specialize in having people.. removed") unlock rank index
  // 0=Recruit, 1=Private, 2=PFC, 3=Specialist, 4=Corporal, 5=Sergeant
  // VERIFIED on a second account (2026-12-15): a Specialist gets "There is nothing here..."; the same marine,
  // promoted to Corporal a minute later, meets the bounty man. So it opens at Corporal (it was 5 until v3.32).
  darkCornerUnlockRankIndex: 4,
  // MP Arena: VERIFIED on the same account: a Specialist is turned away by the guard ("unless you're a commander
  // or better"), a Corporal gets in ("You look into the Multi-Player Arena."). So it opens at Corporal too.
  mpArenaUnlockRankIndex: 4,

  // Wastelands SEARCH & Combat probabilities
  // VERIFIED: Items and VISA cards are found via SEARCH in the Wastelands (not post-combat drops).
  // MEASURED, Recruit to Private First Class, Dec 2026 (4,003 searches: 125 VISA, 52 American
  // Express, 65 signs, 56 caves; the rest fights).
  searchVisaCardChance: 0.031,      // VISA card: 30-100 credits x (rank index + 1)
  searchAmexChance: 0.013,          // American Express card: a joke, nothing gained (VERIFIED text)
  searchSignChance: 0.016,          // "Stop Reading" sign: a joke, nothing lost (VERIFIED text)
  searchCaveChance: 0.014,          // Cave on a hillside: takes you into the Forbidden Armor Locker (any rank)
  // MEASURED (2026-12-15): items start to drop at Staff Sergeant: 254 finds in 3,313 searches there (7.7%; 169 in 2,185 at the first count), and
  // not one in more than 6,000 searches from Recruit to Sergeant. (v3.33-3.34 said 9.5%: the recording's search
  // counter left the item finds themselves out, so the rate was taken over too few searches.)
  searchItemFindChance: 0.077,
  itemDropMinRankIndex: 6,          // Staff Sergeant
  casinoDoubleChance: 0.031,       // INCOMPLETE: 4 of 130 recorded bets doubled, 11 were handed back (see engine.js)
  casinoPushChance: 0.085,
  itemDropOnlySeen: true,          // hand out only the items seen in live play: those with seen: true in items.js (ten so far)
  // MEASURED: 11 times in 5,134 fight rounds (0.21%), at the start of a round or of a run:
  // "You have successfully dodged a blow that could have done N damage!" N is a normal roll of
  // the enemy before armor. Nothing else happens; the round goes on as usual.
  dodgeChance: 0.0021,

  // COMBAT (VERIFIED/MEASURED from ~2,000 live attacks at Recruit and Private, Dec 2026).
  // There is no hit chance: a "miss" is a hit that armor reduced to 0 (see engine.js).
  playerPowerHitChance: 0.069,      // MEASURED: 89 of 1,286 hits; damage x the weapon's top damage
  enemyPowerHitChance: 0.009,       // MEASURED: 21 of 2,251 enemy hits that got through armor
  // An enemy power hit is the damage after your armor x the top of the enemy's damage range
  // (its highest roll + 1, e.g. x25 for a Level 1 Overlord). VERIFIED: fits all 10 seen.
  runEscapeChance: 0.74,            // MEASURED: 91 of 123 tries

  // Erica Flirt Mechanics (ALL 10 outcomes & all 5 lockouts VERIFIED 1:1 from live captures)
  // Independent RNG checks per flirt tier; dying in the Wastelands clears Erica's lockout.
  erica: {
    lockouts: {
      smile: 300,       // VERIFIED 1:1 — 5 minutes
      wink: 1800,       // VERIFIED 1:1 — 30 minutes
      cheek: 4800,      // VERIFIED 1:1 — 80 minutes
      lips: 4800,       // VERIFIED 1:1 — 80 minutes
      propose: 21600    // VERIFIED 1:1 — 6 hours
    },
    // Verified at 95 maxHP: failed Kiss on the lips = -2 HP; failed Propose = -6 HP.
    // Toggle damageScalesWithHp to true if higher-rank testing shows percentage scaling.
    damageScalesWithHp: false,
    lipsSlapDamage: 2,
    proposeKickDamage: 6,
    lipsSlapRatio: 0.0211,
    proposeKickRatio: 0.0632,
    // Independent RNG success probabilities per flirt tier (editable)
    chances: {
      smile: 0.70,
      wink: 0.55,
      cheek: 0.45,
      lips: 0.35,
      propose: 0.30
    }
  }
};
