// Terran Legacy Classic — Original Artwork Asset Map (v3)
// Only the 7 locations with original .gif files and the login logo display artwork.
// Training Center, Bob's Contraband, Forbidden Armor, Casino, Combat, and Stasis remain blank.
window.TL_ART = {
  locationFiles: {
    base:       { src: "images/base.gif",       alt: "Main Base" },
    wastelands: { src: "images/wastelands.gif", alt: "Wastelands" },
    hospital:   { src: "images/hospital.gif",   alt: "Hospital" },
    bobs:       { src: "images/weapons.gif",    alt: "Bob's Guns" },
    armor:      { src: "images/armory.gif",     alt: "Armor Shop" },
    bank:       { src: "images/bank.gif",       alt: "First Federal Bank" },
    barracks:   { src: "images/barracks.gif",   alt: "Barracks" }
  },

  get(scene) {
    const entry = this.locationFiles[scene];
    if (!entry) return "";
    return `<img class="tl-scene-img" src="${entry.src}" alt="${entry.alt}">`;
  },

  getTitleBanner() {
    return `<img class="tl-logo-img" src="images/logo.gif" width="450" height="200" alt="Terran Legacy Classic">`;
  }
};
