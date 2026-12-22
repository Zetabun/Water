// Active-play timers are saved independently of the mine's production clock.
export const events = [
  [
    "Crystal Surge",
    90,
    "gem",
    "New rocks are 6× as likely to hold a rare mineral.",
  ],
  [
    "Gold Rush",
    75,
    "stone",
    "Gold spreads through the shaft. Mine golden tiles for gems and extra stone.",
  ],
  ["Monsoon", 75, "rain", "Rain triples the water mined from rocks."],
  ["Overdrive", 60, "drill", "All working drills strike twice as fast."],
  [
    "Ancient Awakening",
    120,
    "bone",
    "The fossil workshop works 5× faster. Rare rocks always drop a relic fragment.",
  ],
  [
    "Gemfall",
    60,
    "gems",
    "One gem lands in the reservoir every 6 seconds. Collected automatically.",
  ],
  [
    "Lucky Current",
    120,
    "sail",
    "Your boat travels 3× faster and returns with double notes, salvage and samples.",
  ],
];
export const sites = [
  [
    "Ancient Spring",
    60,
    "spring",
    "A spring feeds 30% of your tank into the shaft over one minute.",
  ],
  [
    "Crystal Cavern",
    60,
    "gem",
    "Break the six marked crystals for a gem each. Your drills can help.",
  ],
  [
    "Underground River",
    10,
    "wave",
    "A torrent pours a full tank into the shaft in ten seconds. Extra water follows the overflow pipes.",
  ],
  [
    "Buried Ruins",
    0,
    "relics",
    "Recover 3 relic fragments and a research sample from the old chambers.",
  ],
  [
    "Treasure Vault",
    30,
    "chest",
    "Hit the six gold seals by hand in 30 seconds. Each gives a gem. Open all six for 5 extra gems and 2 relic fragments.",
  ],
];
export const SURGE = 0,
  GOLD = 1,
  RAIN = 2,
  DRIVE = 3,
  AWAKEN = 4,
  GEMFALL = 5,
  CURRENT = 6;
export const SPRING = 0,
  CAVERN = 1,
  RIVER = 2,
  RUINS = 3,
  VAULT = 4;
export function migrate(s) {
  s.living ??= {
    event: -1,
    last: -1,
    seconds: 0,
    next: 75,
    seen: events.map(() => 0),
    pending: -1,
    site: -1,
    remaining: 0,
    marks: [],
    found: sites.map(() => 0),
    blocks: 18,
    wins: 0,
    amount: 0,
  };
  return s;
}
export function valid(w) {
  const base = migrate({}).living;
  return (
    Object.entries(base).every(([k, x]) =>
      Array.isArray(x)
        ? Array.isArray(w[k]) &&
          w[k].every((n) => Number.isInteger(n) && n >= 0)
        : Number.isFinite(w[k]),
    ) &&
    w.seen.length === events.length &&
    w.found.length === sites.length &&
    w.marks.length <= 6 &&
    w.marks.every((i) => i < 48) &&
    [w.event, w.last].every((i) => i === -1 || events[i]) &&
    [w.pending, w.site].every((i) => i === -1 || sites[i])
  );
}
export const collection = (s) => s.living.found.every(Boolean);
export function discover(s, random) {
  const w = s.living;
  if (w.site >= 0 || w.pending >= 0 || --w.blocks > 0) return;
  const unseen = sites.map((_, i) => i).filter((i) => !w.found[i]);
  const pool = unseen.length ? unseen : sites.map((_, i) => i);
  w.pending = pool[Math.floor(random(s) * pool.length)];
  w.blocks = 80 + Math.floor(random(s) * 81);
}
export function explore(s, random) {
  const w = s.living,
    id = w.pending;
  if (id < 0 || w.site >= 0) return false;
  w.pending = -1;
  w.found[id]++;
  w.remaining = sites[id][1];
  w.marks = [];
  if (id === RUINS) {
    s.fragments += 3;
    s.samples++;
    return true;
  }
  w.site = id;
  w.amount = id === SPRING ? s.cap * 0.3 : id === RIVER ? s.cap : 0;
  if (id === VAULT || id === CAVERN) {
    // One target per row. Marks belong to shaft positions, not replacement rocks.
    w.marks = Array.from(
      { length: 6 },
      (_, i) => i * 8 + Math.floor(random(s) * 8),
    );
  }
  return true;
}
export function uncover(s, i, manual) {
  const w = s.living;
  if (!w.marks.includes(i) || (w.site === VAULT && !manual)) return 0;
  w.marks.splice(w.marks.indexOf(i), 1);
  s.gems++;
  if (w.marks.length) return 1;
  const vault = w.site === VAULT;
  if (vault) {
    s.gems += 5;
    s.fragments += 2;
    w.wins++;
  }
  finish(w);
  return vault ? 6 : 1;
}
function finish(w) {
  w.site = -1;
  w.remaining = 0;
  w.amount = 0;
  w.marks = [];
}
export function begin(s, id, random) {
  const w = s.living;
  w.event = id;
  w.last = id;
  w.seen[id]++;
  w.seconds = events[id][1];
  w.next = 300 + Math.floor(random(s) * 421);
  if (id === GOLD) {
    const slots = s.tiles
      .map((_, i) => i)
      .filter((i) => !s.tiles[i].geode && !s.tiles[i].golden);
    for (let n = 0; n < 5 && slots.length; n++)
      s.tiles[slots.splice(Math.floor(random(s) * slots.length), 1)[0]].golden =
        true;
  }
}
export function tick(s, dt, random, addWater, onBoard) {
  const w = s.living;
  if (onBoard && w.site >= 0) {
    const t = Math.min(dt, w.remaining);
    if (w.amount > 0) addWater(s, (w.amount * t) / sites[w.site][1]);
    w.remaining -= t;
    if (w.remaining < 1e-7) finish(w);
  }
  if (!s.total || s.journal.intro) return;
  w.next -= dt;
  if (w.event >= 0) {
    const left = Math.max(0, w.seconds - dt);
    if (w.event === GEMFALL)
      s.gems +=
        Math.ceil((w.seconds - 1e-7) / 6) - Math.ceil((left - 1e-7) / 6);
    w.seconds = left;
    if (left < 1e-7) {
      w.event = -1;
      w.seconds = 0;
    }
  }
  if (w.next <= 0 && w.event < 0) {
    const eligible = [SURGE, GOLD, RAIN, GEMFALL];
    if (s.u.crank || s.sent >= 60) eligible.push(DRIVE);
    if (s.sent >= 60 && s.sailing) eligible.push(CURRENT);
    if (s.sent >= 510 && s.record >= 50) eligible.push(AWAKEN);
    const choices = eligible.filter((i) => i !== w.last);
    begin(s, choices[Math.floor(random(s) * choices.length)], random);
  }
}
