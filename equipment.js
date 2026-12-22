import * as F from "./flood.js";
// Items are permanent designs. One protected original can be used in every kit.
export const slots = [
  "Pickaxe",
  "Drill head",
  "Pump",
  "Reservoir",
  "Engine",
  "Lantern",
  "Compass",
  "Watch",
];
export const stats = [
  "pick damage",
  "drill speed",
  "pump output",
  "submerged water",
  "forge speed",
  "rare mineral chance",
  "boat speed",
  "offline drill speed",
];
export const families = [
  "Quarry",
  "Reef",
  "Ranger",
  "Twilight",
  "Tempest",
  "Sunken",
  "Abyss",
];
export const tiers = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
];
export const colors = [
  "#c0cde4",
  "#78eb98",
  "#5bcaff",
  "#cb97ff",
  "#ffcb53",
  "#ff7c98",
];
export const kitNames = ["Mining", "Water", "Treasure", "Overnight"];
const names = [
  [
    "Flint tooth",
    "Coral cleaver",
    "Trailblazer",
    "Moon strike",
    "Stormcaller",
    "Volcanic pick",
    "Skybreaker",
  ],
  [
    "Iron bit",
    "Barnacle bit",
    "Tunnel mole",
    "Dusk spiral",
    "Leviathan",
    "Reef breaker",
    "Maw of the deep",
  ],
  [
    "Hand bellows",
    "Tide piston",
    "Trail siphon",
    "Dew catcher",
    "Cloudburst",
    "Springheart",
    "Ocean pulse",
  ],
  [
    "Clay cistern",
    "Shell tank",
    "Field flask",
    "Lunar basin",
    "Bottomless",
    "Pearl vault",
    "Infinite well",
  ],
  [
    "Flywheel",
    "Tidal crank",
    "Steam mule",
    "Star rotor",
    "Midas engine",
    "Ember drive",
    "Golden core",
  ],
  [
    "Oil lamp",
    "Sea glass",
    "Firefly",
    "Ghost light",
    "Lunar lantern",
    "Prism beacon",
    "Eclipse",
  ],
  [
    "Lodestone",
    "Drift dial",
    "Pathfinder",
    "Star chart",
    "Cartographer",
    "Salvager",
    "North star",
  ],
  [
    "Split second",
    "Brass tide",
    "Trail timer",
    "Dusk dial",
    "Clockwork heart",
    "First light",
    "Eternity",
  ],
];
const powers = [
  [
    "Every 24 manual hits in rain, lightning clears a column.",
    "+18% pick damage with a combo of 5 or more.",
  ],
  [
    "Clear the bottom row every 60 submerged drill breaks.",
    "+10% drill speed at half a tank or more.",
  ],
  ["Adds 3 L/min even without a pump.", "+8% water from mined rocks."],
  [
    "Save overflow up to 10% of capacity. Refill after releasing water.",
    "Double shell soak on submerged breaks.",
  ],
  [
    "Double the normal gold rock chance outside Gold Rush.",
    "+20% forge speed while the turbine has power.",
  ],
  [
    "Discover underground sites twice as fast at night.",
    "+20% rare mineral chance at 75% water.",
  ],
  [
    "Each river trip has a 1 in 120 chance of a full map.",
    "Get 1 extra note per river trip.",
  ],
  [
    "After time beyond the offline limit, earn rested credit twice as fast.",
    "+12% offline drill speed at half a tank or more.",
  ],
];
export const tier = (i) => (i === -1 ? -1 : [0, 1, 2, 3, 4, 4, 5][i % 7]);
export const slot = (i) => Math.floor(i / 7);
export const name = (i) => names[slot(i)][i % 7];
export const special = (i) =>
  i < 0 || i % 7 < 4
    ? ""
    : i % 7 === 6
      ? powers[slot(i)].join(" ")
      : powers[slot(i)][(i % 7) - 4];
export const source = [
  "Chest",
  "Cavern",
  "Gold rock",
  "Geode",
  "River",
  "Garden",
  "Fossil",
  "Forge",
  "Merchant",
  "Workshop",
  "Starter",
  "Flood",
];
const odds = [1, 1, 150, 30, 48, 24, 16, 300];
const groups = [
  [0, 1, 2, 3, 4, 5, 6, 7],
  [0, 1, 2, 3, 4, 5, 6, 7],
  [0, 1, 4],
  [0, 1, 5],
  [3, 6, 7],
  [2, 3, 5],
  [5, 6, 7],
  [1, 2, 4],
];
export const routes = (i) =>
  groups
    .map((g, j) => (g.includes(slot(i)) ? source[j] : ""))
    .filter(Boolean)
    .join(" • ");
export const traits = [1, 3, 4, 6];
export const familyStat = [0, 3, 6, 5, 1, 4, 7];
export const scrapValue = (i) => [1, 2, 4, 8, 16, 32][tier(i)];
export const fees = [2, 4, 7, 11, 16];
const zeros = (n) => Array(n).fill(0);
export const roll = (e, n) =>
  Math.floor(
    ((e.seed = (Math.imul(e.seed, 1664525) + 1013904223) >>> 0) / 4294967296) *
      n,
  );
export function migrate(s) {
  if (!s.gear) {
    s.gear = {
      seed: (s.seed ^ 0x618ac981) >>> 0,
      counts: zeros(56),
      levels: zeros(56),
      traits: zeros(56),
      kits: kitNames.map(() => Array(8).fill(-1)),
      active: 0,
      away: -1,
      auto: -1,
      scrap: 0,
      total: 0,
      unread: 0,
      log: [],
      dry: 0,
      luck: 0,
      reserve: 0,
      bolts: 0,
      waves: 0,
      shop: -1,
      sold: 0,
    };
    if (s.chestStarted || s.record >= 10 || s.opened) starter(s);
  }
  if (!s.garden) s.garden = { tended: 0, last: -2, matched: 0, bonus: 0 };
  return s;
}
export function starter(s) {
  if (!s.gear.counts[0]) grant(s, 0, 10);
}
export const stat = (s, i) =>
  i < 0 ? 0 : [2, 3, 5, 7, 9, 11][tier(i)] + s.gear.levels[i];
export const kit = (s) => s.gear.kits[s.gear.active];
export function power(s, j, other = false) {
  if (F.active(s, 7)) return false;
  const i = kit(s)[j];
  return i >= 0 && (i % 7 === 6 || i % 7 === (other ? 5 : 4));
}
export const collected = (s, f) =>
  slots.filter((_, j) => s.gear.counts[j * 7 + f] > 0).length;
export const suited = (s, f) =>
  kit(s).filter((i) => i >= 0 && i % 7 === f).length;
export const setBonus = (n) => (n >= 5 ? 5 : n >= 3 ? 3 : 0);
// A small derived cache keeps long offline simulations cheap. Never written to saves.
const cache = new WeakMap();
export function bonus(s, j) {
  if (F.active(s, 7)) return 0;
  const e = s.gear;
  if (!cache.has(e)) {
    const out = zeros(8);
    for (const i of kit(s))
      if (i >= 0) {
        out[slot(i)] += stat(s, i);
        out[traits[e.traits[i]]]++;
      }
    for (let f = 0; f < 7; f++)
      out[familyStat[f]] +=
        setBonus(suited(s, f)) + Number(collected(s, f) === 8);
    cache.set(e, out);
  }
  return (
    cache.get(e)[j] +
    (s.deep?.stars[kit(s)[j]] || 0) * 2 +
    (s.deep?.stars[kit(s)[j]] === 5 && j !== 1 ? 5 : 0)
  );
}
export function grant(s, i, from) {
  const e = s.gear,
    first = !e.counts[i];
  if (first) e.traits[i] = roll(e, 4);
  const wished = s.deep?.wish === i;
  if (wished) {
    s.deep.wish = -1;
    s.deep.wishCount = 0;
  }
  const recycled = !wished && from < 8 && !first && tier(i) <= e.auto;
  if (recycled) e.scrap += scrapValue(i);
  else e.counts[i]++;
  e.total++;
  if (!recycled) e.unread++;
  e.log.unshift([i, from, recycled ? 2 : first ? 1 : 0]);
  e.log.length = Math.min(e.log.length, 10);
  cache.delete(e);
  return i;
}
export const chance = (s, k) =>
  Math.min(100, [18, 30, 55, 80, 100][k] + 5 * F.has(s, 47) + F.bless(s, 7));
export function drop(s, from, grade = 0) {
  const e = s.gear;
  if (from === 0) {
    if (roll(e, 100) >= chance(s, grade)) return -1;
  } else if (roll(e, odds[from])) return -1;
  if (s.deep?.wish >= 0 && ++s.deep.wishCount >= 100)
    grant(s, s.deep.wish, from);
  const r = roll(e, 1000);
  let k =
    r < 530 ? 0 : r < 800 ? 1 : r < 940 ? 2 : r < 988 ? 3 : r < 999 ? 4 : 6;
  if (from === 0 && grade === 4) k = Math.max(3, k);
  if (from === 1 && grade >= 3) k = Math.max(2, k);
  if (e.dry >= 9) k = Math.max(2, k);
  if (e.luck >= 59) k = Math.max(4, k);
  e.dry = k >= 2 ? 0 : e.dry + 1;
  e.luck = k >= 4 ? 0 : e.luck + 1;
  if (k === 4) k += roll(e, 2);
  const g = groups[from];
  return grant(s, g[roll(e, g.length)] * 7 + k, from);
}
export function switchKit(s, n) {
  if (!s.gear.kits[n]) return false;
  s.gear.active = n;
  cache.delete(s.gear);
  return true;
}
export function equip(s, i) {
  if (!s.gear.counts[i]) return false;
  const a = kit(s),
    j = slot(i);
  a[j] = a[j] === i ? -1 : i;
  cache.delete(s.gear);
  return true;
}
export function best(s, j) {
  let id = -1;
  for (let i = j * 7; i < j * 7 + 7; i++) {
    if (
      s.gear.counts[i] &&
      (stat(s, i) > stat(s, id) ||
        (stat(s, i) === stat(s, id) && tier(i) > tier(id)))
    )
      id = i;
  }
  return id;
}
export function fill(s) {
  let changed = 0;
  kit(s).forEach((id, j) => {
    if (id === -1 && equip(s, best(s, j))) changed++;
  });
  return changed;
}
export function unlock(s, i) {
  const e = s.gear,
    rank = tier(i);
  const base = [-1, 0, 1, 2, 3, 3, 4][i % 7];
  const prev = base < 0 ? -1 : slot(i) * 7 + base;
  return {
    prev,
    known:
      prev < 0 || e.counts[prev] > 0 || (rank === 5 && e.counts[prev + 1] > 0),
    scrap: Math.max(
      1,
      Math.round([3, 5, 10, 22, 48, 125][rank] * (1 - F.trialBuff(s, 7) / 100)),
    ),
    gems: [0, 1, 3, 6, 15, 35][rank],
  };
}
export function craft(s, i, fuse = false) {
  const e = s.gear;
  if (i < 0 || i >= 56 || e.counts[i]) return false;
  const { prev, known, scrap, gems } = unlock(s, i);
  if (!known || s.gems < gems) return false;
  if (fuse) {
    const key = tier(i) === 5 && e.counts[prev + 1] >= 3 ? prev + 1 : prev;
    if (key < 0 || !(e.counts[key] >= 3)) return false;
    e.counts[key] -= 2;
  } else {
    if (e.scrap < scrap) return false;
    e.scrap -= scrap;
  }
  s.gems -= gems;
  grant(s, i, 9);
  return true;
}
export function improve(s, i) {
  const e = s.gear,
    cost = fees[e.levels[i]];
  if (!e.counts[i] || !cost || e.scrap < cost) return false;
  e.scrap -= cost;
  e.levels[i]++;
  cache.delete(e);
  return true;
}
export function reroll(s, i) {
  const e = s.gear;
  if (!e.counts[i] || s.gems < 2) return false;
  s.gems -= 2;
  e.traits[i] = (e.traits[i] + 1 + roll(e, 3)) % 4;
  cache.delete(e);
  return true;
}
export function salvage(s, i) {
  const e = s.gear;
  if (!(e.counts[i] > 1)) return false;
  e.counts[i]--;
  e.scrap += scrapValue(i);
  return true;
}
export const cycle = 21600000;
export const period = (ms = Date.now()) => Math.floor(ms / cycle);
export function offers(s, n) {
  const x = (n * 13 + Math.floor(n / 8)) % 56,
    j = x % 8;
  return [
    [j * 7 + (n % 3), "gems", 4 + 3 * (n % 3)],
    [
      ((j + 3) % 8) * 7 + (n % 8 === 0 ? 4 : 2 + (n % 2)),
      "notes",
      n % 8 === 0 ? 180 : 40 + 20 * (n % 2),
    ],
    [-1, "bundles", 3],
    [-2, "samples", 4],
  ];
}
export function buy(s, n, index, now = Date.now()) {
  const e = s.gear;
  if (n !== period(now) || s.sent < 210 || e.shop > n || !offers(s, n)[index])
    return false;
  const [id, key, cost] = offers(s, n)[index];
  if (s[key] < cost || (e.shop === n && e.sold & (1 << index))) return false;
  if (e.shop !== n) {
    e.shop = n;
    e.sold = 0;
  }
  s[key] -= cost;
  e.sold |= 1 << index;
  if (id >= 0) grant(s, id, 8);
  else if (id === -1) e.scrap += 5;
  else s.treasure.bonus[2]++;
  return true;
}

const range = (x, n, min = 0) => Number.isSafeInteger(x) && x >= min && x <= n;
const list = (a, n, fn) => Array.isArray(a) && a.length === n && a.every(fn);
export function valid(s) {
  const e = s.gear,
    g = s.garden;
  return !!(
    e &&
    g &&
    list(e.counts, 56, (v) => range(v, Number.MAX_SAFE_INTEGER)) &&
    list(e.levels, 56, (v) => range(v, 5)) &&
    list(e.traits, 56, (v) => range(v, 3)) &&
    list(e.kits, 4, (a) =>
      list(
        a,
        8,
        (i, j) =>
          i === -1 || (range(i, 55) && slot(i) === j && e.counts[i] > 0),
      ),
    ) &&
    range(e.active, 3) &&
    range(e.away, 3, -1) &&
    range(e.auto, 2, -1) &&
    range(e.seed, 4294967295) &&
    range(e.dry, 9) &&
    range(e.luck, 59) &&
    range(e.sold, 15) &&
    range(e.shop, Number.MAX_SAFE_INTEGER, -1) &&
    [e.total, e.unread, e.scrap, e.bolts, e.waves].every((v) =>
      range(v, Number.MAX_SAFE_INTEGER),
    ) &&
    Number.isFinite(e.reserve) &&
    e.reserve >= 0 &&
    e.reserve <= s.cap * 0.1 + 0.0001 &&
    Array.isArray(e.log) &&
    e.log.length <= 10 &&
    e.log.every(
      (a) =>
        Array.isArray(a) &&
        range(a[0], 55) &&
        range(a[1], 11) &&
        range(a[2], 2),
    ) &&
    range(g.tended, 3) &&
    range(g.last, 3, -2) &&
    range(g.matched, 2) &&
    range(g.bonus, 1) &&
    list(s.plants, 2, (i) => range(i, 6))
  );
}
