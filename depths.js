import { areas, minerals, raw } from "./data.js?v=0.10.0";
export const names = [
  "Sunstreak|Honey quartz|Amber lily|Crown topaz|Tear of dawn",
  "Dolomite|Jade lace|Verdant eye|Spring emerald|Gaia seed",
  "Chrysocolla|Bronze rose|Wire silver|Phoenix coil|Solar core",
  "Blue lace|Azur pearl|Cave coral|Tidal prism|Moonwell",
  "Black glass|Thunder egg|Volt ruby|Pressure prism|Storm heart",
  "Kunzite|Iolite|Prism rose|Royal diamond|Spectrum star",
  "Moss agate|Spore amber|Ghost cap|Fae crystal|Life bloom",
  "Blue halite|Frost opal|Snowflake|Aurora shard|Winter sun",
  "Fire quartz|Pyrope|Lava bloom|Dragon glass|Inferno seed",
  "Gilded tile|Shell jade|Temple eye|Sunken crown|Oracle tear",
  "Ink pearl|Blue flame|Trench lily|Leviathan eye|Midnight sun",
  "Shadow ore|Cosmic dust|Nova prism|Dark star|Singularity",
  "Tide glass|Stellar salt|Elder pearl|Infinity stone|First light",
].flatMap((r, b) => [...minerals.slice(b * 5, b * 5 + 5), ...r.split("|")]);
export const grades = [0, 0, 0, 1, 2, 1, 2, 3, 4, 5];
export const rarity = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
];
export const colors = [
  "#e1dacf",
  "#80edab",
  "#67cdff",
  "#d78aff",
  "#ffcd55",
  "#ff719e",
];
export const machines = [
  ["Ancient Crusher", 50, "Breaks one extra rock every 30 drill strikes."],
  ["Water Condenser", 100, "Distils routed water. One unit costs 100 L."],
  ["Resonance Engine", 150, "+10% rare and crystal odds."],
  ["Ancient Excavator", 250, "Unlocks a background shaft and its upgrades."],
  [
    "Chrono Engine",
    400,
    "+1h offline up to 48h and +5% boat and garden speed.",
  ],
  [
    "Abyssal Reactor",
    600,
    "Converts routed water to energy. 300 L per charge.",
  ],
  ["World Engine", 1000, "Turn ancient water into permanent world levels."],
];
export const encounters = [
  ["Giant Geode", "Split the shell for 5 gems."],
  ["Ancient Vault", "Unlock 2 blueprints and a gear drop."],
  ["Crystal Heart", "Recover a local Epic crystal."],
  ["Lost Reservoir", "Fill the tank and gain 2 ancient water."],
  ["Sleeping Golem", "Salvage 6 components."],
  ["Golden Motherlode", "Double stone for 90 seconds."],
  ["Abyssal Pearl", "Bank a Pearl and 1 ancient water."],
];
export const bosses = [
  "Quarry ram",
  "Lime guardian",
  "Copper king",
  "Reef crab",
  "Storm titan",
  "Prism queen",
  "Spore giant",
  "Glacier wolf",
  "Magma wyrm",
  "Ruined sentinel",
  "Deep squid",
  "Void watcher",
  "First leviathan",
];
export const events = [
  ["Crystal Bloom", "+25% rare and crystal odds"],
  ["Monsoon", "+20% rock water"],
  ["Ancient Awakening", "Double rock component drops"],
  ["Treasure Tide", "+10 points to Iron or better Drift Chests"],
  ["Wildlife Migration", "+20% wildlife gift speed"],
  ["Seismic Activity", "Double encounter chance"],
];
export const presets = [
  ["Storage", 0, 0, 0, 0, 100],
  ["Mining", 10, 10, 40, 25, 15],
  ["Restoration", 35, 35, 5, 5, 20],
  ["Production", 10, 10, 25, 45, 10],
  ["Overnight", 30, 20, 20, 20, 10],
];
export const routes = ["Gardens", "Wildlife", "Machinery", "Distil", "Storage"];

export const lessons = [
  [
    0,
    "Find the water",
    "Hold a blue seam to mine it. Water collects below. At 25% pressure your drills speed up. Save a full tank for the gate.",
    "waterInfo",
  ],
  [
    5,
    "Scout the quarry",
    "Look for bright crystal inclusions. Collect ten minerals in a biome to increase local damage.",
    "atlas",
  ],
  [
    10,
    "Restore the Spring",
    "Send water through gates to rebuild the surface. The Spring gives you a permanent drill.",
    "go:Surface",
  ],
  [
    15,
    "Meet the guardians",
    "Tap the glowing weak point for triple progress. Every rock helps, even while away.",
    "dex",
  ],
  [
    25,
    "Smelt your ore",
    "Queue four ore per bar. Use bars for tools and pumps. Keep some for gates.",
    "go:Forge",
  ],
  [
    50,
    "Repair the Crusher",
    "Defeat guardians, dig fossils and send expeditions for parts. Restored machines survive floods.",
    "machines",
  ],
  [
    75,
    "Prepare for pressure",
    "Install the turbine before gate 100. Watch the water gauge to keep your drills fast.",
    "depth",
  ],
  [
    100,
    "Distil your overflow",
    "Build the Condenser and set the water split. Only incoming surface water is routed. Your gate tank is safe.",
    "network",
  ],
  [
    150,
    "Awaken equipment",
    "Upgrade a design to level 5, then consume a spare and rare materials for permanent stars.",
    "gear",
  ],
  [
    250,
    "Start a second shaft",
    "Restore the Excavator, select a visited biome and collect its output here.",
    "shafts",
  ],
  [
    400,
    "Control time",
    "Repair the Chrono Engine for longer absences and faster background activities.",
    "machines",
  ],
  [
    600,
    "Generate power",
    "Route water to machinery after restoring the Reactor. Spend charges for overdrive.",
    "network",
  ],
  [
    1000,
    "Power the world",
    "Turn ancient water into world levels. Each level permanently boosts drills and water.",
    "machines",
  ],
];
const zeros = (n) => Array(n).fill(0);
export const day = () => Math.floor(Date.now() / 86400000);
export const event = (s) =>
  s.record >= 10 ? Math.floor((s.treasure.day + 3) / 7) % 6 : -1;
const rng = (d) =>
  (d.seed = (Math.imul(d.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const shaft = () => ({
  zone: 0,
  levels: zeros(6),
  stock: zeros(10),
  progress: 0,
  water: 0,
  ore: 0,
  focus: 0,
  auto: 0,
});
export function migrate(s) {
  if (s.deep) return s;
  const counts = names.map((_, i) =>
    i % 10 < 5 ? s.marks[Math.floor(i / 10) * 5 + (i % 10)] || 0 : 0,
  );
  s.deep = {
    seed: (s.seed ^ 743675) >>> 0,
    counts,
    stock: counts.slice(),
    level: zeros(7),
    drive: zeros(7),
    parts: 0,
    plans: 0,
    salvage: 0,
    pure: 0,
    energy: 0,
    ancient: 0,
    flow: [0, 0, 0, 0, 100],
    banks: zeros(4),
    power: 0,
    world: 0,
    minute: 0,
    over: 0,
    rush: 0,
    wish: -1,
    wishCount: 0,
    stars: zeros(56),
    crew: [shaft(), shaft()],
    wins: zeros(20),
    target: -1,
    zone: 0,
    hp: 0,
    max: 0,
    weak: 0,
    strikes: 0,
    breaks: 0,
    pity: 0,
    calendar: 0,
    last: -1,
    medals: 0,
    noShop: 0,
    bought: 0,
    drills: 0,
    lifetime: s.total,
    heart: 0,
    skin: 0,
    drillSound: 1,
    shop: -1,
  };
  if (s.record >= 50) {
    s.deep.plans = 1;
    s.deep.parts = 4;
    s.deep.salvage = Math.floor(s.trips / 3);
  }
  return s;
}
const list = (a, n, max = 1e15) =>
  Array.isArray(a) &&
  a.length === n &&
  a.every((v) => Number.isInteger(v) && v >= 0 && v <= max);
export function valid(s) {
  const d = s.deep;
  return (
    !!d &&
    [
      "parts",
      "plans",
      "salvage",
      "pure",
      "energy",
      "ancient",
      "power",
      "world",
      "minute",
      "over",
      "rush",
      "strikes",
      "breaks",
      "pity",
      "calendar",
      "medals",
      "lifetime",
      "heart",
      "drills",
      "wishCount",
      "max",
      "hp",
    ].every((k) => Number.isFinite(d[k]) && d[k] >= 0) &&
    [
      "weak",
      "target",
      "zone",
      "shop",
      "wish",
      "seed",
      "last",
      "drillSound",
      "bought",
      "noShop",
      "skin",
    ].every((k) => Number.isSafeInteger(d[k])) &&
    d.weak >= 0 &&
    d.weak < 6 &&
    d.zone >= 0 &&
    d.target >= -1 &&
    d.calendar >= 0 &&
    d.world <= 10 &&
    Object.keys(d).every(
      (k) => typeof d[k] !== "number" || (Number.isFinite(d[k]) && d[k] >= -1),
    ) &&
    list(d.counts, 130) &&
    list(d.stock, 130) &&
    list(d.level, 7, 3) &&
    list(d.drive, 7, 2) &&
    list(d.flow, 5, 100) &&
    d.flow.reduce((a, b) => a + b, 0) === 100 &&
    list(d.stars, 56, 5) &&
    list(d.wins, 20) &&
    d.target < 20 &&
    d.zone < 13 &&
    d.wish < 56 &&
    d.shop < 30 &&
    Array.isArray(d.banks) &&
    d.banks.length === 4 &&
    d.banks.every((x) => Number.isFinite(x) && x >= 0) &&
    d.crew.length === 2 &&
    d.crew.every(
      (c) =>
        list(c.stock, 10) &&
        list(c.levels, 6, 3) &&
        Number.isInteger(c.zone) &&
        c.zone >= 0 &&
        c.zone < 13 &&
        Number.isInteger(c.focus) &&
        c.focus >= 0 &&
        c.focus < 5 &&
        [0, 1].includes(c.auto) &&
        [c.water, c.ore, c.progress].every((x) => Number.isFinite(x) && x >= 0),
    )
  );
}
export const thresholds = (i) =>
  [1, 10, 50, 100, 500, 1000, 10000, 50000].map((n, j) =>
    Math.max(
      j + 1,
      Math.ceil(n / (i % 10 < 5 ? 1 : [1, 2, 5, 25, 100, 500][grades[i % 10]])),
    ),
  );
export const complete = (s, b) =>
  s.deep.counts.slice(b * 10, b * 10 + 10).every(Boolean);
const levels = names.map((_, i) => thresholds(i));
export function mastery(s, b) {
  let n = 0;
  for (let i = b * 10; i < b * 10 + 10; i++)
    if (s.deep.counts[i] >= levels[i][3]) n++;
  return n;
}
export function find(s, id, n = 1) {
  const d = s.deep,
    a = levels[id],
    old = d.counts[id];
  d.stock[id] += n;
  d.counts[id] += n;
  const hit = (j) => old < a[j] && d.counts[id] >= a[j];
  if (id % 10 >= 5) {
    if (hit(1)) s.gems++;
    if (hit(2)) s.samples++;
    if (hit(6)) {
      s.pearls++;
      s.flood.total++;
    }
  }
  if (hit(5)) d.parts += 3;
  if (hit(7)) s.gems += 25;
  if (id % 10 === 9 && !old) d.heart++;
  const extra = (step, start) =>
    Math.max(
      0,
      Math.floor(d.counts[id] / step) - Math.floor(Math.max(old, start) / step),
    );
  d.stock[id] += extra(5, a[4]);
  d.parts += extra(200, a[5]);
}
export function crystal(s, mult = 1) {
  const r = rng(s.deep) / Math.min(3, mult);
  return r < 0.0005
    ? 9
    : r < 0.005
      ? 8
      : r < 0.03
        ? 7
        : r < 0.08
          ? 6
          : r < 0.18
            ? 5
            : 0;
}
export function spawn(s, id, b = s.region) {
  const d = s.deep;
  d.target = id;
  d.zone = b;
  d.hp = d.max = id >= 7 ? 24 + 4 * b : id === 6 ? 45 : 16 + id * 2;
  d.weak = Math.floor(rng(d) * 6);
}
export const cells = [18, 19, 20, 26, 27, 28];
export function encounterName(i) {
  return i < 7 ? encounters[i][0] : bosses[i - 7];
}
export function hit(s, i, manual, grant, addWater) {
  const d = s.deep,
    id = d.target;
  if (id < 0 || d.zone !== s.region) return false;
  const weak = manual && i === cells[d.weak];
  d.hp -= weak ? 3 : 1;
  if (weak || d.hp % 5 === 0) d.weak = Math.floor(rng(d) * 6);
  if (d.hp > 0) return weak;
  d.hp = 0;
  d.target = -1;
  if (!d.wins[id]++) {
    s.gems += 3;
    d.plans++;
  }
  d.parts += 2;
  if (id === 0) s.gems += 5;
  if (id === 1) d.plans += 2;
  if (id === 2) find(s, d.zone * 10 + 7);
  if (id === 3) {
    addWater(s, s.cap);
    d.ancient += 2;
  }
  if (id === 4) d.parts += 6;
  if (id === 5) d.rush = 90;
  if (id === 6) {
    s.pearls++;
    s.flood.total++;
    d.ancient++;
  }
  if (id >= 7) {
    d.ancient++;
    d.plans++;
  }
  if (id === 1 || id >= 7)
    grant(s, Math.floor(rng(d) * 8) * 7 + (rng(d) < 0.1 ? 3 : 2), 1);
  return true;
}
export function recordBase(s, id, n) {
  const b = Math.floor(id / 5);
  const previous = s.marks[id];
  s.marks[id] += n;
  find(s, b * 10 + (id % 5), n);
  const crossed = (n) => previous < n && s.marks[id] >= n;
  if (id !== 18 && crossed(10)) s.gems++;
  if (crossed(50)) s.samples++;
  if (id !== 18 && crossed(100)) s.fragments += 2;
  if (crossed(500)) s.samples += 3;
  if (crossed(1000)) s.fragments += 10;
  if (crossed(10000)) {
    s.pearls++;
    s.flood.total++;
  }
  if (!s.claimed[b] && s.marks.slice(b * 5, b * 5 + 4).every((x) => x > 0)) {
    s.claimed[b] = 1;
    s.samples += 3;
  }
}
export function broken(s, t, b) {
  const d = s.deep;
  if (t.crystal) find(s, b * 10 + t.crystal);
  d.lifetime++;
  if (s.record < 15) return;
  if (++d.breaks % 150 === 0) d.parts += event(s) === 2 ? 2 : 1;
  if (d.breaks % 600 === 0) d.plans++;
  if (d.target >= 0 || s.depth === areas[b][1] || s.depth === areas[b][1] - 1)
    return;
  if (++d.pity >= 550 || rng(d) < (event(s) === 5 ? 0.005 : 0.0025)) {
    const r = rng(d);
    spawn(s, r < 0.01 ? 6 : Math.floor(rng(d) * 6), b);
    d.pity = 0;
  }
}
export const machineCost = (s, i) => {
  const d = s.deep,
    n = d.level[i] + 1,
    zone = [0, 1, 3, 5, 6, 7, 8][i];
  return [
    ["parts", Math.ceil((4 + i * 2) * n * (d.drive[i] === 2 ? 0.7 : 1))],
    ["plans", n],
    ["mineral", n * 4, 10 * zone + 2],
    ...(i >= 1 ? [["salvage", n]] : []),
    ...(i >= 2
      ? [
          ["pure", n * 3],
          ["rubbings", n],
        ]
      : []),
    ...(i >= 4 ? [["ancient", n]] : []),
  ];
};
export const amount = (s, [k, , id]) =>
  k === "mineral" ? s.deep.stock[id] : k === "rubbings" ? s[k] : s.deep[k];
export function pay(s, items) {
  if (items.some((x) => amount(s, x) < x[1])) return false;
  for (const [k, n, id] of items)
    if (k === "mineral") s.deep.stock[id] -= n;
    else if (k === "rubbings") s[k] -= n;
    else s.deep[k] -= n;
  return true;
}
export function build(s, i, mode) {
  const d = s.deep;
  if (
    !machines[i] ||
    s.record < machines[i][1] ||
    d.level[i] >= 3 ||
    mode !== d.level[i] ||
    !pay(s, machineCost(s, i))
  )
    return false;
  d.level[i]++;
  return true;
}
export function tune(s, i, j) {
  const d = s.deep;
  if (d.level[i] < 2 || ![0, 1, 2].includes(j)) return false;
  d.drive[i] = j;
  return true;
}
export const efficiency = (s, i) =>
  s.deep.level[i]
    ? 1 +
      (s.deep.level[i] - 1) * 0.25 +
      (s.deep.drive[i] === 1 ? 0.25 : 0) +
      (s.deep.over > 0 ? 0.5 : 0) +
      (s.deep.power > 0 ? 0.15 : 0)
    : 0;
export function route(s, n) {
  const d = s.deep;
  if (!d.level[1] || n <= 0) return;
  for (let i = 0; i < 4; i++) {
    let v = Math.min((n * d.flow[i]) / 100, Math.max(0, 50000 - d.banks[i]));
    if (i === 2 && !d.level[5]) v = Math.min(v, Math.max(0, 3000 - d.banks[2]));
    d.banks[i] += v;
    s.pool -= v;
  }
  s.pool = Math.max(0, s.pool);
}
export const ownedShafts = (s) =>
  s.deep.level[3] ? (s.floods >= 15 ? 2 : 1) : 0;
export const capacity = (c) => 120 + 160 * c.levels[4];
export const load = (c) => c.stock.reduce((v, x) => v + x, 0);
export const shaftRate = (s, c) =>
  Math.min(0.6, (0.15 + 0.06 * c.levels[0]) * efficiency(s, 3));
export function collect(s, c, send) {
  if (!load(c)) return false;
  c.stock.forEach((n, i) => {
    if (n) {
      if (i < 5) recordBase(s, 5 * c.zone + i, n);
      else find(s, 10 * c.zone + i, n);
    }
  });
  s[raw(c.zone)] += c.ore;
  send(s, c.water);
  c.stock.fill(0);
  c.ore = c.water = 0;
  return true;
}
export function tick(s, dt, send, rate) {
  const d = s.deep;
  d.rush = Math.max(0, d.rush - dt);
  d.over = Math.max(0, d.over - dt);
  d.power = Math.max(0, d.power - dt);
  if (!d.level.some(Boolean)) return;
  d.minute += dt;
  if (d.minute >= 60) {
    d.minute -= 60;
    for (let i = 0; i < 3; i++)
      if (d.banks[i] >= 10) {
        d.banks[i] -= 10;
        if (i === 0 && s.gardenOn)
          s.plantTime = Math.min(600, s.plantTime + 12);
        if (i === 1)
          s.san.ticks.forEach((x, j) => {
            if (x > 0) s.san.ticks[j] = Math.min(7199, x + 12);
          });
        if (i === 2) d.power = 60;
      }
    for (const [i, j, k, cost] of [
      [3, 1, "pure", 100],
      [2, 5, "energy", 300],
    ]) {
      const costL = d.drive[j] === 2 ? cost * 0.75 : cost;
      const n = Math.min(
        Math.floor(d.banks[i] / costL),
        Math.ceil(efficiency(s, j) * 2),
      );
      d[k] += n;
      d.banks[i] -= n * costL;
    }
  }
  for (let j = 0; j < ownedShafts(s); j++) {
    const c = d.crew[j];
    if (load(c) >= capacity(c)) {
      if (c.auto) collect(s, c, send);
      else continue;
    }
    c.progress += dt * rate * shaftRate(s, c);
    while (c.progress >= 1 && load(c) < capacity(c)) {
      c.progress--;
      const i =
        crystal(s, 1 + c.levels[3] * 0.15) ||
        (rng(d) < 0.05 * c.levels[5] ? c.focus : Math.floor(rng(d) ** 2 * 5));
      c.stock[i]++;
      c.ore += Number(!c.zone || i === 2 || rng(d) < 0.1 * c.levels[1]);
      c.water += Math.ceil((areas[c.zone][8] / 20) * (1 + c.levels[2] * 0.5));
    }
    if (c.auto && load(c) >= capacity(c)) collect(s, c, send);
  }
}

export const crewNames = [
  "Speed",
  "Strength",
  "Water",
  "Detection",
  "Storage",
  "Targeting",
];
export const crewPrice = (c, i) => 3 * (1 + c.levels[i]);
export function crewUpgrade(s, j, i) {
  const c = s.deep.crew[j];
  if (
    j >= ownedShafts(s) ||
    !crewNames[i] ||
    c.levels[i] >= 3 ||
    !pay(s, [["parts", crewPrice(c, i)]])
  )
    return false;
  c.levels[i]++;
  return true;
}
export function gift(s, grant, today = day()) {
  const d = s.deep;
  if (s.record < 10 || today <= d.last) return false;
  d.last = today;
  const n = ++d.calendar % 28;
  if (n === 0) {
    d.skin = 1;
    d.ancient += 3;
    d.parts += 20;
  } else if (n === 7) grant(s, Math.floor(rng(d) * 8) * 7 + 3, 0);
  else if (n === 14) d.plans += 4;
  else if (n === 21) s.treasure.bonus[4]++;
  else if (n % 7 === 3) s.treasure.bonus[2]++;
  else s.gems += 3;
  return true;
}
export const giftName = (n) =>
  !(n % 28)
    ? "Aurora skin, 3 ancient water and 20 parts"
    : n % 28 === 7
      ? "Epic gear"
      : n % 28 === 14
        ? "4 blueprints"
        : n % 28 === 21
          ? "Legendary chest"
          : n % 7 === 3
            ? "Golden chest"
            : "3 gems";
export function objectives(s) {
  const d = s.deep;
  return [
    ["Break a million rocks", d.lifetime, 1e6],
    ["Restore all machines", d.level.filter(Boolean).length, 7],
    [
      "All Legendary crystals",
      d.counts.filter((x, i) => x && i % 10 === 8).length,
      13,
    ],
    ["Defeat 100 guardians", d.wins.slice(7).reduce((a, b) => a + b), 100],
    ["Flood without shaft purchases", d.noShop, 1],
    ["Deliver a billion litres", s.sent, 1e9],
    ["Complete a biome", areas.filter((_, b) => complete(s, b)).length, 1],
    ["Awaken a design", Math.max(...d.stars), 1],
  ];
}
export const awakeningCost = (s, i) => [
  ["parts", 5 * (1 + s.deep.stars[i])],
  ["ancient", 1 + s.deep.stars[i]],
  ["pure", 5 * (1 + s.deep.stars[i])],
  ["mineral", 2 + s.deep.stars[i], (Math.floor(i / 7) % 5) * 10 + 6],
];
export function awaken(s, i) {
  const d = s.deep,
    e = s.gear;
  if (
    s.record < 150 ||
    e.levels[i] !== 5 ||
    e.counts[i] < 2 ||
    d.stars[i] >= 5 ||
    !pay(s, awakeningCost(s, i))
  )
    return false;
  e.counts[i]--;
  d.stars[i]++;
  return true;
}
export function stars(s, slot) {
  if (s.flood.trial === 7) return 0;
  return s.deep.stars[s.gear.kits[s.gear.active][slot]] || 0;
}
export const worldPrice = (s) =>
  Math.ceil((2 + s.deep.world) / Math.max(1, efficiency(s, 6)));
export function world(s) {
  const d = s.deep;
  if (
    !d.level[6] ||
    d.world >= 10 ||
    !pay(s, [
      ["ancient", worldPrice(s)],
      ["pure", 10],
    ])
  )
    return false;
  d.world++;
  return true;
}
