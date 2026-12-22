import * as D from "./depths.js?v=0.10.0";
import * as F from "./flood.js";
import * as S from "./sanctuary.js?v=0.10.0";
import * as E from "./equipment.js?v=0.10.0";
import * as T from "./treasure.js?v=0.10.0";
import * as W from "./world.js";
import * as L from "./living.js";
import {
  areas,
  health,
  shares,
  raw,
  thresholds,
  labels,
  shop,
  tierCost,
  projects,
  boatParts,
  routes,
  pairs,
  flowers,
  fmt,
  minerals,
} from "./data.js?v=0.10.0";

import { migrate } from "./journal.js";
export const gates = areas.map((x) => x[1]);
const zeros = (n) => Array(n).fill(0);
const keys = shop.flat().map((x) => x[0]);
export const band = (s) => gates.findIndex((d) => d >= s.depth);
export function floorInfo(s, b = s.region) {
  const start = b ? gates[b - 1] + 1 : 1,
    end = gates[b],
    count = end - start + 1;
  const floor = b === band(s) ? s.depth - start + 1 : count;
  const layer = Number.isFinite(count)
    ? Math.min(2, Math.floor(((floor - 1) * 3) / count))
    : Math.floor((floor - 1) / 50) % 3;
  return { floor, count, start, end, layer };
}
export const layerNames = ["Upper", "Middle", "Deep"];
export function hardness(b, k, layer) {
  const base =
    health[b]?.[k] || Math.ceil(areas[b][9] * [1, 1.1, 1.2, 1.3, 1.4][k]);
  return Math.round(base * (1 + layer * 0.05));
}
export const bitNames = [
  "Quarry wedge",
  "Lime cutter",
  "Copper wedge",
  "Flood bit",
  "Fault breaker",
  "Gem saw",
  "Root shear",
  "Ice auger",
  "Magma blade",
  "Reef cutter",
  "Trench spike",
  "Void chisel",
  "World drill",
];
export function bit(s, b = s.region) {
  const key = raw(b),
    cost = [55, 6, 18, 12, 22, 40, 65, 100, 140, 190, 250, 350, 500][b];
  return { key, cost, owned: !!(s.bits & (1 << b)), name: bitNames[b] };
}
export function fit(s, b) {
  if (!Number.isInteger(b) || b < 0 || b > band(s)) return false;
  const { key, cost, owned } = bit(s, b);
  if (owned || s[key] < cost) return false;
  s[key] -= cost;
  s.bits |= 1 << b;
  return true;
}
export const town = (s) =>
  Math.min(
    thresholds.filter((x) => s.sent >= x).length,
    s.record >= 400 ? 8 : s.record >= 250 ? 7 : s.record >= 150 ? 6 : 5,
  );
export const has = (s, i, j) => Boolean(s.buildings[i] & (1 << j));
export const relic = (s, n) =>
  s.equip.includes(n)
    ? (s.paths[2] >= 4 ? 2 : 1) * (1 + s.levels[n] * 0.25)
    : 0;
export const drills = (s) =>
  (F.active(s, 2) ? 0 : s.u.crank + s.u.rig + s.u.rail) + (town(s) > 0 ? 1 : 0);
export const threshold = (s) => (relic(s, 0) ? 0.7 : 0.75);
export const shellTarget = (s) => Math.max(2, 6 - s.u.jets - F.has(s, 18));
export const skillRate = (s, id) => 1 + 0.25 * F.has(s, id);
export const digRate = (s) =>
  (1 + 0.15 * F.has(s, 33)) * (s.living.event === L.AWAKEN ? 5 : 1);
export const wet = (s, i) =>
  i >= 40 ? s.water >= s.cap * 0.5 : i >= 32 && s.water >= s.cap * threshold(s);
export const quota = (s) =>
  Math.ceil(
    areas[band(s)][2] *
      (F.stars(s, band(s)) >= 3 ? 0.9 : 1) *
      (s.depth <= s.record && s.paths[0] >= 3 ? 0.65 : 1),
  );
export const mapped = (s) =>
  s.floods && s.depth <= s.record && s.done < quota(s);
export const pump = (s) =>
  (D.stars(s, 2) >= 3 ? s.cap * 0.003 : 0) +
  (F.has(s, 19) ? s.cap * 0.005 : 0) +
  (1 +
    (E.bonus(s, 2) +
      S.effect(s, 5) +
      20 * F.has(s, 15) +
      (s.floods >= 25 ? 20 : 0)) /
      100) *
    ((E.power(s, 2) ? 3 : 0) +
      6 * s.u.pump * (1 + s.u.twin) +
      (s.lab[3] >= 4 ? 3 : 0) +
      (s.exhibits[0] ? 3 : 0)) *
    (s.lab[3] >= 3 && s.harvest ? 1.25 : 1);
export const baseLimit = (s) => (has(s, 6, 0) ? 40 : town(s) >= 5 ? 20 : 8);
export const limit = (s) =>
  Math.min(
    48,
    baseLimit(s) +
      s.deep.level[4] +
      W.effect(s, W.TIME) +
      F.has(s, 52) +
      2 * F.has(s, 58),
  );
export const forgeRate = (s) =>
  (F.active(s, 3) ? 0.5 : 1) *
  (has(s, 1, 1) ? 1.3 : 1) *
  (s.u.governor && s.power ? 2 : 1) *
  (s.extra[4] ? 2 : 1) *
  (has(s, 3, 1) ? 1.2 : 1) *
  (1 +
    (E.bonus(s, 4) +
      F.trialBuff(s, 3) +
      F.bless(s, 3) +
      15 * F.has(s, 24) +
      S.effect(s, 4) +
      3 * s.san.paid[2] +
      (E.power(s, 4, true) && s.power ? 20 : 0)) /
      100 +
    W.effect(s, W.FORGE) / 100 +
    (W.weather(s) === 2 ? 0.05 : 0));
export const drillPower = (s) =>
  Math.round((3 ** s.grade + s.temper * 4) * (1 + s.u.heavy * 0.25)) +
  (s.lab[2] ? Math.ceil(pickPower(s) * 0.2) : 0);
export const pickPower = (s) =>
  Math.round(
    (3 ** s.grade + s.temper * 4 + s.u.tip) *
      (1 + s.u.heavy * 0.25 + relic(s, 8) * 0.25),
  );
export function setActive(s, j) {
  const matches = (i) => Math.floor(i / 3) === j;
  return (
    s.found.filter(matches).length === 3 && s.equip.filter(matches).length >= 2
  );
}
export const bonus = (s) =>
  (F.active(s, 0) ? 0.5 : 1) *
  (((D.stars(s, 3) >= 3 ? 5 : 0) +
    s.deep.heart +
    s.deep.world * 2 +
    (D.event(s) === 1 ? 20 : 0) +
    F.trialBuff(s, 0) +
    F.bless(s, 0) +
    10 * F.has(s, 14) +
    (F.mod(s, 1) ? 20 : 0)) /
    100 +
    1 +
    (L.collection(s) ? 0.05 : 0) +
    T.mastery(s) * 0.01 +
    S.effect(s, 0) / 100 +
    (E.power(s, 2, true) ? 0.08 : 0) +
    W.effect(s, W.TRAY) / 100 +
    (W.weather(s) === 1 && s.living.event !== L.RAIN ? 0.05 : 0) +
    s.journal.flow * 0.005 +
    s.journal.collections * 0.01 +
    (s.equip.length >= 2 && s.found.length >= 3
      ? [0, 1, 2].filter((j) => setActive(s, j)).length * 0.1
      : 0) +
    s.u.tray * 0.1 +
    (has(s, 1, 0) ? 0.15 : 0) +
    (has(s, 5, 0) ? 0.1 : 0) +
    (s.marks[18] >= 10 ? 0.02 : 0) +
    relic(s, 3) * 0.15 +
    (s.timed === 1 && s.left > 0 ? 0.5 : 0));
export const reservoir = (s) =>
  s.holdPressure > 0 ||
  s.water >= s.cap ||
  (s.paths[1] >= 3 && s.peak && s.water >= s.cap * 0.4)
    ? 1.25
    : s.water >= s.cap * 0.25
      ? 1.1
      : 1;
export const drillRate = (s, away = false) =>
  (s.living.event === L.DRIVE ? 2 : 1) *
  reservoir(s) *
  (1 + s.journal.speed * 0.005) *
  (1 +
    s.u.belt * 0.1 +
    (2 * s.deep.world +
      E.bonus(s, 1) +
      F.bless(s, 1) +
      10 * F.has(s, 7) +
      5 * F.has(s, 53) +
      (F.mod(s, 2) ? 20 : 0) +
      (s.water === s.cap ? 10 * F.has(s, 17) : 0) +
      F.trialBuff(s, 6) +
      (reservoir(s) > 1 ? F.trialBuff(s, 5) : 0) +
      S.effect(s, 11) +
      3 * s.san.paid[2] +
      (S.effect(s, 8) && W.season(s).night ? S.effect(s, 8) : 0) +
      (E.power(s, 1, true) && s.water >= s.cap * 0.5 ? 10 : 0) +
      (away
        ? E.bonus(s, 7) +
          8 * F.has(s, 50) +
          10 * F.has(s, 57) +
          F.bless(s, 5) +
          S.effect(s, 9) +
          (E.power(s, 7, true) && s.water >= s.cap * 0.5 ? 12 : 0)
        : 0)) /
      100 +
    W.effect(s, W.DRILL) / 100 +
    (!away && s.world.blessing > 0 ? 0.1 : 0) +
    relic(s, 4) * 0.15 +
    (s.lab[2] >= 3 ? 0.15 : 0) +
    (s.timed === 0 && s.left > 0 && (!away || s.awayBoost) ? 0.4 : 0) +
    (s.boost > 0 ? 1 : 0) +
    (s.power > 0 ? 0.25 : 0));
export const random = (s) =>
  (s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
// Shift only the common-rock share so extra rare spawns don't starve ore.
export const rareMultiplier = (s) =>
  (F.active(s, 4) ? 0.5 : 1) *
  (1 +
    (10 * D.efficiency(s, 2) +
      (D.event(s) === 0 ? 25 : 0) +
      E.bonus(s, 5) +
      F.trialBuff(s, 4) +
      F.bless(s, 2) +
      10 * F.has(s, 44) +
      S.effect(s, 3) +
      s.san.paid[4] * 8 +
      (E.power(s, 5, true) && s.water >= s.cap * 0.75 ? 20 : 0)) /
      100) *
  (W.weather(s) === 3 ? 1.1 : 1) *
  (s.water >= s.cap * 0.75 ? 1.5 : 1) *
  (s.living.event === L.SURGE ? 6 : 1);
function rock(s, i) {
  let b = s.region,
    n = random(s) * 100,
    kind = 0;
  const rates = shares[b] || shares[1];
  const mult = rareMultiplier(s);
  if (n < Math.min(rates[0], rates[4] * (mult - 1))) kind = 4;
  if (kind !== 4) {
    while (kind < 4 && n >= rates[kind]) n -= rates[kind++];
    if (kind === 4 && mult < 1 && n >= rates[4] * mult) kind = 0;
  }
  if (
    (s.lab[1] >= 4 || has(s, 4, 1)) &&
    Math.floor(s.pin / 5) === b &&
    random(s) < 0.06
  )
    kind = s.pin % 5;
  const { layer } = floorInfo(s, b);
  const hp = hardness(b, kind, layer) * (F.active(s, 1) ? 2 : 1);
  let water =
    random(s) < 0.24
      ? Math.max(1, Math.floor(areas[b][8] * (random(s) < 0.16 ? 0.45 : 0.11)))
      : 0;
  const golden =
    s.total >= 12 &&
    (s.total === 12 ||
      random(s) <
        (s.living.event === L.GOLD
          ? 0.22
          : (E.power(s, 4) ? 0.024 : 0.012) + F.has(s, 46) * 0.02));
  return {
    kind,
    crystal:
      s.record >= 5 ? D.crystal(s, mult * (D.stars(s, 5) >= 3 ? 1.2 : 1)) : 0,
    hp,
    max: hp,
    water,
    golden,
    ancient:
      s.floods >= 4 &&
      !s.flood.seam &&
      ((s.seed >>> 8) % (F.stars(s) >= 4 ? 300 : 600) === 0 ||
        s.flood.breaks === 749),
    rich: !!(b && kind === 2 && layer && (s.seed >>> 8) % 10 < layer),
  };
}
export function grid(s) {
  s.tiles = Array.from({ length: 48 }, (_, i) => rock(s, i));
  s.targets = [-1, -1, -1, -1];
  if (!s.total && !s.floods && s.region === 0) {
    const rows = [
      "00100102",
      "01001000",
      "00000004",
      "10001000",
      "02010300",
      "00100020",
    ];
    s.tiles.forEach((x, i) => {
      x.kind = +rows[i >> 3][i % 8];
      x.max = x.hp = health[0][x.kind];
      x.water = [3, 11, 19, 22, 27, 29, 38, 42, 45].includes(i)
        ? i === 19
          ? 3
          : 2
        : 0;
    });
  }
}
function resetMine(s) {
  if (s.journal) {
    s.journal.combo = 0;
    s.journal.streak = 0;
  }
  Object.assign(s, {
    depth: 1,
    region: 0,
    done: 0,
    shards: 0,
    water: 0,
    cap: 100,
    grade: 0,
    temper: 0,
    boards: {},
    powerOn: false,
    queue: [],
    power: 0,
    peak: false,
    targets: [],
    work: [0, 0.45, 0.85, 1.2],
    blast: 0,
    hydro: 0,
    boost: 0,
    readyTime: 0,
    soak: zeros(16),
    shells: zeros(16),
    shellCount: 0,
    pack: 0,
    baseOre: 0,
    baseWater: 0,
    holdPressure: 0,
    earned: 0,
    peakDepth: 1,
    autoTime: 0,
    parked: false,
    hitCount: 0,
    autotank: false,
    autoGate: false,
    tide: false,
    autoShop: false,
    autoForge: false,
    routeDrill: 0,
    materials: zeros(13),
    packStats: {},
    u: Object.fromEntries(keys.map((k) => [k, 0])),
  });
  for (const k of [
    "stone",
    "iron",
    "steel",
    "bar",
    "copper",
    ...areas.slice(5).map((x) => x[6]),
  ])
    s[k] = 0;
}
export function fresh(seed = Date.now()) {
  const s = {
    version: 1,
    seed: seed >>> 0,
    at: Date.now(),
    total: 0,
    drillBreaks: 0,
    record: 0,
    sent: 0,
    pool: 0,
    floods: 0,
    gems: 0,
    samples: 0,
    pearls: 0,
    fragments: 0,
    marks: zeros(65),
    claimed: zeros(13),
    paths: zeros(4),
    lab: zeros(4),
    pin: -1,
    found: [],
    equip: [],
    levels: zeros(10),
    buildings: [1, 0, 0, 0, 0, 0, 0, 0],
    bundles: 0,
    orders: 0,
    cropTime: 0,
    orderOn: false,
    notes: 0,
    boat: 0,
    autoBoat: true,
    sailing: true,
    route: 0,
    charts: 0,
    trips: 0,
    parts: 0,
    salvage: 0,
    buoys: 0,
    atlas: 0,
    harvest: 0,
    plants: [0, 1],
    breeds: zeros(4),
    plantTime: 0,
    autoPlant: true,
    gardenOn: true,
    irrigate: false,
    fed: false,
    channels: [10, 14, -1, 9, 3, 5, 0, -1, 0, 15, 10, 12, 3, 5, 10, 5],
    exhibits: zeros(3),
    bones: [0, 0, 0],
    duplicates: zeros(3),
    habitat: 0,
    digTime: 0,
    rubbings: 0,
    cleared: [],
    actions: 0,
    tool: 1,
    digs: 0,
    chests: [],
    chestTime: 0,
    chestStarted: false,
    opened: 0,
    belt: [],
    timed: -1,
    left: 0,
    extra: zeros(8),
    rested: 0,
    sound: true,
    haptic: true,
    motion: true,
    awayBoost: false,
    autoHold: false,
  };
  resetMine(s);
  migrate(s);
  L.migrate(s);
  W.migrate(s, false);
  T.migrate(s);
  E.migrate(s);
  S.migrate(s);
  s.bits = 0;
  F.migrate(s, false);
  D.migrate(s);
  grid(s);
  return s;
}
export function newZone(s, b) {
  s.packStats[s.region] = [s.pack, s.baseWater, s.baseOre];
  s.boards[s.region] = s.tiles;
  s.region = b;
  [s.pack, s.baseWater, s.baseOre] = s.packStats[b] || [0, 0, 0];
  if (s.boards[b]) {
    s.tiles = s.boards[b];
    delete s.boards[b];
    s.targets = [-1, -1, -1, -1];
  } else grid(s);
}
export function addWater(s, n) {
  s.flood.water += n;
  let spill = Math.max(0, s.water + n - s.cap);
  s.water = Math.min(s.cap, s.water + n);
  if (s.water === s.cap) s.peak = true;
  if (spill && s.u.turbine && s.powerOn) {
    let use = Math.min(spill, Math.max(0, ((s.u.fly ? 30 : 6) - s.power) * 3));
    s.power += use / 3;
    spill -= use;
  }
  if (spill && s.record >= 10 && E.power(s, 3)) {
    const keep = Math.min(spill, Math.max(0, s.cap * 0.1 - s.gear.reserve));
    s.gear.reserve += keep;
    spill -= keep;
  }
  if (s.record < 10) s.shards += spill;
  else send(s, spill);
}
export function send(s, n) {
  s.sent += n;
  s.pool += n;
  D.route(s, n);
}
export function exposed(s, level) {
  return s.shells.reduce(
    (n, v, i) => n + (level < s.cap * (i < 8 ? threshold(s) : 0.5) ? v : 0),
    0,
  );
}
export function canRelease(s) {
  return !F.active(s, 5) || F.challengeDone(s) || s.flood.used < 3;
}
export function release(s, level) {
  if (!canRelease(s) || level >= s.water || level < 0) return false;
  if (F.active(s, 5) && !F.challengeDone(s)) s.flood.used++;
  return drain(s, level);
}
export function drain(s, level) {
  if (s.water <= level) return 0;
  let shells = exposed(s, level);
  s.shells.forEach((v, i) => {
    if (level < s.cap * (i < 8 ? threshold(s) : 0.5)) s.shells[i] = 0;
  });
  if (s.lab[0] >= 3 && s.water === s.cap) s.holdPressure = 20;
  if (level < 0.4 * s.cap) s.peak = false;
  send(s, s.water - level + s.shards);
  s.shards = 0;
  s.water = level;
  if (E.power(s, 3) && s.gear.reserve) {
    const back = Math.min(s.cap - level, s.gear.reserve);
    s.gear.reserve -= back;
    s.water += back;
  }
  const count = (n) =>
    Math.floor((s.shellCount + shells) / n) - Math.floor(s.shellCount / n);
  s[raw(s.region)] +=
    shells * (s.region ? 1 : 2) +
    Math.floor(relic(s, 5) * shells) +
    (has(s, 2, 0) ? count(4) : 0);
  s.samples += count(10);
  s.fragments += Math.max(count(12), s.u.wash && shells >= 6 ? 1 : 0);
  s.shellCount += shells;
  s.journal.shells += shells;
  W.roll(s, W.TRAY, shells);
  s.journal.drained++;
  return shells;
}
export function gateNeeds(s) {
  const i = band(s),
    [, depth, , cap, , toll, res] = areas[i];
  let req = [
    ["Depth " + depth + " survey", s.depth === depth && s.done >= quota(s)],
    ["Full tank • " + fmt(cap) + " L", s.cap >= cap && s.water >= s.cap],
  ];
  if (toll) req.push([fmt(toll) + " " + labels[res], s[res] >= toll]);
  if (i === 3) req.push(["Pump installed", s.u.pump]);
  if (i === 4) req.push(["Turbine installed", s.u.turbine]);
  if (s.deep.target === 7 + i) req.push(["Defeat " + D.bosses[i], false]);
  return req;
}
export const atGate = (s) => s.depth === gates[band(s)] && s.done >= quota(s);
export const canGate = (s) => atGate(s) && gateNeeds(s).every((x) => x[1]);
export const canMine = (s) => !atGate(s) || s.region !== band(s) || !s.parked;
export function gate(s) {
  if (!canGate(s)) return false;
  let i = band(s),
    d = s.depth;
  s[areas[i][6]] -= areas[i][5];
  drain(s, s.cap * 0.4);
  if (s.record < d) {
    if (d >= 50) s.samples += d === 50 ? 3 : 2;
    if (d === 50 && !s.found.length) {
      s.found.push(0);
      s.equip.push(0);
    }
  }
  F.gate(s, i);
  s.record = Math.max(s.record, d);
  if (d === 10) E.starter(s);
  s.depth++;
  s.done = 0;
  s.peakDepth = s.depth;
  s.readyTime = 0;
  s.parked = false;
  newZone(s, band(s));
  return true;
}
export function flood(s, plan = F.blank()) {
  if (!F.validPlan(s, plan)) return false;
  drain(s, 0);
  // The reserve can top the tank back up during a drain. Deliver it too.
  send(s, s.water + s.gear.reserve);
  const reward = F.finish(s, plan);
  const tip = s.u.tip,
    belt = s.u.belt;
  s.gear.reserve = 0;
  if (!s.deep.bought && s.flood.history[0][8] === 1 && !s.flood.history[0][9])
    s.deep.noShop = 1;
  s.deep.bought = 0;
  s.deep.target = -1;
  s.deep.strikes = 0;
  resetMine(s);
  if (s.paths[0]) s.u.crank = 1;
  if (s.paths[0] >= 2) s.grade = 1;
  if (s.paths[2] < 2) s.pin = -1;
  if (s.paths[2] >= 3) s.fragments += 10;
  if (s.paths[3]) s.bar = 8;
  if (s.flood.start > 1) {
    const deep = s.flood.start === 101;
    s.depth = s.peakDepth = s.flood.start;
    s.cap = deep ? 2500 : 500;
    s.grade = deep ? 2 : 1;
    s.u.crank = s.u.rig = s.u.pump = 1;
    if (deep) {
      s.u.turbine = s.u.rail = 1;
      s.powerOn = true;
    }
  }
  if (F.has(s, 25)) s.u.tip = Math.min(2, tip);
  if (F.has(s, 27)) s.u.belt = Math.min(2, belt);
  if (F.has(s, 28)) s.autotank = s.autoShop = true;
  if (F.has(s, 29)) s.autoForge = true;
  if (s.floods >= 20) s.autoGate = true;
  if (F.has(s, 59)) s.rested = Math.min(3600, s.rested + 300);
  if (s.floods >= 5)
    E.grant(s, E.roll(s.gear, 8) * 7 + (E.roll(s.gear, 12) ? 3 : 4), 11);
  s.water = s.cap * (s.paths[1] >= 4 ? 1 : s.paths[1] ? 0.25 : 0);
  s.peak = s.water === s.cap;
  s.region = band(s);
  grid(s);
  return reward;
}
export function abandon(s) {
  const heavy = F.active(s, 1);
  if (!F.abandon(s)) return false;
  if (heavy)
    for (const board of new Set([s.tiles, ...Object.values(s.boards)]))
      for (const t of board) {
        t.max = Math.ceil(t.max / 2);
        t.hp = Math.ceil(t.hp / 2);
      }
  return true;
}
export function tank(s) {
  let b = band(s),
    a = areas[b];
  return {
    cap: a[3],
    cost: b <= 2 && s.paths[1] >= 2 ? 0 : a[4],
    res: b === 1 ? "stone" : a[6],
  };
}
export function buyTank(s) {
  let t = tank(s);
  if (t.cap <= s.cap || s[t.res] < t.cost) return false;
  s[t.res] -= t.cost;
  s.cap = t.cap;
  s.peak = false;
  if (s.paths[1]) s.water = Math.max(s.water, s.cap / 4);
  return true;
}
export function quote(s, item) {
  const [key, , , , res, base, d, max] = item,
    lv = s.u[key],
    full = lv >= (max ? max * (1 + s.grade) : 1);
  const cost = Math.ceil(base * 1.55 ** (max ? lv % max : 0));
  const reason =
    F.active(s, 2) && ["crank", "rig", "rail"].includes(key)
      ? "Lone Miner • Surface drill only"
      : full
        ? "Owned"
        : s.depth < d
          ? "Depth " + d
          : key === "crank" && s.water < 10
            ? "Need 10 L"
            : s[res] < cost
              ? "Need " + fmt(cost - s[res]) + " more " + labels[res]
              : "";
  return { key, res, lv, full, cost, reason };
}
export function buy(s, item) {
  const q = quote(s, item);
  if (q.reason) return false;
  s[q.res] -= q.cost;
  s.u[q.key]++;
  s.deep.bought = 1;
  if (q.key === "crank") s.water -= 10;
  if (q.key === "turbine") s.powerOn = true;
  return true;
}
export const gradeCost = (s, i) =>
  Math.ceil((i ? 12 : 8) * (F.bless(s, 3) ? 0.75 : 1));
export function temper(s) {
  const rank = s.temper + 1,
    mat = raw(rank + 4);
  if (band(s) < rank + 4 || s[mat] < 100 || s.gems < 5) return false;
  s[mat] -= 100;
  s.gems -= 5;
  s.temper = rank;
  return true;
}
export function queue(s, metal, count) {
  const ore = metal === "bar" ? "copper" : "iron";
  count = Math.min(Math.floor(s[ore] / 4), count);
  if (!Number.isInteger(count) || count < 1 || s.peakDepth <= 25) return false;
  s[ore] -= 4 * count;
  const last = s.queue.at(-1);
  if (last?.metal === metal) ((last.n += count), (last.total += count));
  else s.queue.push({ metal, n: count, total: count, time: 0 });
  return true;
}
export function chooseTarget(s, j, avoid = -1) {
  const taken = s.targets;
  let best = -1,
    score = -Infinity;
  s.tiles.forEach((t, i) => {
    let value = random(s) * 4 + (t.hp < t.max ? 5 : 0);
    if (t.kind + s.region * 5 === s.pin) value += 12;
    if (
      i === avoid ||
      taken.some((k, h) => k === i && h !== j && h < drills(s))
    )
      value -= 30;
    if (i >= 32 && wet(s, i) && !s.shellCount && s.shells[i - 32] === 0)
      value += 6 + s.soak[i - 32];
    if (s.routeDrill === 1 && t.water) value += 8;
    if (s.routeDrill === 2 && t.kind === 2) value += 8;
    if (s.routeDrill === 3 && wet(s, i) && s.shells[i - 32] < 1 + s.u.basket)
      value += 10;
    if (s.routeDrill === 4) value -= t.hp;
    if (value > score) {
      score = value;
      best = i;
    }
  });
  return best;
}
export function previewDrain(s, level) {
  const copy = {
    ...s,
    world: structuredClone(s.world),
    gear: { ...s.gear },
    deep: { ...s.deep, banks: [...s.deep.banks] },
    shells: [...s.shells],
    journal: { ...s.journal },
  };
  const shells = drain(copy, level);
  return {
    after: copy,
    shells,
    ore: copy[raw(s.region)] - s[raw(s.region)],
    litres: copy.sent - s.sent,
  };
}
export const pressure = (s) => Math.round((reservoir(s) - 1) * 100);
export const rowsUnder = (s) => Number(wet(s, 40)) + Number(wet(s, 32));
export const comboSpeed = (s) =>
  Math.min(30, Math.floor(s.journal.combo / 5) * 5);
// A connected seam pays once per original tile. Resolve the whole group before
// choosing another drill target, leaving all replacement tiles out of this hit.
export function connected(s, i) {
  const list = [i];
  for (const j of list) {
    const a = s.tiles[j];
    for (const k of [j - 1, j + 1, j - 8, j + 8]) {
      const b = s.tiles[k];
      if (!b || Math.abs((j % 8) - (k % 8)) > 1 || list.includes(k)) continue;
      if ((a.water && b.water) || (a.kind >= 2 && b.kind === a.kind))
        list.push(k);
      if (list.length === (F.has(s, 8) ? 7 : 5)) return list;
    }
  }
  return list;
}
function growGeode(s, i) {
  if (s.tiles.some((t) => t.geode)) return;
  const start = Math.min(4, Math.floor(i / 8)) * 8 + Math.min(6, i % 8);
  for (const k of [start, start + 1, start + 8, start + 9]) {
    const tile = s.tiles[k];
    tile.geode = true;
    tile.hp += Math.ceil(tile.max * 0.5);
    tile.max = tile.hp;
  }
}
export function strike(s, i, manual = false, emit, damage = 0, cascade = 0) {
  const tile = s.tiles[i],
    wetDrill = !manual && !damage && wet(s, i);
  if (!cascade && !damage && tile) {
    const d = s.deep;
    D.hit(s, i, manual, E.grant, addWater);
    if (!manual) {
      const a = D.stars(s, 1);
      d.strikes++;
      if (a >= 2 && d.strikes % 10 === 0)
        performStrike(s, (i + 1) % 48, false, emit, drillPower(s), 1);
      if (a >= 3 && d.strikes % 50 === 0)
        for (let k = 1; k <= (a >= 4 ? 8 : 4); k++)
          performStrike(s, (i + k) % 48, false, emit, drillPower(s) * 2, 1);
      if (
        !F.active(s, 2) &&
        d.level[0] &&
        d.strikes % Math.max(10, Math.round(30 / D.efficiency(s, 0))) === 0
      ) {
        const k = (i + 8) % 48;
        performStrike(s, k, false, emit, s.tiles[k].hp, 1);
      }
    }
  }
  performStrike(s, i, manual, emit, damage, cascade);
  if (damage || cascade || !tile) return;
  let targets = [];
  if (manual && E.power(s, 0) && W.weather(s) === 1 && ++s.gear.bolts >= 24) {
    s.gear.bolts = 0;
    targets = Array.from({ length: 6 }, (_, row) => row * 8 + (i % 8));
  } else if (
    wetDrill &&
    s.tiles[i] !== tile &&
    E.power(s, 1) &&
    ++s.gear.waves >= 60
  ) {
    s.gear.waves = 0;
    targets = Array.from({ length: 8 }, (_, col) => 40 + col);
  }
  for (const p of targets)
    if (p !== i || s.tiles[i] === tile)
      performStrike(s, p, false, emit, s.tiles[p].hp, 1);
}
function performStrike(s, i, manual, emit, damage, cascade) {
  let t = s.tiles[i];
  if (!t) return;
  const b = s.region,
    u = s.u,
    sub = wet(s, i),
    a = areas[b];
  s.hitCount++;
  let crit =
    !!s.total &&
    !damage &&
    (random(s) <
      0.05 +
        (manual && D.stars(s, 0) >= 3 ? 0.04 : 0) +
        F.has(s, 6) * 0.03 +
        u.edge * 0.02 +
        relic(s, 6) * 0.05 +
        (has(s, 7, 1) ? 0.05 : 0) ||
      (u.perfect && s.hitCount % 8 === 0));
  const j = s.journal;
  let hit = damage || (manual ? pickPower(s) : drillPower(s)) * (crit ? 2 : 1);
  if (!damage) {
    if (crit) j.critical++;
    // Carry fractional damage forward so early ranks count on a one-damage drill.
    j.carry +=
      hit *
      (j.power +
        2 *
          ((!manual && D.stars(s, 1) ? 15 : 0) +
            D.mastery(s, b) +
            (D.complete(s, b) ? 10 : 0) +
            (F.stars(s) ? 5 : 0) +
            F.trialBuff(s, 1) +
            (manual
              ? 12 * F.has(s, 4) + F.trialBuff(s, 2)
              : 10 * F.has(s, 5))) +
        (s.bits & (1 << b) ? 50 : 0) +
        (manual
          ? (W.effect(s, W.PICK) +
              E.bonus(s, 0) +
              (E.power(s, 0, true) && j.combo >= 5 ? 18 : 0)) *
            2
          : 0));
    hit += Math.floor(j.carry / 200);
    j.carry %= 200;
  }
  if (
    manual &&
    !damage &&
    s.living.site === L.VAULT &&
    s.living.marks.includes(i)
  )
    hit = Math.max(t.hp, hit);
  t.hp -= hit;
  if (
    !damage &&
    ((crit && (relic(s, 1) || s.lab[1] >= 2)) ||
      (u.fault && s.hitCount % 6 === 0))
  ) {
    for (let k of [i - 1, i + 1, i - 8, i + 8])
      if (s.tiles[k] && Math.abs((k % 8) - (i % 8)) <= 1)
        s.tiles[k].hp = Math.max(1, s.tiles[k].hp - Math.ceil(hit * 0.3));
  }
  if (t.hp > 0) {
    emit?.({ i, kind: t.kind, hit, crit, manual, sub });
    return;
  }
  const k = t.kind,
    id = b * 5 + k;
  const replay = mapped(s) && b === band(s),
    credits = replay ? 5 : 1;
  const links = manual && !damage && s.total ? connected(s, i).slice(1) : [];
  if (links.length) j.chains++;
  if (manual) {
    j.combo++;
    j.best = Math.max(j.best, j.combo);
    j.streak = 4;
  }
  if (t.water) j.wet++;
  if (sub) j.submerged++;
  const prize = !cascade ? L.uncover(s, i, manual) : 0;
  if (
    E.power(s, 5) &&
    W.season(s).night &&
    s.living.site < 0 &&
    s.living.pending < 0 &&
    s.living.blocks > 1
  )
    s.living.blocks--;
  if (s.living.site < 0 && s.living.pending < 0 && s.living.blocks > 1) {
    s.san.scout += S.effect(s, 10) / 100;
    if (s.san.scout >= 1) {
      s.san.scout--;
      s.living.blocks--;
    }
  }
  L.discover(s, random);
  const golden = !!t.golden,
    geode =
      t.geode && !s.tiles.some((tile, index) => index !== i && tile.geode);
  if (golden) {
    s.gems++;
    j.gold++;
    W.roll(s, W.DRILL);
    E.drop(s, 2);
  }
  if (geode) {
    s.gems += 3;
    s.fragments++;
    j.geodes++;
    W.roll(s, W.PICK);
    E.drop(s, 3);
  }
  const stone = (credits + (golden ? 5 : 0)) * (s.deep.rush ? 2 : 1);
  D.broken(s, t, b);
  s.total++;
  s.flood.breaks++;

  const ancient = t.ancient && !s.flood.seam;
  if (ancient) {
    s.flood.seam = 1;
    s.flood.ores++;
    for (const board of [s.tiles, ...Object.values(s.boards)])
      for (const rock of board) rock.ancient = false;
  }
  const quake = F.has(s, 9) && s.flood.breaks % 100 === 0;
  if (quake)
    for (const other of s.tiles)
      if (other !== t)
        other.hp = Math.max(1, other.hp - Math.ceil(other.max * 0.15));
  T.search(s, 0);
  s.stone += stone;
  D.recordBase(
    s,
    id,
    (s.lab[1] >= 3 && id === s.pin ? 2 : 1) * (relic(s, 9) ? 2 : 1),
  );
  if (k === 4) {
    T.rare(s);
    if (s.total % 2 === 0) s.gems++;
    if (s.living.event === L.AWAKEN || random(s) < 0.12) s.fragments++;
  }
  let ore = k === 2 && b ? (t.rich ? 2 : 1) : 0;
  let litres = t.water;
  if (!litres && s.lab[0] && s.total % 10 === 0) litres = 1;
  const burst =
    s.total === 24 || (t.water > 0 && s.total > 8 && random(s) < 0.075);
  if (burst) {
    litres += Math.max(8, Math.round(a[8] * 0.45));
    j.bursts++;
  }
  if (s.record < 10 && s.total === 1) litres = 3;
  // Compress guaranteed water and ore with known surveys. Otherwise shorter
  // surveys remove the resources for the next toll and make later runs slower.
  const surveyBoost = replay && s.paths[0] >= 4 ? 2 : 1;
  const mappedYield =
    surveyBoost / (s.paths[0] >= 3 ? 0.65 : 1) / (F.stars(s, b) >= 3 ? 0.9 : 1);
  s.pack += replay ? Math.round(credits * mappedYield) : credits;
  s.baseOre += ore;
  s.baseWater += litres;
  if (s.pack >= 20) {
    const extra = Math.max(0, a[7] - s.baseOre);
    ore += extra;
    litres += Math.max(0, a[8] - s.baseWater);
    s.pack -= 20;
    s.baseWater = 0;
    s.baseOre = 0;
  }
  if (k === 2 && b) {
    if (crit && u.assay) ore++;
    if (s.extra[2]) {
      s.extra[2]--;
      ore++;
    }
    if (has(s, 7, 0) || (s.lab[2] >= 4 && s.marks[id] % 5 === 0)) ore++;
  }
  if (F.stars(s, b) >= 2) {
    const amount = b ? ore : stone;
    s.flood.carry[b] += amount;
    s[raw(b)] += Math.floor(s.flood.carry[b] / 10);
    s.flood.carry[b] %= 10;
  }
  if (ore) s[raw(b)] += ore;
  if (k === 4) litres += 5;
  if (id === 18) litres += 2;
  if (litres >= 6) {
    litres += u.tap;
    if (s.lab[0] >= 2) s.tiles[(i + 1) % 48].water ||= 2;
    if (s.breeds[0] >= 3 && s.total % 10 === 0) litres += 2;
  }
  litres *=
    (s.living.event === L.RAIN ? 3 : 1) *
    (j.bonusTime > 0 ? 2 : 1) *
    bonus(s) *
    (sub ? 1.5 + (E.bonus(s, 3) + 15 * F.has(s, 16)) / 100 : 1) *
    (crit && s.marks[18] >= 100 ? 1.1 : 1);
  addWater(s, litres);
  if (sub && s.shells[i - 32] < 1 + u.basket) {
    s.soak[i - 32] += (E.power(s, 3, true) ? 2 : 1) + (s.extra[3] ? 1 : 0);
    s.san.soak += S.effect(s, 2) / 100;
    if (s.san.soak >= 1) {
      s.soak[i - 32]++;
      s.san.soak--;
    }
    if (s.extra[3]) s.extra[3]--;
    if (s.soak[i - 32] >= shellTarget(s)) {
      s.shells[i - 32]++;
      s.soak[i - 32] = 0;
    }
  }
  if (s.record < 10 && s.water === s.cap && !s.shells.some(Boolean))
    s.shells[2 + 8] = 1;
  const old = s.depth;
  if (b === band(s) && !atGate(s)) {
    s.done += credits * surveyBoost;
    if (s.done >= quota(s) && s.depth !== a[1]) {
      s.record = Math.max(s.record, s.depth);
      s.done -= quota(s);
      s.depth++;
      if (
        ((b >= 1 || s.floods) && s.depth === a[1]) ||
        (b === 12 && s.depth === 2051)
      ) {
        if (s.deep.target >= 0 && s.deep.target < 7) {
          s.deep.hp = 1;
          s.deep.zone = b;
          D.hit(s, i, false, E.grant, addWater);
        }
        D.spawn(s, 7 + b, b);
      }
      if (b === 12 && s.depth >= 2051) s.flood.mask |= 1 << 12;
      s.peakDepth = s.depth;
    }
  }

  s.tiles[i] = rock(s, i);
  if (s.total === 55 || (s.total > 100 && random(s) < 0.005)) j.spawn = 1;
  if (j.spawn && !cascade && !links.length && !s.tiles.some((t) => t.geode)) {
    growGeode(s, i);
    j.spawn = 0;
  }
  if (u.split && t.hp < 0) {
    let next = s.tiles[(i + 1) % 48];
    next.hp = Math.max(1, next.hp + t.hp);
  }
  s.targets.forEach((v, j) => {
    if (v === i) s.targets[j] = -1;
  });
  if (!manual && !damage && !s.chestStarted && ++s.drillBreaks >= 5) {
    s.chestStarted = true;
    E.starter(s);
    T.drift(s, b);
  }
  emit?.({
    i,
    kind: k,
    id,
    hit,
    manual,
    crit,
    sub,
    ore,
    litres,
    broken: true,
    crystal: t.crystal,
    prize,
    stone,
    golden,
    ancient,
    quake,
    geode,
    burst,
    chain: links.length,
    cascade,
    up: old !== s.depth,
  });
  links.forEach((k, n) => strike(s, k, true, emit, s.tiles[k].hp, n + 1));
  if (j.spawn && !cascade && links.length && !s.tiles.some((t) => t.geode)) {
    growGeode(s, i);
    j.spawn = 0;
  }
}

export function project(s, i, j) {
  let price = s.buildings[i] ? 5 : 0;
  if (town(s) <= i || has(s, i, j) || price > s.bundles) return;
  s.bundles -= price;
  s.buildings[i] |= 1 << j;
}
export function sail(s, r) {
  if (r === 2 && s.record < 50) return;
  if (s.route !== r) {
    s.boat = 0;
    s.buoys = 0;
  }
  s.route = r;
  s.sailing = true;
}
export const boatSpeed = (s) =>
  (s.living.event === L.CURRENT ? 3 : 1) *
  (1 +
    (5 * D.efficiency(s, 4) +
      E.bonus(s, 6) +
      10 * F.has(s, 31) +
      10 * F.has(s, 55) +
      S.effect(s, 6) +
      S.effect(s, 7) +
      s.san.paid[3] * 6) /
      100 +
    (s.parts >= 2 ? 0.2 : 0) +
    relic(s, 7) * 0.2);
export function steer(s) {
  if (
    !s.sailing ||
    !town(s) ||
    s.buoys >= 3 ||
    s.boat < (routes[s.route][1] * s.buoys) / 3
  )
    return false;
  s.buoys++;
  s.boat += 20;
  if (s.buoys === 3) {
    s.notes++;
    if (s.parts) s.gems++;
  }
  if (s.boat >= routes[s.route][1]) arrive(s);
  return true;
}
export function arrive(s) {
  s.boat = 0;
  s.buoys = 0;
  s.trips++;
  if (s.trips % 3 === 0) s.deep.salvage++;
  if (D.stars(s, 6) >= 3) s.notes++;
  if (++s.flood.trips % 5 === 0 && F.has(s, 35)) s.notes += 2;
  T.search(s, 1);
  W.roll(s, W.TIME);
  E.drop(s, 4);
  if (E.power(s, 6) && E.roll(s.gear, 120) === 0) s.treasure.pieces += 5;
  if (E.power(s, 6, true)) s.notes++;
  const haul = s.living.event === L.CURRENT ? 2 : 1;
  s.notes += haul * routes[s.route][2] * (s.parts >= 3 ? 2 : 1);
  s.charts = Math.min(6, s.charts + 1);
  if (s.route === 1) {
    s.salvage += haul * (s.parts >= 4 ? 2 : 1);
    if (s.salvage >= 3) {
      s.salvage -= 3;
      s.fragments++;
    }
  }
  if (s.route === 2) s.samples += haul;
  if (!s.autoBoat) s.sailing = false;
}
export function irrigated(s) {
  // Pipe masks in clockwise order N E S W. A crop tile is a terminal.
  let net = new Set(),
    todo = [[0, 8]];
  while (todo.length) {
    let [i, inlet] = todo.pop(),
      m = s.channels[i];
    if (net.has(i) || !(m & inlet)) continue;
    net.add(i);
    if (m === -1) continue;
    if (m & 1 && i > 3) todo.push([i - 4, 4]);
    if (m & 2 && i % 4 !== 3) todo.push([i + 1, 8]);
    if (m & 4 && i < 12) todo.push([i + 4, 1]);
    if (m & 8 && i % 4) todo.push([i - 1, 2]);
  }
  return net;
}
export const cropDuration = (s) =>
  (s.fed ? 300 : 600) / (s.lab[3] ? 1.2 : 1) / (s.lab[3] >= 2 ? 1.1 : 1);
export const gardenSpeed = (s) =>
  1 +
  (5 * D.efficiency(s, 4) +
    F.bless(s, 4) +
    F.has(s, 30) * 10 +
    (s.fed ? 15 * F.has(s, 36) : 0) +
    S.effect(s, 1) +
    10 * s.san.paid[0]) /
    100;
export const ripe = (s) => s.gardenOn && s.plantTime >= cropDuration(s);
export const seedOpen = (s, i) =>
  i === 0 ||
  i === 1 ||
  (i === 2 && s.harvest >= 6) ||
  (i >= 3 && i < flowers.length && s.breeds[i - 3] >= 3);
export const hybrid = (s) =>
  pairs.findIndex(([a, b]) => s.plants.includes(a) && s.plants.includes(b));
export function plant(s, bed, id) {
  if (town(s) < 2 || ![0, 1].includes(bed) || !seedOpen(s, id) || ripe(s))
    return false;
  if (!s.gardenOn || s.plants[bed] !== id) {
    s.plants[bed] = id;
    s.gardenOn = true;
    s.plantTime = 0;
    s.garden.tended = 0;
    return true;
  }
  return false;
}
export function tend(s, i) {
  if (
    town(s) < 2 ||
    !s.gardenOn ||
    ripe(s) ||
    ![0, 1].includes(i) ||
    s.garden.tended & (1 << i) ||
    s.plantTime === 0
  )
    return false;
  s.garden.tended |= 1 << i;
  s.plantTime = Math.min(cropDuration(s), s.plantTime + cropDuration(s) * 0.1);
  return true;
}
export function collect(s) {
  if (town(s) < 2 || !ripe(s)) return false;
  harvest(s);
  if (relic(s, 2) && s.harvest % 5 === 4) harvest(s);
  return true;
}
export function harvest(s) {
  s.harvest++;
  if (++s.flood.crops % 5 === 0 && F.has(s, 34)) s.gear.scrap++;
  E.drop(s, 5);
  // Always pay something for a crop, even without a pipe connection.
  s.gear.scrap++;
  s.garden = { last: -1, matched: 0, bonus: 0, tended: 0 };
  T.search(s, 2);
  s.plantTime = 0;
  s.fed = false;
  const net = irrigated(s);
  if (net.has(2) && net.has(7)) {
    const p = hybrid(s);
    if (p >= 0) {
      s.garden.last = p;
      s.garden.matched = has(s, 5, 1) ? 2 : 1;
      const previous = s.breeds[p];
      s.breeds[p] += s.garden.matched;
      if (Math.floor(s.breeds[p] / 3) > Math.floor(previous / 3)) {
        s.garden.bonus = 1;
        if (p === 0) s.gear.scrap += 2;
        if (p === 1) s.notes += 4;
        if (p === 2) s.rubbings += 2;
        if (p === 3) s.gems++;
      }
    }
  }
  if (!s.autoPlant) s.gardenOn = false;
}
export function finishSlab(s, bonus = false) {
  let i = s.habitat,
    n = 1 << Math.floor(random(s) * 6);
  if (s.bones[i] & n) s.duplicates[i]++;
  else s.bones[i] |= n;
  if (s.duplicates[i] >= 3 && s.bones[i] !== 63) {
    s.bones[i] |= s.bones[i] + 1;
    s.duplicates[i] -= 3;
  }
  if (s.bones[i] === 63) s.exhibits[i] = 1;
  s.digs++;
  s.deep.parts++;
  T.search(s, 3);
  E.drop(s, 6);
  s.rubbings += (bonus ? 2 : 1) + F.has(s, 37);
  s.digTime = 0;
  s.actions = 0;
  s.cleared = [];
}
export const skeleton = [
  7, 12, 13, 14, 16, 18, 19, 20, 21, 22, 23, 25, 26, 28, 29,
];
export function dig(s, i) {
  if (s.cleared.includes(i)) return;
  let cells =
    s.tool === 0
      ? [
          i,
          ...skeleton.filter(
            (j) => Math.abs(j - i) === 1 || Math.abs(j - i) === 6,
          ),
        ]
      : s.tool === 1
        ? [i - 1, i, i + 1].filter(
            (j) => Math.floor(j / 6) === Math.floor(i / 6),
          )
        : [i, i + 1, i + 6, i + 7].filter((j) => j < 36 && j % 6 >= i % 6);
  if (s.extra[7] > 0) {
    const clue = skeleton.find(
      (j) => !s.cleared.includes(j) && !cells.includes(j),
    );
    if (clue != null) {
      cells.push(clue);
      s.extra[7]--;
    }
  }
  s.cleared = [...new Set([...s.cleared, ...cells])];
  let complete = skeleton.every((j) => s.cleared.includes(j));
  if (++s.actions >= 8 || complete) {
    finishSlab(s, complete);
    return true;
  }
}
export function chestOptions(s) {
  let mine = [0, 1, 2, 3, 4].filter(
    (x) => (x !== 2 || s.depth > 10) && (x !== 4 || s.depth > 25),
  );
  let other = [5];
  if (town(s) >= 2) other.push(6);
  if (s.record >= 50) other.push(7);
  return [
    -1,
    mine[s.opened % mine.length],
    s.opened && town(s)
      ? other[(s.opened - 1) % other.length]
      : mine[(s.opened + 1) % mine.length],
  ];
}
export const chestRegion = (s) => (T.bonusCount(s) ? s.region : s.chests[0]);
export function take(s, id) {
  if (!T.chestCount(s) || !chestOptions(s).includes(id)) return false;
  if (id === -1) {
    const b = chestRegion(s);
    s[raw(b)] += b ? 4 : 12;
  } else if (s.belt.length < 3) s.belt.push(id);
  else return false;
  E.drop(s, 0, T.tier(s));
  T.openBonus(s);
  s.opened++;
  if (s.opened % 10 === 0) s.gems += 3;
  return true;
}
export function activate(s, j) {
  let id = s.belt[j];
  if (id == null) return;
  if (id <= 1) {
    if (s.left > 0) return "A boost is already running";
    s.timed = id;
    s.left = 180;
  } else if (id === 5) {
    if (!s.sailing) return "Launch a boat first";
    s.boat += 180;
    if (s.boat >= routes[s.route][1]) arrive(s);
  } else s.extra[id] += [0, 0, 4, 12, 10, 0, 2, 2][id];
  s.belt.splice(j, 1);
}
// Park only when stored, queued or unrefined inputs cover the missing decisions.
function funded(s) {
  if (s.deep.target >= 7) return false;
  const b = band(s),
    a = areas[b],
    t = tank(s);
  if (s.water < s.cap) return false;
  const costs = { [a[6]]: a[5] };
  if (t.cap > s.cap) costs[t.res] = (costs[t.res] || 0) + t.cost;
  if (b === 3 && !s.u.pump) costs.bar = (costs.bar || 0) + 8;
  if (b === 4 && !s.u.turbine) costs.steel += 12;
  return Object.entries(costs).every(([k, n]) => {
    if (k !== "bar" && k !== "steel") return s[k] >= n;
    return (
      s[k] +
        Math.floor(s[k === "bar" ? "copper" : "iron"] / 4) +
        s.queue.reduce((a, q) => a + (q.metal === k ? q.n : 0), 0) >=
      n
    );
  });
}
export function step(s, dt, emit, away = false, avoid = -1, onBoard = true) {
  if (away) {
    // Active finds wait for the player. Automatic production cannot spend them
    // or duplicate temporary event bonuses while simulating an absence.
    const w = s.living;
    s.living = { ...w, event: -1, site: -1, marks: [], pending: 0 };
    try {
      simulate(s, dt, emit, true, avoid);
    } finally {
      s.living = w;
    }
  } else {
    simulate(s, dt, emit, false, avoid);
    L.tick(s, dt, random, addWater, onBoard);
  }
}
function simulate(s, dt, emit, away, avoid) {
  let t = town(s);
  F.tick(s, dt);
  W.advance(s, dt, away);
  S.tick(s, t, dt);
  D.tick(
    s,
    dt,
    send,
    s.deep.level[3] ? (Math.max(1, drills(s)) * drillRate(s, away)) / 2.5 : 0,
  );
  if (t >= 2) {
    s.treasure.minute += dt;
    while (s.treasure.minute >= 60) {
      s.treasure.minute -= 60;
      T.search(s, 5);
    }
  }
  const j = s.journal;
  j.streak = Math.max(0, j.streak - dt);
  if (!j.streak) j.combo = 0;
  if (!away) j.bonusTime = Math.max(0, j.bonusTime - dt);
  if (s.chestStarted && s.chests.length < F.chestCap(s)) {
    s.chestTime += dt;
    if (s.chestTime >= 1200) {
      s.chestTime -= 1200;
      T.drift(s, s.region);
    }
  }
  if (t >= 1 && s.sailing) {
    s.boat += dt * boatSpeed(s);
    if (s.boat >= routes[s.route][1]) arrive(s);
  }
  if (t >= 2) {
    if (s.orderOn && s.buildings[1] && s.pool >= 25) {
      s.cropTime += dt;
      if (s.cropTime >= 120) {
        s.cropTime = 0;
        s.bundles++;
        s.orders++;
        s.pool -= 25;
      }
    }
    if (s.gardenOn) {
      if (
        s.plantTime === 0 &&
        !s.fed &&
        (s.extra[6] || (s.irrigate && s.pool >= 25))
      ) {
        if (s.extra[6]) s.extra[6]--;
        else s.pool -= 25;
        s.fed = true;
      }
      s.plantTime = Math.min(
        cropDuration(s),
        s.plantTime + dt * gardenSpeed(s),
      );
      if (s.autoPlant && ripe(s)) collect(s);
    }
  }
  if (s.record >= 50 && t >= 3) {
    s.digTime += dt * digRate(s);
    if (s.digTime >= 900) finishSlab(s);
    if (has(s, 2, 1)) {
      s.atlas += dt;
      if (s.atlas >= 900 && s.pool >= 75) {
        s.pool -= 75;
        s.samples++;
        s.atlas -= 900;
      }
    }
  }
  if (s.queue.length) {
    let q = s.queue[0];
    q.time += dt * forgeRate(s);
    while (q.time >= 3 && q.n) {
      q.time -= 3;
      q.n--;
      s[q.metal]++;
      if (++s.flood.bars % 10 === 0 && F.has(s, 26)) s[q.metal]++;
      s.journal.bars++;
      if (D.stars(s, 4) >= 3 && s.journal.bars % 12 === 0) s[q.metal]++;
      T.search(s, 4);
      W.roll(s, W.FORGE);
      E.drop(s, 7);
      if (s.extra[4]) s.extra[4]--;
    }
    if (!q.n) s.queue.shift();
  }
  s.autoTime += dt;
  if (s.autoTime >= 1) {
    s.autoTime %= 1;
    if (s.autoForge && (has(s, 4, 0) || F.has(s, 29))) {
      queue(s, "bar", 50);
      queue(s, "steel", 50);
    }
    if (s.autotank && town(s) >= 2) buyTank(s);
    if (s.autoShop && s.paths[3] >= 2 && s.stone >= 100) {
      if (!s.u.crank) buy(s, shop[1][0]);
      else if (!buy(s, shop[0][0])) buy(s, shop[1][1]);
    }
    if (
      (s.autoGate || (s.flood.auto && F.stars(s, band(s)) === 5)) &&
      s.depth <= s.record &&
      canGate(s)
    )
      gate(s);
    if (
      s.tide &&
      !F.active(s, 5) &&
      s.peakDepth >= 75 &&
      s.water >= 0.9 * s.cap &&
      s.shells.reduce((a, b) => a + b, 0) >= 6 &&
      gates[band(s)] - s.depth > 5
    )
      drain(s, 0.4 * s.cap);
  }
  s.blast = Math.max(0, s.blast - dt * skillRate(s, 54));
  s.hydro = Math.max(0, s.hydro - dt * skillRate(s, 56));
  s.boost = Math.max(0, s.boost - dt);
  s.holdPressure = Math.max(0, s.holdPressure - dt);
  if (atGate(s) && (s.readyTime > 0 || funded(s))) {
    s.readyTime += dt;
    if (s.readyTime >= 1200) s.parked = true;
  }
  if (s.parked) return;
  if (s.u.turbine) {
    s.power = Math.max(
      has(s, 6, 1) ? 1 : 0,
      s.power - (dt * (s.u.governor ? 5 : 3)) / 60,
    );
    if (s.u.dynamo && s.power > 0) s.blast = Math.max(0, s.blast - dt);
  }
  let flow = pump(s);
  if (flow) addWater(s, (flow * dt) / 60);
  const active = !away || s.awayBoost;
  if (s.left > 0 && active && drills(s)) s.left = Math.max(0, s.left - dt);
  let speed = drillRate(s, away);
  if (!away && s.rested > 0 && !s.left && drills(s)) {
    speed *= 1.25;
    s.rested = Math.max(0, s.rested - dt * 0.25);
  }
  if (!F.active(s, 2) && D.stars(s, 1) >= 5 && (s.deep.drills += dt) >= 5) {
    s.deep.drills -= 5;
    strike(s, chooseTarget(s, 0, avoid), false, emit);
  }
  for (let j = 0; j < drills(s); j++) {
    if (s.targets[j] < 0) s.targets[j] = chooseTarget(s, j, avoid);
    s.work[j] += dt * speed;
    while (s.work[j] >= 2.5) {
      if (s.targets[j] < 0) s.targets[j] = chooseTarget(s, j, avoid);
      s.work[j] -= 2.5;
      let idx = s.targets[j];
      strike(s, idx, false, emit);
      if (s.exhibits[2] && s.hitCount % 20 === 0)
        strike(s, (idx + 1) % 48, false, emit, 1);
    }
  }
}
export function offline(s, seconds, now = Date.now()) {
  const span = Math.min(limit(s) * 3600, Math.floor(seconds));
  if (!(span > 0)) return;
  const before = [s.total, s.trips, s.harvest, s.digs, s.chests.length, s.sent];
  const original = s.gear.active;
  if (s.gear.away >= 0) E.switchKit(s, s.gear.away);
  const restedRate =
    (D.stars(s, 7) >= 3 ? 1.2 : 1) *
    (E.power(s, 7) ? 0.2 : 0.1) *
    (1 + 0.1 * F.has(s, 51));
  const hold = s.timed,
    waterTime = s.journal.bonusTime;
  s.journal.bonusTime = 0;
  s.journal.combo = 0;
  s.journal.streak = 0;
  if (!s.awayBoost) s.timed = -1;
  const w = s.living;
  s.living = { ...w, event: -1, site: -1, marks: [], pending: 0 };
  try {
    // Credit only the first capped interval. Settle completed jobs at each UTC boundary.
    const start = now - Math.floor(seconds) * 1000;
    for (let j = 0; j < span; j++) {
      if (T.dayAt(start + j * 1000) > s.treasure.day)
        T.sync(s, start + j * 1000);
      simulate(s, 1, null, true, -1);
    }
    T.sync(s, now);
  } finally {
    E.switchKit(s, original);
    s.living = w;
  }
  W.advance(s, seconds - span, true);
  s.timed = hold;
  s.journal.bonusTime = waterTime;
  s.rested = Math.min(3600, s.rested + (seconds - span) * restedRate);
  return [s.total, s.trips, s.harvest, s.digs, s.chests.length, s.sent].map(
    (x, i) => Math.round(x - before[i]),
  );
}
