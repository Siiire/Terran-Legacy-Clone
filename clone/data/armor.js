// Terran Legacy — Armor Data
// halvesDamage: true => subtracts `armor` first, then halves what is left, rounded down - but only in a
// fight round: a hit while you are running away only loses the flat armor. VERIFIED for the Level 1
// Energy Shield (238 hits, Dec 2026) and the Adamite Vest (about 2,000 attacks); assumed for the other Energy
// Shields and GMS V2.
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.armors = [
  {
    id: "none",
    name: "No Armor", // VERIFIED: what the stats box shows with no armor
    shop: "none",
    cost: 0,
    armor: 0,
    halvesDamage: false,
    vip: false,
    note: ""
  },

  // === STANDARD ARMOR SHOP (VERIFIED 1:1 FROM LIVE SCREENSHOT) ===
  // Starting armor of every new marine. VERIFIED: it is the shop's Standard Combat Armor
  // (armor 3) under its worn name; enemy damage drops by exactly 3 more in armor 6.
  {
    id: "std_armor",
    name: "Standard Armor",
    shop: "none",
    cost: 30, // VERIFIED: sells back for 15 (half of 30)
    armor: 3,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "std_combat_armor",
    name: "Standard Combat Armor",
    equippedName: "Standard Armor", // VERIFIED: shown under this name once worn
    shop: "armor",
    // VERIFIED game quirk: the shop lists it at $15 but charges 30 ("You pay 30 credits.")
    // and buys it back for 15. Every other price seen so far matched its listing.
    cost: 30,
    listedCost: 15,
    armor: 3,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "adv_combat_armor",
    name: "Advanced Combat Armor",
    shop: "armor",
    cost: 200,
    armor: 6,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "firebat_suit",
    name: "Firebat Battle Suit",
    shop: "armor",
    cost: 800,
    armor: 12,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "energy_shield_1",
    name: "Level 1 Energy Shield",
    shop: "armor",
    cost: 1200,
    armor: 5,
    halvesDamage: true,
    vip: false,
    note: "Absorbs 1/2 damage from all attacks"
  },
  {
    id: "vulture_suit",
    name: "Vulture Combat Suit",
    shop: "armor",
    cost: 2400,
    armor: 20,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "goliath_mech_armor",
    name: "Goliath Mech-Armor",
    equippedName: "Goliath Mech Armor", // VERIFIED: no hyphen once worn; armor 35 VERIFIED
    shop: "armor",
    cost: 5200,
    armor: 35,
    halvesDamage: false,
    vip: false,
    note: ""
  },
  {
    id: "adamite_vest",
    name: "Adamite Vest",
    shop: "armor",
    cost: 1435200, // VERIFIED: "You pay 1435200 credits." (Sergeant Major, 2026-12-17)
    listedArmor: 55, // VERIFIED (shop page, owner's screenshot): the shop's table says "Armor: 55"; the measured effect is below
    // MEASURED live at Sergeant Major (about 2,000 enemy attacks): armor 40, then the rest is halved, rounded down;
    // a hit while running away only loses the 40. Level 4 Overlord (rolls 50-69) hits for 5-14 in 1,235 hits,
    // Level 5 Mutalisk (84-93) 22-26, Level 4 Mutalisk (65-74) 12-17, Level 6 Hydralisk (44-57) 2-8 and never
    // misses, Level 5 Hydralisk (38-51) 1-5 and misses a third of the time, Level 4 Hydralisk (28-41) never lands.
    // Running away: Level 3 Guardian (104-113) 64-73, Level 3 Dragoon 55-69, Level 4 Wounded Dragoon 53-66.
    // The shop page says nothing about the halving. Before v3.46 the clone had armor 55 and no halving (a guess).
    armor: 40,
    halvesDamage: true,
    vip: false,
    note: ""
  },

  // === FORBIDDEN ARMOR LOCKER ===
  // Reached through a cave found while searching the Wastelands (VERIFIED at Recruit). Not through the Dark Corner:
  // that turned out to be a bounty service (VERIFIED at Sergeant).
  // Names, prices, armor values, order and descriptions VERIFIED from the live locker page (Dec 2026).
  // halvesDamage is only confirmed for the Energy Shields (their description says so) and GMS V2 (forum testing).
  {
    id: "energy_shield_2",
    name: "Level 2 Energy Shield",
    shop: "forbidden",
    cost: 6200,
    armor: 12,
    halvesDamage: true,
    vip: false,
    note: "Absorbs 1/2 damage from all attacks"
  },
  {
    id: "energy_shield_3",
    name: "Level 3 Energy Shield",
    shop: "forbidden",
    cost: 10000,
    armor: 20,
    halvesDamage: true, // VERIFIED live 2026-12-18 (Warrant Officer, a second account): armor 20, then halved; running away -20 only
    vip: false,
    note: "Absorbs 1/2 damage from all attacks"
  },
  {
    id: "seige_tank_armor",
    name: "Seige Tank Armor",
    shop: "forbidden",
    cost: 12500,
    armor: 45, // VERIFIED live: bought in the locker for 12500, worn name "Seige Tank Armor";
               // 0 of 330 Specialist attacks got through (enemies roll 44 at most)
    halvesDamage: false, // still a GUESS: nothing gets through, so halving can't be seen
    vip: false,
    note: "It rocks!"
  },
  {
    id: "goliath_mech_v2",
    name: "Goliath Mech Suite V2", // VERIFIED spelling ("Suite") in the locker's description table
    equippedName: "Goliath Mech Suit V2", // VERIFIED 2026-12-18: the card (and the locker's own drop-down) say "Suit"
    shop: "forbidden",
    cost: 8732500,
    armor: 75,
    halvesDamage: true, // VERIFIED live 2026-12-18 (bought for 8,732,500; about 1,300 attacks at Warrant Officer): armor 75, then
                        // halved, rounded down. Level 3 Dragoon (roll 94-113) did 9-19, Level 3 Guardian (104-113) 14-19,
                        // Level 3 Wounded Dragoon (82-101) 3-13, Level 5 Mutalisk (84-93) 4-9; Overlords, Hydralisks and
                        // Level 4 Mutalisks never got through. Not yet seen: a hit while running away (assumed -75 only).
    vip: false,
    note: "Love it? Of course you do."
  },
  {
    id: "hyperion_armored_suit",
    name: "Hyperion Armored Suit",
    shop: "forbidden",
    cost: 1000500000,
    armor: 120,
    halvesDamage: true, // GUESS
    vip: false,
    note: "Advanced Armor for Advanced Marines."
  },
  {
    id: "hyperion_adamantite_suit",
    name: "Hyperion Adamantite Suit",
    shop: "forbidden",
    cost: 1600000000,
    armor: 145,
    halvesDamage: true, // GUESS
    vip: false,
    note: "The latest in advanced armor because we hate dying!"
  },
  {
    id: "portable_particle_disruptor",
    name: "Portable Particle Disruptor",
    shop: "forbidden",
    cost: 14500450300,
    armor: 175,
    halvesDamage: true, // GUESS
    vip: false,
    note: "I'm not gonna lie, we have no idea how this works."
  },
  {
    id: "atomic_refraction_engine",
    name: "Atomic Refraction Engine",
    shop: "forbidden",
    cost: 65750500000,
    armor: 200,
    halvesDamage: true, // GUESS
    vip: false,
    note: "Gotta love science!"
  }
];
