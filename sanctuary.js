import * as D from "./depths.js?v=0.10.0";
import * as F from "./flood.js";
import * as W from "./world.js";
import { labels, fmt, routes } from "./data.js";

// Home, companion effect, strength (%), extra parcel contents at Trusted.
export const residents = [
  [0, "rock water", 6, "bundles", 1],
  [1, "garden speed", 12, "scrap", 3],
  [2, "shell soak", 15, "fragments", 1],
  [3, "rare minerals", 10, "pieces", 1],
  [3, "forge speed", 8, "scrap", 3],
  [2, "pump output", 12, "bundles", 2],
  [4, "river speed", 10, "samples", 1],
  [5, "river speed", 12, "notes", 5],
  [1, "night drill speed", 12, "fragments", 1],
  [2, "offline drill speed", 8, "scrap", 4],
  [4, "site discovery speed", 15, "pieces", 1],
  [0, "drill speed", 6, "notes", 4],
];
export const homes = [
  ["Finch lodge", 1, 40, "stone", 25, "tree"],
  ["Flower patch", 2, 100, "stone", 60, "flower"],
  ["Lily pond", 3, 200, "copper", 12, "fish"],
  ["Woodland den", 4, 400, "iron", 12, "tree"],
  ["Moon grove", 5, 900, "samples", 3, "lily"],
  ["Crystal spring", 6, 3000, "fragments", 8, "gem"],
];
export const pipes = [
  ["Gardens", 2, 1, 10, "growth speed", "leaf"],
  ["Wildlife", 1, 1, 15, "gift speed", "tree"],
  ["Mill", 1, 2, 3, "drill & forge speed", "gear"],
  ["River", 1, 1, 6, "expedition speed", "sail"],
  ["Crystal spring", 6, 3, 8, "rare mineral chance", "gem"],
];
export const finds = [
  ["Buried cache", "scrap", 2, 68, 151],
  ["Message bottle", "pieces", 1, 106, 124],
  ["Sun butterfly", "bundles", 2, 130, 55],
  ["Fallen star", "fragments", 1, 75, 52],
  ["Dew pearl", "gems", 1, 117, 148],
  ["Lost satchel", "notes", 4, 156, 33],
];
export const stages = ["Visitor", "Familiar", "Friendly", "Trusted", "Bonded"];
export const hearts = [0, 10, 40, 95, 180];
export const skills = [
  "Spring song • 60s double water from rocks",
  "Pollinate • Next two plantings irrigated free",
  "Pearl dive • 12 extra shell soak marks",
  "Dig up a Golden chest • Open in Maps → Loot",
  "Stoke furnace • Smelt 10 bars at double speed",
  "Rain dance • Fill 15% of the mine tank",
  "Catch a current • Advance your boat by 3 minutes",
  "Salvage • Recover 3 relic fragments",
  "Moon dust • Gain 2 gems",
  "Store energy • 20 minutes of rested drill speed",
  "Scout • Find a complete treasure map",
  "Tailwind • 3 minutes of +10% drill speed",
];
export const chargeRate = (s) => 1 + 0.15 * F.has(s, 38);
export const recharge = 14400;
export function skill(s, i, game) {
  const v = s.san;
  if (!team(s, i) || rank(s, i) < 4 || v.charge[i] < recharge) return false;
  switch (i) {
    case 0:
      s.journal.bonusTime += 60;
      break;
    case 1:
      s.extra[6] += 2;
      break;
    case 2:
      s.extra[3] += 12;
      break;
    case 3:
      s.treasure.bonus[2]++;
      break;
    case 4:
      s.extra[4] += 10;
      break;
    case 5:
      game.addWater(s, s.cap * 0.15);
      break;
    case 6:
      if (!s.sailing) return false;
      s.boat += 180;
      if (s.boat >= routes[s.route][1]) game.arrive(s);
      break;
    case 7:
      s.fragments += 3;
      break;
    case 8:
      s.gems += 2;
      break;
    case 9:
      if (s.rested >= 3600) return false;
      s.rested = Math.min(3600, s.rested + 300);
      break;
    case 10:
      s.treasure.pieces += 5;
      break;
    case 11:
      s.world.blessing += 180;
      break;
  }
  v.charge[i] = 0;
  return true;
}
const zeros = (n) => Array(n).fill(0);
export function migrate(s) {
  if (!s.san)
    s.san = {
      friend: zeros(12),
      charge: zeros(12),
      feed: zeros(12),
      wait: zeros(12),
      jobs: zeros(12),
      ticks: zeros(12),
      gifts: zeros(12),
      bonus: zeros(12),
      names: Array.from({ length: 12 }, () => []),
      team: [],
      homes: zeros(6),
      flow: zeros(5),
      paid: zeros(5),
      time: zeros(5),
      find: -1,
      seek: 30,
      found: 0,
      claimed: 0,
      soak: 0,
      scout: 0,
    };
  return s;
}
export const seen = (s, i) => !!(s.world.seen & (1 << i));
export const rank = (s, i) =>
  seen(s, i) ? hearts.filter((h) => s.san.friend[i] >= h).length : 0;
export const name = (s, i) =>
  String.fromCharCode(...s.san.names[i]) || W.species[i][0];
export function rename(s, i, v) {
  if (!seen(s, i) || !/^[- a-zA-Z0-9]{0,14}$/.test(v)) return false;
  s.san.names[i] = Array.from(v.trim(), (c) => c.charCodeAt(0));
  return true;
}
export function progress(s, n) {
  const v = s.san;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const xp =
    15 * n +
    10 * W.sightings(s) +
    sum(v.friend) +
    12 * sum(v.homes) +
    Math.min(200, v.found * 3 + v.claimed);
  const level = Math.min(50, 1 + Math.floor(xp / 50));
  return {
    xp,
    level,
    slots:
      level >= 20 ? 3 + F.has(s, 39) : level >= 10 ? 2 : level >= 2 ? 1 : 0,
  };
}
export const team = (s, i) => s.san.team.includes(i);
export function effect(s, i) {
  const v = s.san;
  return (team(s, i) ? residents[i][2] : 0) + (v.friend[i] >= 180 ? 1 : 0);
}
export function toggle(s, n, i) {
  const v = s.san;
  if (team(s, i)) v.team.splice(v.team.indexOf(i), 1);
  else if (rank(s, i) < 3 || v.team.length >= progress(s, n).slots)
    return false;
  else v.team.push(i);
  return true;
}
export function request(s, i) {
  const j = s.san.jobs[i];
  const options = [
    ["stone", 15 + i],
    ["notes", 2],
    ["scrap", 1],
    ["copper", 4],
    ["stone", 30],
  ];
  if (s.record >= 50) options.push(["iron", 4]);
  return options[j === 0 ? 0 : (i + j) % options.length];
}
export function give(s, i, job) {
  const v = s.san;
  if (!seen(s, i) || (!job && rank(s, i) === 5)) return false;
  const [key, cost] = job ? request(s, i) : ["pool", 10];
  if (s[key] < cost || (job ? v.wait[i] : v.feed[i]) > 0) return false;
  s[key] -= cost;
  if (job) {
    v.jobs[i]++;
    v.wait[i] = 1200;
    s.gear.scrap += 2;
  } else v.feed[i] = 300;
  v.friend[i] = Math.min(180, v.friend[i] + (job ? 25 : 10));
  return true;
}
export function price(s, i) {
  const [, district, base, key, amount] = homes[i],
    k = s.san.homes[i] + 1;
  return { district, key, water: base * k, cost: amount * k };
}
export function build(s, n, i) {
  const { district, key, water, cost } = price(s, i);
  if (n < district || s.san.homes[i] >= 5 || s.pool < water || s[key] < cost)
    return false;
  s.pool -= water;
  s[key] -= cost;
  s.san.homes[i]++;
  residents.forEach(([home], j) => {
    if (home === i && seen(s, j))
      s.san.friend[j] = Math.min(180, s.san.friend[j] + 5);
  });
  return true;
}
export const capacity = (s, i) =>
  2 + Math.floor(s.san.homes[residents[i][0]] / 2);
export const pace = (s, n) => Math.floor(progress(s, n).level / 5) * 0.02;
export const rate = (s, i, boost = 0) =>
  1 +
  boost +
  (D.event(s) === 4 ? 0.2 : 0) +
  0.1 * F.has(s, 32) +
  F.bless(s, 4) / 100 +
  (s.floods >= 15 ? 0.15 : 0) +
  0.12 * s.san.homes[residents[i][0]] +
  0.15 * s.san.paid[1];
export const interval = 7200;
export const giftCount = (s) => s.san.gifts.reduce((a, b) => a + b, 0);
export const flowCost = (s) =>
  s.san.flow.reduce((a, k, i) => a + k * pipes[i][2], 0);
export const pipeOpen = (s, n, i) =>
  n >= pipes[i][1] && (i !== 4 || s.san.homes[5] > 0);
export function setFlow(s, n, i, k) {
  if (!pipeOpen(s, n, i) || !Number.isInteger(k) || k < 0 || k > 3)
    return false;
  s.san.flow[i] = k;
  if (k === 0) {
    s.san.time[i] = 0;
    s.san.paid[i] = 0;
  }
  return true;
}
export function tick(s, n, dt) {
  if (!n) return;
  const v = s.san;
  for (let i = 0; i < 5; i++) {
    const k = v.flow[i];
    if (!k) continue;
    if (v.time[i] <= 1e-8) {
      const cost = pipes[i][2] * k;
      if (s.pool >= cost) {
        s.pool -= cost;
        v.paid[i] = k;
        v.time[i] = 60;
      } else {
        v.paid[i] = 0;
        v.time[i] = 0;
      }
    }
    v.time[i] = Math.max(0, v.time[i] - dt);
  }
  let boost;
  for (let i = 0; i < 12; i++) {
    if (!seen(s, i)) continue;
    v.feed[i] = Math.max(0, v.feed[i] - dt);
    v.wait[i] = Math.max(0, v.wait[i] - dt);
    if (v.friend[i] >= 95 && team(s, i))
      v.charge[i] = Math.min(recharge, v.charge[i] + dt * chargeRate(s));
    if (v.friend[i] < 10 || v.gifts[i] >= capacity(s, i)) continue;
    boost ??= pace(s, n);
    v.ticks[i] += dt * rate(s, i, boost);
    if (v.ticks[i] >= interval) {
      v.ticks[i] -= interval;
      v.gifts[i]++;
      if (v.friend[i] >= 95 && team(s, i)) v.bonus[i]++;
    }
  }
  if (v.find === -1) {
    v.seek = Math.max(0, v.seek - dt);
    if (!v.seek)
      v.find = (v.found * 5 + Math.floor(s.world.time / 180)) % finds.length;
  }
}
const rewardName = { pieces: "map pieces", scrap: "scrap" };
export const reward = (key, qty) =>
  "+" + fmt(qty) + " " + (rewardName[key] || labels[key]);
function grant(s, key, qty) {
  const target = key === "pieces" ? s.treasure : key === "scrap" ? s.gear : s;
  target[key] += qty;
  return reward(key, qty);
}
export function discover(s) {
  const v = s.san;
  if (v.find < 0) return "";
  const [title, key, qty] = finds[v.find];
  v.find = -1;
  v.found++;
  v.seek = 900;
  return title + " • " + grant(s, key, qty);
}
export function collect(s, i) {
  const v = s.san,
    n = v.gifts[i];
  if (!n) return "";
  const [, , , key, qty] = residents[i];
  const extra = v.bonus[i] ? " • " + grant(s, key, qty * v.bonus[i]) : "";
  const [base, amount] = [
    ["scrap", 1],
    ["notes", 2],
    ["bundles", 1],
  ][i % 3];
  v.claimed += n;
  v.gifts[i] = v.bonus[i] = 0;
  return grant(s, base, amount * n) + extra;
}
export function collectAll(s) {
  const old = [
    s.gear.scrap,
    s.bundles,
    s.notes,
    s.gems,
    s.fragments,
    s.samples,
    s.treasure.pieces,
  ];
  for (let i = 0; i < 12; i++) collect(s, i);
  return [
    s.gear.scrap,
    s.bundles,
    s.notes,
    s.gems,
    s.fragments,
    s.samples,
    s.treasure.pieces,
  ]
    .flatMap((x, j) =>
      x > old[j]
        ? [
            reward(
              [
                "scrap",
                "bundles",
                "notes",
                "gems",
                "fragments",
                "samples",
                "pieces",
              ][j],
              x - old[j],
            ),
          ]
        : [],
    )
    .join(" • ");
}
export function valid(s, n) {
  const v = s.san,
    within = (x, m) => Number.isFinite(x) && x >= 0 && x <= m,
    int = (x, m) => Number.isSafeInteger(x) && within(x, m),
    list = (a, len, fn) => Array.isArray(a) && a.length === len && a.every(fn);
  return !!(
    v &&
    list(v.charge, 12, (x) => within(x, recharge)) &&
    list(v.friend, 12, (x, i) => int(x, 180) && (!x || seen(s, i))) &&
    list(v.feed, 12, (x) => within(x, 300)) &&
    list(v.wait, 12, (x) => within(x, 1200)) &&
    list(v.jobs, 12, (x) => int(x, 1e9)) &&
    list(v.ticks, 12, (x) => within(x, interval)) &&
    list(v.homes, 6, (x) => int(x, 5)) &&
    list(v.gifts, 12, (x, i) => int(x, capacity(s, i))) &&
    list(v.bonus, 12, (x, i) => int(x, v.gifts[i])) &&
    list(
      v.names,
      12,
      (a) =>
        Array.isArray(a) &&
        a.length <= 14 &&
        a.every((x) => int(x, 127)) &&
        /^[- a-zA-Z0-9]*$/.test(String.fromCharCode(...a)),
    ) &&
    list(v.flow, 5, (x) => int(x, 3)) &&
    list(v.paid, 5, (x) => int(x, 3)) &&
    list(v.time, 5, (x) => within(x, 60)) &&
    Number.isInteger(v.find) &&
    int(v.find + 1, 6) &&
    within(v.seek, 900) &&
    int(v.found, 1e9) &&
    int(v.claimed, 1e9) &&
    within(v.soak, 1) &&
    within(v.scout, 1) &&
    Array.isArray(v.team) &&
    v.team.length <= progress(s, n).slots &&
    new Set(v.team).size === v.team.length &&
    v.team.every((i) => int(i, 11) && rank(s, i) >= 3)
  );
}
