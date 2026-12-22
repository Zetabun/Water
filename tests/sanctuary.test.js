import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import * as S from "../sanctuary.js";
import * as W from "../world.js";
import { areas, raw } from "../data.js";

function valley() {
  const s = G.fresh(12);
  Object.assign(s, {
    total: 150,
    depth: 25,
    record: 24,
    peakDepth: 25,
    region: 1,
    sent: 210,
    pool: 210,
    stone: 200,
    parked: true,
  });
  s.done = G.quota(s);
  G.grid(s);
  return s;
}
test("old sightings remain usable without paying their reward twice", () => {
  const s = valley();
  assert.ok(W.spot(s, 2, 0));
  delete s.san;
  S.migrate(s);
  S.migrate(s);
  assert.ok(!W.spot(s, 2, 0));
  assert.equal(S.rank(s, 0), 1);
  assert.equal(s.gems, 2);
  assert.ok(!S.give(s, 1, false));
  assert.ok(!S.toggle(s, 2, 0));
  assert.ok(S.give(s, 0, false));
  assert.ok(!S.give(s, 0, false));
  assert.ok(S.give(s, 0, true));
  assert.ok(!S.give(s, 0, true));
  assert.equal(s.stone, 185);
  assert.equal(s.pool, 200);
  assert.equal(s.gear.scrap, 2);
  assert.ok(!S.build(s, 2, 2));
  assert.ok(S.build(s, 2, 0));
  assert.equal(S.rank(s, 0), 3);
  const base = G.bonus(s);
  assert.ok(S.toggle(s, 2, 0));
  assert.ok(Math.abs(G.bonus(s) - base - 0.06) < 0.001);
  assert.ok(S.rename(s, 0, "Pip"));
  assert.ok(!S.rename(s, 0, "<b>"));
  const copy = JSON.parse(JSON.stringify(s));
  assert.ok(S.valid(copy, 2));
  assert.equal(S.name(copy, 0), "Pip");
  copy.san.team.push(0);
  assert.ok(!S.valid(copy, 2));
});
test("gifts cap while away, retain earned bonuses after a swap and pay just once", () => {
  const s = valley();
  s.world.seen = 3;
  s.san.friend[0] = 100;
  s.san.friend[1] = 40;
  assert.ok(S.toggle(s, 2, 0));
  assert.ok(!S.toggle(s, 2, 1));
  G.offline(s, 8 * 3600);
  assert.equal(s.san.gifts[0], 2);
  assert.equal(s.san.bonus[0], 2);
  assert.equal(s.san.gifts[1], 2);
  assert.equal(s.san.bonus[1], 0);
  assert.equal(s.san.charge[0], 14400);
  assert.ok(S.toggle(s, 2, 0));
  const before = s.bundles;
  assert.ok(S.collectAll(s));
  assert.equal(s.bundles - before, 2);
  assert.equal(S.giftCount(s), 0);
  assert.equal(S.collectAll(s), "");
  assert.ok(S.valid(s, 2));
  assert.ok(S.discover(s));
  assert.ok(!S.discover(s));
  G.offline(s, 899);
  assert.equal(s.san.find, -1);
  G.offline(s, 1);
  assert.ok(s.san.find >= 0);
});
test("only credited time pays for flow or charges skills, including across a flood", () => {
  const s = valley();
  s.pool = 10000;
  s.sailing = false;
  s.world.seen = 1;
  s.san.friend[0] = 180;
  assert.ok(S.toggle(s, 2, 0));
  assert.ok(!S.setFlow(s, 2, 4, 3));
  assert.ok(!S.setFlow(s, 2, 0, 4));
  assert.ok(S.setFlow(s, 2, 2, 1));
  G.offline(s, 48 * 3600);
  assert.equal(s.pool, 10000 - 480 * 2);
  assert.equal(s.san.charge[0], 14400);
  assert.ok(S.skill(s, 0));
  assert.ok(!S.skill(s, 0));
  s.earned = 1;
  s.bits = 2;
  G.flood(s);
  assert.equal(s.bits, 2);
  assert.equal(S.effect(s, 0), 7);
  assert.equal(s.san.flow[2], 1);
  assert.equal(s.san.gifts[0], 2);
  assert.ok(S.valid(s, 2));
});
test("water lines switch off without debt, resume when supplied and never undo a district", () => {
  const s = valley();
  s.pool = 3;
  S.setFlow(s, 2, 0, 3);
  G.step(s, 1);
  assert.equal(s.pool, 0);
  assert.equal(G.gardenSpeed(s), 1.3);
  for (let i = 0; i < 60; i++) G.step(s, 1);
  assert.equal(s.pool, 0);
  assert.equal(G.gardenSpeed(s), 1);
  s.pool = 3;
  G.step(s, 1);
  assert.equal(G.gardenSpeed(s), 1.3);
  S.setFlow(s, 2, 0, 0);
  assert.equal(G.gardenSpeed(s), 1);
  assert.equal(s.sent, 210);
  assert.equal(G.town(s), 2);
});
test("all 12 trusted abilities require a charged active resident and spend one charge", () => {
  for (let i = 0; i < 12; i++) {
    const s = valley();
    s.sent = 1e6;
    s.record = 400;
    s.world.seen = 4095;
    s.san.friend.fill(180);
    assert.equal(S.progress(s, 8).slots, 3);
    s.san.charge[i] = 14400;
    assert.ok(!S.skill(s, i));
    S.toggle(s, 8, i);
    s.boat = 120;
    s.sailing = true;
    assert.ok(S.skill(s, i, G));
    assert.ok(!S.skill(s, i));
    assert.ok(S.valid(s, 8));
  }
});
test("all habitats have a reachable limit, with full skill, gift and save validation", () => {
  const s = valley();
  s.world.seen = 4095;
  s.sent = s.pool = 1e6;
  s.record = 400;
  for (let i = 0; i < 6; i++) {
    s[S.homes[i][3]] = 5000;
    for (let j = 0; j < 5; j++) assert.ok(S.build(s, 8, i));
    assert.ok(!S.build(s, 8, i));
  }
  assert.ok(S.setFlow(s, 8, 4, 3));
  assert.ok(S.valid(s, 8));
  s.san.names[0] = [60, 62];
  assert.ok(!S.valid(s, 8));
});
test("thirteen biome bands, finite floors, escalating HP and a repeating ocean", () => {
  const s = valley();
  for (let i = 0; i < 13; i++) {
    s.depth = i ? G.gates[i - 1] + 1 : 1;
    s.region = i;
    assert.equal(G.band(s), i);
    assert.equal(G.floorInfo(s).floor, 1);
    if (i < 12) {
      s.depth = G.gates[i];
      assert.equal(G.floorInfo(s).floor, G.floorInfo(s).count);
      assert.equal(G.floorInfo(s).layer, 2);
    }
    for (let k = 0; k < 5; k++) {
      assert.ok(G.hardness(i, k, 2) >= G.hardness(i, k, 0));
      if (i) assert.ok(G.hardness(i, k, 0) > G.hardness(i - 1, k, 0));
    }
  }
  s.depth = 2151;
  assert.equal(G.floorInfo(s).layer, 0);
});
test("each local bit is optional, paid once and works only in its own biome", () => {
  const s = valley();
  assert.ok(!G.fit(s, 2));
  s.copper = 6;
  assert.ok(G.fit(s, 1));
  assert.equal(s.copper, 0);
  assert.ok(!G.fit(s, 1));
  s.tiles[0].hp = 100;
  s.tiles[0].max = 100;
  s.total = 0;
  for (let i = 0; i < 4; i++) G.strike(s, 0, true);
  assert.equal(s.tiles[0].hp, 95);
  G.newZone(s, 0);
  s.tiles[0].hp = 100;
  s.tiles[0].max = 100;
  for (let i = 0; i < 4; i++) G.strike(s, 0);
  assert.equal(s.tiles[0].hp, 96);
});
test("rich veins pay an extra local unit in each ore biome", () => {
  const s = valley();
  for (let b = 1; b < areas.length; b++) {
    s.region = b;
    s.depth = G.gates[b - 1] + 1;
    G.grid(s);
    Object.assign(s.tiles[1], { kind: 2, rich: true, golden: false });
    const key = raw(b),
      start = s[key];
    G.strike(s, 1, false, null, 1000);
    assert.equal(s[key] - start, 2);
  }
});
