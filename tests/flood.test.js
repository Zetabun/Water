import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import * as F from "../flood.js";
import * as E from "../equipment.js";
import * as S from "../sanctuary.js";
import * as T from "../treasure.js";
import { areas, shop } from "../data.js";

function shaft(rank = 0) {
  const s = G.fresh(169);
  Object.assign(s, { record: 99, total: 5500, floods: rank, sent: 4000 });
  return s;
}
function open(s, b) {
  const [, d, , cap, , toll, key] = areas[b];
  Object.assign(s, {
    depth: d,
    peakDepth: d,
    region: b,
    water: cap,
    cap,
    [key]: toll,
  });
  s.u.pump = s.u.turbine = 1;
  s.done = G.quota(s);
  G.grid(s);
  assert.ok(G.gate(s));
}
function startTrial(i) {
  const s = shaft(2);
  open(s, 4);
  assert.ok(G.flood(s, { ...F.blank(), trial: i }));
  return s;
}
test("migrate old paths and pending Pearls without inventing camp clears or records", () => {
  const s = shaft(7);
  delete s.flood;
  Object.assign(s, {
    paths: [2, 3, 1, 4],
    record: 150,
    depth: 151,
    earned: 2,
    pearls: 8,
  });
  F.migrate(s);
  F.migrate(s);
  assert.equal(s.flood.start, 101);
  assert.equal(s.flood.mask, 32);
  assert.equal(s.flood.total, 34);
  assert.equal(F.has(s, 40), 1);
  assert.equal(F.has(s, 23), 1);
  assert.ok(F.valid(s));
  G.flood(s);
  assert.equal(s.pearls, 10);
  assert.equal(s.depth, 101);
  assert.equal(s.flood.history[0][9], 1);
  assert.equal(s.flood.stars[4], 0);
  assert.equal(s.flood.stars[5], 1);
  assert.ok(!G.flood(s));
  assert.equal(s.floods, 8);
});
test("a live gate forecast matches the payout, invalid drafts have no side effects", () => {
  const s = shaft();
  assert.deepEqual(F.next(s), { depth: 100, value: 3 });
  open(s, 4);
  assert.equal(F.next(s).value, 3);
  const snap = structuredClone(s);
  for (const cart of [[1], [0, 0], [0, 1, 2], [60], [-1]])
    assert.equal(G.flood(s, { ...F.blank(), cart }), false);
  assert.equal(G.flood(s, { ...F.blank(), chosen: [0] }), false);
  assert.deepEqual(s, snap);
  open(s, 5);
  assert.equal(F.summary(s).total, 6);
  const pool = s.pool,
    water = s.water;
  G.flood(s, { ...F.blank(), cart: [0, 1, 10, 11] });
  assert.equal(s.pool, pool + water);
  assert.deepEqual(
    [s.grade, s.u.crank, s.water, s.pearls, s.floods],
    [1, 1, 25, 0, 1],
  );
  assert.ok(F.valid(s));
  open(s, 4);
  assert.equal(F.next(s).value, 2);
  open(s, 5);
  assert.equal(F.summary(s).total, 5);
});
test("all 60 tree nodes are reachable, purchases cannot repeat and deep starts need a real gate", () => {
  const s = shaft(4);
  s.record = 100;
  s.pearls = 306;
  for (let i = 0; i < 60; i++) {
    assert.ok(F.purchase(s, i), F.nodes[i][0]);
    assert.ok(!F.purchase(s, i));
  }
  assert.deepEqual(s.paths, [4, 4, 4, 4]);
  assert.equal(s.pearls, 0);
  assert.ok(F.valid(s));
  open(s, 4);
  s.u.tip = s.u.belt = 5;
  G.flood(s);
  assert.equal(s.depth, 101);
  assert.ok(!G.flood(s));
  assert.equal(s.u.tip, 2);
  assert.equal(s.u.belt, 2);
  assert.ok(s.autoShop && s.autotank && s.autoForge);
  assert.equal(s.rested, 300);
  assert.ok(E.tier(s.gear.log[0][0]) >= 3);
  assert.equal(s.gear.log[0][1], 11);
  assert.ok(E.valid(s));
  assert.equal(G.limit(s), Math.min(48, G.baseLimit(s) + 3));
  assert.ok(Math.abs(G.pump(s) - (12.5 + 7.2)) < 0.001);
  open(s, 5);
  assert.ok(G.flood(s, { ...F.blank(), trial: 0 }));
  assert.equal(s.depth, 1);
  assert.equal(s.flood.stars[4], 1);
  assert.equal(s.flood.stars[5], 1);
  assert.equal(s.flood.trial, 0);
});
test("offers, pins and the free reroll survive reload, double selection opens at ten", () => {
  const s = shaft(9);
  open(s, 4);
  const first = F.offers(s);
  assert.equal(first.length, 4);
  assert.ok(F.pin(s, first[2]));
  assert.deepEqual(F.offers(s), first);
  assert.ok(F.reroll(s));
  assert.ok(!F.reroll(s));
  const second = F.offers(s);
  assert.equal(second[0], first[2]);
  assert.deepEqual(F.offers(JSON.parse(JSON.stringify(s))), second);
  assert.ok(!G.flood(s, { ...F.blank(), chosen: [first[2], first[2]] }));
  assert.ok(G.flood(s, { ...F.blank(), chosen: second.slice(0, 2), mod: 1 }));
  assert.equal(F.offers(s)[0], first[2]);
  assert.ok(F.bless(s, first[2]) > 0);
  assert.ok(F.mod(s, 1));
  assert.equal(s.flood.roll, 0);
  assert.equal(F.magnitude(12, 1, -1), 30);
  assert.equal(F.magnitude(18, 1, 1), 38);
});
test("each trial pays a repeatable bonus, while permanent medals only improve at new tiers", () => {
  for (let i = 0; i < 8; i++) {
    const s = startTrial(i);
    assert.ok(!F.allowed(s, i, 1));
    assert.equal(F.next(s).value, 4);
    open(s, 4);
    assert.ok(!G.abandon(s));
    assert.equal(F.summary(s).extra, 1);
    G.flood(s, { ...F.blank(), trial: i });
    assert.equal(s.flood.medals[i], 1);
    const buff = F.trialBuff(s, i);
    open(s, 4);
    G.flood(s, { ...F.blank(), trial: i, tier: 1 });
    assert.equal(F.trialBuff(s, i), buff);
    open(s, 4);
    assert.equal(F.summary(s).extra, 0);
    open(s, 5);
    assert.equal(F.summary(s).extra, 2);
    G.flood(s);
    assert.ok(F.trialBuff(s, i) > buff);
    assert.equal(s.flood.medals[i], 2);
    assert.ok(F.valid(s));
  }
});
test("abandon restores restrictions and HP on every board, voluntary releases count separately", () => {
  const s = startTrial(1);
  s.depth = 11;
  G.newZone(s, 1);
  const hp = s.tiles[0].max,
    old = s.boards[0][2].max;
  assert.ok(G.abandon(s));
  assert.equal(s.tiles[0].max, hp / 2);
  assert.equal(s.boards[0][2].max, old / 2);
  assert.ok(!G.abandon(s));
  open(s, 4);
  assert.equal(F.summary(s).extra, 0);
  const c = startTrial(5);
  for (let j = 0; j < 3; j++) {
    c.water = 100;
    G.release(c, 10);
  }
  assert.equal(c.flood.used, 3);
  c.water = 100;
  assert.equal(G.release(c, 10), false);
  assert.equal(c.water, 100);
  open(c, 4);
  assert.ok(F.challengeDone(c));
});
test("challenge stats and disabled gear return to normal on abandon", () => {
  const s = startTrial(7);
  E.grant(s, 2, 0);
  E.equip(s, 2);
  assert.equal(E.bonus(s, 0), 0);
  G.abandon(s);
  assert.ok(E.bonus(s, 0) > 0);
  for (const [i, calc] of [
    [0, G.bonus],
    [3, G.forgeRate],
    [4, G.rareMultiplier],
  ]) {
    const s = startTrial(i),
      prev = calc(s);
    G.abandon(s);
    assert.equal(calc(s), 2 * prev);
  }
  const lone = startTrial(2);
  lone.u.crank = 1;
  assert.equal(G.drills(lone), 1);
  G.abandon(lone);
  assert.equal(G.drills(lone), 2);
});
test("Speedrunner times out only until won and credited offline time respects the cap", () => {
  const s = startTrial(6);
  s.parked = true;
  const cap = G.limit(s) * 3600;
  G.offline(s, cap * 2);
  assert.equal(s.flood.elapsed, cap);
  assert.equal(s.flood.trial, -1);
  const won = startTrial(6);
  F.tick(won, F.limits[0]);
  open(won, 4);
  F.tick(won, 100);
  assert.ok(F.challengeDone(won));
});
test("ancient veins award only once across boards and never replace a qualifying gate", () => {
  const s = shaft(4);
  G.grid(s);
  s.tiles[0].ancient = s.tiles[1].ancient = true;
  G.strike(s, 0, false, null, 1e5);
  assert.equal(s.flood.seam, 1);
  assert.equal(s.flood.ores, 1);
  assert.ok(!s.tiles[1].ancient);
  assert.ok(!G.flood(s));
  open(s, 4);
  assert.equal(F.summary(s).total, 4);
  G.flood(s);
  assert.equal(s.flood.seam, 0);
  assert.equal(s.pearls, 4);
});
test("mastery and history are bounded, speed records exclude camps, tier unlocks are gated", () => {
  const s = shaft();
  for (let i = 0; i < 35; i++) {
    F.tick(s, 90 - i);
    open(s, 4);
    G.flood(s);
  }
  assert.equal(s.flood.history.length, 20);
  assert.equal(s.flood.best[4], 56);
  assert.equal(s.flood.stars[4], 5);
  assert.ok(!F.allowed(s, 0, 3));
  s.flood.medals[0] = 3;
  assert.ok(F.allowed(s, 0, 3));
  assert.ok(F.valid(s));
  s.flood.history[0][6] = 4;
  assert.ok(!F.valid(s));
});
test("capacity, rarity, biology and forge perks remain valid after a reload", () => {
  const s = shaft(15);
  s.record = 100;
  s.pearls = 500;
  for (const b of [2, 3, 4])
    for (let k = 0; k < 10; k++) F.purchase(s, b * 10 + k);
  for (let i = 0; i < 12; i++) T.drift(s, 0);
  assert.equal(s.chests.length, 10);
  assert.ok(s.treasure.tiers.every((x) => x >= 1));
  s.san.friend.fill(180);
  s.world.seen = 4095;
  assert.equal(S.progress(s, G.town(s)).slots, 4);
  s.depth = s.peakDepth = 27;
  s.copper = 40;
  G.queue(s, "bar", 10);
  for (let i = 0; i < 32; i++) G.step(s, 1);
  assert.equal(s.bar, 11);
  const save = JSON.parse(JSON.stringify(s));
  assert.ok(T.valid(save));
  assert.ok(F.valid(save));
});
test("mapped resource yields keep up with faster surveys through gate 100", () => {
  const s = shaft(9);
  s.record = 150;
  s.pearls = 40;
  s.earned = 3;
  assert.ok(G.flood(s, { ...F.blank(), cart: [0, 1, 2, 3, 10, 11] }));
  for (let sec = 1; sec <= 1500 && s.depth <= 100; sec++) {
    G.step(s, 1, null, true);
    if (sec % 10) continue;
    if (G.canGate(s)) G.gate(s);
    G.buyTank(s);
    for (const x of [
      shop[0][1],
      shop[1][1],
      shop[1][2],
      shop[2][2],
      shop[1][3],
      shop[1][4],
    ])
      G.buy(s, x);
    if (s.steel >= 12 && s.grade === 1) {
      s.steel -= 12;
      s.grade++;
    }
    G.queue(s, "bar", 50);
    G.queue(s, "steel", 50);
  }
  assert.equal(s.depth, 101);
  assert.ok(s.earned >= 3);
});
