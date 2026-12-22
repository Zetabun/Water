import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../living.js";
import * as G from "../game.js";

function live() {
  const s = G.fresh(808);
  s.journal.intro = false;
  s.total = 100;
  return s;
}
function find(s, id) {
  s.living.pending = id;
  assert.ok(L.explore(s, G.random));
  assert.equal(L.explore(s, G.random), false);
}
function play(s, sec) {
  for (let i = 0; i < sec * 10; i++) G.step(s, 0.1);
}
test("0.3 saves gain a find after 18 breaks and a saved find never rerolls", () => {
  const s = live();
  delete s.living;
  L.migrate(s);
  assert.ok(L.valid(s.living));
  for (let i = 0; i < 17; i++) G.strike(s, i, true, null, 999);
  assert.equal(s.living.pending, -1);
  G.strike(s, 25, true, null, 999);
  const pending = s.living.pending;
  assert.ok(pending >= 0);
  for (let i = 0; i < 100; i++) G.strike(s, i % 48, true, null, 999);
  assert.equal(s.living.pending, pending);
  assert.ok(L.valid(JSON.parse(JSON.stringify(s)).living));
});
test("first spring grants 30% of initial capacity, river fills a tank and preserves overflow", () => {
  const s = live();
  find(s, L.SPRING);
  play(s, 60);
  assert.ok(Math.abs(s.water - 30) < 1e-6);
  assert.equal(s.living.site, -1);
  find(s, L.RIVER);
  play(s, 10);
  assert.equal(s.water, s.cap);
  assert.ok(Math.abs(s.shards - 30) < 1e-6);
});
test("each discovery has a different reward and the collection survives floods", () => {
  const s = live();
  const start = G.bonus(s);
  find(s, L.RUINS);
  assert.equal(s.fragments, 3);
  assert.equal(s.samples, 1);
  find(s, L.CAVERN);
  for (const i of [...s.living.marks]) G.strike(s, i, false, null, 999);
  assert.ok(s.gems >= 6);
  find(s, L.VAULT);
  const marks = s.living.marks.slice();
  G.strike(s, marks[0], false, null, 999);
  assert.equal(s.living.marks.length, 6);
  const gems = s.gems;
  for (const i of marks) G.strike(s, i, true);
  assert.equal(s.living.wins, 1);
  assert.ok(s.gems >= gems + 11);
  find(s, L.SPRING);
  play(s, 60);
  find(s, L.RIVER);
  assert.ok(L.collection(s));
  s.earned = 3;
  G.flood(s);
  assert.equal(G.bonus(s), start + 0.05);
});
test("events and marks stay frozen while away and cannot credit offline gifts", () => {
  const s = live();
  L.begin(s, L.GEMFALL, G.random);
  find(s, L.VAULT);
  const snapshot = structuredClone(s.living);
  G.offline(s, 7200);
  assert.deepEqual(s.living, snapshot);
  assert.equal(s.gems, 0);
  for (let i = 0; i < 60; i++) G.step(s, 1, null, false, -1, false);
  assert.equal(s.living.remaining, 30);
  assert.equal(s.gems, 10);
  assert.equal(s.living.event, -1);
  play(s, 30);
  assert.deepEqual(s.living.marks, []);
  assert.equal(s.living.wins, 0);
});
test("first event and future intervals select eligible non-repeating events", () => {
  const s = live();
  play(s, 76);
  assert.ok(s.living.event >= 0);
  for (let i = 0; i < 20; i++) {
    const last = s.living.event;
    assert.ok(![L.CURRENT, L.AWAKEN, L.DRIVE].includes(last));
    assert.ok(s.living.next >= 298 && s.living.next <= 720);
    play(s, Math.ceil(s.living.next));
    assert.notEqual(s.living.event, last);
  }
});
test("pressure, crystal surge, overdrive, monsoon and gold rush change mine output", () => {
  const s = live();
  s.water = 74;
  assert.equal(G.rareMultiplier(s), 1);
  s.water = 75;
  assert.equal(G.rareMultiplier(s), 1.5);
  L.begin(s, L.SURGE, G.random);
  assert.equal(G.rareMultiplier(s), 9);
  const base = G.drillRate(s);
  L.begin(s, L.DRIVE, G.random);
  assert.equal(G.drillRate(s), base * 2);
  L.begin(s, L.GOLD, G.random);
  assert.ok(s.tiles.filter((t) => t.golden).length >= 5);
  L.begin(s, L.RAIN, G.random);
  s.tiles[0].water = 2;
  s.tiles[0].kind = 0;
  G.strike(s, 0, false, null, 999);
  assert.equal(s.water, 81);
});
test("late events pay actual voyage and fossil bonuses", () => {
  const s = live();
  s.record = 50;
  s.sent = 600;
  L.begin(s, L.CURRENT, G.random);
  assert.equal(G.boatSpeed(s), 3);
  s.route = 2;
  G.arrive(s);
  assert.equal(s.notes, 8);
  assert.equal(s.samples, 2);
  L.begin(s, L.AWAKEN, G.random);
  G.step(s, 1);
  assert.equal(s.digTime, 5);
  s.tiles[0].kind = 4;
  G.strike(s, 0, false, null, 999);
  assert.equal(s.fragments, 1);
});
