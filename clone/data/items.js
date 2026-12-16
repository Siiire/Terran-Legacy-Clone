// Terran Legacy — dropped items.
// SEEN IN LIVE PLAY (Staff Sergeant, 2026-12-15, 254 finds in 3,313 searches = 7.7%): Medium Stimpak 73, Lottery
// Ticket 62, Turkey Dinner w/ Potatoes 60, Light Stimpak 59. Each was announced as "common". Those four carry `seen: true` and their weight is
// the number of finds. The other ten come from old forum posts and have never dropped in our recordings: they stay
// in the list but are not handed out (config: itemDropOnlySeen).
// RECORDED LIVE (2026-12-15): the [?] text of the four seen kinds, and the Turkey Dinner's use (four times, once through the find page's
// "Use Current Item": heals 750, capped at maximum health; "You use the Turkey Dinner w/ Potatoes..." / "Yummmm! Much better!"). Also recorded:
// Light and Medium Stimpak used (same two lines; the Light one healed exactly 250), and five Lottery Tickets
// ("You feel N credits richer!", N = 42, 95, 425, 604, 995, paid into the bank). Everything else is from the forum.
// MASTER SERGEANT (closed 2026-12-16: 173 finds in 2,236 searches = 7.7%): the same four common kinds (170 finds:
// Turkey Dinner 53, Lottery Ticket 46, Medium Stimpak 36, Light Stimpak 35) and, new at this rank, two "uncommon"
// permanent kinds: Poor Rejuvenator (1 find) and Small Shield Generator (2 finds). They carry `seen: true` and
// `minRankIndex: 7`. Lottery prizes there, 30 tickets: 26 to 986, none of 1,000 or more.
// SERGEANT MAJOR (2026-12-16: 158 finds in 2,338 searches = 6.8%): the four common kinds (Medium Stimpak 42, Turkey
// Dinner 39, Light Stimpak 38, Lottery Ticket 37) and two "uncommon" permanent kinds, one find each: the Small
// Shield Generator again, and the Assisted Aim for the first time (`minRankIndex: 8`). Lottery prizes there, 35
// tickets: 2 to 937, none of 1,000 or more.
window.TL_DATA = window.TL_DATA || {};

window.TL_DATA.items = [
  // Usable consumables
  {
    id: "lottory_ticket",
    name: "Lottery Ticket", // VERIFIED spelling: "You have found a common Lottery Ticket."
    usable: true,
    effect: "lottery",
    value: 0,
    weight: 62, // finds in live play
    seen: true,
    rarity: "common",
    description: "Cash me in, you may win a prize!" // VERIFIED [?] text
  },
  {
    id: "light_stimpak",
    name: "Light Stimpak",
    usable: true,
    effect: "heal",
    value: 250,
    weight: 59, // finds in live play
    seen: true,
    rarity: "common",
    description: "Immediately restores 250 HP", // VERIFIED [?] text
    useLine: "Yummmm! Much better!" // VERIFIED
  },
  {
    id: "medium_stimpak",
    name: "Medium Stimpak",
    usable: true,
    effect: "heal",
    value: 500,
    weight: 73, // finds in live play
    seen: true,
    rarity: "common",
    description: "Immediately restores 500 HP", // VERIFIED [?] text
    useLine: "Yummmm! Much better!" // VERIFIED
  },
  {
    id: "turkey_dinner",
    name: "Turkey Dinner w/ Potatoes",
    usable: true,
    effect: "heal",
    value: 750,
    weight: 60, // finds in live play
    seen: true,
    rarity: "common",
    description: "Immediately restores 750 HP", // VERIFIED [?] text
    useLine: "Yummmm! Much better!" // VERIFIED
  },
  {
    id: "nuke_cola",
    name: "Can of Nuke Cola",
    usable: true,
    effect: "heal",
    value: 1000,
    weight: 9,
    description: "Restores 1000 HP"
  },

  // Passive Regeneration (HP per second)
  {
    id: "poor_rejuvenator",
    name: "Poor Rejuvenator",
    usable: false,
    effect: "regen",
    value: 100,
    weight: 1.5, // ~ one find among 173 at Master Sergeant (the two uncommon kinds together: 3 of 173); none in about 340 finds at Staff Sergeant
    seen: true,
    rarity: "uncommon", // VERIFIED wording: "You have found a uncommon Poor Rejuvenator."
    minRankIndex: 7,    // MEASURED: first dropped at Master Sergeant
    description: "Restores 100 HP per second" // VERIFIED live 2026-12-15 at Master Sergeant: found as "a uncommon Poor
    // Rejuvenator", card "[?] [drop]" (no [use]), this [?] text; health rose by 100 for each second between two
    // pages (two seconds: +200), up to the maximum, also during a fight.
  },
  {
    id: "rejuvenator",
    name: "Rejuvenator",
    usable: false,
    effect: "regen",
    value: 300,
    weight: 3,
    description: "Restores 300 HP per second"
  },
  {
    id: "biological_reassembler",
    name: "Biological Reassembler",
    usable: false,
    effect: "regen",
    value: 800,
    weight: 1.5,
    description: "Restores 800 HP per second"
  },
  {
    id: "microcellular_restorator",
    name: "Microcellular Restorator",
    usable: false,
    effect: "regen",
    value: 2000,
    weight: 0.6,
    description: "Restores 2000HP per second"
  },

  // Passive Damage Boost
  {
    id: "targetting_scope",
    name: "Targetting Scope", // Exact original spelling
    usable: false,
    effect: "damage",
    value: 1,
    weight: 7,
    description: "Increases damage you do by 1"
  },
  {
    id: "assisted_aim",
    name: "Assisted Aim",
    usable: false,
    effect: "damage",
    value: 5,
    weight: 1.5, // ~ one find among 158 at Sergeant Major; none in 173 finds at Master Sergeant
    seen: true,
    rarity: "uncommon", // VERIFIED wording: "You have found a uncommon Assisted Aim."
    minRankIndex: 8,    // MEASURED: first dropped at Sergeant Major
    description: "Increases damage you do by 5" // VERIFIED live 2026-12-16 at Sergeant Major: card "[?] [drop]" (no
    // [use]), this [?] text, and every shot was exactly 5 higher while it was carried, with two weapons: Vulcan on a
    // Level 4 Overlord 22-27 (17-22 without), Hellfire 45-59 (40-54). The 5 is added AFTER a halving: Vulcan on a
    // shielded Level 3 Dragoon 19-23 (14-18), Hellfire on a ground Level 6 Hydralisk 26-33 (21-28). It was still
    // on the card after a death.
  },

  // Passive Damage Reduction
  {
    id: "small_shield_gen",
    name: "Small Shield Generator",
    usable: false,
    effect: "defense",
    value: 5,
    weight: 2, // ~ two finds among 173 at Master Sergeant and one among 158 at Sergeant Major; none in about 340 at Staff Sergeant
    seen: true,
    rarity: "uncommon", // VERIFIED wording: "You have found a uncommon Small Shield Generator."
    minRankIndex: 7,    // MEASURED: first dropped at Master Sergeant
    description: "Lowers damage done to you by 5" // VERIFIED live 2026-12-16 at Master Sergeant: card "[?] [drop]"
    // (no [use]), this [?] text, and every enemy hit came in 5 lower while it was carried (Level 4 Mutalisk 15-24
    // through armor 45 instead of 20-29; Level 6 Hydralisk 4-8 through armor 35 at the low end instead of 9-13).
  },
  {
    id: "shield_gen",
    name: "Shield Generator",
    usable: false,
    effect: "defense",
    value: 20,
    weight: 1.6,
    description: "Lowers damage done to you by 20"
  },
  {
    id: "enhanced_ion_shield",
    name: "Enhanced Ion Shield",
    usable: false,
    effect: "defense",
    value: 35,
    weight: 0.7,
    description: "Lowers damage done to you by 35"
  }
];
