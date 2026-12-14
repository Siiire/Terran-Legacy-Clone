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
  "Zergling":           { id: "zergling",     unitType: "Ground", weapon: "Claw",            armorName: "Hide",           baseHp: 15,   armor: 2, damageByLevel: { 1: [3, 5] /*~*/, 2: [7, 9], 3: [12, 14] } },
  "Drone":              { id: "drone",        unitType: "Ground", weapon: "Acid Spit",       armorName: "Hide",           baseHp: 12.5, armor: 1, damageByLevel: { 1: [1, 3] /*~ never got through armor 3*/ } },
  "Pair of Broodlings": { id: "broodling",    unitType: "Ground", weapon: "Incisors",        armorName: "Carapace",       baseHp: 17.5, armor: 2, damageByLevel: { 1: [2, 4], 2: [4, 7], 3: [8, 11], 4: [10, 13] } },
  "Hydralisk":          { id: "hydralisk",    unitType: "Ground", weapon: "Toxic Spike",     armorName: "Carapace",       baseHp: 25,   armor: 3, damageByLevel: { 1: [2, 14] /*~*/, 2: [11, 24], 3: [24, 37] /*VERIFIED: 69 hits through Firebat, 24-37; same at Corporal (15 hits through Vulture, 25-37)*/, 4: [28, 41] /*VERIFIED at Corporal: 68 hits through the Vulture suit (armor 20), 8-21; never got through armor 45*/ } },
  "Rogue Marine":       { id: "rogue_marine", unitType: "Ground", weapon: "Standard Weapon", armorName: "Standard Armor", baseHp: 50,   armor: 4, damageByLevel: { 1: [1, 9] /*~*/, 2: [7, 16] } },
  "Overlord":           { id: "overlord",     unitType: "Air",    weapon: "Psychic Attack",  armorName: "Hide",           baseHp: 50,   armor: 6, damageByLevel: { 1: [5, 24], 2: [22, 41] /*VERIFIED: 72 hits through Firebat*/, 3: [43, 62] /*VERIFIED at Corporal: 86 hits through the Vulture suit, 23-42; power hits x63*/ } },
  // First met at Private First Class (Dec 2026). Mutalisk: armor 7 (Laser Pistol 18-22 did 11-15).
  "Mutalisk":           { id: "mutalisk",     unitType: "Air",    weapon: "Glave Wurm",      armorName: "Carapace",       baseHp: 75,   armor: 7 /*VERIFIED directly: Hellfire 46-60 did 39-53*/, damageByLevel: { 1: [17, 26] /*VERIFIED: 220 hits*/, 2: [35, 44] /*VERIFIED: 35 hits through Firebat, plus Goliath*/, 3: [58, 67] /*VERIFIED at Corporal: 169 hits through armor 45, power hits x68*/ } },
  // Zealot: its Shield works like your Energy Shield - armor 8, then half of the rest
  // (Laser Pistol 18-22 did 5-7). Level 1 rolls up to 19 (a power hit of 60 = 3 x 20).
  "Zealot":             { id: "zealot",       unitType: "Ground", weapon: "Psionic Blades",  armorName: "Shield",         baseHp: 30,   armor: 8, hasEnergyShield: true, damageByLevel: { 1: [11, 19] /*~*/, 2: [26, 33] /*VERIFIED: 38 hits through Firebat; a 646 power hit = 19 x 34*/ } },
  // First met at Specialist (Dec 2026, 814 fights in Goliath Mech Armor, so the low ends are
  // estimates (~): armor 35 blocked those rolls). Armor from Vulcan Cannon hits (41-50 a shot).
  // Dragoons' Shield Battery works like a shield: armor, then half of the rest.
  "Dragoon":            { id: "dragoon",      unitType: "Ground", weapon: "Antimatter Cannon", armorName: "Shield Battery", baseHp: 175, armor: 13, hasEnergyShield: true, damageByLevel: { 1: [25, 44] /*VERIFIED: 25-43 in 67 hits through Firebat, 44 through Goliath, power hits x45*/, 2: [56, 75] /*VERIFIED at Corporal: 112 hits through armor 45 and 11 through Vulture, 56-75*/ } },
  "Wounded Dragoon":    { id: "wounded_dragoon", unitType: "Ground", weapon: "Antimatter Cannon", armorName: "Shield Battery", baseHp: 87.5, armor: 11, hasEnergyShield: true, damageByLevel: { 1: [20, 39] /*VERIFIED: 58 hits through Firebat, 20-39*/, 2: [48, 67] /*VERIFIED at Corporal: 1,425 hits, power hits x68*/, 3: [82, 101] /*Corporal: 19 hits (armor 45 and Vulture), rolls 82-101, never a miss*/ } },
  "Guardian":           { id: "guardian",     unitType: "Air",    weapon: "Bio Toxins",      armorName: "Carapace",       baseHp: 100,  armor: 11 /*VERIFIED directly: Hellfire 46-60 did 35-49*/, damageByLevel: { 1: [35, 44] /*VERIFIED: 43 hits through Firebat*/ } },
  "Rogue Wraith Fighter": { id: "rogue_wraith", unitType: "Air",  weapon: "Ground Blast Laser", armorName: "Cloaking",     baseHp: 100,  armor: 4 /*VERIFIED directly: Hellfire did 42-56*/, damageByLevel: { 1: [20, 39] /*VERIFIED: 70 hits through Firebat, 20-39 (was 18-39)*/ } }
};

// Which enemies you meet at each rank. weight = times met in the logs.
// exp / credits = range seen per kill (experience varies a lot from kill to kill).
window.TL_DATA.rankEnemyPools = {
  0: [ // Recruit (~380 fights)
    { species: "Zergling",           level: 1, weight: 120, exp: [30, 88],  credits: [15, 17] },
    { species: "Zergling",           level: 2, weight: 98,  exp: [30, 88],  credits: [15, 21] },
    { species: "Drone",              level: 1, weight: 66,  exp: [30, 82],  credits: [15, 15] },
    { species: "Pair of Broodlings", level: 1, weight: 27,  exp: [34, 92],  credits: [15, 15] },
    { species: "Zergling",           level: 3, weight: 24,  exp: [30, 82],  credits: [16, 26] },
    { species: "Hydralisk",          level: 1, weight: 18,  exp: [32, 90],  credits: [15, 15] },
    { species: "Rogue Marine",       level: 1, weight: 13,  exp: [40, 146], credits: [15, 15] },
    { species: "Pair of Broodlings", level: 2, weight: 11,  exp: [58, 92],  credits: [15, 18] },
    { species: "Overlord",           level: 1, weight: 4,   exp: [90, 90],  credits: [17, 17] }
  ],
  1: [ // Private (821 fights). Enemies the bot always ran from have no kill data (~ = estimate)
    { species: "Zergling",           level: 2, weight: 229, exp: [88, 292],  credits: [22, 28] },
    { species: "Zergling",           level: 1, weight: 131, exp: [88, 292],  credits: [22, 24] },
    { species: "Hydralisk",          level: 1, weight: 115, exp: [88, 364],  credits: [22, 22] },
    { species: "Pair of Broodlings", level: 2, weight: 84,  exp: [88, 312],  credits: [22, 25] },
    { species: "Rogue Marine",       level: 2, weight: 82,  exp: [112, 452], credits: [22, 28] },
    { species: "Hydralisk",          level: 2, weight: 67,  exp: [100, 368], credits: [22, 32] },
    { species: "Drone",              level: 1, weight: 49,  exp: [92, 272],  credits: [22, 22] },
    { species: "Overlord",           level: 1, weight: 37,  exp: [168, 520], credits: [22, 26] },
    { species: "Pair of Broodlings", level: 3, weight: 27,  exp: [132, 280], credits: [23, 27] }
  ],
  2: [ // Private First Class (911 fights). Kill rewards are random over a wide range:
       // 456-2,172 exp and 76-106 credits; Mutalisks pay a little more.
    { species: "Pair of Broodlings", level: 3, weight: 189, exp: [456, 1218], credits: [76, 83] },
    { species: "Pair of Broodlings", level: 4, weight: 186, exp: [462, 1218], credits: [76, 85] },
    { species: "Pair of Broodlings", level: 2, weight: 138, exp: [456, 1212], credits: [76, 79] },
    { species: "Zealot",             level: 1, weight: 81,  exp: [486, 1428], credits: [76, 87] },
    { species: "Mutalisk",           level: 2, weight: 55,  exp: [768, 2172], credits: [76, 106] },
    { species: "Mutalisk",           level: 1, weight: 48,  exp: [564, 2016], credits: [77, 92] },
    { species: "Hydralisk",          level: 1, weight: 47,  exp: [462, 1344], credits: [76, 76] },
    { species: "Hydralisk",          level: 3, weight: 48,  exp: [456, 1314], credits: [76, 99] },
    { species: "Hydralisk",          level: 2, weight: 45,  exp: [480, 1350], credits: [76, 86] },
    { species: "Zergling",           level: 2, weight: 42,  exp: [474, 1164], credits: [76, 82] },
    { species: "Overlord",           level: 1, weight: 32,  exp: [726, 1332], credits: [76, 80] }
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
  4: [ // Corporal (first 1,569 searches, 1,455 fights). Kills paid 330-387 credits (one Level 3 Wounded Dragoon paid 409).
    { species: "Wounded Dragoon",      level: 2, weight: 363, exp: [3300, 10920], credits: [330, 377] },
    { species: "Hydralisk",            level: 4, weight: 315, exp: [3300, 7840],  credits: [330, 357] },
    { species: "Mutalisk",             level: 3, weight: 214, exp: [3350, 10320], credits: [330, 387] },
    { species: "Dragoon",              level: 2, weight: 139, exp: [6240, 15250] /*17 kills: pays about twice the others*/, credits: [330, 385] },
    { species: "Overlord",             level: 3, weight: 121, exp: [3350, 8890],  credits: [330, 372] },
    { species: "Guardian",             level: 1, weight: 112, exp: [3350, 11370], credits: [330, 364] },
    { species: "Hydralisk",            level: 3, weight: 69,  exp: [3310, 7830],  credits: [330, 353] },
    { species: "Mutalisk",             level: 2, weight: 62,  exp: [3380, 10300], credits: [331, 364] },
    { species: "Wounded Dragoon",      level: 3, weight: 36,  exp: [3400, 11000] /*~ one kill: 7,950*/, credits: [330, 410] /*~ one kill: 409*/ },
    { species: "Rogue Wraith Fighter", level: 1, weight: 24,  exp: [3490, 10750], credits: [330, 347] }
  ]
};
