import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import * as J from "../journal.js";

test("upgrading an original save keeps progress and grants earned medals only once", () => {
  const s = G.fresh(70);
  s.total = 3000;
  s.sent = 300;
  s.record = 10;
  s.chests = [1];
  s.gems = 33;
  delete s.journal;
  const old = JSON.stringify(s);
  J.migrate(s);
  const { journal, ...kept } = s;
  assert.equal(JSON.stringify(kept), old);
  assert.ok(journal.intro);
  assert.equal(J.tracks.flatMap((t) => t[3]).length, 200);
  const count = J.claimMedals(s);
  assert.ok(count > 0);
  assert.equal(J.claimMedals(J.migrate(s)), 0);
  assert.ok(G.bonus(s) > 1);
  assert.ok(G.drillRate({ ...s, water: 0 }) > 1);
  assert.ok(journal.power);
  const strength = journal.power;
  s.earned = 3;
  G.flood(s);
  assert.equal(s.journal.power, strength);
  assert.equal(J.claimMedals(s), 1); // first flood
});
test("wet seams chain only across edges and every tile pays once", () => {
  const s = G.fresh(333);
  s.total = 1;
  for (const t of s.tiles) Object.assign(t, { water: 0, kind: 0 });
  for (const i of [6, 7, 8, 15, 23, 31, 39]) s.tiles[i].water = 1;
  assert.deepEqual(G.connected(s, 6), [6, 7, 15, 23, 31]);
  const events = [];
  G.strike(s, 6, true, (e) => events.push(e), 0);
  G.strike(s, 6, true, (e) => events.push(e), 0);
  assert.equal(s.journal.chains, 1);
  assert.equal(new Set(events.filter((e) => e.broken).map((e) => e.i)).size, 5);
  assert.equal(s.journal.combo, 5);
  assert.equal(G.comboSpeed(s), 5);
  assert.equal(s.total, 6);
  G.step(s, 4);
  assert.equal(G.comboSpeed(s), 0);
  assert.equal(s.journal.best, 5);
});
test("gold, burst and a four-tile geode appear during the tutorial shaft", () => {
  const s = G.fresh(1);
  const hit = (i) => G.strike(s, i, false, undefined, 999);
  for (let i = 0; i < 12; i++) hit(i);
  assert.ok(s.tiles[11].golden);
  const before = s.gems;
  hit(11);
  assert.ok(s.gems > before);
  while (s.total < 55) hit(47);
  assert.ok(s.journal.bursts);
  const geode = Object.keys(s.tiles)
    .filter((i) => s.tiles[i].geode)
    .map(Number);
  assert.equal(geode.length, 4);
  geode.slice(0, 3).forEach(hit);
  assert.equal(s.journal.geodes, 0);
  const gems = s.gems;
  hit(geode[3]);
  assert.equal(s.journal.geodes, 1);
  assert.ok(s.gems >= gems + 3);
});
test("all four water milestones match actual pressure and mining rows", () => {
  const s = G.fresh(12);
  for (const [water, speed, rows] of [
    [24, 0, 0],
    [25, 10, 0],
    [50, 10, 1],
    [74, 10, 1],
    [75, 10, 2],
    [100, 25, 2],
  ]) {
    s.water = water;
    assert.equal(G.pressure(s), speed);
    assert.equal(G.rowsUnder(s), rows);
  }
  s.equip = [0];
  s.water = 70;
  assert.equal(G.rowsUnder(s), 2);
});
test("release preview is non-mutating and matches accumulator and check valve bonuses", () => {
  for (const type of [0, 1, 2]) {
    const s = G.fresh(12);
    s.record = 10;
    s.shells[1] = 1;
    s.shells[11] = 1;
    G.addWater(s, 100);
    if (type === 1) s.paths[1] = 3;
    if (type === 2) s.lab[0] = 3;
    const old = structuredClone(s);
    const preview = G.previewDrain(s, 40);
    assert.deepEqual(s, old);
    assert.equal(preview.litres, 60);
    assert.equal(preview.ore, 4);
    assert.equal(preview.shells, 2);
    assert.equal(G.pressure(preview.after), type ? 25 : 10);
    G.drain(s, 40);
    assert.deepEqual(preview.after, s);
  }
});
test("three goals pay once, the short boost pauses offline and permanent rewards survive a flood", () => {
  const s = G.fresh(1);
  assert.equal(J.claim(s, 0), false);
  s.total = 12;
  s.sent = 60;
  s.record = 10;
  s.marks.fill(1, 0, 5);
  for (let i = 0; i < 3; i++) {
    assert.ok(J.claim(s, i));
    assert.equal(J.claim(s, i), false);
  }
  assert.equal(G.bonus(s), 1.01);
  assert.equal(s.gems, 5);
  G.offline(s, 120);
  assert.equal(s.journal.bonusTime, 30);
  G.step(s, 1);
  assert.equal(s.journal.bonusTime, 29);
  s.earned = 3;
  G.flood(s);
  assert.equal(G.bonus(s), 1.01);
});
