import {
  PHOTON_CHARACTERS,
  type PhotonCharacterKey,
} from "./photon-fury-rules";
export const PHOTON_BOX_COST = 200;
/** Independent rarity/type rolls; duplicate ownership never changes these odds. */
export const PHOTON_BOX_ODDS = {
  traditional: [48, 29, 23],
  twoBonusCharacters: 35,
  rush: [41, 33, 26],
  strategic: [57, 32, 11],
  wild: [26, 18, 11, 45],
  skins: [2, 52, 34, 8, 3, 1],
  partC: [71, 27, 2],
  themes: [4000, 3000, 1520, 1120, 330, 30],
} as const;
export const PHOTON_SKIN_TIERS = ["simplistic", "intermediate", "pro", "ascendant", "divine", "immortal"] as const;
export type PhotonSkinTier = (typeof PHOTON_SKIN_TIERS)[number];
export type PhotonThemeRarity =
  "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
const SKIN_SIGNATURES: Record<PhotonCharacterKey, readonly [string, string, string, string, string]> = {
  photon_magician: ["Arcane Apprentice", "Holo Illusionist", "Astral Sovereign", "#bd80ff", "✧"],
  photon_tick: ["Quartz Clockwork", "Chrono Pilot", "Eternal Hour", "#a8e5ff", "◷"],
  photon_trumpet: ["Brass Cadet", "Solar Fanfare", "Golden Anthem", "#ffe073", "♬"],
  photon_saxophone: ["Copper Session", "Midnight Solo", "Celestial Jazz", "#ffad61", "♪"],
  photon_wizard: ["Rune Walker", "Portal Adept", "Cosmic Archmage", "#7f9bff", "⌁"],
  photon_nuclear: ["Isotope Suit", "Fusion Reactor", "Stellar Detonation", "#d5ff54", "☢"],
  photon_burner: ["Ember Suit", "Plasma Inferno", "Phoenix Corona", "#ff7660", "♨"],
  photon_bull: ["Iron Horn", "Titan Charger", "Nebula Minotaur", "#ffba83", "⋔"],
  photon_bluff: ["Decoy Suit", "Mirror Operator", "Quantum Mirage", "#64e4c3", "◇"],
  photon_magnet: ["Polar Coat", "Flux Commander", "Gravity Sovereign", "#fa83df", "⊂"],
  photon_bear: ["Alloy Cub", "Ursine Sentinel", "Aurora Guardian", "#d8c6a4", "✦"],
  photon_wrench: ["Chrome Mechanic", "Circuit Architect", "Divine Machine", "#86c5db", "⚙"],
  photon_bell: ["Silver Chime", "Resonance Halo", "Empyrean Peal", "#fff0a1", "♧"],
  photon_static: ["Ion Spark", "Storm Conductor", "Thunder Ascendant", "#eaff88", "ϟ"],
  photon_oyster: ["Pearl Shell", "Iridescent Reef", "Galactic Pearl", "#f5b7e3", "◉"],
  photon_spade: ["Carbon Suit", "Obsidian Dealer", "Astral Ace", "#c9a0ff", "♠"],
};
type NewLook = readonly [name: string, color: string];
type SkinSet = readonly [string, string, NewLook, NewLook, NewLook, NewLook, NewLook, NewLook];

// The first two entries name the preserved ascendant and immortal looks.
// The following six keep their existing inventory keys with new artwork.
const SKIN_SETS: Record<PhotonCharacterKey, SkinSet> = {
  photon_magician: ["Curtain Call", "Endless Encore",
    ["Silk Lapel", "#795bc4"], ["Velvet Deck", "#bd184c"], ["Spotlight Trick", "#ffe17d"],
    ["Silver Sleight", "#c2def9"], ["Opera Glass", "#f779d7"], ["Vanishing Act", "#6948aa"]],
  photon_tick: ["Sidereal Dial", "Beyond Midnight",
    ["Second Hand", "#bec6cd"], ["Rose Quartz", "#d58489"], ["Escapement", "#ad7d38"],
    ["Blue Pendulum", "#287caa"], ["Sundial", "#fbdf86"], ["Time Fracture", "#43ecd2"]],
  photon_trumpet: ["Parade Marshal", "Last Reveille",
    ["Practice Mute", "#d49942"], ["Brass Section", "#bd810d"], ["Procession", "#c24c3b"],
    ["Silver Valves", "#d2e5ed"], ["High Note", "#ffe783"], ["New Dawn", "#ff78a6"]],
  photon_saxophone: ["Blue Room", "Infinite Coda",
    ["Reed Case", "#8a583a"], ["Brushed Copper", "#cd7245"], ["Afterhours", "#3e76bb"],
    ["Violet Chord", "#b773e9"], ["Gold Standard", "#e9ce83"], ["Moonlit Jam", "#70d2ca"]],
  photon_wizard: ["Moon Glyph", "Astral Passage",
    ["First Light", "#94a5ee"], ["Wayfinder", "#58c6af"], ["Starglass", "#77aae9"],
    ["Hex Window", "#ed8caf"], ["Ivory Sigil", "#faf1de"], ["Open Portal", "#b486f3"]],
  photon_nuclear: ["Critical Mass", "Heat Death",
    ["Coveralls", "#97aa66"], ["Containment", "#f2cd3d"], ["Control Rod", "#e07543"],
    ["Blue Core", "#6fe9f6"], ["Lead Shield", "#bdb2ea"], ["Cherenkov", "#4d89ff"]],
  photon_burner: ["Sunflare", "Forever Flame",
    ["Kiln Ash", "#a37362"], ["Banked Flame", "#ef7539"], ["Cinderwake", "#fdac5b"],
    ["Lava Plate", "#f2515c"], ["White Heat", "#fff0a8"], ["Blue Combustion", "#72d9ff"]],
  photon_bull: ["Brass Stampede", "Unbroken Charge",
    ["Rawhide", "#a76b46"], ["Ironbound", "#adb5be"], ["Red Arena", "#d75956"],
    ["Bronze Crest", "#da963f"], ["White Horns", "#eed7a5"], ["Comet Charge", "#e092fa"]],
  photon_bluff: ["Smokescreen", "Infinite Double",
    ["Masked Linen", "#717e8d"], ["False Edge", "#5bb3c4"], ["Refraction", "#8f81ed"],
    ["Split Screen", "#f181a0"], ["Ghost Plate", "#d6ede0"], ["Double Take", "#39e6d9"]],
  photon_magnet: ["Northern Flux", "Event Horizon",
    ["Iron Filings", "#ae99a1"], ["Northstar", "#d7759e"], ["Compass Rose", "#63b9d3"],
    ["Split Pole", "#fc746e"], ["Field Lines", "#9af272"], ["Gravity Well", "#ab89ff"]],
  photon_bear: ["Ice Lantern", "Northern Lights",
    ["Snow Coat", "#d8d3c3"], ["Winterwatch", "#99c4e5"], ["Frost Claw", "#65e0f2"],
    ["Copper Den", "#e1a273"], ["Ivory Peak", "#fff2bf"], ["Polar Night", "#a193f1"]],
  photon_wrench: ["Machine Shop", "Perpetual Motion",
    ["Workwear", "#6476a6"], ["Rivet Line", "#ffa85a"], ["Blueprint", "#5baeff"],
    ["Socket Set", "#94ceb8"], ["Titanium", "#e4e4f4"], ["Foundry Core", "#e1826e"]],
  photon_bell: ["Dawn Toll", "Unending Peal",
    ["Braided Rope", "#9b846c"], ["Copper Carillon", "#d28750"], ["Eveningstar", "#a2b1fb"],
    ["Overtone", "#f1badd"], ["Gilded Dome", "#ffdf78"], ["Crystal Sound", "#80e5e9"]],
  photon_static: ["Lightning Cage", "Unbound Storm",
    ["Rubber Coat", "#829aa0"], ["Charge Pack", "#f0d74d"], ["Stormglass", "#7ad9ff"],
    ["Forked Flash", "#b38bfc"], ["Ball Lightning", "#adfc89"], ["Polar Strike", "#eef9ff"]],
  photon_oyster: ["Tidal Palace", "Abyssal Pearl",
    ["Sand Dollar", "#bb8e73"], ["Shallow Pool", "#62babb"], ["Moonreef", "#db98c8"],
    ["Shell Mosaic", "#a3a7ef"], ["Opal Fan", "#c3f9d7"], ["Deep Glow", "#5278ef"]],
  photon_spade: ["Table Stakes", "Last Hand",
    ["Felt Jacket", "#658575"], ["Nightdeal", "#9d85bd"], ["Marked Cards", "#bd5a64"],
    ["Black Velvet", "#8f9fd2"], ["House Lights", "#f8ce88"], ["Royal Flush", "#dc80f2"]],
};

export interface PhotonSkin {
  key: string;
  character: PhotonCharacterKey;
  tier: PhotonSkinTier;
  name: string;
  color: string;
  emblem: string;
  description: string;
  variant?: number;
}

const legacyTiers = PHOTON_SKIN_TIERS.slice(1);
const finishDescriptions = {
  simplistic: "Solid-color suit",
  intermediate: "Split-color panels with a diagonal sash",
  pro: "Segmented plates and a crossed chest pattern",
  ascendant: "Faceted plating and a luminous shoulder mantle",
  divine: "Polished enamel and a floating crest",
  immortal: "Holographic panels and a sparkling orbit",
};

export const PHOTON_SKINS: readonly PhotonSkin[] = (
  Object.keys(PHOTON_CHARACTERS) as PhotonCharacterKey[]
).flatMap((character) => {
  const [intermediate, pro, divine, color, emblem] = SKIN_SIGNATURES[character];
  const [ascendant, immortal, ...newLooks] = SKIN_SETS[character];
  const legacyNames = { intermediate, pro, ascendant, divine, immortal };
  const legacy = legacyTiers.map((tier) => ({
    key: `${character}_${tier}`, character, tier,
    name: legacyNames[tier as keyof typeof legacyNames], color, emblem,
    description: `${finishDescriptions[tier]}. Cosmetic only.`,
  }));
  const remade = PHOTON_SKIN_TIERS.map((tier, index) => {
    const [name, color] = newLooks[index];
    return {
      key: tier === "simplistic" ? `${character}_simplistic` : `${character}_${tier}_2`,
      character, tier, name, color, emblem, variant: tier === "simplistic" ? 0 : 2,
      description: `${finishDescriptions[tier]}. Cosmetic only.`,
    };
  });
  return [remade[0], ...legacy.flatMap((look, index) => [look, remade[index + 1]])];
});
const THEME_SPECS = [
  ["cobalt", "Cobalt Circuit", "common", "#091b31", "#41d9ff", "#18587a", "circuit", 24],
  ["hangar", "Orbital Hangar", "common", "#152027", "#94ffa2", "#405965", "deck", 31],
  ["terminal", "Neon Terminal", "common", "#181025", "#fa8bff", "#544077", "bars", 38],
  ["reactor", "Reactor Core", "uncommon", "#17270f", "#d0ff43", "#547a17", "vents", 45],
  ["polar", "Polar Array", "uncommon", "#132532", "#e0faff", "#4588ad", "shards", 52],
  ["sunset", "Solar Dock", "uncommon", "#32141c", "#ffa474", "#9f4159", "beams", 59],
  ["abyss", "Abyssal Relay", "rare", "#050d25", "#686bff", "#373484", "rings", 66],
  ["quartz", "Quantum Quartz", "rare", "#251334", "#e6b7ff", "#895bc2", "facets", 73],
  ["mars", "Martian Outpost", "rare", "#301b16", "#ff7549", "#8d4634", "dunes", 80],
  ["storm", "Tesla Storm", "epic", "#111133", "#bde8ff", "#634de0", "bolts", 28],
  ["void", "Void Cathedral", "epic", "#160c23", "#f647e9", "#61235b", "arches", 35],
  ["garden", "Bio-Neon Garden", "epic", "#06231e", "#47ffc8", "#178662", "leaves", 42],
  ["nova", "Supernova Station", "legendary", "#35100d", "#ffe35a", "#ec542a", "rays", 49],
  ["chrono", "Chronosphere", "legendary", "#161e36", "#77ffef", "#896cff", "dials", 56],
  ["prism", "Prism Citadel", "legendary", "#242037", "#fff4f9", "#ff71c9", "prism", 63],
  ["singularity", "Singularity", "mythic", "#020207", "#e8d6ff", "#7140ce", "rings", 70],
  ["celestial", "Celestial Engine", "mythic", "#101735", "#ffe6a0", "#5c92d9", "stars", 77],
  ["arcade", "Arcade Atrium", "common", "#122420", "#65f5bd", "#40756b", "checks", 25],
  ["tidal", "Tidal Generator", "uncommon", "#081d35", "#5ce2ff", "#276c8a", "waves", 32],
  ["blossom", "Ion Blossom", "rare", "#32102e", "#ffb4e9", "#9c477e", "petals", 39],
  ["eclipse", "Eclipse Observatory", "epic", "#100c22", "#ffb24c", "#684c9c", "eclipse", 46],
  ["aurora", "Aurora Palace", "legendary", "#07242d", "#cdffd9", "#9575ec", "ribbons", 53],
  ["infinity", "Infinity Spire", "mythic", "#090722", "#f4dfff", "#d96bff", "hologram", 60],
  ["elysium", "Elysium Gate", "mythic", "#211d06", "#fff7a2", "#b6a9ef", "sunburst", 67],
  ["switchyard", "Switchyard Nine", "common", "#071c14", "#88fbb0", "#285e43", "rails", 74],
  ["harbor", "Starlight Harbor", "common", "#09152c", "#c8d7ff", "#4c5796", "stars", 81],
  ["tram", "Moon Tram Depot", "common", "#151c28", "#f9e6ca", "#677586", "ties", 29],
  ["market", "Night Market", "common", "#250f20", "#ffb784", "#a14665", "stalls", 36],
  ["relay_deck", "Relay Deck", "common", "#202212", "#e1f2aa", "#7b824d", "bars", 43],
  ["orchard", "Plasma Orchard", "uncommon", "#280d26", "#f08dfc", "#893967", "leaves", 50],
  ["greenhouse", "Orbital Greenhouse", "uncommon", "#092515", "#c3ff93", "#3d7b38", "grid", 57],
  ["foundry", "Violet Foundry", "uncommon", "#805baa", "#9cffb0", "#b080ea", "chevrons", 64],
  ["reservoir", "Ion Reservoir", "uncommon", "#082234", "#78e9df", "#1e735f", "waves", 71],
  ["courtyard", "Satellite Courtyard", "uncommon", "#151a35", "#ffb9eb", "#66508e", "rings", 78],
  ["spectrum", "Spectrum Causeway", "rare", "#171429", "#ffe1ff", "#a459b8", "prism", 26],
  ["hollow", "Crystal Hollow", "rare", "#0e242b", "#bcfffb", "#689cac", "facets", 33],
  ["turbine", "Aurora Turbine", "rare", "#0a2532", "#c1ffe5", "#538ce6", "ribbons", 40],
  ["vault", "Magnetic Vault", "rare", "#291827", "#ffb8d1", "#834f7e", "poles", 47],
  ["catwalk", "Lunar Catwalk", "rare", "#151922", "#e4ecff", "#697585", "rails", 54],
  ["tesseract", "Tesseract Hall", "epic", "#140f30", "#aeb9ff", "#6a4bca", "cubes", 61],
  ["supercell", "Supercell Lab", "epic", "#182434", "#feffa6", "#50a5b4", "bolts", 68],
  ["geode", "Living Geode", "epic", "#20162a", "#fbc8fe", "#9971a8", "facets", 75],
  ["spire", "Thunder Spire", "epic", "#122038", "#afecff", "#356bc8", "bolts", 82],
  ["equinox", "Equinox Pavilion", "epic", "#271522", "#ffd4a1", "#8a5a65", "beams", 30],
  ["solstice", "Solstice Crown", "legendary", "#311b1c", "#ffc985", "#a85349", "sunburst", 37],
  ["meridian", "Celestial Meridian", "legendary", "#12231e", "#affff4", "#467a70", "arcs", 44],
  ["heliosphere", "Heliosphere", "legendary", "#3a190c", "#ffe7a1", "#d66b34", "rays", 51],
  ["parallax", "Parallax Palace", "legendary", "#17152d", "#f0a9fa", "#6d4fa9", "parallax", 58],
  ["firmament", "Glass Firmament", "legendary", "#122432", "#e2fafe", "#5b82a4", "panes", 65],
  ["eventide", "Eventide Nexus", "mythic", "#201225", "#ffabdc", "#8a4194", "stars", 72],
  ["genesis", "Genesis Well", "mythic", "#25162d", "#dba6ff", "#a7606f", "eclipse", 79],
  ["omnidrome", "Omnidrome", "mythic", "#0d2530", "#b0ffef", "#b16ade", "hologram", 27],
  ["eternity", "Eternity Fold", "mythic", "#270e29", "#f9d6ff", "#7e51e5", "folds", 34],
  ["zenith", "Zenith Beyond", "mythic", "#121d37", "#e6fff0", "#b77fe7", "sunrise", 41],
] as const;

export const PHOTON_THEMES = THEME_SPECS.map(([id, name, rarity, floor, glow, accent, motif, scale]) => ({
  key: `photon_theme_${id}`, name, rarity, floor, glow, accent, motif, scale,
}));

export const DEFAULT_PHOTON_THEME = {
  key: "default",
  name: "Laserdrome",
  rarity: "default",
  floor: "#030504",
  glow: "#53ff93",
  accent: "#0d3b20",
  motif: "deck",
  scale: 54,
} as const;

export type PhotonTheme = typeof DEFAULT_PHOTON_THEME | (typeof PHOTON_THEMES)[number];

export function photonThemeStyle(theme: PhotonTheme) {
  return {
    "--photon-floor": theme.floor,
    "--photon-glow": theme.glow,
    "--photon-accent": theme.accent,
    "--photon-pattern-scale": `${theme.scale}px`,
  };
}
export type PhotonBoxItem = {
  kind: "character" | "skin" | "theme" | "gems" | "stardust";
  key: string;
  amount?: number;
  part: "A" | "B" | "C";
};
const keys = Object.keys(PHOTON_CHARACTERS) as PhotonCharacterKey[];
const rarities: PhotonThemeRarity[] = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "mythic",
];
const unit = (random: () => number) => {
  const n = random();
  if (!Number.isFinite(n) || n < 0 || n >= 1)
    throw new Error("Invalid box roll");
  return n;
};
const index = (length: number, random: () => number) => Math.floor(unit(random) * length);
const pick = (values: readonly string[], random: () => number) =>
  values[index(values.length, random)];
const weighted = (
  names: readonly string[],
  weights: readonly number[],
  random: () => number,
) => {
  const total = weights.reduce((a, b) => a + b, 0);
  const roll = unit(random);
  let cumulative = 0;
  for (let i = 0; i < names.length; i++) {
    cumulative += weights[i];
    if (roll < cumulative / total) return names[i];
  }
  throw new Error("Invalid box odds");
};
export const rollPhotonSkin = (
  random: () => number,
  intermediateOnly = false,
  part: "B" | "C" = "B",
): PhotonBoxItem => ({
  kind: "skin",
  part,
  key: (()=>{const character=pick(keys,random),tier=intermediateOnly?"simplistic":weighted(PHOTON_SKIN_TIERS,PHOTON_BOX_ODDS.skins,random);return pick(PHOTON_SKINS.filter(s=>s.character===character&&s.tier===tier).map(s=>s.key),random);})(),
});
export const rollPhotonMysteryBox = (
  random: () => number = Math.random,
): PhotonBoxItem[] => {
  const results: PhotonBoxItem[] = [
    {
      kind: "character",
      part: "A",
      key: weighted(
        ["photon_tick", "photon_trumpet", "photon_saxophone"],
        PHOTON_BOX_ODDS.traditional,
        random,
      ),
    },
  ];
  const twoCharacters = unit(random) < PHOTON_BOX_ODDS.twoBonusCharacters / 100;
  const categories = ["rush", "strategic", "wild"];
  for (let i = 0; i < (twoCharacters ? 2 : 1); i++) {
    const category = categories.splice(index(categories.length, random), 1)[0];
    const key =
      category === "rush"
        ? weighted(
            ["photon_bull", "photon_nuclear", "photon_burner"],
            PHOTON_BOX_ODDS.rush,
            random,
          )
        : category === "strategic"
          ? weighted(
              ["photon_wrench", "photon_bear", "photon_magnet"],
              PHOTON_BOX_ODDS.strategic,
              random,
            )
          : weighted(
              ["photon_oyster", "photon_static", "photon_spade", "skin"],
              PHOTON_BOX_ODDS.wild,
              random,
            );
    results.push(key === "skin" ? rollPhotonSkin(random) : { kind: "character", key, part: "B" });
  }
  for (let i = 0; i < (twoCharacters ? 1 : 2); i++) results.push(rollPhotonSkin(random));
  const c = unit(random);
  if (c < PHOTON_BOX_ODDS.partC[0] / 100)
    for (let i = 0; i < 2; i++) {
      const rarity = weighted(
        rarities,
        PHOTON_BOX_ODDS.themes,
        random,
      );
      results.push({
        kind: "theme",
        part: "C",
        key: pick(
          PHOTON_THEMES.filter((t) => t.rarity === rarity).map((t) => t.key),
          random,
        ),
      });
    }
  else if (c < (PHOTON_BOX_ODDS.partC[0] + PHOTON_BOX_ODDS.partC[1]) / 100) results.push(rollPhotonSkin(random, true, "C"));
  else results.push({ kind: "stardust", key: "stardust_85", amount: 85, part: "C" });
  return results;
};
/** All owned character/skin/theme duplicates return the same 10 Gems. */
export const photonDuplicateGems = (kind: PhotonBoxItem["kind"], part: PhotonBoxItem["part"] = "B") => {
  void part; // Kept for receipt compatibility; refunds no longer depend on part.
  return ["skin", "character", "theme"].includes(kind) ? 10 : 0;
};

/** Mirrors the atomic SQL receipt, including duplicates within this same box. */
export const settlePhotonMysteryBox = (items: readonly PhotonBoxItem[], existingKeys: readonly string[]) => {
  const owned = new Set(existingKeys);
  let gems = 0, stardust = 0;
  const results = items.map((item) => {
    const currency = item.kind === "gems" || item.kind === "stardust";
    const isNew = currency || !owned.has(item.key);
    const duplicateGems = currency || isNew ? 0 : photonDuplicateGems(item.kind, item.part);
    if (isNew && !currency) owned.add(item.key);
    gems += item.kind === "gems" ? item.amount ?? 0 : duplicateGems;
    if (item.kind === "stardust") stardust += item.amount ?? 0;
    return { ...item, is_new: isNew, duplicate_gems: duplicateGems };
  });
  return { results, gems, stardust, ownedKeys: [...owned] };
};
