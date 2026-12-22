import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import * as D from "../depths.js";
import * as E from "../equipment.js";
import * as F from "../flood.js";
import * as T from "../treasure.js";

function ready() {
  const s = G.fresh(180);
  Object.assign(s, {
    record: 1250,
    sent: 50000,
    total: 25000,
    rubbings: 90,
    depth: 1251,
    region: 11,
    peakDepth: 1251,
  });
  Object.assign(s.deep, {
    parts: 1000,
    plans: 500,
    pure: 300,
    ancient: 200,
    salvage: 200,
  });
  s.deep.stock.fill(120);
  G.grid(s);
  return s;
}
test("0.9 saves migrate all 65 marks once, keep gate resources and grant no duplicate milestones", () => {
  const s = ready();
  delete s.deep;
  s.marks[64] = 120;
  s.marks[18] = 11000;
  D.migrate(s);
  D.migrate(s);
  assert.equal(D.names.length, 130);
  assert.equal(new Set(D.names).size, 130);
  assert.equal(s.deep.counts[124], 120);
  assert.equal(s.deep.stock[33], 11000);
  assert.equal(s.pearls, 0);
  assert.equal(
    s.deep.level.reduce((a, b) => a + b),
    0,
  );
  assert.ok(D.valid(s));
  const invalid = structuredClone(s);
  invalid.deep.flow = [20, 20, 0, 30, 80];
  assert.ok(!D.valid(invalid));
});
test("crystal mastery pays once even when large background batches cross several milestones", () => {
  const s = G.fresh(2);
  D.find(s, 9, 100);
  assert.equal(s.deep.heart, 1);
  assert.equal(s.pearls, 1);
  const gems = s.gems;
  D.find(s, 9, 200);
  assert.equal(s.gems, gems);
  assert.equal(s.deep.heart, 1);
  assert.equal(s.pearls, 1);
  assert.ok(D.valid(s));
  for (let i = 0; i < 130; i++)
    assert.ok(D.thresholds(i).every((v, j, a) => !j || v > a[j - 1]));
});
test("all seven machines require resources and valid unlocks, recover after a flood and cap at three", () => {
  const s = ready();
  const old = structuredClone(s.deep);
  s.record = 49;
  assert.ok(!D.build(s, 0, 0));
  assert.deepEqual(s.deep, old);
  s.record = 1250;
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 3; j++) assert.ok(D.build(s, i, j));
    assert.ok(!D.build(s, i, 3));
    assert.ok(D.tune(s, i, 1));
  }
  s.earned = 3;
  G.flood(s);
  assert.deepEqual(s.deep.level, Array(7).fill(3));
  assert.equal(s.deep.drive[5], 1);
  assert.ok(D.valid(s));
});
test("surface routing conserves every litre, never drains a tank, and preview is side effect free", () => {
  const s = ready(),
    d = s.deep;
  d.level[1] = 1;
  d.level[5] = 1;
  d.flow = [10, 10, 40, 25, 15];
  s.water = 90;
  const before = structuredClone(d);
  G.previewDrain(s, 0);
  assert.deepEqual(d, before);
  G.send(s, 1000);
  assert.equal(s.pool, 150);
  assert.equal(s.water, 90);
  assert.equal(d.banks.reduce((a, b) => a + b) + s.pool, 1000);
  D.tick(s, 60, G.send, 1);
  assert.equal(d.pure, 302);
  assert.equal(d.energy, 1);
  assert.equal(s.water, 90);
  assert.ok(D.valid(s));
});
test("guardians require direct or drill hits, award once, and do not strand an idle gate", () => {
  const s = G.fresh();
  Object.assign(s, {
    total: 1500,
    sent: 1200,
    record: 23,
    depth: 24,
    peakDepth: 24,
    region: 1,
    copper: 500,
    water: 250,
    cap: 250,
  });
  G.grid(s);
  s.done = G.quota(s) - 1;
  G.strike(s, 0, false, null, 1e4);
  assert.equal(s.deep.target, 8);
  s.done = G.quota(s);
  assert.ok(!G.canGate(s));
  const hp = s.deep.hp;
  G.strike(s, D.cells[s.deep.weak], true);
  assert.equal(s.deep.hp, hp - 3);
  G.offline(s, 200);
  assert.equal(s.deep.wins[8], 1);
  assert.equal(s.deep.ancient, 1);
  assert.ok(G.canGate(s));
  assert.ok(G.gate(s));
  assert.ok(D.valid(s));
});
test("every encounter and guardian has a finishable health bar and repeatable payout", () => {
  const s = ready();
  for (let i = 0; i < 20; i++) {
    D.spawn(s, i);
    for (let j = 0; j < 100; j++) D.hit(s, 0, false, E.grant, G.addWater);
    assert.equal(s.deep.wins[i], 1);
    assert.equal(s.deep.target, -1);
  }
  assert.equal(s.pearls, 1);
  assert.ok(s.deep.rush > 0);
  assert.ok(E.valid(s));
});
test("two shafts stop at capacity, deposit once and cannot advance surveys or pay gates", () => {
  const s = ready(),
    d = s.deep;
  s.floods = 15;
  d.level[3] = 3;
  const old = [s.done, s.depth, s.earned];
  for (let j = 0; j < 2; j++) {
    const c = d.crew[j];
    c.zone = j;
    c.levels.fill(3);
    assert.ok(D.shaftRate(s, c) <= 0.6);
  }
  D.tick(s, 1, G.send, 5000);
  for (const c of d.crew) {
    assert.equal(D.load(c), D.capacity(c));
    assert.ok(D.collect(s, c, G.send));
    assert.ok(!D.collect(s, c, G.send));
  }
  assert.deepEqual([s.done, s.depth, s.earned], old);
  assert.ok(s.stone > 0 && s.copper > 0);
  assert.ok(D.valid(s));
});
test("calendar uses UTC, tolerates missed days and cannot claim twice", () => {
  const s = ready();
  for (let i = 0; i < 28; i++) {
    assert.ok(D.gift(s, E.grant, 40 + i * 2));
    assert.ok(!D.gift(s, E.grant, 40 + i * 2));
    assert.ok(!D.gift(s, E.grant, 20));
  }
  assert.equal(s.deep.skin, 1);
  assert.equal(s.treasure.bonus[4], 1);
  assert.equal(E.tier(s.gear.log[0][0]), 3);
  assert.ok(T.valid(s));
  assert.ok(D.valid(s));
});
test("wishes protect spares from auto salvage and awakening respects Bare Hands", () => {
  const s = ready(),
    d = s.deep;
  d.wish = 9;
  d.wishCount = 99;
  s.gear.auto = 2;
  s.gear.counts[9] = 1;
  E.drop(s, 1);
  assert.equal(d.wish, -1);
  assert.ok(s.gear.counts[9] >= 2);
  s.gear.counts[9] = 6;
  s.gear.levels[9] = 5;
  E.equip(s, 9);
  for (let i = 0; i < 5; i++) assert.ok(D.awaken(s, 9));
  assert.ok(!D.awaken(s, 9));
  assert.equal(s.gear.counts[9], 1);
  assert.equal(D.stars(s, 1), 5);
  s.flood.trial = 7;
  assert.equal(D.stars(s, 1), 0);
  assert.ok(E.valid(s));
});
test("the first hour, a full day and a week respect offline limits and keep saves loadable", () => {
  for (const hrs of [1, 24, 168]) {
    const s = G.fresh(92);
    s.u.crank = 1;
    G.offline(s, hrs * 3600);
    assert.equal(s.flood.elapsed, Math.min(hrs, 8) * 3600);
    assert.ok(s.parked && s.depth === 10);
    assert.ok(D.valid(s) && F.valid(s));
  }
  const s = ready();
  s.parked = true;
  s.deep.level.fill(3);
  s.deep.crew[0].auto = 1;
  const cap = G.limit(s);
  G.offline(s, 7 * 86400);
  assert.equal(s.flood.elapsed, cap * 3600);
  assert.ok(s.stone > 0);
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(D.valid(copy) && F.valid(copy) && T.valid(copy) && E.valid(copy));
  assert.equal(copy.depth, 1251);
  assert.equal(copy.earned, 0);
});
