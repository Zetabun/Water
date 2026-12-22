import test from "node:test";
import assert from "node:assert/strict";
import * as T from "../treasure.js";
import * as G from "../game.js";

const day = 86400000;
const monday = Date.UTC(2026, 11, 21);
function fresh(seed = 33) {
  const s = G.fresh(seed);
  delete s.treasure;
  return T.migrate(s, monday);
}
function cave(i, seed) {
  const s = fresh(seed);
  s.chestStarted = true;
  s.treasure.offers = [i, (i + 1) % 6];
  assert.ok(T.begin(s, i));
  assert.equal(T.maps(s), 0);
  assert.ok(!T.begin(s, i));
  return s;
}
test("legacy chests retain order, tier and region, and a trial map unlocks once", () => {
  const s = G.fresh(99);
  delete s.treasure;
  s.chestStarted = true;
  s.chests = [3, 2, 0];
  const seed = s.seed;
  T.migrate(s);
  assert.equal(s.seed, seed);
  assert.deepEqual(s.chests, [3, 2, 0]);
  const snap = JSON.stringify(s);
  assert.equal(JSON.stringify(T.migrate(JSON.parse(snap))), snap);
  assert.ok(T.valid(s));
  assert.equal(G.chestRegion(s), 3);
  assert.ok(G.take(s, -1));
  assert.equal(s.iron, 4);
  assert.ok(T.begin(s, 1));
  s.earned = 1;
  G.flood(s);
  assert.equal(s.treasure.first, false);
  assert.equal(s.treasure.run.id, 1);
  assert.ok(T.valid(s));
});
test("bonus loot, belt limits and both guarantees are independent of drift storage", () => {
  const s = fresh(),
    t = s.treasure;
  t.luck = 79;
  T.drift(s, 1);
  assert.equal(T.tier(s), 4);
  t.dry = 9;
  T.drift(s, 2);
  assert.ok(t.tiers[1] >= 2);
  for (let i = 0; i < 10; i++) T.drift(s, 0);
  assert.equal(s.chests.length, 6);
  t.bonus[2]++;
  s.belt = [0, 0, 0];
  assert.ok(!G.take(s, 0));
  assert.equal(T.chestCount(s), 7);
  assert.ok(G.take(s, -1));
  assert.equal(s.chests.length, 6);
  assert.equal(t.pieces, 1);
  assert.ok(G.take(s, -1));
  assert.equal(s.gems, 10);
  assert.equal(t.pieces, 4);
  assert.equal(s.fragments, 5);
  assert.ok(T.valid(s));
});
test("one discovery per activity waits through offline progress and a flood", () => {
  const s = fresh(),
    t = s.treasure;
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 1000; j++) T.search(s, i);
    assert.ok(t.waiting[i]);
  }
  const old = structuredClone(t.wreck);
  G.offline(s, 3600, monday + 3600000);
  s.earned = 1;
  G.flood(s);
  assert.deepEqual(t.wreck, old);
  assert.equal(T.waiting(s), 6);
  for (let i = 0; i < 6; i++) {
    assert.ok(T.investigate(s, i, 0));
    assert.ok(!T.investigate(s, i, 1));
  }
  assert.equal(t.pieces, 6);
  assert.equal(T.waiting(s), 0);
  assert.ok(T.valid(s));
});
test("wreck clues and payout survive saves, failed dives retain an iron chest", () => {
  for (const win of [true, false]) {
    let s = fresh();
    s.treasure.misses[1] = 39;
    G.arrive(s);
    const p = s.treasure.wreck.cache;
    T.dive(s, (p + 1) % 9);
    s = JSON.parse(JSON.stringify(s));
    assert.ok(T.valid(s));
    assert.ok(!T.investigate(s, 1, 0));
    T.dive(s, (p + 1) % 9);
    assert.equal(s.treasure.wreck.probes.length, 1);
    T.dive(s, (p + 2) % 9);
    T.dive(s, win ? p : (p + 3) % 9);
    assert.equal(T.tier(s), win ? 2 : 1);
    assert.equal(T.chestCount(s), 1);
    assert.equal(s.treasure.pieces, 1);
    assert.ok(!T.dive(s, p));
    assert.ok(T.valid(s));
  }
});
test("UTC contracts only use unlocked jobs, reroll once and auto-pay before rollover", () => {
  const s = fresh(),
    t = s.treasure;
  assert.ok(t.jobs.every((q) => q.id < 4));
  const id = t.jobs[0].id;
  assert.ok(T.reroll(s, 0));
  assert.notEqual(id, t.jobs[0].id);
  assert.ok(!T.reroll(s, 1));
  for (let d = 0; d < 7; d++) {
    s.total += 200;
    s.journal.chains += 25;
    s.journal.submerged += 50;
    s.journal.wet += 50;
    assert.equal(T.ready(s), 3);
    assert.ok(T.claim(s, 0));
    assert.ok(!T.claim(s, 0));
    T.sync(s, monday + (d + 1) * day);
    assert.equal(t.weekly, ((d + 1) * 3) % 21);
    assert.ok(!t.swapped);
    assert.equal(T.ready(s), 0);
  }
  assert.equal(t.pieces, 26);
  assert.deepEqual(t.bonus, [0, 1, 8, 1, 1]);
  T.sync(s, monday);
  assert.equal(t.day, T.dayAt(monday + 7 * day));
  assert.ok(T.valid(s));
});
test("overnight simulation credits jobs on the right day and never past the cap", () => {
  const s = fresh(),
    t = s.treasure;
  s.record = 75;
  s.sent = 520;
  s.parked = true;
  s.chestStarted = true;
  t.jobs = [5, 6, 8].map((id) => ({ id, start: 0, goal: 1, paid: false }));
  G.offline(s, 48 * 3600, monday + day * 2 - 3600000);
  assert.equal(s.trips, 120);
  assert.equal(s.chests.length, 6);
  assert.ok(t.weekly >= 3);
  assert.ok(t.waiting[1] && t.waiting[2] && t.waiting[3] && t.waiting[5]);
  assert.ok(t.pieces >= 3);
  assert.ok(t.bonus[2]);
  assert.ok(T.valid(s));
});
test("water costs capacity once, failures return one piece and the timed trial pauses offline", () => {
  const s = cave(4);
  s.cap = 250;
  s.water = 24;
  assert.ok(!T.refuel(s));
  s.water = 100;
  assert.ok(T.refuel(s));
  assert.ok(!T.refuel(s));
  assert.equal(s.water, 75);
  G.offline(s, 60, monday + 60000);
  assert.equal(s.treasure.run.left, 70);
  T.tick(s, 71);
  assert.ok(!T.dig(s, 0));
  T.settle(s);
  T.settle(s);
  assert.equal(s.treasure.pieces, 1);
  assert.equal(T.mastery(s), 0);
});
test("all six cavern objectives pay once and grant lasting water mastery", () => {
  for (let i = 0; i < 6; i++) {
    const s = cave(i),
      r = s.treasure.run;
    if (i === 0)
      while (!r.finished) {
        const moves = r.a.map((_, k) => {
          const copy = { treasure: { run: structuredClone(r) } };
          T.dig(copy, k);
          return copy.treasure.run.score;
        });
        T.dig(s, moves.indexOf(Math.max(...moves)));
      }
    if (i === 1) {
      s.water = 40;
      T.refuel(s);
      assert.ok(!T.dig(s, r.a.indexOf(2)));
      for (const value of [1, 3, 2])
        while (r.a.includes(value)) assert.ok(T.dig(s, r.a.indexOf(value)));
      assert.equal(r.bonus, 3);
    }
    if (i === 2) solveVents(s);
    if (i === 3)
      for (let j = 1; j <= 5; j++) {
        T.dig(s, r.a.indexOf(j));
        T.dig(s, r.a.lastIndexOf(j));
      }
    if (i === 4) for (let j = 0; j < 24; j++) T.dig(s, r.a.indexOf(1));
    if (i === 5) solvePipes(s);
    assert.ok(T.valid(s));
    assert.ok(T.won(r));
    assert.ok(r.finished);
    const k = T.prize(r);
    assert.ok(T.settle(s));
    assert.ok(!T.settle(s));
    assert.equal(T.tier(s), k);
    assert.equal(T.chestCount(s), 1);
    assert.equal(G.bonus(s), 1.01);
    assert.ok(T.valid(s));
  }
});
function solveVents(s) {
  const r = s.treasure.run;
  function plan(a, depth) {
    const p = a.indexOf(1);
    if (p === -1) return [];
    if (!depth) return;
    for (const i of [p, p + 1, p - 1, p - 5, p + 5]) {
      if (i < 0 || i > 24) continue;
      const b = a.map((v, j) =>
        Math.abs((i % 5) - (j % 5)) +
          Math.abs(Math.floor(i / 5) - Math.floor(j / 5)) <=
        1
          ? 0
          : v,
      );
      if (b[p]) continue;
      const rest = plan(b, depth - 1);
      if (rest) return [i, ...rest];
    }
  }
  const moves = plan(r.a, 3);
  assert.ok(moves);
  for (const m of moves) T.dig(s, m);
}
function solvePipes(s) {
  const r = s.treasure.run;
  function path(i, inlet) {
    let best;
    for (const step of [1, 4]) {
      if (
        (i === 15 && step !== 1) ||
        (i !== 15 && (step === 1 ? i % 4 === 3 : i >= 12))
      )
        continue;
      const want = inlet | (step === 1 ? 2 : 4);
      let v = r.a[i];
      for (let n = 0; n < 4; n++, v = ((v << 1) & 15) | (v >> 3)) {
        if (v !== want) continue;
        const rest = i === 15 ? [] : path(i + step, step === 1 ? 8 : 1);
        if (rest && (!best || n + rest.length < best.length))
          best = [...Array(n).fill(i), ...rest];
      }
    }
    return best;
  }
  const moves = path(0, 8);
  assert.ok(moves && moves.length <= 13);
  for (const i of moves) T.dig(s, i);
}
test("random spring and vent boards have star solutions without spending tank water", () => {
  for (let seed = 0; seed < 500; seed++) {
    const a = cave(5, seed),
      b = cave(2, seed);
    assert.equal(b.treasure.run.a.filter(Boolean).length, 8);
    solvePipes(a);
    solveVents(b);
    assert.ok(T.expert(a.treasure.run) && T.expert(b.treasure.run));
    assert.ok(T.won(a.treasure.run) && T.won(b.treasure.run));
  }
});
test("rock drops have a daily cap and crystal boards allow three-tap clears", () => {
  const s = fresh(),
    seed = s.seed;
  for (let i = 0; i < 1000; i++) T.rare(s);
  assert.equal(s.treasure.pieces, 5);
  assert.equal(s.seed, seed);
  T.sync(s, monday + day);
  assert.equal(s.treasure.rare, 0);
  for (let seed = 0; seed < 200; seed++) {
    const c = cave(0, seed),
      r = c.treasure.run;
    for (let j = 0; j < 3 && !r.finished; j++) {
      const k = r.a.findIndex((v, k) => {
        const test = { treasure: { run: structuredClone(r) } };
        T.dig(test, k);
        return test.treasure.run.score - r.score >= 6;
      });
      assert.ok(k >= 0);
      T.dig(c, k);
    }
    assert.ok(T.won(r) && T.expert(r));
  }
});
test("replaying a cavern does not stack mastery or consume a second map", () => {
  const s = cave(4),
    t = s.treasure;
  t.clears[4] = 1;
  t.pieces = 5;
  for (let i = 0; i < 24; i++) T.dig(s, t.run.a.indexOf(1));
  T.settle(s);
  assert.equal(t.clears[4], 2);
  assert.equal(T.mastery(s), 1);
  assert.ok(T.begin(s, t.offers[0]));
  assert.equal(t.pieces, 0);
  assert.ok(!T.begin(s, t.offers[1]));
  assert.equal(t.pieces, 0);
  assert.ok(T.valid(s));
  t.run.id = 6;
  assert.ok(!T.valid(s));
});
