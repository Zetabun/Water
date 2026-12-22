export const areas = [
  // Region, gate depth, survey, tank size, tank cost, toll, working material, ore per pack, water, HP scale
  ["Dry Quarry", 10, 12, 100, 0, 0, "stone", 0, 20, 1],
  ["Limestone Caverns", 25, 20, 250, 60, 12, "copper", 3, 16, 1],
  ["Copper Hollow", 50, 32, 500, 6, 10, "bar", 4, 13, 1],
  ["Flooded Caves", 75, 48, 1000, 8, 15, "steel", 3, 12, 1],
  ["Pressure Fault", 100, 72, 2500, 20, 30, "steel", 5, 20, 1],
  ["Crystal Grotto", 150, 120, 10000, 240, 480, "lenses", 4, 280, 75],
  ["Fungal Depths", 250, 180, 50000, 720, 1440, "rods", 4, 800, 100],
  ["Frozen Aquifer", 400, 240, 250000, 1440, 2880, "salt", 4, 4000, 140],
  ["Magma Chambers", 600, 360, 1500000, 2880, 5760, "plates", 4, 20000, 180],
  ["Sunken Ruins", 900, 480, 6000000, 5760, 11520, "rivets", 4, 80000, 220],
  ["Abyssal Trench", 1250, 600, 30000000, 8400, 16800, "bells", 4, 320000, 255],
  ["Void Caverns", 2000, 800, 150000000, 24000, 48000, "pins", 4, 2000000, 300],
  ["Primordial Ocean", Infinity, 900, 150000000, 0, 0, "gold", 4, 2000000, 350],
];
export const minerals = [
  "Slate|Sandstone|Flint|Calcite|Dew opal",
  "Chalk|Travertine|Malachite|Selenite|Honey amber",
  "Shale|Marl|Cuprite|Azurite|Fire agate",
  "Mudstone|Tufa|Hematite|Aquamarine|Pearlstone",
  "Basalt|Serpentine|Magnetite|Fluorite|Storm quartz",
  "Quartzite|Rose quartz|Beryl|Amethyst|Star sapphire",
  "Peatstone|Root jasper|Bog iron|Spore opal|Moon truffle",
  "Moraine|Blue ice|Cryolite|Frostspar|Glacier heart",
  "Scoria|Pumice|Chalcopyrite|Obsidian|Sunstone",
  "Reef limestone|Shell marble|Verdigris bronze|Sea glass|Tide opal",
  "Black shale|Barite|Manganese nodule|Deep spinel|Lantern pearl",
  "Echo slate|Ribbon gneiss|Phase iron|Mirror beryl|Eclipse geode",
  "Worldstone|Coral agate|Native gold|Dawn diamond|Origin opal",
].flatMap((r) => r.split("|"));
export const health = [
  [2, 2, 3, 4, 5],
  [4, 5, 6, 7, 9],
  [12, 14, 18, 21, 27],
  [32, 36, 45, 50, 64],
  [48, 54, 64, 72, 90],
];
export const shares = [
  [50, 25, 15, 8, 2],
  [45, 30, 15, 8, 2],
  [40, 25, 20, 12, 3],
  [44, 30, 15, 8, 3],
  [38, 25, 25, 10, 2],
];
export const labels = {
  stone: "stone",
  copper: "copper ore",
  bar: "copper bars",
  iron: "iron ore",
  steel: "iron bars",
  gems: "gems",
  water: "water",
  samples: "samples",
  fragments: "fragments",
  pearls: "pearls",
  lenses: "lens blanks",
  rods: "trellis rods",
  salt: "coolant salt",
  plates: "boiler plates",
  rivets: "rivets",
  bells: "bell plates",
  pins: "bridge pins",
  gold: "atlas gold",
  notes: "notes",
  rubbings: "rubbings",
  bundles: "bundles",
};
export const raw = (i) =>
  i === 1 || i === 2 ? "copper" : i === 3 || i === 4 ? "iron" : areas[i][6];
export const towns = [
  "Spring",
  "Meadow",
  "Pond",
  "Grove",
  "River Town",
  "Wetlands",
  "Great Lake",
  "Delta",
];
export const thresholds = [60, 210, 510, 1110, 2610, 10000, 100000, 1000000];
export const projects = [
  [["Waterwheel", "Permanent drill"]],
  [
    ["Reed beds", "+15% water"],
    ["Timber stand", "+30% forge speed"],
  ],
  [
    ["Hatchery", "Ore every 4 shells"],
    ["Survey pier", "More samples"],
  ],
  [
    ["Orchard", "Longer overdrive"],
    ["Sawmill", "Faster auto forge"],
  ],
  [
    ["Foundry", "Auto smelt ore"],
    ["Cartographer", "More pinned minerals"],
  ],
  [
    ["Filter marsh", "+10% water"],
    ["Reserve", "Faster breeding"],
  ],
  [
    ["Harbour", "40h base offline"],
    ["Tidal mill", "Steady power"],
  ],
  [
    ["Trade port", "Bonus ore"],
    ["Observatory", "Critical chance +5%"],
  ],
];
export const shop = [
  // key, label, effect, icon, cost unit, cost, required depth, max ranks per grade
  [
    ["tip", "Hardened tip", "+1 pick damage", "pick", "stone", 8, 1, 10],
    ["heavy", "Heavy head", "+25% all damage", "hammer", "stone", 40, 10, 5],
    ["edge", "Keen edge", "+2% critical chance", "gem", "stone", 18, 5, 5],
    [
      "prospect",
      "Prospector",
      "Highlight richest ore",
      "lens",
      "copper",
      6,
      15,
    ],
    [
      "fault",
      "Fault finder",
      "6th hit cracks neighbours",
      "split",
      "bar",
      4,
      25,
    ],
    ["assay", "Assay lens", "Critical ore gives +1", "lens", "bar", 6, 35],
    ["split", "Split seam", "Carry excess damage", "split", "steel", 12, 75],
    [
      "perfect",
      "Perfect strike",
      "Every 8th hit crits",
      "gem",
      "steel",
      10,
      80,
    ],
  ],
  [
    ["crank", "Crank drill", "Auto mine • also 10 L", "drill", "stone", 30, 1],
    ["belt", "Drive belt", "+10% drill speed", "gear", "stone", 25, 10, 5],
    ["rig", "Copper rig", "Another drill head", "drill", "bar", 6, 30],
    ["rail", "Rail carriage", "Fourth drill head", "drill", "steel", 10, 65],
    ["turbine", "Turbine", "Overflow boosts drills", "power", "steel", 12, 75],
    ["fly", "Flywheel", "Bank extra power", "forge", "steel", 8, 80],
    ["governor", "Governor", "Faster powered forge", "forge", "steel", 10, 90],
    ["dynamo", "Dynamo", "Power fuels blasts", "power", "steel", 20, 100],
  ],
  [
    ["tray", "Catch tray", "+10% water", "tray", "stone", 20, 1, 5],
    ["tap", "Seam tap", "+1 L from pockets", "water", "copper", 5, 12],
    ["pump", "Pump", "+6 L/min", "pump", "bar", 8, 50],
    ["basket", "Shell basket", "2 shells per ledge", "shell", "stone", 35, 10],
    ["jets", "Scouring jets", "Shells in 5 breaks", "spring", "bar", 5, 25],
    ["sluice", "Sluice", "Show shell progress", "valve", "steel", 6, 55],
    ["twin", "Twin intake", "Double pump flow", "pump", "steel", 10, 75],
    ["wash", "Backwash", "6 shells give a fragment", "shell", "steel", 15, 90],
  ],
];
export const branches = ["Water", "Rocks", "Tech", "Life"];
export const research = [
  [
    ["Porous rock", "Every tenth break yields water."],
    ["Capillary flow", "Water pockets wet a nearby block."],
    ["Check valve", "Keep pressure for 20s after release."],
    ["Closed circuit", "25% cheaper Hydro Blast."],
  ],
  [
    ["Field notes", "Show mineral names on strike."],
    ["Resonance", "Crits crack adjacent tiles."],
    ["Core sampler", "Double pinned field marks."],
    ["Deep survey", "More pinned minerals appear."],
  ],
  [
    ["Shared gearing", "Drills gain 20% of pick damage."],
    ["Sorters", "Choose a drill priority."],
    ["Load balancer", "+15% drill work rate."],
    ["Parallel shafts", "20% more basic ore."],
  ],
  [
    ["Seed bank", "Faster free harvests."],
    ["Reed filters", "+10% crop speed."],
    ["Symbiosis", "Blooms improve pump flow."],
    ["Headwaters", "Every tank gains 3 L/min."],
  ],
];
export const paths = ["Excavator", "Reservoir", "Curator", "Pioneer"];
export const pearlTree = [
  [
    ["Crank drill", "Start with a drill."],
    ["Copper tools", "Start with copper tools."],
    ["Survey maps", "35% shorter known surveys."],
    ["Dual shafts", "Double mapped survey credit."],
  ],
  [
    ["Head start", "Tanks start at least 25% full."],
    ["Tank plans", "Free 250 and 500 L tanks."],
    ["Accumulator", "Keep peak pressure to 40%."],
    ["Cistern", "Start with a full reservoir."],
  ],
  [
    ["Extra slot", "Equip a third relic."],
    ["Mineral memory", "Keep your pin through floods."],
    ["Relic chest", "10 fragments after a flood."],
    ["Curator bonus", "Double relic bonuses."],
  ],
  [
    ["Forge stock", "Start with 8 copper bars."],
    ["Auto build", "Buy basic drill and pick ranks."],
    ["Base camp", "Start after depth 50."],
    ["Deep camp", "Start after depth 100."],
  ],
];
export const relics = [
  ["Brass Float", "Top ledge floods at 70%."],
  ["Split Chisel", "Critical hits also hit the next block."],
  ["Reed Crown", "Every fifth crop grows instantly."],
  ["Tide Opal", "+15% extracted water."],
  ["Cog of Dawn", "+15% drill speed."],
  ["Shell Charm", "Extra ore from shells."],
  ["Prism Eye", "+5% critical chance."],
  ["Beacon", "+20% boat speed."],
  ["Deep Core", "+25% pick damage."],
  ["Old Compass", "Double mineral marks."],
];
export const routes = [
  ["Main channel", 240, 2],
  ["Mud banks", 360, 2],
  ["Crystal narrows", 720, 4],
];
export const boatParts = [
  ["Lantern", 6, "3 buoys grant a gem"],
  ["Shallow keel", 60, "20% faster trips"],
  ["Chart desk", 240, "Double notes"],
  ["Second hull", 600, "Double salvage"],
];
export const fossils = [
  ["Giant salamander", "+3 L/min spring"],
  ["Spiral ammonite", "Shell progress gauge"],
  ["Ironback turtle", "Extra drill impacts"],
];
export const flowers = [
  "Bluebell",
  "River mint",
  "Sun reed",
  "Mist lily",
  "Sail grass",
  "Chalk bloom",
  "Moon lotus",
];
export const pairs = [
  [0, 1],
  [1, 2],
  [0, 2],
  [3, 5],
];
export const rewards = [
  ["Drill rush", "+40% drills for 3 min", "drill"],
  ["Rain vein", "+50% water for 3 min", "rain"],
  ["Prospector", "+1 ore on 4 veins", "iron"],
  ["Spring tide", "12 extra soak marks", "shell"],
  ["Hot forge", "10 bars at 2x speed", "forge"],
  ["Tailwind", "Trip up to 3 min faster", "sail"],
  ["Soft rain", "Two free garden batches", "spring"],
  ["Fine brush", "Two extra fossil clues", "brush"],
];
export const tierCost = [1, 3, 6, 10];
export const iconFor = (i) => ["rock", "soft", "copper", "aqua", "gem"][i % 5];
export const fmt = (n) =>
  Math.abs(n) < 10000
    ? String(Math.floor(n))
    : Math.abs(n) < 1e6
      ? +(n / 1e3).toFixed(1) + "k"
      : Math.abs(n) < 1e9
        ? +(n / 1e6).toFixed(1) + "M"
        : +(n / 1e9).toFixed(1) + "B";
export const clock = (n) => {
  const sec = Math.ceil(Math.max(0, n));
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
};
