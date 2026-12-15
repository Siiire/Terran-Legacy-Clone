// Terran Legacy — Weapons Data (v3)
// targetType: "both" | "ground" | "air"
// psiPenalty: true => deals 1/4 damage against enemies with Energy Shields
// VIP weapons render yellow "(VIP)" in the navy card header, matching live Contraband captures.
// rollMin / rollMax: the real lowest and highest roll when they differ from the shop listing
// (VERIFIED per weapon). The usual rule is "listed minimum + 1" to the listed maximum.
// A power hit multiplies by the highest roll (rollMax, else maxDmg).
// equippedName: what the game calls the weapon once you hold it, when it differs.
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.weapons = [
  // Starter unarmed fallback
  {
    id: "fists",
    name: "Fist", // VERIFIED: the stats box says "Fist" after selling your weapon
    shop: "none",
    cost: 0,
    minDmg: 0, // rolls 1-5 under the "minimum + 1" rule. MEASURED with a second account (about 200 hits): it does up to
               // 3 to Zerglings (armor 2), 4 to Drones (armor 1), 2 to Hydralisks (armor 3), and its power hits are x5.
               // The lowest roll is not pinned down (a low roll simply misses).
    maxDmg: 5,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },

  // Starting weapon of every new marine (VERIFIED name). It rolls 1-10 (VERIFIED from
  // ~300 hits), so its listed range is 0-10 under the "minimum + 1" rule. Sells for 50.
  {
    id: "std_weapon",
    name: "Standard Weapon",
    shop: "none",
    cost: 100,
    minDmg: 0,
    maxDmg: 10,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },

  // === BOB'S GUNS (VERIFIED 1:1 FROM LIVE SCREENSHOT) ===
  {
    id: "std_combat_rifle",
    name: "Standard Combat Rifle",
    equippedName: "Standard Weapon", // VERIFIED: same name as the weapon you start with...
    shop: "bobs",
    cost: 100,
    minDmg: 5,
    maxDmg: 10,
    rollMin: 4, // ...but MEASURED to roll about 4-10 (3-10 fits too), not 1-10 (195 hits, mostly on Mutalisks)
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "c10_canister_rifle",
    name: "C-10 Canister Rifle",
    shop: "bobs",
    cost: 120,
    minDmg: 5,
    maxDmg: 20,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "20mm_laser_pistol",
    name: "20mm Laser Pistol",
    shop: "bobs",
    cost: 550,
    minDmg: 17,
    maxDmg: 22,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "perdition_flamethrower",
    name: "Perdition Flame-thrower",
    equippedName: "Perdition Flamethrower", // VERIFIED (rolls 16-35, power x35)
    shop: "bobs",
    cost: 1000,
    minDmg: 15,
    maxDmg: 35,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack <small>(1/2 damage vs air)</small>"
  },
  {
    id: "double_perdition",
    name: "Double Perdition (2x)",
    equippedName: "Double Nozzle Flamethrower", // VERIFIED: the game hands you this instead
    shop: "bobs",
    cost: 1850,
    minDmg: 15,
    maxDmg: 35,
    rollMin: 11, // VERIFIED (~560 shots): each shot rolls 11-40 and powers x40,
    rollMax: 40, // although the shop lists 15-35
    hits: 2,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack <small>(1/2 damage vs air)</small>"
  },
  {
    id: "bazooka_bobs",
    name: "Bazooka Rocket Launcher",
    shop: "bobs",
    cost: 2650,
    minDmg: 0,
    maxDmg: 45, // VERIFIED (~1,200 shots): rolls 1-45 (0-45 fits as well), power x45, no air/ground penalty
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "45mm_laser_rifle",
    name: "45mm Laser Rifle",
    shop: "bobs",
    cost: 3600,
    minDmg: 40,
    maxDmg: 45,
    rollMin: 36, // VERIFIED (1,044 hits): rolls 36-45 although the shop says 40-45
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "hellfire_missile",
    name: "Hellfire Missile Launcher",
    shop: "bobs",
    cost: 5999,
    minDmg: 45,
    maxDmg: 65,
    rollMin: 46, // VERIFIED (~860 shots): rolls 46-60 and powers x60,
    rollMax: 60, // although the shop lists 45-65
    hits: 1,
    targetType: "air",
    psiPenalty: false,
    vip: false,
    note: "Air attack <small>(1/2 damage vs ground)</small>"
  },
  {
    id: "vulcan_sf2",
    name: "Vulcan Cannon S-F2 (2x)",
    equippedName: "Vulcan Cannon S-F2", // VERIFIED: 2 shots a round, each 41-50, power x50
    shop: "bobs",
    cost: 9000,
    minDmg: 40,
    maxDmg: 50,
    hits: 2,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack <small>(1/2 damage vs air)</small>"
  },
  {
    id: "flak_cannon",
    name: "Flak Cannon",
    shop: "bobs",
    cost: 9500000,
    minDmg: 215,
    maxDmg: 240,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },

  // === BOB'S CONTRABAND (VERIFIED 1:1 FROM LIVE SCREENSHOT — ALL 20 WEAPONS) ===
  {
    id: "bazooka_contraband",
    name: "Bazooka Rocket Launcher",
    shop: "contraband",
    cost: 2650,
    minDmg: 0,
    maxDmg: 45,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "psi_enhancer_1",
    name: "Level 1 Psi Enhancer",
    shop: "contraband",
    cost: 4500,
    minDmg: 20,
    maxDmg: 60,
    hits: 1,
    targetType: "both",
    psiPenalty: true,
    vip: false,
    note: "Ground and Air attack <small>(1/4 vs Energy Shields)</small>"
  },
  {
    id: "valkerie_multi",
    name: "Valkerie Multi Launcher (3x)",
    shop: "contraband",
    cost: 5000,
    minDmg: 15,
    maxDmg: 20,
    hits: 3,
    targetType: "air",
    psiPenalty: false,
    vip: false,
    note: "Air attack only<small>(1/2 vs Ground)</small>"
  },
  {
    id: "psi_enhancer_2",
    name: "Level 2 Psi Enhancer",
    shop: "contraband",
    cost: 6999,
    minDmg: 50,
    maxDmg: 80,
    hits: 1,
    targetType: "both",
    psiPenalty: true,
    vip: false,
    note: "Ground and Air attack <small>(1/4 vs Energy Shields)</small>"
  },
  {
    id: "seige_tank_cannon",
    name: "Seige Tank Cannon",
    shop: "contraband",
    cost: 8900,
    minDmg: 70,
    maxDmg: 100,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "psi_enhancer_3",
    name: "Level 3 Psi Enhancer",
    shop: "contraband",
    cost: 8900,
    minDmg: 70,
    maxDmg: 100,
    hits: 1,
    targetType: "both",
    psiPenalty: true,
    vip: false,
    note: "Ground and Air attack <small>(1/4 vs Energy Shields)</small>"
  },
  {
    id: "enh_vulcan_sf3",
    name: "Enh Vulcan Cannon S-F3 (3x)",
    shop: "contraband",
    cost: 14000,
    minDmg: 40,
    maxDmg: 50,
    hits: 3,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "multi_cannon",
    name: "Multi-Cannon",
    shop: "contraband",
    cost: 2500000,
    minDmg: 100,
    maxDmg: 150,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: false,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "omalleys_sidearm",
    name: "O'Malley's Trusty Sidearm",
    shop: "contraband",
    cost: 5000000,
    minDmg: 125,
    maxDmg: 200,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: true,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "green_beam",
    name: "Green Beam",
    shop: "contraband",
    cost: 8500000,
    minDmg: 150,
    maxDmg: 250,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: true,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "planet_express",
    name: "Planet Express",
    shop: "contraband",
    cost: 12500000,
    minDmg: 150,
    maxDmg: 275,
    hits: 1,
    targetType: "ground",
    psiPenalty: false,
    vip: true,
    note: "Ground attack only<small>(1/2 vs Air)</small>"
  },
  {
    id: "portable_yamato",
    name: "Portable Yamato Gun",
    shop: "contraband",
    cost: 38500000,
    minDmg: 345,
    maxDmg: 425,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: true,
    note: "Ground and Air attack"
  },
  {
    id: "rail_gun",
    name: "Rail Gun",
    shop: "contraband",
    cost: 200500000,
    minDmg: 410,
    maxDmg: 590,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "ionic_blaster",
    name: "Ionic Blaster",
    shop: "contraband",
    cost: 500000000,
    minDmg: 510,
    maxDmg: 625,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: true,
    note: "Ground and Air attack"
  },
  {
    id: "hyperion_cannon",
    name: "Hyperion Cannon",
    shop: "contraband",
    cost: 1800000000,
    minDmg: 615,
    maxDmg: 750,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "hyperion_blast_cannon",
    name: "Hyperion Blast Cannon",
    shop: "contraband",
    cost: 2100000000,
    minDmg: 795,
    maxDmg: 900,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: true,
    note: "Ground and Air attack"
  },
  {
    id: "planet_cracker",
    name: "Planet Cracker",
    shop: "contraband",
    cost: 12435500500,
    minDmg: 810,
    maxDmg: 990,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "ionic_cascade_emitter",
    name: "Ionic Cascade Emitter (2x)",
    shop: "contraband",
    cost: 28650400000,
    minDmg: 455,
    maxDmg: 525,
    hits: 2,
    targetType: "both",
    psiPenalty: false,
    vip: true,
    note: "Ground and Air attack"
  },
  {
    id: "medusa_launcher",
    name: "Medusa Launcher (2x)",
    shop: "contraband",
    cost: 70450500500,
    minDmg: 430,
    maxDmg: 740,
    hits: 2,
    targetType: "both",
    psiPenalty: false,
    vip: false,
    note: "Ground and Air attack"
  },
  {
    id: "genesis_device",
    name: "Genesis Device",
    shop: "contraband",
    cost: 100200300400,
    minDmg: 995,
    maxDmg: 1890,
    hits: 1,
    targetType: "both",
    psiPenalty: false,
    vip: true,
    note: "Ground and Air attack"
  }
];
