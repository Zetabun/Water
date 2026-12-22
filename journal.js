import { areas } from "./data.js";

// Only add the new journal to legacy saves. Never reset the mine or its timers.
export function migrate(s) {
  if (s.journal === undefined) {
    s.journal = {
      tips: true,
      intro: true,
      coach: 0,
      job: 0,
      base: 0,
      chapter: 0,
      collections: 0,
      ranks: Array(tracks.length).fill(0),
      power: 0,
      flow: 0,
      speed: 0,
      carry: 0,
      wet: 0,
      chains: 0,
      bursts: 0,
      gold: 0,
      geodes: 0,
      critical: 0,
      submerged: 0,
      drained: 0,
      shells: s.shellCount || 0,
      combo: 0,
      streak: 0,
      best: 0,
      bars: 0,
      bonusTime: 0,
      spawn: 0,
    };
  }
  return s;
}
const scale = [1, 5, 20, 50, 100, 500, 2000, 10000];
const series = (n) => scale.map((x) => x * n);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const specimens = (s) => s.marks.filter(Boolean).length;
const sets = (s) =>
  areas.filter((_, i) => s.marks.slice(i * 5, i * 5 + 5).every(Boolean)).length;
export const tracks = [
  ["Rock crusher", "power", (s) => s.total, series(100)],
  ["Spring keeper", "flow", (s) => s.sent, series(60)],
  [
    "Deep diver",
    "speed",
    (s) => s.record,
    [10, 25, 50, 100, 250, 400, 900, 2000],
  ],
  ["Wet seams", "flow", (s) => s.journal.wet, series(10)],
  ["Fault lines", "power", (s) => s.journal.chains, series(3)],
  ["Geysers", "flow", (s) => s.journal.bursts, series(2)],
  ["Gold rush", "speed", (s) => s.journal.gold, series(1)],
  ["Crystal hearts", "power", (s) => s.journal.geodes, series(1)],
  ["Precision", "power", (s) => s.journal.critical, series(10)],
  ["Below the tide", "flow", (s) => s.journal.submerged, series(10)],
  ["Sluice keeper", "flow", (s) => s.journal.drained, series(1)],
  ["Shell hunter", "flow", (s) => s.journal.shells, series(2)],
  [
    "On a roll",
    "power",
    (s) => s.journal.best,
    [5, 10, 20, 30, 45, 60, 80, 100],
  ],
  ["Blacksmith", "power", (s) => s.journal.bars, series(5)],
  ["Navigator", "speed", (s) => s.trips, series(2)],
  ["Green fingers", "flow", (s) => s.harvest, series(1)],
  ["Excavator", "power", (s) => s.digs, series(1)],
  ["Valley builder", "speed", (s) => s.orders, series(1)],
  ["Drift hunter", "speed", (s) => s.opened, series(1)],
  ["Archivist", "power", specimens, [5, 10, 15, 25, 35, 45, 55, 65]],
  ["Scholar", "speed", (s) => sum(s.lab), [1, 2, 4, 6, 8, 10, 13, 16]],
  ["Curator", "speed", (s) => s.found.length, [1, 2, 3, 4, 5, 6, 8, 10]],
  ["Rainmaker", "flow", (s) => s.floods, [1, 2, 3, 5, 8, 12, 25, 50]],
  ["Collector", "speed", sets, [1, 2, 3, 5, 7, 9, 11, 13]],
  ["Dedicated miner", "power", (s) => s.journal.job, series(1)],
];
export const perks = { power: "damage", flow: "water", speed: "drill speed" };
export function medals(s) {
  return tracks.map(([name, stat, read, steps], i) => {
    const rank = s.journal.ranks[i],
      value = Math.floor(read(s)),
      next = steps[rank];
    const ready = steps.slice(rank).filter((x) => x <= value).length;
    return { name, stat, value, next, ready, rank };
  });
}
export function claimMedals(s) {
  let count = 0;
  medals(s).forEach(({ ready, stat }, i) => {
    count += ready;
    s.journal.ranks[i] += ready;
    s.journal[stat] += ready;
  });
  return count;
}

const jobs = [
  ["Break rocks", (s) => s.total, 12],
  ["Mine wet seams", (s) => s.journal.wet, 8],
  ["Make a chain", (s) => s.journal.chains, 1],
  ["Break rocks", (s) => s.total, 40],
  ["Land critical hits", (s) => s.journal.critical, 6],
];
const chapters = [
  [
    "Restore the Spring",
    (s) => s.sent,
    60,
    "water",
    "Open gate 10 with a full tank.",
  ],
  [
    "Restore the Meadow",
    (s) => s.sent,
    210,
    "leaf",
    "Release water or let the tank overflow.",
  ],
  [
    "Open the Forge",
    (s) => s.record,
    25,
    "forge",
    "Open gate 25 to smelt your ore.",
  ],
  [
    "Restore the Pond",
    (s) => s.sent,
    510,
    "water",
    "Deliver water to the surface.",
  ],
  [
    "Unseal the Lab",
    (s) => s.record,
    50,
    "lab",
    "Open gate 50 to earn your first relic.",
  ],
  [
    "Reach the fault",
    (s) => s.record,
    75,
    "drill",
    "Install a pump and open gate 75.",
  ],
  [
    "Find the shrine",
    (s) => s.record,
    100,
    "pearls",
    "Open gate 100 to earn Pearls.",
  ],
  ...areas
    .slice(5, -1)
    .map((a, i) => [
      "Enter " + areas[i + 6][0],
      (s) => s.record,
      a[1],
      "mine",
      "Open gate " + a[1] + ".",
    ]),
];
export function quests(s) {
  const j = s.journal,
    [name, read, n] = jobs[j.job % jobs.length];
  const ch = chapters[j.chapter],
    i = j.collections;
  const out = [
    [
      name,
      read(s) - j.base,
      n,
      "pick",
      "30s double water",
      "Works while mining. Pauses while away.",
    ],
    ch ? [ch[0], ch[1](s), ch[2], ch[3], "5 gems", ch[4]] : null,
    i < areas.length
      ? [
          areas[i][0],
          s.marks.slice(i * 5, i * 5 + 5).filter(Boolean).length,
          5,
          "book",
          "+1% water forever",
          "Discover all five local minerals. Pin a missing one in the field guide.",
        ]
      : null,
  ];
  return out.map((q, i) =>
    q
      ? {
          name: q[0],
          value: Math.floor(q[1]),
          target: q[2],
          icon: q[3],
          reward: q[4],
          detail: q[5],
          ready: q[1] >= q[2],
        }
      : null,
  );
}
export function claim(s, i) {
  const q = quests(s)[i],
    j = s.journal;
  if (!q?.ready) return false;
  if (i === 0) {
    j.job++;
    j.base = jobs[j.job % jobs.length][1](s);
    j.bonusTime += 30;
  }
  if (i === 1) {
    j.chapter++;
    s.gems += 5;
  }
  if (i === 2) j.collections++;
  return q.reward;
}
