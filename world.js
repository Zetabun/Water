import { RAIN } from "./living.js";
import { towns } from "./data.js";
export const PICK = 0,
  DRILL = 1,
  TRAY = 2,
  FORGE = 3,
  TIME = 4;
// Each eligible action is one roll. The counter persists across shafts.
export const drops = [
  ["Diamond edge", "pick", "Geodes", 10, 5, 2, "pick damage"],
  ["Amber bearing", "gear", "Gold rocks", 20, 5, 2, "drill speed"],
  ["Pearl mesh", "tray", "Shells", 40, 5, 2, "water yield"],
  ["Ember brick", "forge", "Smelted bars", 120, 5, 3, "forge speed"],
  ["Tide clock", "sail", "River trips", 240, 8, 1, "offline limit"],
];
export function migrate(s, legacy = true) {
  if (!s.world) {
    const inherited = legacy ? (s.buildings?.[6] & 1 ? 8 : 4) : 0;
    s.world = {
      time: 0,
      roll: (s.seed ^ 0x48c8b75d) >>> 0,
      ranks: [0, 0, 0, 0, inherited],
      misses: [0, 0, 0, 0, 0],
      inherited,
      seen: 0,
      blessing: 0,
      log: [],
      newCount: 0,
    };
  }
  return s;
}
export function valid(w) {
  return (
    w &&
    Number.isFinite(w.time) &&
    w.time >= 0 &&
    Number.isInteger(w.roll) &&
    [0, 4, 8].includes(w.inherited) &&
    [w.ranks, w.misses].every(
      (xs) =>
        Array.isArray(xs) &&
        xs.length === drops.length &&
        xs.every((x) => Number.isInteger(x) && x >= 0),
    ) &&
    w.ranks[TIME] >= w.inherited &&
    w.ranks.every((n, i) => n <= drops[i][4]) &&
    w.misses.every((n, i) => n < guarantee(w, i)) &&
    Array.isArray(w.log) &&
    w.log.length <= 8 &&
    w.log.every((i) => Number.isInteger(i) && drops[i]) &&
    Number.isInteger(w.newCount) &&
    w.newCount >= 0 &&
    w.newCount <= 28 &&
    Number.isInteger(w.seen) &&
    w.seen >= 0 &&
    w.seen < 2 ** species.length &&
    Number.isFinite(w.blessing) &&
    w.blessing >= 0
  );
}
export function guarantee(w, i) {
  // Shorter wait for the first bearing and first expedition souvenir.
  if (i === DRILL && !w.ranks[i]) return 5;
  if (i === TIME && w.ranks[i] === w.inherited) return 120;
  return drops[i][3] * 2;
}
export function roll(s, i, count = 1) {
  const w = s.world,
    odds = drops[i][3],
    cap = drops[i][4];
  for (let n = 0; n < count && w.ranks[i] < cap; n++) {
    w.roll = (Math.imul(w.roll, 1664525) + 1013904223) >>> 0;
    if (++w.misses[i] < guarantee(w, i) && w.roll / 4294967296 >= 1 / odds)
      continue;
    w.ranks[i]++;
    w.misses[i] = 0;
    w.log.unshift(i);
    w.log.length = Math.min(w.log.length, 8);
    w.newCount++;
  }
}
export const effect = (s, i) => s.world.ranks[i] * drops[i][5];
export const dropText = (i, n) =>
  "+" + drops[i][5] * n + (i === TIME ? "h " : "% ") + drops[i][6];
export const phases = ["Day", "Sunset", "Night", "Dawn"];
export const skies = ["Clear", "Rain", "Breeze", "Mist"];
export const climate = [
  "Clear skies",
  "+5% water from rocks",
  "+5% forge speed",
  "+10% rare mineral chance",
];
export const weather = (s) =>
  s.living.event === RAIN
    ? 1
    : [0, 2, 1, 3, 2, 0, 3, 1, 0, 1, 2, 3][Math.floor(s.world.time / 180) % 12];
export function season(s) {
  const t = s.world.time % 720;
  const phase = t < 270 ? 0 : t < 360 ? 1 : t < 630 ? 2 : 3;
  const sky = weather(s);
  return {
    t,
    phase,
    sky,
    night: phase === 2,
    until: [270, 360, 630, 720][phase] - t,
    change:
      s.living.event === RAIN ? s.living.seconds : 180 - (s.world.time % 180),
  };
}
export function advance(s, dt, away) {
  s.world.time += dt;
  if (!away) s.world.blessing = Math.max(0, s.world.blessing - dt);
}
export const species = [
  ["Spring finch", 1, "Any time"],
  ["Honeywing", 2, "Daylight"],
  ["Pond carp", 3, "Any time"],
  ["Red fox", 4, "Any time"],
  ["Town cat", 5, "Any time"],
  ["Reed frog", 6, "Any time"],
  ["White heron", 7, "Any time"],
  ["River otter", 8, "Any time"],
  ["Moon moth", 2, "Night"],
  ["Rain snail", 3, "Rain"],
  ["Lantern owl", 4, "Night"],
  ["Blue swift", 5, "Breeze"],
];
export const habitat = (i) => towns[species[i][1] - 1] + " • " + species[i][2];
export function present(s, n, i) {
  const { sky, night } = season(s);
  return (
    n >= species[i][1] &&
    (i === 1
      ? !night
      : i === 8 || i === 10
        ? night
        : i === 9
          ? sky === 1
          : i === 11
            ? sky === 2
            : true)
  );
}
export function spot(s, n, i) {
  const w = s.world;
  if (!species[i] || !present(s, n, i) || w.seen & (1 << i)) return false;
  w.seen |= 1 << i;
  s.gems += 2;
  w.blessing += 90;
  return true;
}
export const sightings = (s) =>
  species.filter((_, i) => s.world.seen & (1 << i)).length;
