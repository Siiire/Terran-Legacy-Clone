// Terran Legacy — Wastelands Enemy Archetypes & Scaling
// Includes exact enemies verified from live screenshots & SCF forum logs:
// - Level 2 Overlord (Air, 200 HP, Psychic Attack, Hide)
// - Level 1 Dragoon (Ground, 700 HP, Antimatter Cannon, Shield Battery, Energy Shield)
// - Level 4 Hydralisk, Level 4 Wraith, Level 3 Dragoon, Level 9 Mutalisk, Level 9 Zealot,
//   Level 9 Overmind, Level 2 Zerg Deity, Deity Zergling
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.enemyTemplates = [
  // Exact low-tier templates calibrated to Specialist screenshots (tier 3)
  {
    id: "zergling",
    species: "Zergling",
    unitType: "Ground",
    weapon: "Claws",
    armorName: "Carapace",
    hasEnergyShield: false,
    minTier: 0,
    maxTier: 12,
    baseHp: 45,
    hpScale: 1.38,
    baseDmg: 6,
    dmgScale: 1.32,
    armorFlat: 2,
    expMult: 0.9,
    weight: 22,
    boss: false
  },
  {
    id: "zealot",
    species: "Zealot",
    unitType: "Ground",
    weapon: "Psi Blades",
    armorName: "Protoss Shield",
    hasEnergyShield: true,
    minTier: 0,
    maxTier: 24,
    baseHp: 85,
    hpScale: 1.40,
    baseDmg: 10,
    dmgScale: 1.33,
    armorFlat: 6,
    expMult: 1.0,
    weight: 20,
    boss: false
  },
  {
    id: "overlord",
    species: "Overlord",
    unitType: "Air",
    weapon: "Psychic Attack", // VERIFIED 1:1
    armorName: "Hide",          // VERIFIED 1:1
    hasEnergyShield: false,
    minTier: 1,
    maxTier: 14,
    baseHp: 110,                // Yields ~200 HP at Level 2 (Specialist)
    hpScale: 1.36,
    baseDmg: 9,
    dmgScale: 1.30,
    armorFlat: 4,
    expMult: 1.05,
    weight: 16,
    boss: false
  },
  {
    id: "hydralisk",
    species: "Hydralisk",
    unitType: "Ground",
    weapon: "Needle Spines",
    armorName: "Thick Carapace",
    hasEnergyShield: false,
    minTier: 2,
    maxTier: 20,
    baseHp: 145,
    hpScale: 1.42,
    baseDmg: 15,
    dmgScale: 1.34,
    armorFlat: 8,
    expMult: 1.2,
    weight: 18,
    boss: false
  },
  {
    id: "wraith",
    species: "Wraith",
    statsFrom: "Rogue Wraith Fighter", // GUESS: same unit as the one measured at Specialist (Ground Blast Laser, Cloaking, armor 4)
    unitType: "Air",
    weapon: "Burst Lasers",
    armorName: "Titanium Plating",
    hasEnergyShield: false,
    minTier: 3,
    maxTier: 22,
    baseHp: 170,
    hpScale: 1.41,
    baseDmg: 18,
    dmgScale: 1.35,
    armorFlat: 10,
    expMult: 1.25,
    weight: 16,
    boss: false
  },
  {
    id: "dragoon",
    species: "Dragoon",
    unitType: "Ground",
    weapon: "Antimatter Cannon", // VERIFIED 1:1
    armorName: "Shield Battery", // VERIFIED 1:1
    hasEnergyShield: true,
    minTier: 3,
    maxTier: 24,
    baseHp: 320,                 // Yields ~700 HP at Level 1 (Specialist)
    hpScale: 1.44,
    baseDmg: 26,                 // Hits ~25-40 at Level 1 against Adv Combat Armor
    dmgScale: 1.36,
    armorFlat: 15,               // Reduces 20mm Laser Pistol (17-22) to 3-4 dmg
    expMult: 1.8,
    weight: 12,
    boss: false
  },
  {
    id: "mutalisk",
    species: "Mutalisk",
    unitType: "Air",
    weapon: "Glave Wurm",
    armorName: "Chitinous Hide",
    hasEnergyShield: false,
    minTier: 2,                  // seen from Private First Class on (was 6, which dropped it for two ranks)
    maxTier: 24,
    baseHp: 210,
    hpScale: 1.42,
    baseDmg: 22,
    dmgScale: 1.35,
    armorFlat: 12,
    expMult: 1.15,
    weight: 18,
    boss: false
  },
  {
    id: "guardian",              // measured at Specialist; kept in the list past it (weight is a GUESS)
    species: "Guardian",
    unitType: "Air",
    weapon: "Bio Toxins",
    armorName: "Carapace",
    hasEnergyShield: false,
    minTier: 4,
    maxTier: 24,
    baseHp: 400,
    hpScale: 1.42,
    baseDmg: 40,
    dmgScale: 1.35,
    armorFlat: 11,
    expMult: 1.2,
    weight: 6,
    boss: false
  },
  {
    id: "archon",
    species: "Archon",
    unitType: "Ground",
    weapon: "Psionic Shockwave",
    armorName: "Plasma Shield",
    hasEnergyShield: true,
    minTier: 10,
    maxTier: 24,
    baseHp: 350,
    hpScale: 1.45,
    baseDmg: 34,
    dmgScale: 1.37,
    armorFlat: 24,
    expMult: 2.1,
    weight: 10,
    boss: false
  },
  {
    id: "overmind",
    species: "Overmind",
    unitType: "Ground",
    weapon: "Psionic Storm",
    armorName: "Cerebrate Shell",
    hasEnergyShield: true,
    minTier: 10,
    maxTier: 24,
    baseHp: 620,
    hpScale: 1.46,
    baseDmg: 52, // Infamous deadly power hits
    dmgScale: 1.39,
    armorFlat: 32,
    expMult: 3.4, // VERIFIED at SCF: ~3.81M EXP vs ~1.12M for Zealot
    weight: 6,
    boss: true
  },
  {
    id: "deity_zergling",
    species: "Deity Zergling",
    unitType: "Ground",
    weapon: "Ascended Claws",
    armorName: "Divine Carapace",
    hasEnergyShield: false,
    minTier: 20,
    maxTier: 24,
    baseHp: 520,
    hpScale: 1.45,
    baseDmg: 48,
    dmgScale: 1.38,
    armorFlat: 35,
    expMult: 4.5,
    weight: 6,
    boss: true
  },
  {
    id: "zerg_deity",
    species: "Zerg Deity",
    unitType: "Ground",
    weapon: "Void Annihilator",
    armorName: "Omnipotent Shell",
    hasEnergyShield: true,
    minTier: 22,
    maxTier: 24,
    baseHp: 1150,
    hpScale: 1.48,
    baseDmg: 74,
    dmgScale: 1.40,
    armorFlat: 48,
    expMult: 14.5, // VERIFIED at SCF: ~16.4M EXP for Level 2 Zerg Deity
    weight: 4,
    boss: true
  }
];

// =====================================================================
// MEASURED ENEMIES (live logs, Dec 2026: ~2,000 attacks at Recruit and Private)
//
// HP: VERIFIED = baseHp x (rank index + 1), rounded down (Drone 12/25, Broodlings
//     17/35, Zergling 15/30 at Recruit/Private). The enemy's level does not change it.
// armor: VERIFIED from your damage (weapon roll minus this). Same at every rank.
// damageByLevel: the enemy's roll BEFORE your armor, lowest and highest. MEASURED; a low
//     end marked ~ is a best fit where your armor blocked those rolls.
//     The enemy's power hit multiplies by the highest roll + 1 (see engine.js).
// =====================================================================
window.TL_DATA.enemySpecies = {
  "Zergling":           { id: "zergling",     unitType: "Ground", weapon: "Claw",            armorName: "Hide",           baseHp: 15,   armor: 2, damageByLevel: { 1: [3, 5] /*VERIFIED: 198 hits with no armor*/, 2: [7, 9] /*VERIFIED: 219 hits with no armor*/, 3: [12, 14] /*VERIFIED: 36 hits with no armor*/ } },
  "Drone":              { id: "drone",        unitType: "Ground", weapon: "Acid Spit",       armorName: "Hide",           baseHp: 12.5, armor: 1, damageByLevel: { 1: [0, 2] /*VERIFIED with no armor: it hits for 1-2 and 47 of 135 attacks miss (a third), so the roll is 0-2 and a 0 is a miss*/ } },
  "Pair of Broodlings": { id: "broodling",    unitType: "Ground", weapon: "Incisors",        armorName: "Carapace",       baseHp: 17.5, armor: 2, damageByLevel: { 1: [1, 4] /*VERIFIED: 42 hits with no armor, 1-4*/, 2: [4, 7] /*VERIFIED: 88 hits with no armor at Private First Class*/, 3: [8, 11] /*VERIFIED: 105 hits*/, 4: [10, 13] /*VERIFIED: 79 hits*/ } },
  "Hydralisk":          { id: "hydralisk",    unitType: "Ground", weapon: "Toxic Spike",     armorName: "Carapace",       baseHp: 25,   armor: 3, damageByLevel: { 1: [1, 14] /*VERIFIED: 138 hits with no armor at Recruit and Private, 1-14, never a miss*/, 2: [11, 24], 3: [24, 37] /*VERIFIED: 69 hits through Firebat, 24-37; same at Corporal (15 hits through Vulture, 25-37)*/, 4: [28, 41] /*VERIFIED at Corporal: 68 hits through the Vulture suit (armor 20), 8-21; never got through armor 45*/, 5: [38, 51] /*VERIFIED at Sergeant: 43 hits through the Vulture suit (armor 20), 18-31, never a miss; in armor 45 it lands 1-6 and misses half the time. The step from Level 4 is +10, not the +4 of Level 3 to 4*/, 6: [44, 57] /*VERIFIED at Master Sergeant: 34 hits through the Goliath suit (armor 35), 9-22, never a miss; in armor 45 it lands 1-12 and misses one time in eight (26 of 204)*/ } },
  "Rogue Marine":       { id: "rogue_marine", unitType: "Ground", weapon: "Standard Weapon", armorName: "Standard Armor", baseHp: 50,   armor: 4, damageByLevel: { 1: [0, 9] /*no armor: 67 hits of 1-9 and 4 misses in 72 attacks, so the roll reaches 0 (~: a 0 should come 1 time in 10)*/, 2: [7, 16] /*VERIFIED: 69 hits with no armor*/ } },
  "Overlord":           { id: "overlord",     unitType: "Air",    weapon: "Psychic Attack",  armorName: "Hide",           baseHp: 50,   armor: 6, damageByLevel: { 1: [5, 24] /*VERIFIED: 43 hits with no armor at Recruit and Private*/, 2: [22, 41] /*VERIFIED: 72 hits through Firebat*/, 3: [43, 62] /*VERIFIED at Corporal: 86 hits through the Vulture suit, 23-42; power hits x63*/, 4: [50, 69] /*VERIFIED at Master Sergeant: 1,507 attacks through armor 45, 5-24 (15-33 through the Goliath suit); the one miss and the few hits under 5 came while a Small Shield Generator took 5 off*/ } },
  // First met at Private First Class (Dec 2026). Mutalisk: armor 7 (Laser Pistol 18-22 did 11-15).
  "Mutalisk":           { id: "mutalisk",     unitType: "Air",    weapon: "Glave Wurm",      armorName: "Carapace",       baseHp: 75,   armor: 7 /*VERIFIED directly: Hellfire 46-60 did 39-53*/, damageByLevel: { 1: [17, 26] /*VERIFIED: 220 hits*/, 2: [35, 44] /*VERIFIED: 35 hits through Firebat, plus Goliath*/, 3: [58, 67] /*VERIFIED at Corporal: 169 hits through armor 45, power hits x68*/, 4: [65, 74] /*VERIFIED at Sergeant: 233 hits through armor 45, 20-29, never a miss; same at Master Sergeant (268 hits)*/, 5: [84, 93] /*VERIFIED at Master Sergeant: 232 hits through armor 45, 39-48*/ } },
  // Zealot: its Shield works like your Energy Shield - armor 8, then half of the rest
  // (Laser Pistol 18-22 did 5-7). Level 1 rolls up to 19 (a power hit of 60 = 3 x 20).
  "Zealot":             { id: "zealot",       unitType: "Ground", weapon: "Psionic Blades",  armorName: "Shield",         baseHp: 30,   armor: 8, hasEnergyShield: true, damageByLevel: { 1: [12, 19] /*VERIFIED: 39 hits with no armor at Private First Class, 12-19 (was 11-19)*/, 2: [26, 33] /*VERIFIED: 38 hits through Firebat; a 646 power hit = 19 x 34*/ } },
  // First met at Specialist (Dec 2026, 814 fights in Goliath Mech Armor, so the low ends are
  // estimates (~): armor 35 blocked those rolls). Armor from Vulcan Cannon hits (41-50 a shot).
  // Dragoons' Shield Battery works like a shield: armor, then half of the rest.
  "Dragoon":            { id: "dragoon",      unitType: "Ground", weapon: "Antimatter Cannon", armorName: "Shield Battery", baseHp: 175, armor: 13, hasEnergyShield: true, damageByLevel: { 1: [25, 44] /*VERIFIED: 25-43 in 67 hits through Firebat, 44 through Goliath, power hits x45*/, 2: [56, 75] /*VERIFIED at Corporal: 112 hits through armor 45 and 11 through Vulture, 56-75*/, 3: [94, 113] /*VERIFIED at Staff Sergeant: 222 hits through armor 45, 49-68; a 7,410 power hit = 65 x 114. Same at Master Sergeant (142 hits)*/ } },
  "Wounded Dragoon":    { id: "wounded_dragoon", unitType: "Ground", weapon: "Antimatter Cannon", armorName: "Shield Battery", baseHp: 87.5, armor: 11, hasEnergyShield: true, damageByLevel: { 1: [20, 39] /*VERIFIED: 58 hits through Firebat, 20-39*/, 2: [48, 67] /*VERIFIED at Corporal: 1,425 hits, power hits x68*/, 3: [82, 101] /*VERIFIED at Master Sergeant: 691 hits through armor 45, 37-56 (first seen at Corporal in 19 hits)*/, 4: [92, 111] /*VERIFIED at Staff Sergeant: 141 hits through armor 45, 47-66; a 7,168 power hit = 64 x 112. Same at Master Sergeant (305 hits)*/ } },
  "Guardian":           { id: "guardian",     unitType: "Air",    weapon: "Bio Toxins",      armorName: "Carapace",       baseHp: 100,  armor: 11 /*VERIFIED directly: Hellfire 46-60 did 35-49*/, damageByLevel: { 1: [35, 44] /*VERIFIED: 43 hits through Firebat*/, 2: [66, 75] /*VERIFIED at Sergeant: 140 hits through armor 45 (21-30), 15 through the Vulture suit (46-55)*/, 3: [104, 113] /*VERIFIED at Master Sergeant: 173 hits through armor 45, 59-68; 69-76 in seven hits through the Goliath suit*/ } },
  "Rogue Wraith Fighter": { id: "rogue_wraith", unitType: "Air",  weapon: "Ground Blast Laser", armorName: "Cloaking",     baseHp: 100,  armor: 4 /*VERIFIED directly: Hellfire did 42-56*/, damageByLevel: { 1: [20, 39] /*VERIFIED: 70 hits through Firebat, 20-39 (was 18-39)*/, 2: [48, 67] /*VERIFIED at Sergeant: 324 hits through armor 45, 3-22*/, 3: [82, 101] /*ESTIMATE, never met: the Wounded Dragoon's Level 3, because the two kinds have the same range at Levels 1, 2 and 4*/, 4: [92, 111] /*VERIFIED at Staff Sergeant: 170 hits through armor 45, 47-66; same at Master Sergeant (370 hits). Level 3 has not been met*/ } }
};

// Which enemies you meet at each rank. weight = times met in the logs.
// exp / credits = range seen per kill (experience varies a lot from kill to kill).
window.TL_DATA.rankEnemyPools = {
  0: [ // Recruit (about 1,040 fights on two accounts)
    { species: "Zergling",             level: 1, weight: 313,  exp: [30, 88],         credits: [15, 17] },
    { species: "Zergling",             level: 2, weight: 304,  exp: [30, 88],         credits: [15, 21] },
    { species: "Drone",                level: 1, weight: 153,  exp: [30, 82],         credits: [15, 15] },
    { species: "Pair of Broodlings",   level: 1, weight: 62,   exp: [32, 92],         credits: [15, 15] },
    { species: "Hydralisk",            level: 1, weight: 56,   exp: [30, 90],         credits: [15, 15] },
    { species: "Zergling",             level: 3, weight: 55,   exp: [30, 88],         credits: [16, 26] },
    { species: "Pair of Broodlings",   level: 2, weight: 41,   exp: [36, 92],         credits: [15, 18] },
    { species: "Rogue Marine",         level: 1, weight: 40,   exp: [40, 152],        credits: [15, 15] },
    { species: "Overlord",             level: 1, weight: 14,   exp: [90, 90],         credits: [17, 18] /*2 kills*/ }
  ],
  1: [ // Private (about 1,670 fights on two accounts)
    { species: "Zergling",             level: 2, weight: 429,  exp: [88, 292],        credits: [22, 28] },
    { species: "Zergling",             level: 1, weight: 257,  exp: [88, 292],        credits: [22, 24] },
    { species: "Hydralisk",            level: 1, weight: 254,  exp: [88, 364],        credits: [22, 22] },
    { species: "Rogue Marine",         level: 2, weight: 177,  exp: [92, 552],        credits: [22, 28] },
    { species: "Pair of Broodlings",   level: 2, weight: 170,  exp: [88, 312],        credits: [22, 25] },
    { species: "Hydralisk",            level: 2, weight: 139,  exp: [100, 368],       credits: [22, 32] },
    { species: "Drone",                level: 1, weight: 93,   exp: [88, 272],        credits: [22, 22] },
    { species: "Overlord",             level: 1, weight: 80,   exp: [104, 520],       credits: [22, 26] },
    { species: "Pair of Broodlings",   level: 3, weight: 70,   exp: [104, 304],       credits: [22, 29] }
  ],
  2: [ // Private First Class (about 1,860 fights on two accounts). Kill rewards are random over a wide range:
       // 456-2,244 exp and 76-110 credits; Mutalisks pay a little more.
    { species: "Pair of Broodlings", level: 4, weight: 380, exp: [456, 1218], credits: [76, 85] },
    { species: "Pair of Broodlings", level: 3, weight: 370, exp: [456, 1218], credits: [76, 83] },
    { species: "Pair of Broodlings", level: 2, weight: 296, exp: [456, 1218], credits: [76, 79] },
    { species: "Zealot",             level: 1, weight: 176, exp: [486, 1428], credits: [76, 87] },
    { species: "Mutalisk",           level: 2, weight: 107, exp: [492, 2244], credits: [76, 110] },
    { species: "Mutalisk",           level: 1, weight: 100, exp: [552, 2016], credits: [76, 92] },
    { species: "Hydralisk",          level: 1, weight: 97,  exp: [462, 1344], credits: [76, 76] },
    { species: "Zergling",           level: 2, weight: 89,  exp: [456, 1164], credits: [76, 82] },
    { species: "Hydralisk",          level: 3, weight: 88,  exp: [456, 1350], credits: [76, 99] },
    { species: "Hydralisk",          level: 2, weight: 85,  exp: [480, 1356], credits: [76, 86] },
    { species: "Overlord",           level: 1, weight: 70,  exp: [600, 1734], credits: [76, 80] }
  ],
  3: [ // Specialist (814 fights, Vulcan Cannon + Goliath). Every kill paid 140-174 credits.
    { species: "Mutalisk",             level: 1, weight: 200, exp: [1136, 4616], credits: [140, 156] },
    { species: "Overlord",             level: 2, weight: 198, exp: [1136, 3800], credits: [140, 161] },
    { species: "Hydralisk",            level: 3, weight: 116, exp: [1136, 3024], credits: [140, 163] },
    { species: "Dragoon",              level: 1, weight: 78,  exp: [1128, 7632], credits: [140, 164] },
    { species: "Wounded Dragoon",      level: 1, weight: 71,  exp: [1216, 5016], credits: [140, 159] },
    { species: "Guardian",             level: 1, weight: 49,  exp: [1300, 5000] /*~ one kill: 3552*/, credits: [140, 160] /*~*/ },
    { species: "Rogue Wraith Fighter", level: 1, weight: 49,  exp: [1304, 5280], credits: [140, 159] },
    { species: "Mutalisk",             level: 2, weight: 28,  exp: [1136, 4288], credits: [140, 174] },
    { species: "Zealot",               level: 2, weight: 25,  exp: [1320, 3176], credits: [140, 165] }
  ],
  4: [ // Corporal (2,378 searches, 2,207 fights). Kills pay 330-387 credits; a Level 3 Wounded Dragoon up to 409.
    { species: "Wounded Dragoon",      level: 2, weight: 555, exp: [3300, 10920], credits: [330, 377] },
    { species: "Hydralisk",            level: 4, weight: 457, exp: [3300, 7840],  credits: [330, 357] },
    { species: "Mutalisk",             level: 3, weight: 319, exp: [3300, 10320], credits: [330, 387] },
    { species: "Dragoon",              level: 2, weight: 205, exp: [4330, 15250] /*36 kills: the best-paying kind*/, credits: [330, 385] },
    { species: "Overlord",             level: 3, weight: 184, exp: [3300, 9090],  credits: [330, 372] },
    { species: "Guardian",             level: 1, weight: 176, exp: [3350, 11470], credits: [330, 364] },
    { species: "Hydralisk",            level: 3, weight: 111, exp: [3310, 7830],  credits: [330, 353] },
    { species: "Mutalisk",             level: 2, weight: 104, exp: [3340, 10300], credits: [331, 364] },
    { species: "Wounded Dragoon",      level: 3, weight: 63,  exp: [3840, 9540] /*6 kills*/, credits: [342, 409] /*6 kills*/ },
    { species: "Rogue Wraith Fighter", level: 1, weight: 33,  exp: [3490, 11380], credits: [330, 348] }
  ],
  5: [ // Sergeant (2,267 searches, 2,122 fights, 2026-12-14). Kills pay 495-575 credits.
    { species: "Overlord",             level: 3, weight: 595,  exp: [5952, 15468],    credits: [495, 537] },
    { species: "Mutalisk",             level: 3, weight: 240,  exp: [6000, 17268],    credits: [495, 552] },
    { species: "Hydralisk",            level: 5, weight: 208,  exp: [5964, 13656],    credits: [495, 532] },
    { species: "Dragoon",              level: 2, weight: 199,  exp: [9324, 23976],    credits: [495, 549] /*24 kills: the best-paying kind*/ },
    { species: "Wounded Dragoon",      level: 2, weight: 192,  exp: [5940, 18168],    credits: [495, 542] },
    { species: "Rogue Wraith Fighter", level: 2, weight: 122,  exp: [6228, 19044],    credits: [495, 542] },
    { species: "Hydralisk",            level: 4, weight: 121,  exp: [5964, 13668],    credits: [495, 522] },
    { species: "Guardian",             level: 2, weight: 118,  exp: [6588, 17712],    credits: [499, 552] /*14 kills*/ },
    { species: "Wounded Dragoon",      level: 3, weight: 112,  exp: [7068, 17832],    credits: [501, 575] /*14 kills*/ },
    { species: "Hydralisk",            level: 3, weight: 110,  exp: [5964, 13644],    credits: [495, 518] },
    { species: "Mutalisk",             level: 4, weight: 105,  exp: [6492, 17232],    credits: [495, 559] }
  ],
  6: [ // Staff Sergeant (1,671 searches, 1,541 fights, 2026-12-15). Kills pay 880-971 credits.
       // Enemy HP is the species base x 7 here (Level 3 Dragoon 1,225, Guardian and Rogue Wraith Fighter 700).
    { species: "Overlord",             level: 3, weight: 454,  exp: [12362, 29512],   credits: [880, 922] },
    { species: "Dragoon",              level: 3, weight: 191,  exp: [14602, 41062],   credits: [901, 966] /*9 kills in 23 fights: the best-paying kind; it takes two Vulcan power hits*/ },
    { species: "Guardian",             level: 2, weight: 158,  exp: [12418, 34258],   credits: [882, 945] /*45 kills*/ },
    { species: "Hydralisk",            level: 5, weight: 154,  exp: [12320, 27062],   credits: [880, 917] },
    { species: "Wounded Dragoon",      level: 2, weight: 145,  exp: [12362, 32634],   credits: [880, 927] },
    { species: "Mutalisk",             level: 4, weight: 80,   exp: [12334, 31906],   credits: [880, 944] },
    { species: "Hydralisk",            level: 3, weight: 80,   exp: [12474, 26992],   credits: [880, 903] },
    { species: "Rogue Wraith Fighter", level: 4, weight: 73,   exp: [12768, 33516],   credits: [881, 963] /*22 kills*/ },
    { species: "Mutalisk",             level: 3, weight: 71,   exp: [12334, 31500],   credits: [881, 937] },
    { species: "Hydralisk",            level: 4, weight: 70,   exp: [12320, 27062],   credits: [880, 907] },
    { species: "Wounded Dragoon",      level: 4, weight: 65,   exp: [12838, 31304],   credits: [883, 971] /*20 kills*/ }
  ],
  7: [ // Master Sergeant (1,774 searches, 1,503 fights, 2026-12-16). Kills pay 1,200-1,303 credits.
       // Enemy HP is the species base x 8 here (cards read for all eleven kinds: Level 3 Dragoon 1,400, Guardian and
       // Rogue Wraith Fighter 800, Wounded Dragoon 700, Mutalisk 600, Overlord 400, Hydralisk 200).
    { species: "Overlord",             level: 4, weight: 428,  exp: [19232, 44784],   credits: [1200, 1255] },
    { species: "Hydralisk",            level: 6, weight: 167,  exp: [19216, 41568],   credits: [1200, 1243] },
    { species: "Dragoon",              level: 3, weight: 157,  exp: [20608, 45824],   credits: [1202, 1279] /*7 kills in 7 fights fought to the end; one Vulcan power hit is not enough*/ },
    { species: "Wounded Dragoon",      level: 3, weight: 155,  exp: [19248, 49536],   credits: [1200, 1281] },
    { species: "Guardian",             level: 3, weight: 149,  exp: [19408, 51040],   credits: [1200, 1303] /*24 kills: the hardest hitter here (59-68 through armor 45)*/ },
    { species: "Hydralisk",            level: 5, weight: 85,   exp: [19296, 41520],   credits: [1200, 1236] },
    { species: "Hydralisk",            level: 4, weight: 78,   exp: [19280, 41488],   credits: [1200, 1227] },
    { species: "Wounded Dragoon",      level: 4, weight: 76,   exp: [19328, 49552],   credits: [1200, 1288] },
    { species: "Rogue Wraith Fighter", level: 4, weight: 74,   exp: [19312, 50512],   credits: [1200, 1291] },
    { species: "Mutalisk",             level: 5, weight: 69,   exp: [19440, 47856],   credits: [1201, 1283] },
    { species: "Mutalisk",             level: 4, weight: 65,   exp: [19488, 47952],   credits: [1203, 1261] }
  ],
  8: [ // Sergeant Major (measured 2026-12-16: 2,302 searches, 1,959 fights). Kills pay 2,100-2,194 credits. The
       // same eleven kinds as at Master Sergeant, in other shares, with the same damage ranges (seen again through
       // armor 45, and the three Hydralisk kinds through armor 35 as well). Enemy HP is the species base x 9 here
       // (Level 3 Dragoon 1,575, Guardian and Rogue Wraith Fighter 900, Wounded Dragoon 787, Mutalisk 675,
       // Overlord 450, Hydralisk 225). weight = times met.
    { species: "Overlord",             level: 4, weight: 558,  exp: [37836, 83682],   credits: [2100, 2149] },
    { species: "Wounded Dragoon",      level: 3, weight: 209,  exp: [38106, 88290],   credits: [2100, 2177] /*36 kills*/ },
    { species: "Guardian",             level: 3, weight: 206,  exp: [39186, 88596],   credits: [2110, 2194] /*16 kills*/ },
    { species: "Hydralisk",            level: 6, weight: 201,  exp: [37818, 79578],   credits: [2100, 2143] },
    { species: "Dragoon",              level: 3, weight: 199,  exp: [39510, 103662],  credits: [2103, 2186] /*16 kills; the best-paying kind in experience, as at the ranks below*/ },
    { species: "Wounded Dragoon",      level: 4, weight: 110,  exp: [38286, 89172],   credits: [2107, 2186] /*24 kills*/ },
    { species: "Rogue Wraith Fighter", level: 4, weight: 101,  exp: [37962, 90864],   credits: [2100, 2191] },
    { species: "Mutalisk",             level: 5, weight: 95,   exp: [38088, 87732],   credits: [2102, 2183] },
    { species: "Hydralisk",            level: 5, weight: 94,   exp: [37818, 79632],   credits: [2101, 2136] },
    { species: "Mutalisk",             level: 4, weight: 93,   exp: [38016, 87210],   credits: [2100, 2163] },
    { species: "Hydralisk",            level: 4, weight: 93,   exp: [37944, 79632],   credits: [2100, 2127] }
  ],
  9: [ // Warrant Officer (measured 2026-12-17/18: 1,676 searches on the main account, 1,422 fights, every kind fought
       // to the end). The same eleven kinds as at Sergeant Major and Master Sergeant, with the same damage ranges
       // (taken through the Adamite Vest and, on a second account, through every shop armor). Enemy HP is the
       // species base x 10 (Level 3 Dragoon 1,750, Guardian and Rogue Wraith Fighter 1,000, Wounded Dragoon 875,
       // Mutalisk 750, Overlord 500, Hydralisk 250), read from the fight cards. weight = times met.
    { species: "Overlord",             level: 4, weight: 408,  exp: [52020, 113980],  credits: [2600, 2649] },
    { species: "Wounded Dragoon",      level: 3, weight: 154,  exp: [52120, 121320],  credits: [2600, 2681] /*119 kills*/ },
    { species: "Hydralisk",            level: 6, weight: 141,  exp: [52180, 108960],  credits: [2600, 2643] },
    { species: "Guardian",             level: 3, weight: 136,  exp: [52160, 123980],  credits: [2602, 2703] /*81 kills*/ },
    { species: "Dragoon",              level: 3, weight: 131,  exp: [52080, 138940],  credits: [2601, 2693] /*72 kills; the best-paying kind in experience, as below*/ },
    { species: "Mutalisk",             level: 5, weight: 86,   exp: [52140, 118780],  credits: [2601, 2683] },
    { species: "Wounded Dragoon",      level: 4, weight: 83,   exp: [52200, 120820],  credits: [2600, 2684] /*42 kills*/ },
    { species: "Hydralisk",            level: 5, weight: 83,   exp: [52020, 108940],  credits: [2601, 2637] },
    { species: "Hydralisk",            level: 4, weight: 72,   exp: [52040, 108700],  credits: [2600, 2627] },
    { species: "Rogue Wraith Fighter", level: 4, weight: 64,   exp: [53500, 123940],  credits: [2600, 2691] /*40 kills*/ },
    { species: "Mutalisk",             level: 4, weight: 64,   exp: [52140, 118600],  credits: [2601, 2661] }
  ]
};
