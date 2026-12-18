// Terran Legacy — Rank Progression Ladder
// Anchored to verified live screenshots & forum HUD dumps (Specialist, Staff Sgt, Master Sgt,
// Warrant Officer, Commander, Captain, Major, General, Deity, SCF).
// Intermediate ranks are smoothly interpolated and fully editable here.
// Post-SCF overflow bug is PATCHED: SCF is max rank with safe 64-bit numbers.
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.ranks = [
  // index 0
  // VERIFIED (Dec 2026): new marines start with 45 HP; Buy Life raises it to 65; promotion at 750 exp
  { name: "Recruit",             maxHpCap: 65,  startHp: 45, expNext: 750,  enemyTier: 0,  creditBase: 30,    creditSpread: 25,  verified: true  },
  // VERIFIED (Dec 2026): HP cap 75 (Buy Life at 4 cr/HP), promotion at 1,670 exp; experience is kept when promoted
  { name: "Private",             maxHpCap: 75,       expNext: 1670,         enemyTier: 1,  creditBase: 60,    creditSpread: 45,  verified: true  },
  // VERIFIED (Dec 2026): HP cap 95 (Buy Life at 5 cr/HP), promotion at 7,008 exp
  { name: "Private First Class", maxHpCap: 95,       expNext: 7008,         enemyTier: 2,  creditBase: 100,   creditSpread: 60,  verified: true  },
  // VERIFIED: Specialist had 95 HP with 60 buyable HP left (cap 155), expNext 28227
  { name: "Specialist",          maxHpCap: 155,      expNext: 28227,        enemyTier: 3,  creditBase: 145,   creditSpread: 90,  verified: true  },
  // VERIFIED live 2026-12-13: the card says "Corporal"; max HP 275 (Buy Life: 840 credits for +120 = 7 a point);
  // 99,036 exp to the next rank; hospital 2.5 credits a point. First two kills paid 330 and 340 credits.
  { name: "Corporal",            maxHpCap: 275,      expNext: 99036,        enemyTier: 4,  creditBase: 335,   creditSpread: 40 /*~*/, verified: true  },
  // VERIFIED live 2026-12-14: "You are now a Sergeant". One Buy Life click paid 1,624 credits for +203 HP (8 a point)
  // and left "You can still buy 37 more HP for more 296 credits": cap 515. 234,339 experience to the next rank.
  // The hospital charged 3 a point. 1,321 kills paid 495-575 credits (the enemy list in enemies.js has each kind's own range).
  // buyLifePerClick: one Buy Life click buys at most this many points (203, then the last 37). Seen on two accounts.
  { name: "Sergeant",            maxHpCap: 515,      buyLifePerClick: 203, expNext: 234339,       enemyTier: 5,  creditBase: 535,   creditSpread: 80, verified: true },
  // VERIFIED live 2026-12-15: "You are now a Staff Sergeant". Experience line 836,690. One Buy Life click paid 2,160
  // credits for +240 HP (9 a point) and left "You can still buy 240 more HP for more 2160 credits": cap 995, not
  // the 1,000 of an old forum note. The hospital charged 3.5 a point. Kills paid 880-971 credits.
  // buyLifePerClick: 240 a click (240, then 240). Seen on two accounts.
  { name: "Staff Sergeant",      maxHpCap: 995,      buyLifePerClick: 240, expNext: 836690,       enemyTier: 6,  creditBase: 925,   creditSpread: 92, verified: true  },
  // VERIFIED live 2026-12-15: "You are now a Master Sergeant". Experience line 2,654,450. Buy Life 10 a point in
  // clicks of 279 (279, 279, 279, then the last 123): cap 1,955, not the 2,000 assumed before. The hospital quoted
  // 4,648 for 1,162 points (4 a point). Kills paid 1,200-1,303 credits (the enemy list in enemies.js has each kind's
  // own range). Enemy health is the species base x 8 here.
  { name: "Master Sergeant",     maxHpCap: 1955,     buyLifePerClick: 279, expNext: 2654450, enemyTier: 7,  creditBase: 1251,  creditSpread: 104, verified: true  },
  // VERIFIED live 2026-12-16: "You are now a Sergeant Major". Experience line 13,576,270. Buy Life 11 a point in
  // six clicks of 320 (3,520 credits each): cap 3,875, not the 4,200 assumed before. The hospital quoted 11,673 for
  // 2,594 points (4.5 a point). Enemy health is the species base x 9. Kills pay 2,100-2,194 credits
  // (the enemy list in enemies.js has each kind's own range, from 1,959 fights).
  { name: "Sergeant Major",      maxHpCap: 3875,     buyLifePerClick: 320, expNext: 13576270,     enemyTier: 8,  creditBase: 2147,  creditSpread: 94, verified: true },
  // VERIFIED live 2026-12-17/18 on two accounts: "You are now a Warrant Officer". Buy Life 12 a point in clicks of
  // 363 ("You pay 4356 credits."). The limit is 7,620, as an old forum post said: on 2026-12-18 a marine at 6,053 was
  // still offered "363 more HP" four times and then "You can still buy 115 more HP for more 1380 credits". (Until
  // v3.47.1 the clone stopped at 6,053: the bot that did the buying gave up after six clicks.) 47,304,728 experience to the
  // next rank (the forum figure, confirmed). The hospital charges 5 a point (13,240 for 2,648). Enemy health is the
  // species base x 10. Kills pay 2,600-2,703 credits (each kind's own range is in enemies.js).
  { name: "Warrant Officer",     maxHpCap: 7620,     buyLifePerClick: 363, expNext: 47304728,     enemyTier: 9,  creditBase: 2651,  creditSpread: 103, verified: true  },
  // MEASURED live 2026-12-18 on two accounts: "You are now a Lieutenant". 97,185,894 experience to the next rank.
  // Buy Life 13 a point in clicks of 408 ("You pay 5304 credits."), up to 15,295: the last click read "You can still
  // buy 311 more HP for more 4043 credits", the one after it "You pay 0 credits." The first kill paid 3,869 credits;
  // creditBase / creditSpread and the enemy list are still estimates (verified: false) until the rank is played out.
  { name: "Lieutenant",          maxHpCap: 15295,    buyLifePerClick: 408, expNext: 97185894,     enemyTier: 10, creditBase: 3850,  creditSpread: 100, verified: false },
  // VERIFIED: Commander = 34550 HP, expNext 265698345
  { name: "Commander",           maxHpCap: 34550,    expNext: 265698345,    enemyTier: 11, creditBase: 4200,  creditSpread: 1100, verified: true },
  // VERIFIED: Captain expNext 565357823
  { name: "Captain",             maxHpCap: 68000,    expNext: 565357823,    enemyTier: 12, creditBase: 5400,  creditSpread: 1300, verified: true },
  // VERIFIED: Major = 124504 HP, expNext 938954378
  { name: "Major",               maxHpCap: 124504,   expNext: 938954378,    enemyTier: 13, creditBase: 6600,  creditSpread: 1500, verified: true },
  { name: "Lieutenant Colonel",  maxHpCap: 240000,   expNext: 1850000000,   enemyTier: 14, creditBase: 8000,  creditSpread: 1700, verified: false },
  { name: "Colonel",             maxHpCap: 420000,   expNext: 3600000000,   enemyTier: 15, creditBase: 9500,  creditSpread: 1900, verified: false },
  { name: "Brigadier General",   maxHpCap: 650000,   expNext: 6200000000,   enemyTier: 16, creditBase: 11200, creditSpread: 2100, verified: false },
  // VERIFIED: General = 889534 HP, expNext 9163294561
  { name: "General",             maxHpCap: 889534,   expNext: 9163294561,   enemyTier: 17, creditBase: 12800, creditSpread: 2200, verified: true },
  { name: "Commodore",           maxHpCap: 1350000,  expNext: 22000000000,  enemyTier: 18, creditBase: 14200, creditSpread: 2200, verified: false },
  { name: "Admiral",             maxHpCap: 1950000,  expNext: 55000000000,  enemyTier: 19, creditBase: 15500, creditSpread: 2200, verified: false },
  { name: "Prince",              maxHpCap: 2750000,  expNext: 130000000000, enemyTier: 20, creditBase: 16600, creditSpread: 2200, verified: false },
  { name: "Emperor",             maxHpCap: 3600000,  expNext: 280000000000, enemyTier: 21, creditBase: 17400, creditSpread: 2200, verified: false },
  { name: "Lesser Deity",        maxHpCap: 4450000,  expNext: 510000000000, enemyTier: 22, creditBase: 18100, creditSpread: 2200, verified: false },
  // Spelled "Deity" on the live Top Marines board (2026-12-14); older notes had "Diety". VERIFIED: 5264325 HP, expNext 789435287654 (~18-19k credits/kill)
  { name: "Deity",               maxHpCap: 5264325,  expNext: 789435287654, enemyTier: 23, creditBase: 18500, creditSpread: 1600, verified: true },
  // VERIFIED: SCF (~20-21k credits/kill; patched so promotion stops cleanly at SCF with no negative overflow)
  // The live Top Marines board writes the title out: "Supreme Cosmic Force <name>" (2026-12-14).
  { name: "Supreme Cosmic Force", maxHpCap: 10528650, expNext: 0,            enemyTier: 24, creditBase: 20500, creditSpread: 1200, verified: true }
];
