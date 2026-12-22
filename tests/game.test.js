import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import { shop, raw, areas } from "../data.js";

function work(s, n) {
  for (let j = 0; j < n; j++) G.step(s, 1);
}
function breakRock(s, i = 19) {
  const old = s.tiles[i];
  while (old === s.tiles[i]) G.strike(s, i, true);
}
function ready(depth = 75) {
  const s = G.fresh(5);
  Object.assign(s, {
    depth,
    peakDepth: depth,
    record: depth - 1,
    water: 1000,
    cap: 1000,
    steel: 50,
    total: 2000,
    grade: 2,
    sent: 1200,
  });
  s.region = G.band(s);
  G.grid(s);
  s.u.pump = 1;
  s.u.crank = 1;
  s.done = G.quota(s);
  return s;
}

test("first wet tile takes two hits, drill earns one introductory chest", () => {
  let s = G.fresh(123);
  G.strike(s, 19, true);
  assert.equal(s.total, 0);
  G.strike(s, 19, true);
  assert.equal(s.water, 3);
  assert.equal(s.stone, 1);
  for (let j = 0; j < 29; j++) breakRock(s);
  const before = s.stone;
  assert.ok(G.buy(s, shop[1][0]));
  assert.equal(s.stone, before - 30);
  work(s, 80);
  assert.deepEqual(s.chests, [0]);
  assert.equal(G.take(s, 0), true);
  G.activate(s, 0);
  assert.equal(s.left, 180);
  G.offline(s, 1200);
  assert.equal(s.left, 180);
  assert.equal(s.chests.length, 1);
});

test("one water balance, shells and overflow", () => {
  const s = ready();
  const initial = s.sent;
  G.addWater(s, 20);
  assert.equal(s.sent, initial + 20);
  for (let j = 0; j < 6; j++) breakRock(s, 40);
  assert.equal(s.shells[8], 1);
  const start = s.sent;
  assert.equal(G.drain(s, 700), 0);
  assert.equal(G.drain(s, 400), 1);
  assert.equal(G.drain(s, 400), 0);
  assert.equal(s.sent, start + 600);
});

test("region travel preserves tiles, damage, ore and water counters", () => {
  const s = ready();
  s.pack = 12;
  s.baseOre = 2;
  s.baseWater = 10;
  const tile = s.tiles[0];
  G.newZone(s, 1);
  assert.equal(s.pack, 0);
  G.newZone(s, 3);
  assert.equal(s.tiles[0], tile);
  assert.deepEqual([s.pack, s.baseOre, s.baseWater], [12, 2, 10]);
});
test("gates 10 to 100 can be funded by mining and smelting without side activity rewards", () => {
  let s = G.fresh(1);
  for (let i = 0; i < 5; i++) {
    const n = areas[i][1];
    if (i) {
      if (i === 2) {
        assert.ok(G.queue(s, "bar", 10000));
        while (s.queue.length) G.step(s, 1);
      }
      if (!G.buyTank(s)) {
        // The new band's raw ore pays for the tank.
        assert.ok(i >= 3);
      }
    }
    while (!G.atGate(s)) breakRock(s, s.total % 48);
    if (i === 1) assert.ok(G.buy(s, shop[1][0]));
    if (i >= 2) {
      const m = i === 2 ? "bar" : "steel";
      G.queue(s, m, 10000);
      while (s.queue.length) G.step(s, 1);
    }
    if (s.cap < areas[i][3]) assert.ok(G.buyTank(s));
    if (i === 2) assert.ok(G.buy(s, shop[2][2]));
    if (i === 4) assert.ok(G.buy(s, shop[1][4]));
    const start = s.total;
    while (s.water < s.cap && s.total - start < 3000) breakRock(s);
    assert.equal(s.depth, n);
    assert.ok(G.canGate(s), JSON.stringify(G.gateNeeds(s)));
    assert.ok(G.gate(s));
    assert.equal(s.depth, n + 1);
  }
  assert.equal(s.earned, 3);
  assert.ok(s.found.includes(0));
  s.plants = [1, 2];
  s.chests = [0, 1];
  s.belt = [2];
  const history = s.total;
  G.flood(s);
  assert.equal(s.depth, 1);
  assert.equal(s.stone, 0);
  assert.equal(s.pearls, 3);
  assert.equal(s.total, history);
  assert.deepEqual(s.plants, [1, 2]);
  assert.deepEqual(s.belt, [2]);
  assert.deepEqual(s.chests, [0, 1]);
  assert.ok(G.mapped(s));
  breakRock(s);
  assert.equal(s.done, 5);
});
test("deep zones produce their own goods and lead to endless ocean", () => {
  const s = ready(101);
  for (let b = 5; b < 12; b++) {
    const a = areas[b];
    s.depth = a[1];
    s.done = G.quota(s);
    s[raw(b)] = 0;
    for (let j = 0; j < 20; j++) breakRock(s);
    assert.ok(s[raw(b)] >= a[7]);
    s[raw(b)] = a[4] + a[5];
    assert.ok(G.buyTank(s));
    G.addWater(s, a[3]);
    assert.ok(G.gate(s));
    assert.equal(G.band(s), b + 1);
  }
  assert.equal(s.depth, 2001);
  assert.equal(G.atGate(s), false);
});
test("8 hours away parks the mine while the three activities continue", () => {
  let s = ready();
  s.chestStarted = true;
  const r = G.offline(s, 8 * 3600);
  assert.equal(s.depth, 75);
  assert.ok(s.parked);
  assert.deepEqual(r.slice(1, 5), [120, 48, 32, 6]);
  const after = JSON.stringify(s);
  G.offline(s, -1);
  assert.equal(JSON.stringify(s), after);
  let before = s.total;
  G.offline(s, 600);
  assert.equal(s.total, before);
  assert.ok(G.gate(s));
  assert.ok(!s.parked);
});
test("offline tiers and rested credit are capped", () => {
  for (const hours of [12, 24, 48]) {
    const s = ready();
    if (hours >= 24) s.sent = 5000;
    if (hours === 48) {
      s.record = 400;
      s.sent = 150000;
      s.buildings[6] = 1;
    }
    assert.equal(G.limit(s), hours);
    G.offline(s, 72 * 3600);
    assert.equal(s.trips, hours * 15);
    assert.equal(s.rested, 3600);
    assert.equal(s.floods, 0);
  }
});
test("steering, hybrids, and active fossil work", () => {
  const s = ready();
  assert.ok(G.steer(s));
  assert.ok(!G.steer(s));
  s.channels[11] = 9;
  assert.ok(G.irrigated(s).has(7));
  for (let i = 0; i < 3; i++) G.harvest(s);
  assert.equal(s.breeds[0], 3);
  for (let i = 0; i < 36 && !s.digs; i++) G.dig(s, i);
  assert.ok(s.bones[0]);
  assert.equal(s.digs, 1);
});
