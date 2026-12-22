import test from "node:test";
import assert from "node:assert/strict";
import { clock } from "../data.js";
import * as G from "../game.js";
import * as W from "../world.js";
import * as L from "../living.js";

test("legacy saves keep their old allowance exactly once, including Harbour", () => {
  for (const [sent, harbour, hours] of [
    [0, 0, 12],
    [2610, 0, 24],
    [100000, 1, 48],
  ]) {
    const s = G.fresh(23);
    s.sent = sent;
    s.buildings[6] = harbour;
    delete s.world;
    W.migrate(s);
    assert.equal(G.limit(s), hours);
    assert.equal(G.limit(W.migrate(JSON.parse(JSON.stringify(s)))), hours);
    assert.ok(W.valid(s.world));
    s.world.ranks[4] = 9;
    assert.ok(!W.valid(s.world));
  }
});

test("each part has a hard cap, independent misses and no effect on the rock RNG", () => {
  const s = G.fresh(11),
    seed = s.seed;
  for (let i = 0; i < W.drops.length; i++) {
    const cap = W.drops[i][4];
    for (let rank = 1; rank <= cap; rank++) {
      const limit = W.guarantee(s.world, i);
      for (let k = 0; k < limit && s.world.ranks[i] < rank; k++) W.roll(s, i);
      assert.equal(s.world.ranks[i], rank);
      assert.equal(s.world.misses[i], 0);
    }
    const snapshot = structuredClone(s.world);
    W.roll(s, i, 1000);
    assert.deepEqual(s.world, snapshot);
  }
  assert.equal(s.seed, seed);
  assert.deepEqual(s.world.ranks, [5, 5, 5, 5, 8]);
  assert.equal(s.world.log.length, 8);
  assert.equal(s.world.newCount, 28);
  assert.equal(G.limit(s), 16);
  assert.equal(G.drillRate(s), 1.1);
  assert.equal(G.bonus(s), 1.1);
  assert.equal(G.forgeRate(s), 1.15);
  s.buildings[6] = 1;
  assert.equal(G.limit(s), 48);
});

test("gear from final geode tile, gold, smelting, shells and trips survives a flood", () => {
  const s = G.fresh(99);
  s.world.misses = [19, 4, 79, 239, 119];
  s.tiles[0].geode = s.tiles[1].geode = true;
  s.tiles[0].golden = true;
  G.strike(s, 0, true, null, 999);
  assert.deepEqual(s.world.ranks, [0, 1, 0, 0, 0]);
  G.strike(s, 1, true, null, 999);
  s.queue = [{ metal: "bar", n: 1, total: 1, time: 2 }];
  G.step(s, 1);
  G.arrive(s);
  s.water = s.cap;
  s.shells[0] = 1;
  const before = structuredClone(s);
  const preview = G.previewDrain(s, 0);
  assert.deepEqual(s, before);
  assert.equal(preview.shells, 1);
  G.drain(s, 0);
  assert.deepEqual(s.world, preview.after.world);
  s.earned = 1;
  G.flood(s);
  assert.deepEqual(s.world.ranks, [1, 1, 1, 1, 1]);
  assert.equal(s.floods, 1);
});

test("pick bonuses accumulate across small taps", () => {
  const s = G.fresh(15);
  s.tiles[0].hp = 1000;
  s.world.ranks[W.PICK] = 1;
  for (let n = 0; n < 50; n++) G.strike(s, 0, true);
  assert.equal(s.tiles[0].hp, 949);
});

test("weather bonuses and monsoon override follow the world clock", () => {
  const s = G.fresh(92);
  for (const [time, phase] of [
    [0, 0],
    [270, 1],
    [360, 2],
    [630, 3],
    [720, 0],
  ]) {
    s.world.time = time;
    assert.equal(W.season(s).phase, phase);
  }
  s.world.time = 180;
  assert.equal(G.forgeRate(s), 1.05);
  s.world.time = 360;
  assert.equal(G.bonus(s), 1.05);
  s.world.time = 540;
  assert.equal(G.rareMultiplier(s), 1.1);
  s.water = 80;
  s.living.event = L.SURGE;
  assert.equal(G.rareMultiplier(s), 9.9);
  s.living.event = L.RAIN;
  s.living.seconds = 60;
  assert.equal(W.weather(s), 1);
  assert.equal(G.bonus(s), 1);
  assert.equal(G.rareMultiplier(s), 1.5);
});

test("all twelve species can be recorded, rewards are unique and time stacks only", () => {
  const s = G.fresh(12);
  assert.ok(!W.spot(s, 0, 0));
  assert.ok(!W.spot(s, 8, 8));
  assert.ok(!W.spot(s, 8, 9));
  for (const time of [0, 180, 360]) {
    s.world.time = time;
    W.species.forEach((_, i) => W.spot(s, 8, i));
  }
  assert.equal(W.sightings(s), 12);
  assert.equal(s.gems, 24);
  assert.equal(s.world.blessing, 1080);
  assert.equal(G.drillRate(s), 1.1);
  assert.equal(G.drillRate(s, true), 1);
  G.offline(s, 900);
  assert.equal(s.world.blessing, 1080);
  G.step(s, 1);
  assert.equal(s.world.blessing, 1079);
  s.earned = 1;
  G.flood(s);
  assert.equal(W.sightings(s), 12);
  assert.ok(!W.spot(s, 8, 0));
});

test("Tide clocks found while away extend the next absence only", () => {
  const s = G.fresh(5);
  s.sent = 60;
  s.parked = true;
  const elapsed = 10 * 3600;
  const first = G.offline(s, elapsed);
  assert.equal(first[1], 120);
  assert.equal(s.world.time, elapsed);
  const next = G.limit(s);
  assert.ok(next >= 9);
  const second = G.offline(s, 24 * 3600);
  assert.equal(second[1], next * 15);
});
test("countdowns never show zero while time remains", () => {
  assert.equal(clock(0.01), "0:01");
  assert.equal(clock(59.5), "1:00");
  assert.equal(clock(125), "2:05");
  assert.equal(clock(-1), "0:00");
});
