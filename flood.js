import { areas, pearlTree } from "./data.js";
// Six branches. IDs 0–3, 10–13, 20–23 and 40–43 preserve the four original paths.
export const branches = [
  "Excavation",
  "Hydrology",
  "Engineering",
  "Nature",
  "Fortune",
  "Time",
];
export const colors = [
  "#ffad64",
  "#5ce8fc",
  "#ffdf67",
  "#8aea82",
  "#d49dff",
  "#f98fb5",
];
const old = [0, 1, 3, -1, 2, -1];
export const nodes = [
  ...pearlTree[0],
  ["Rock hammer", "+12% pick damage."],
  ["Cutting oil", "+10% drill damage."],
  ["Critical surge", "+3 percentage points to critical chance."],
  ["Fast feed", "+10% drill speed."],
  ["Long seam", "Link up to 7 tiles per manual break instead of 5."],
  [
    "Seismic mining",
    "Every 100 breaks, shock the entire board for 15% of each tile’s max HP. Leaves at least 1 HP.",
  ],
  ...pearlTree[1],
  ["Wet core", "+10% water from mined rocks."],
  ["Twin piston", "+20% pump output."],
  ["Deep intake", "+15 percentage points to submerged water yield."],
  ["Pressure lock", "+10% drill speed with a full tank."],
  ["Reef bed", "Grow shells in one fewer submerged break, minimum two."],
  [
    "Infinite spring",
    "While running, the shaft gains 0.5% of tank capacity every minute.",
  ],
  ...pearlTree[3],
  ["Hot coals", "+15% forge speed."],
  ["Spare parts", "Keep up to 2 tip levels after a flood."],
  ["Quick cast", "Each 10 bars smelted in a run makes an extra matching bar."],
  ["Conveyor", "Keep up to 2 drive belt levels after a flood."],
  ["Assembly line", "Auto tank and auto build start enabled each run."],
  [
    "Autonomous factory",
    "Start each run with auto smelting enabled. Works without a Foundry and saves the gate 25 toll.",
  ],
  ["Green thumb", "+10% garden growth speed."],
  ["Gust", "+10% boat speed."],
  ["Bountiful", "+10% wildlife gift speed."],
  ["Fossil crew", "+15% auto digging speed."],
  ["Seed bank", "Every fifth harvest this run grants 1 extra scrap."],
  ["Survey boats", "Every fifth trip this run brings 2 extra notes."],
  ["Garden spring", "+15% garden speed while irrigated."],
  ["Silt screens", "One extra rubbing per slab."],
  ["Wild kin", "+15% companion skill charge speed."],
  ["Spirit bond", "Unlock a fourth companion slot at sanctuary level 20."],
  ...pearlTree[2],
  ["Prospector", "+10% rare mineral chance."],
  [
    "Treasure magnet",
    "Rock map pieces have a 20% chance to double, within the daily cap.",
  ],
  ["Lucky seam", "+2 percentage points to gold rock chance outside Gold Rush."],
  ["Salvager", "+5 percentage points to chest gear chance."],
  ["Deep pockets", "Store 10 Drift Chests instead of 6."],
  ["Legendary luck", "Every new Drift Chest is Iron or better."],
  ["Early shift", "+8% offline drill speed."],
  ["Catnap", "+10% rested credit earned past the cap."],
  ["Tide dial", "+1 hour offline production, up to 48 hours."],
  ["Second wind", "+5% drill speed."],
  ["Fast fuse", "Blast cooldown recovers 25% faster."],
  ["Tailwind", "+10% expedition speed."],
  ["Tidal pulse", "Hydro cooldown recovers 25% faster."],
  ["Quick hands", "+10% drill speed while away."],
  ["Long watch", "+2 hours offline production, up to 48 hours."],
  [
    "Time warp",
    "Start each run with up to 20 extra minutes of rested drill speed, within the usual cap.",
  ],
];
export const cost = (i) => [1, 2, 4, 8, 3, 3, 5, 5, 8, 12][i % 10];
export const parents = (i) =>
  [[], [0], [1], [2], [1], [1], [4], [5], [3, 6, 7], [8]][i % 10].map(
    (j) => i - (i % 10) + j,
  );
export const milestones = [
  [1, "Springkeeper", "Permanent upgrade tree and shrine"],
  [2, "Waterbearer", "Choose a blessing each run"],
  [3, "Deep Diver", "Eight optional challenges"],
  [
    4,
    "Excavator",
    "Break a gold diamond with a blue core for +1 Pearl per run",
  ],
  [5, "Tidecaller", "Start with an Epic or better gear drop"],
  [6, "Keeper", "Pin a favourite blessing"],
  [7, "Cartographer", "Choose a modifier for alternating biomes"],
  [8, "Navigator", "Four blessing offers instead of three"],
  [10, "Floodmaster", "Choose two blessings"],
  [12, "Oracle", "Blessings become 20% stronger"],
  [15, "Abyss Walker", "Spirit heron • +15% gift speed"],
  [18, "Stargazer", "Chance of a legendary blessing"],
  [20, "Oceanborn", "Start with repeat gates enabled"],
  [25, "Ancient One", "Ancient piston • +20% pump output"],
  [35, "Worldshaper", "Eclipse challenge shafts"],
  [50, "Eternal", "Celestial shrine and Ascension preview"],
];
export const blessings = [
  ["Ocean’s Gift", "rock water", 35, "water"],
  ["Thunderheart", "drill speed", 25, "drill"],
  ["Prospector", "rare mineral chance", 40, "gem"],
  ["Molten Core", "forge speed", 50, "forge"],
  ["Nature’s Grace", "garden and gift speed", 35, "leaf"],
  ["Dreamwalker", "offline drill speed", 30, "gear"],
  ["Explorer", "background discovery chance", 30, "book"],
  ["Fortune", "points to chest gear and Iron odds", 10, "chest"],
];
export const trials = [
  [
    "Drought",
    "Half water from rocks. Pumps keep their full output.",
    "rock water",
  ],
  ["Heavy Stone", "New rocks start with double HP.", "mining damage"],
  ["Lone Miner", "Only the surface drill can run", "pick damage"],
  ["Rusty Machinery", "Half forge speed", "forge speed"],
  ["Deep Darkness", "Half rare mineral chance", "rare minerals"],
  [
    "Conservationist",
    "Three manual releases until the target. Tide cycles pause. Gates drain freely.",
    "pressure drill speed",
  ],
  [
    "Speedrunner",
    "Reach the target before time runs out. Credited offline time counts.",
    "drill speed",
  ],
  [
    "Bare Hands",
    "Equipment stats, sets and special powers disabled. Relics and mastery still work.",
    "gear crafting scrap discount",
  ],
];
export const tiers = ["Bronze", "Silver", "Gold", "Eclipse"];
export const targets = [100, 150, 250, 400];
export const limits = [2100, 3600, 6000, 9000];
export const prizes = [1, 2, 4, 5];
export const gateValue = [0, 0, 0, 0, 3, 2, 3, 4, 6, 8, 8, 8];
export const mods = [
  "Normal",
  "Odd biomes • +20% rock water",
  "Even biomes • +20% drill speed",
];
const zeros = (n) => Array(n).fill(0);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const range = (v, max, min = 0) =>
  Number.isSafeInteger(v) && v >= min && v <= max;
export const has = (s, i) => s.flood?.owned[i] || 0;
export const active = (s, i) => s.flood?.trial === i;
export const stars = (s, i = s.region) => s.flood?.stars[i] || 0;
export const cleared = (s, i) => !!(s.flood.mask & (1 << i));
export const chestCap = (s) => (has(s, 48) ? 10 : 6);
export const slots = (n) => (n >= 10 ? 2 : n >= 2 ? 1 : 0);
export const mod = (s, i) => s.flood?.mod === i && s.region % 2 === i - 1;
export const trialBuff = (s, i) =>
  s.flood?.medals[i]
    ? [0, 5, 7, 9, 12][s.flood.medals[i]] * (i === 3 ? 2 : 1)
    : 0;
export const bless = (s, i) =>
  s.flood?.chosen.includes(i) ? magnitude(s.floods, i, s.flood.legend) : 0;
export const magnitude = (rank, i, legend) =>
  Math.round(blessings[i][2] * (i === legend ? 1.5 : rank >= 12 ? 1.2 : 1));
export const challengeDone = (s) =>
  s.flood.trial >= 0 && cleared(s, 4 + s.flood.tier);
export const phase = (s) =>
  s.flood.trial < 0
    ? "Free dive"
    : trials[s.flood.trial][0] + " • " + tiers[s.flood.tier];
export const summary = (s) => {
  const f = s.flood;
  const extra = challengeDone(s) ? prizes[f.tier] : 0;
  return {
    extra,
    total: s.earned + extra + f.recordBonus + f.seam,
    ready: s.earned > 0,
  };
};
export function next(s) {
  const b = areas.findIndex((a, i) => i >= 4 && i < 12 && a[1] >= s.depth);
  return b < 0
    ? null
    : {
        depth: areas[b][1],
        value:
          gateValue[b] +
          (b > 4 && s.record < areas[b][1] ? recordPay(b) : 0) +
          (s.flood.trial >= 0 && b === 4 + s.flood.tier
            ? prizes[s.flood.tier]
            : 0),
      };
}
const recordPay = (b) => (b < 5 ? 0 : b < 7 ? 1 : b < 9 ? 2 : 3);
const defaults = () => ({
  elapsed: 0,
  water: 0,
  breaks: 0,
  bars: 0,
  crops: 0,
  trips: 0,
  mask: 0,
  recordBonus: 0,
  seam: 0,
  trial: -1,
  tier: 0,
  mod: 0,
  chosen: [],
  legend: -1,
  used: 0,
  start: 1,
  partial: 0,
});
export function migrate(s, legacy = true) {
  if (s.flood) return s;
  const owned = zeros(60);
  old.forEach((p, b) => {
    if (p >= 0) for (let k = 0; k < s.paths[p]; k++) owned[b * 10 + k] = 1;
  });
  const f = (s.flood = {
    ...defaults(),
    owned,
    stars: zeros(13),
    medals: zeros(8),
    best: zeros(12),
    history: [],
    total: s.pearls + owned.reduce((a, v, i) => a + v * cost(i), 0),
    ores: 0,
    pin: -1,
    drawPin: -1,
    roll: 0,
    seed: (s.seed ^ 0x49ac3e17) >>> 0,
    auto: 1,
    carry: zeros(13),
  });
  if (legacy) {
    f.partial = 1;
    // Credit only gates verifiable in the current shaft. Old camp starts could skip early gates.
    const full = sum(gateValue.filter((_, i) => areas[i][1] < s.depth));
    f.start =
      s.paths[3] >= 4 && s.depth >= 101 && s.earned === full - 3
        ? 101
        : s.paths[3] >= 3 && s.depth >= 51
          ? 51
          : 1;
    if (s.depth >= 2051) f.mask |= 1 << 12;
    for (let i = 0; i < 12; i++)
      if (areas[i][1] >= f.start && areas[i][1] < s.depth) f.mask |= 1 << i;
  }
  return s;
}
export function gate(s, b) {
  const f = s.flood;
  if (cleared(s, b)) return;
  f.mask |= 1 << b;
  if (!f.partial && f.start === 1 && f.elapsed > 0) {
    const t = Math.ceil(f.elapsed);
    f.best[b] = f.best[b] ? Math.min(f.best[b], t) : t;
  }
  if (s.record < areas[b][1]) f.recordBonus += recordPay(b);
  s.earned += gateValue[b];
}
export function tick(s, dt) {
  const f = s.flood;
  f.elapsed += dt;
  if (active(s, 6) && !challengeDone(s) && f.elapsed > limits[f.tier]) {
    f.trial = -1;
    f.tier = 0;
    return true;
  }
  return false;
}
export function abandon(s) {
  if (s.flood.trial < 0 || challengeDone(s)) return false;
  s.flood.trial = -1;
  s.flood.tier = 0;
  return true;
}
export function offers(s) {
  const f = s.flood,
    n = s.floods + 1;
  if (n < 2) return [];
  let pool = blessings.map((_, i) => i),
    out = [];
  if (f.drawPin >= 0 && n >= 6) out.push(...pool.splice(f.drawPin, 1));
  let seed = (f.seed + Math.imul(n, 77893) + f.roll * 1777) >>> 0;
  while (out.length < (n >= 8 ? 4 : 3)) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    out.push(...pool.splice(Math.floor((seed / 4294967296) * pool.length), 1));
  }
  return out;
}
export const legend = (s) =>
  s.floods + 1 >= 18 && (s.flood.seed + s.floods) % 4 === 0
    ? offers(s).at(-1)
    : -1;
export function reroll(s) {
  if (s.flood.roll || s.floods < 1) return false;
  s.flood.roll = 1;
  s.flood.drawPin = s.flood.pin;
  return true;
}
export function pin(s, i) {
  if (s.floods + 1 < 6 || (!offers(s).includes(i) && i !== -1)) return false;
  s.flood.pin = i;
  return true;
}
export const blank = () => ({
  cart: [],
  chosen: [],
  trial: -1,
  tier: 0,
  mod: 0,
  camp: -1,
});
export const spending = (plan) => sum(plan.cart.map(cost));
export function canAdd(s, cart, i) {
  return (
    range(i, 59) &&
    !has(s, i) &&
    !cart.includes(i) &&
    parents(i).every((p) => has(s, p) || cart.includes(p))
  );
}
export function purchase(s, i) {
  if (s.record < 100 || s.pearls < cost(i) || !canAdd(s, [], i)) return false;
  s.pearls -= cost(i);
  s.flood.owned[i] = 1;
  const p = old[Math.floor(i / 10)];
  if (i % 10 < 4 && p >= 0) s.paths[p]++;
  return true;
}
export function camp(s, p) {
  if (p.trial >= 0) return 1;
  const max =
    has(s, 23) || p.cart.includes(23)
      ? 101
      : has(s, 22) || p.cart.includes(22)
        ? 51
        : 1;
  return p.camp < 0 ? max : Math.min(p.camp, max);
}
export const allowed = (s, i, t) =>
  s.floods + 1 >= 3 &&
  range(i, 7) &&
  range(t, s.floods + 1 >= 35 ? 3 : 2) &&
  t <= s.flood.medals[i];
export function validPlan(s, p) {
  if (!p || !Array.isArray(p.cart) || !Array.isArray(p.chosen)) return false;
  const reward = summary(s),
    n = s.floods + 1;
  return (
    reward.ready &&
    p.cart.every((id, i) => canAdd(s, p.cart.slice(0, i), id)) &&
    spending(p) <= s.pearls + reward.total &&
    (!p.cart.length || s.record >= 100) &&
    p.chosen.length <= slots(n) &&
    new Set(p.chosen).size === p.chosen.length &&
    p.chosen.every((i) => offers(s).includes(i)) &&
    [1, 51, 101, -1].includes(p.camp) &&
    (p.trial === -1 ? p.tier === 0 : allowed(s, p.trial, p.tier)) &&
    range(p.mod, n >= 7 ? 2 : 0)
  );
}
export function finish(s, p) {
  if (!validPlan(s, p)) return false;
  const f = s.flood,
    { total } = summary(s);
  const result = [
    s.depth,
    total,
    Math.floor(f.elapsed),
    Math.floor(f.water),
    f.breaks,
    f.trial,
    f.tier,
    Number(challengeDone(s)),
    f.start,
    f.partial,
    f.mask,
  ];
  f.history.unshift(result);
  f.history.length = Math.min(f.history.length, 20);
  if (challengeDone(s))
    f.medals[f.trial] = Math.max(f.medals[f.trial], f.tier + 1);
  for (let i = 0; i < 13; i++)
    if (cleared(s, i)) f.stars[i] = Math.min(5, f.stars[i] + 1);
  s.pearls += total;
  f.total += total;
  for (const id of p.cart) purchase(s, id);
  const start = camp(s, p),
    gold = legend(s);
  s.floods++;
  Object.assign(f, defaults(), {
    start,
    trial: p.trial,
    tier: p.tier,
    mod: p.mod,
    chosen: p.chosen.slice(),
    legend: gold,
    drawPin: f.pin,
    roll: 0,
  });
  return result;
}
export function valid(s) {
  const f = s.flood,
    max = Number.MAX_SAFE_INTEGER;
  const list = (a, n, m) =>
    Array.isArray(a) && a.length === n && a.every((v) => range(v, m));
  return !!(
    f &&
    list(f.owned, 60, 1) &&
    list(f.stars, 13, 5) &&
    list(f.medals, 8, 4) &&
    list(f.best, 12, max) &&
    list(f.carry, 13, 9) &&
    f.owned.every((v, i) => !v || parents(i).every((j) => f.owned[j])) &&
    old.every(
      (p, b) => p < 0 || s.paths[p] === sum(f.owned.slice(10 * b, 10 * b + 4)),
    ) &&
    Array.isArray(f.history) &&
    f.history.length <= 20 &&
    f.history.every(
      (a) =>
        Array.isArray(a) &&
        a.length === 11 &&
        list(a.slice(0, 5), 5, max) &&
        range(a[5], 7, -1) &&
        range(a[6], 3) &&
        range(a[7], 1) &&
        [1, 51, 101].includes(a[8]) &&
        range(a[9], 1) &&
        range(a[10], 8191),
    ) &&
    [f.water, f.elapsed].every((x) => Number.isFinite(x) && x >= 0) &&
    [
      f.ores,
      f.total,
      f.breaks,
      f.bars,
      f.crops,
      f.trips,
      s.floods,
      s.earned,
      s.pearls,
    ].every((x) => range(x, max)) &&
    range(f.mask, 8191) &&
    range(f.recordBonus, 20) &&
    range(f.seam, 1) &&
    range(f.partial, 1) &&
    range(f.pin, 7, -1) &&
    range(f.drawPin, 7, -1) &&
    range(f.legend, 7, -1) &&
    range(f.seed, 4294967295) &&
    range(f.roll, 1) &&
    range(f.auto, 1) &&
    range(f.mod, 2) &&
    range(f.trial, 7, -1) &&
    range(f.tier, 3) &&
    range(f.used, 3) &&
    [1, 51, 101].includes(f.start) &&
    Array.isArray(f.chosen) &&
    f.chosen.length <= slots(s.floods) &&
    new Set(f.chosen).size === f.chosen.length &&
    f.chosen.every((i) => range(i, 7))
  );
}
