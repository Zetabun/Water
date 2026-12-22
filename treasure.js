import * as D from "./depths.js?v=0.10.0";
import * as F from "./flood.js";
import * as E from "./equipment.js?v=0.10.0";
// Treasure rolls never consume the rock, equipment or event random streams.

const zeros = (n) => Array(n).fill(0);
function roll(t, n) {
  t.seed = (Math.imul(t.seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((t.seed / 4294967296) * n);
}
export const dayAt = (ms) => Math.floor(ms / 86400000);
const week = (d) => Math.floor((d + 3) / 7);
export const chestNames = ["Wooden", "Iron", "Golden", "Crystal", "Legendary"];
export const chestColors = [
  "#f5a755",
  "#a5dcee",
  "#ffdb46",
  "#df9cff",
  "#72ffd2",
];
export const chestLoot = [
  [0, 0, 0],
  [1, 1, 0],
  [2, 1, 1],
  [4, 2, 2],
  [8, 3, 4],
]; // gems, map pieces, relic fragments
export const bonusCount = (s) => s.treasure.bonus.reduce((a, b) => a + b, 0);
export const chestCount = (s) => s.chests.length + bonusCount(s);
export function tier(s) {
  let i = 4;
  while (i >= 0 && !s.treasure.bonus[i]) i--;
  return i < 0 ? (s.treasure.tiers[0] ?? 0) : i;
}
export const ironBoost = (s) =>
  F.has(s, 49) ? 60 : F.bless(s, 7) + (D.event(s) === 3 ? 10 : 0);
export function drift(s, b) {
  if (s.chests.length >= F.chestCap(s)) return;
  const t = s.treasure,
    r = roll(t, 100);
  let k = r < 60 ? 0 : r < 85 ? 1 : r < 95 ? 2 : r < 99 ? 3 : 4;
  if (r >= 60 - ironBoost(s)) k = Math.max(1, k);
  if (t.dry >= 9) k = Math.max(k, 2);
  if (t.luck >= 79) k = 4;
  t.dry = k >= 2 ? 0 : t.dry + 1;
  t.luck = k === 4 ? 0 : t.luck + 1;
  s.chests.push(b);
  t.tiers.push(k);
}
export function openBonus(s) {
  const t = s.treasure,
    i = tier(s),
    [gems, pieces, relics] = chestLoot[i];
  if (t.bonus[i]) t.bonus[i]--;
  else {
    s.chests.shift();
    t.tiers.shift();
  }
  s.gems += gems;
  t.pieces += pieces;
  s.fragments += relics;
}
export const sources = [
  [
    "Mine",
    "Buried cache",
    "pick",
    "rocks",
    450,
    "Take the jeweller’s pouch",
    "gems",
    5,
    "gems for tempering",
  ],
  [
    "River",
    "Shipwreck",
    "sail",
    "trips",
    20,
    "Salvage the captain’s log",
    "notes",
    12,
    "notes for boat parts",
  ],
  [
    "Gardens",
    "Golden bloom",
    "flower",
    "harvests",
    9,
    "Collect the seed pods",
    "bundles",
    2,
    "bundles for projects",
  ],
  [
    "Fossils",
    "Giant skeleton",
    "bone",
    "slabs",
    6,
    "Trace the bones",
    "rubbings",
    6,
    "rubbings for clues",
  ],
  [
    "Forge",
    "Flawless ingot",
    "bar",
    "bars",
    75,
    "Temper the ingot",
    "steel",
    3,
    "iron bars for gates",
  ],
  [
    "Surface",
    "Wandering trader",
    "crate",
    "minutes",
    120,
    "Accept a field kit",
    "samples",
    2,
    "samples for research",
  ],
];
export const waiting = (s) => s.treasure.waiting.reduce((a, b) => a + b, 0);
export function rare(s) {
  const t = s.treasure;
  if (t.rare < 5 && !roll(t, 35)) {
    t.rare++;
    t.pieces++;
    if (F.has(s, 45) && t.rare < 5 && !roll(t, 5)) {
      t.rare++;
      t.pieces++;
    }
  }
}
export const searchOdds = (s, i) =>
  Math.max(1, Math.round(sources[i][4] / (1 + F.bless(s, 6) / 100)));
export function search(s, i) {
  const t = s.treasure;
  if (t.waiting[i]) return;
  const n = searchOdds(s, i);
  if (++t.misses[i] < (i === 0 && !t.firstFind ? 85 : 2 * n) && roll(t, n))
    return;
  if (i === 0) t.firstFind = true;
  t.waiting[i] = 1;
  t.misses[i] = 0;
  if (i === 1) t.wreck = { cache: roll(t, 9), probes: [] };
}
// A missed probe reveals Manhattan distance to the wreck's strongbox.
export const distance = (i, j) =>
  Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3));
export function dive(s, i) {
  const t = s.treasure,
    w = t.wreck;
  if (
    !w ||
    !t.waiting[1] ||
    !Number.isInteger(i) ||
    i < 0 ||
    i >= 9 ||
    w.probes.includes(i)
  )
    return;
  w.probes.push(i);
  if (i === w.cache || w.probes.length === 3) {
    t.waiting[1] = 0;
    t.wreck = false;
    t.pieces++;
    const k = i === w.cache ? 2 : 1;
    t.bonus[k]++;
    return "+1 map piece • " + chestNames[k] + " chest saved";
  }
}
export function investigate(s, i, choice) {
  const t = s.treasure;
  if (
    !t.waiting[i] ||
    ![0, 1].includes(choice) ||
    (i === 1 && (choice || t.wreck.probes.length))
  )
    return;
  t.waiting[i] = 0;
  t.pieces++;
  if (i === 1) t.wreck = false;
  if (!choice) {
    const [, , , , , , key, n, name] = sources[i];
    s[key] += n;
    return "+1 map piece • +" + n + " " + name;
  }
  const k = roll(t, 4) === 0 ? 2 : 1;
  t.bonus[k]++;
  return "+1 map piece • " + chestNames[k] + " chest saved";
}
export const jobs = [
  ["Break rocks", "Mine", (s) => s.total, 40, "Drill breaks count too."],
  [
    "Break wet rocks",
    "Mine",
    (s) => s.journal.wet,
    10,
    "Mine glowing blue seams.",
  ],
  [
    "Make chains",
    "Mine",
    (s) => s.journal.chains,
    3,
    "Tap touching wet seams or matching ore.",
  ],
  [
    "Mine underwater",
    "Mine",
    (s) => s.journal.submerged,
    12,
    "Fill to 50% and mine the bottom row.",
  ],
  [
    "Collect shells",
    "Mine",
    (s) => s.journal.shells,
    3,
    "Mine underwater, then release below the shells.",
    10,
  ],
  ["Finish trips", "River", (s) => s.trips, 3, "Leave the boat sailing.", 10],
  [
    "Harvest crops",
    "Gardens",
    (s) => s.harvest,
    2,
    "Turn on Auto harvest in Gardens.",
    10,
  ],
  [
    "Smelt bars",
    "Forge",
    (s) => s.journal.bars,
    4,
    "Queue copper or iron in the forge.",
    25,
  ],
  [
    "Excavate slabs",
    "Fossils",
    (s) => s.digs,
    1,
    "Dig or let the workshop run.",
    50,
  ],
  [
    "Deliver water",
    "Mine",
    (s) => s.sent,
    100,
    "Release or overflow the tank.",
    10,
  ],
];
export const milestones = [
  [3, 1],
  [6, 2],
  [10, 3],
  [15, -1],
  [18, 4],
];
function choose(s, d, skip = []) {
  const t = s.treasure,
    opts = jobs
      .map((_, i) => i)
      .filter(
        (i) =>
          !skip.includes(i) &&
          s.record >= (jobs[i][5] || 0) &&
          (i !== 6 || s.sent >= 210) &&
          (i !== 8 || s.sent >= 510) &&
          (i !== 7 || s.depth > 25),
      );
  const id = opts[roll(t, opts.length)];
  const [, , read, n] = jobs[id];
  return {
    id,
    start: read(s),
    goal: n * (1 + ((d + id) % 2)) * (id < 4 && s.record >= 25 ? 2 : 1),
    paid: false,
  };
}
export const done = (s, q) =>
  Math.min(q.goal, Math.max(0, Math.floor(jobs[q.id][2](s) - q.start)));
export const ready = (s) =>
  s.treasure.jobs.filter((q) => !q.paid && done(s, q) >= q.goal).length;
export function claim(s, i) {
  const t = s.treasure,
    q = t.jobs[i];
  if (!q || q.paid || done(s, q) < q.goal) return;
  q.paid = true;
  t.weekly++;
  t.pieces++;
  let out = "+1 map piece";
  if (t.jobs.every((j) => j.paid)) {
    t.bonus[2]++;
    out += " • Golden chest";
  }
  for (const [n, k] of milestones)
    if (t.weekly === n) {
      if (k < 0) {
        t.pieces += 5;
        out += " • Full map";
      } else {
        t.bonus[k]++;
        out += " • Weekly " + chestNames[k] + " chest";
      }
    }
  return out;
}
export function reroll(s, i) {
  const t = s.treasure,
    q = t.jobs[i];
  if (t.swapped || !q || q.paid || done(s, q) >= q.goal) return false;
  t.jobs[i] = choose(
    s,
    t.day,
    t.jobs.map((x) => x.id),
  );
  t.swapped = true;
  return true;
}
export function sync(s, ms = Date.now()) {
  const t = s.treasure,
    d = dayAt(ms);
  if (t.day >= d) return;
  t.jobs.forEach((_, i) => claim(s, i));
  if (week(d) !== week(t.day)) t.weekly = 0;
  t.rare = 0;
  t.jobs = [];
  t.swapped = false;
  t.day = d;
  for (let i = 0; i < 3; i++)
    t.jobs.push(
      choose(
        s,
        d,
        t.jobs.map((x) => x.id),
      ),
    );
}
export function migrate(s, now = Date.now()) {
  if (s.treasure) return s;
  const existing = s.chests;
  if (!Array.isArray(existing) || existing.length > 6)
    throw Error("Bad chest queue");
  s.treasure = {
    seed: (s.seed ^ 0xe8d87675) >>> 0,
    pieces: 0,
    first: true,
    firstFind: false,
    wreck: false,
    waiting: zeros(6),
    misses: zeros(6),
    minute: 0,
    tiers: [],
    dry: 0,
    luck: 0,
    bonus: zeros(5),
    rare: 0,
    day: -1,
    weekly: 0,
    jobs: [],
    swapped: false,
    run: false,
    clears: zeros(6),
    attempts: 0,
    offers: [0, 1],
  };
  s.chests = [];
  for (const b of existing) drift(s, b);
  sync(s, now);
  return s;
}
export const tutorial = (s) =>
  s.treasure.first && (s.chestStarted || s.opened > 0 || s.record >= 10);
export const maps = (s) =>
  Math.floor(s.treasure.pieces / 5) + Number(tutorial(s));
export const mastery = (s) => s.treasure.clears.filter(Boolean).length;
export const caves = [
  [
    "Crystal Hollow",
    "Clear 18 crystals",
    "Tap a color to shatter its whole touching group. Clear the largest groups first.",
    18,
    6,
    2,
    "samples",
    2,
    "research samples",
  ],
  [
    "Sunken Treasury",
    "Recover 3 chests",
    "Tap valves to drain rows. Collect 3 chests. Optional gems also cost moves.",
    3,
    8,
    1,
    "notes",
    12,
    "boat notes",
  ],
  [
    "Volcanic Chamber",
    "Cool 8 vents",
    "Tap any tile to splash it and its four neighbors. Cover several red vents at once.",
    8,
    5,
    2,
    "bar",
    4,
    "copper bars",
  ],
  [
    "Ancient Vault",
    "Match 5 pairs",
    "Flip two stones per turn. Remember where the matching seals hide.",
    5,
    14,
    2,
    "fragments",
    2,
    "relic fragments",
  ],
  [
    "Golden Grotto",
    "Strike gold 24 times",
    "Tap the moving gold vein in 60s. A miss costs 3s. Leaving pauses the clock.",
    24,
    60,
    2,
    "gems",
    5,
    "gems",
  ],
  [
    "Abyssal Spring",
    "Connect the spring",
    "Rotate pipes clockwise to connect the blue inlet at top left to the outlet at bottom right.",
    1,
    24,
    3,
    "bundles",
    3,
    "project bundles",
  ],
];

function shuffle(t, x) {
  for (let i = x.length - 1; i > 0; i--) {
    const j = roll(t, i + 1);
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}
const rotate = (v) => ((v << 1) & 15) | (v >> 3);
function plumbing(t) {
  // Carve a continuous east/south route before scrambling. N,E,S,W = 1,2,4,8.
  const a = zeros(16).map(() => [3, 5, 6, 7, 10, 12][roll(t, 6)]);
  let pos = 0,
    inlet = 8,
    budget = 13;
  for (const d of [...shuffle(t, [1, 1, 1, 4, 4, 4]), 1]) {
    const solution = inlet | (d === 1 ? 2 : 4);
    // Scramble backwards, reserving enough turns for the star objective.
    const turns = pos === 0 ? 1 : Math.min(budget, roll(t, 4));
    budget -= turns;
    a[pos] = solution;
    for (let j = turns; j > 0; j--) a[pos] = rotate(rotate(rotate(a[pos])));
    pos += d;
    inlet = d === 1 ? 8 : 1;
  }
  return a;
}
export function connected(a) {
  const link = new Set();
  if (a[0] & 8) link.add(0);
  for (const p of link)
    for (const [step, from, to] of [
      [-4, 1, 4],
      [1, 2, 8],
      [4, 4, 1],
      [-1, 8, 2],
    ]) {
      const q = p + step;
      if (Math.abs((p % 4) - (q % 4)) <= 1 && a[p] & from && a[q] & to)
        link.add(q);
    }
  return link;
}
export function begin(s, id) {
  const t = s.treasure;
  if (t.run || !maps(s) || !t.offers.includes(id)) return false;
  if (tutorial(s)) t.first = false;
  else t.pieces -= 5;
  const cells = zeros(id === 3 || id === 5 ? 16 : 25);
  let a;
  switch (id) {
    case 0: {
      // Divide a winding path into three big veins and smaller pockets.
      a = cells;
      const colors = shuffle(t, [0, 1, 2, 3]),
        xFlip = roll(t, 2),
        yFlip = roll(t, 2),
        transpose = roll(t, 2);
      const blocks = shuffle(t, [
        ...colors.slice(0, 3).map((v) => Array(6).fill(v)),
        Array(3).fill(colors[3]),
        [roll(t, 4), roll(t, 4)],
        [roll(t, 4), roll(t, 4)],
      ]);
      blocks.flat().forEach((v, i) => {
        let y = Math.floor(i / 5),
          x = y % 2 ? 4 - (i % 5) : i % 5;
        if (xFlip) x = 4 - x;
        if (yFlip) y = 4 - y;
        a[transpose ? x * 5 + y : y * 5 + x] = v;
      });
      break;
    }
    case 1:
      a = cells;
      for (let y = 0; y < 4; y++) a[y * 5 + roll(t, 5)] = 1;
      for (let y = 2; y < 5; y++) {
        let p = y * 5 + roll(t, 5);
        if (a[p]) p = y * 5 + ((p + 1) % 5);
        a[p] = 2;
      }
      for (let y = 1; y <= 3; y++) {
        let p = y * 5 + roll(t, 5);
        while (a[p]) p = y * 5 + ((p + 1) % 5);
        a[p] = 3;
      }
      break;
    case 2: {
      // Lay out three splash zones so the bonus always has a solution.
      a = cells;
      const pool = new Set();
      for (let j = 0; j < 3; j++) {
        const options = shuffle(
          t,
          a.map((_, i) => [i, ...adjacent(i)]),
        );
        const weight = (group) => group.filter((i) => !pool.has(i)).length;
        const group = options.sort((u, v) => weight(v) - weight(u))[0];
        group.forEach((i) => pool.add(i));
      }
      for (const i of shuffle(t, [...pool]).slice(0, 8)) a[i] = 1;
      break;
    }
    case 3:
      a = shuffle(
        t,
        cells.map((_, i) => 1 + (i % 8)),
      );
      break;
    case 4:
      a = cells;
      a[roll(t, 25)] = 1;
      break;
    case 5:
      a = plumbing(t);
      break;
  }
  t.run = {
    id,
    a,
    left: caves[id][4],
    score: 0,
    bonus: 0,
    depth: 0,
    flip: [],
    extra: false,
    finished: false,
    hit: [],
    turn: 0,
  };
  t.attempts++;
  return true;
}
export const waterCost = (s) => Math.ceil(s.cap * 0.1);
export function refuel(s) {
  const r = s.treasure.run,
    cost = waterCost(s);
  if (!r || r.finished || r.extra || s.water < cost) return false;
  s.water -= cost;
  r.extra = true;
  r.left += r.id === 4 ? 10 : 2;
  return true;
}
function check(r) {
  r.left = Math.max(0, r.left);
  if (r.score >= caves[r.id][3] || !r.left) r.finished = true;
}
export function tick(s, dt) {
  const r = s.treasure.run;
  if (r && r.id === 4 && !r.finished) {
    r.left = Math.round((r.left - dt) * 1000) / 1000;
    check(r);
  }
}
const adjacent = (i) =>
  [
    i - 5,
    i + 5,
    ...(i % 5 ? [i - 1] : []),
    ...(i % 5 === 4 ? [] : [i + 1]),
  ].filter((k) => k >= 0 && k < 25);
export function dig(s, i) {
  const t = s.treasure,
    r = t.run;
  if (!r || r.finished || !Number.isInteger(i) || i < 0 || i >= r.a.length)
    return false;
  const a = r.a,
    v = a[i],
    hit = [i];
  let cost = 1;
  switch (r.id) {
    case 0:
      if (v < 0) return false;
      for (const p of hit) {
        a[p] = -1;
        for (const q of adjacent(p))
          if (a[q] === v && !hit.includes(q)) hit.push(q);
      }
      r.score += hit.length;
      break;
    case 1:
      if (!v || Math.floor(i / 5) > r.depth) return false;
      if (v === 1) r.depth++;
      else if (v === 3) r.bonus++;
      else r.score++;
      a[i] = 0;
      break;
    case 2:
      hit.push(...adjacent(i));
      for (const p of hit) {
        r.score += a[p];
        a[p] = 0;
      }
      break;
    case 3:
      if (!v) return false;
      if (r.flip.length === 2) r.flip = [];
      if (r.flip.includes(i)) return false;
      r.flip.push(i);
      if (r.flip.length === 1) cost = 0;
      else if (a[r.flip[0]] === v) {
        hit.push(r.flip[0]);
        a[i] = a[r.flip[0]] = 0;
        r.score++;
        r.flip = [];
      }
      break;
    case 4:
      if (!v) {
        cost = 3;
        break;
      }
      r.score++;
      cost = 0;
      a[i] = 0;
      a[(i + 1 + roll(t, 24)) % 25] = 1;
      break;
    case 5:
      a[i] = rotate(v);
      if (connected(a).has(15) && a[15] & 2) r.score = 1;
      break;
  }
  r.turn++;
  r.hit = hit;
  r.left -= cost;
  check(r);
  return true;
}
export const challenges = [
  "Finish in 3 taps",
  "Collect all 3 gems before the last chest",
  "Cool all vents in 3 splashes",
  "Win in 10 turns",
  "Keep 35s on the clock",
  "Connect in 13 turns",
];
export const expert = (r) =>
  [
    r.turn <= 3,
    r.bonus === 3,
    r.turn <= 3,
    Math.ceil(r.turn / 2) <= 10,
    r.left >= 35,
    r.turn <= 13,
  ][r.id];
export const prize = (r) => caves[r.id][5] + Number(expert(r));
export const won = (r) => r.score >= caves[r.id][3];
export function settle(s) {
  const t = s.treasure,
    r = t.run;
  if (!r || !r.finished) return;
  const { id } = r,
    [, , , , , , key, n, name] = caves[id],
    k = prize(r);
  let msg;
  if (won(r)) {
    E.drop(s, 1, k);
    t.bonus[k]++;
    s[key] += n;
    s.gems += r.bonus;
    msg =
      chestNames[k] +
      " chest saved • +" +
      n +
      " " +
      name +
      (r.bonus ? " • +" + r.bonus + " gems" : "");
    t.clears[id]++;
    if (t.clears[id] === 1) msg += " • +1% mining water forever";
  } else {
    t.pieces++;
    msg = "Recovered 1 map piece";
  }
  t.run = false;
  const order = shuffle(
    t,
    [0, 1, 2, 3, 4, 5].filter((x) => x !== id),
  );
  order.sort((x, y) => t.clears[x] - t.clears[y]);
  t.offers = order.slice(0, 2);
  return msg;
}
const int = (v, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(v) && v >= 0 && v <= max;
const array = (x, n, max) =>
  Array.isArray(x) && x.length === n && x.every((v) => int(v, max));
export function valid(s) {
  const t = s.treasure,
    r = t?.run;
  if (
    !t ||
    !int(t.seed, 4294967295) ||
    !int(t.pieces) ||
    !int(t.dry, 9) ||
    !int(t.luck, 79) ||
    !int(t.attempts) ||
    !int(t.rare, 5) ||
    !int(t.weekly, 21) ||
    !int(t.day) ||
    !array(t.waiting, 6, 1) ||
    !array(t.misses, 6) ||
    !array(t.bonus, 5, 1000000) ||
    !array(t.clears, 6) ||
    !array(t.offers, 2, 5) ||
    t.offers[0] === t.offers[1] ||
    !array(t.tiers, s.chests.length, 4) ||
    s.chests.length > F.chestCap(s) ||
    !s.chests.every((x) => int(x, 12)) ||
    ![t.first, t.firstFind, t.swapped].every((x) => typeof x === "boolean") ||
    !Number.isFinite(t.minute) ||
    t.minute < 0 ||
    t.minute >= 60 ||
    !Array.isArray(t.jobs) ||
    t.jobs.length !== 3 ||
    !t.jobs.every(
      (q) =>
        q &&
        int(q.id, jobs.length - 1) &&
        Number.isFinite(q.start) &&
        int(q.goal) &&
        q.goal > 0 &&
        typeof q.paid === "boolean",
    )
  )
    return false;
  if (
    t.waiting[1]
      ? !t.wreck ||
        !int(t.wreck.cache, 8) ||
        !Array.isArray(t.wreck.probes) ||
        t.wreck.probes.length > 2 ||
        !t.wreck.probes.every((i) => int(i, 8))
      : t.wreck !== false
  )
    return false;
  if (r === false) return true;
  return (
    r &&
    int(r.id, 5) &&
    t.offers.includes(r.id) &&
    int(r.bonus, 3) &&
    int(r.score, 25) &&
    Number.isFinite(r.left) &&
    r.left >= 0 &&
    r.left <= 70 &&
    int(r.depth, 4) &&
    int(r.turn) &&
    typeof r.finished === "boolean" &&
    typeof r.extra === "boolean" &&
    Array.isArray(r.a) &&
    r.a.length === ([3, 5].includes(r.id) ? 16 : 25) &&
    r.a.every(
      (x) =>
        Number.isInteger(x) &&
        x >= (r.id === 0 ? -1 : 0) &&
        x <= [3, 3, 1, 8, 1, 15][r.id],
    ) &&
    Array.isArray(r.flip) &&
    r.flip.length <= 2 &&
    r.flip.every((x) => int(x, 15)) &&
    Array.isArray(r.hit) &&
    r.hit.every((x) => int(x, 24))
  );
}
