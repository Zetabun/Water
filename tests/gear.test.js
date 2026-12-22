import test from "node:test";
import assert from "node:assert/strict";
import * as G from "../game.js";
import * as E from "../equipment.js";

function meadow() {
  const s = G.fresh(123);
  s.sent = 210;
  s.record = 10;
  s.parked = true;
  s.depth = 25;
  s.done = G.quota(s);
  s.region = 1;
  return s;
}
function wear(s, i) {
  E.grant(s, i, 1);
  assert.ok(E.equip(s, i));
}

test("pre-equipment saves get one starter and preserve past garden progress", () => {
  const s = meadow();
  delete s.gear;
  delete s.garden;
  s.harvest = 22;
  E.migrate(s);
  E.migrate(s);
  assert.equal(s.gear.counts[0], 1);
  assert.equal(s.harvest, 22);
  assert.ok(E.valid(JSON.parse(JSON.stringify(s))));
  s.gear.kits[0][1] = 0;
  assert.ok(!E.valid(s));
  s.gear.kits[0][1] = 7;
  assert.ok(!E.valid(s));
  s.gear.kits[0][1] = -1;
  s.gear.levels[0] = 6;
  assert.ok(!E.valid(s));
});

test("loadouts are independent, share upgrades and fill only vacant slots", () => {
  const s = G.fresh(12);
  wear(s, 0);
  E.grant(s, 6, 1);
  E.grant(s, 8, 1);
  assert.equal(E.fill(s), 1);
  assert.equal(E.kit(s)[0], 0);
  E.switchKit(s, 2);
  assert.equal(E.bonus(s, 0), 0);
  assert.equal(E.fill(s), 2);
  assert.equal(E.kit(s)[0], 6);
  assert.ok(E.equip(s, 0));
  s.gear.scrap = 40;
  for (let i = 0; i < 5; i++) assert.ok(E.improve(s, 0));
  assert.equal(s.gear.scrap, 0);
  s.gear.scrap = 100;
  assert.ok(!E.improve(s, 0));
  assert.equal(E.bonus(s, 0), 7);
  const old = s.gear.traits[0];
  s.gems = 2;
  assert.ok(E.reroll(s, 0));
  assert.notEqual(s.gear.traits[0], old);
  assert.ok(!E.reroll(s, 0));
  E.switchKit(s, 0);
  assert.equal(E.bonus(s, 0), 7);
  assert.ok(E.valid(s));
});

test("crafting and salvage never consume the protected copy, even when auto salvage is enabled", () => {
  const s = G.fresh(83),
    e = s.gear;
  e.scrap = 3;
  e.auto = 2;
  assert.ok(!E.craft(s, 1));
  assert.ok(E.craft(s, 0));
  assert.equal(e.scrap, 0);
  assert.ok(!E.salvage(s, 0));
  E.grant(s, 0, 1);
  assert.equal(e.scrap, 1);
  assert.equal(e.counts[0], 1);
  e.auto = -1;
  for (let i = 0; i < 3; i++) E.grant(s, 0, 1);
  assert.ok(E.salvage(s, 0));
  s.gems = 0;
  assert.ok(!E.craft(s, 1, true));
  assert.equal(e.counts[0], 3);
  s.gems = 1;
  assert.ok(E.craft(s, 1, true));
  assert.equal(e.counts[0], 1);
  assert.equal(e.counts[1], 1);
  assert.equal(e.scrap, 2);
  assert.equal(s.gems, 0);
  for (let i = 0; i < 3; i++) E.grant(s, 5, 1);
  s.gems = 35;
  assert.ok(E.craft(s, 6, true));
  assert.equal(e.counts[5], 1);
  assert.ok(E.valid(s));
});

test("all designs can be crafted, set bonuses cap at five and full collections survive a flood", () => {
  const s = G.fresh(720);
  s.gear.scrap = s.gems = 10000;
  for (let i = 0; i < 56; i++) assert.ok(E.craft(s, i));
  for (let j = 0; j < 8; j++) E.equip(s, j * 7);
  assert.equal(E.collected(s, 0), 8);
  assert.equal(E.suited(s, 0), 8);
  assert.equal(E.bonus(s, 0), 2 + 5 + 1);
  s.earned = 1;
  G.flood(s);
  assert.equal(E.suited(s, 0), 8);
  E.switchKit(s, 1);
  assert.equal(E.bonus(s, 0), 1);
  assert.ok(E.valid(s));
});

test("gear pity and guaranteed Epic chest rolls do not advance the rock RNG", () => {
  const s = G.fresh(982);
  const seed = s.seed;
  for (let i = 0; i < 2000; i++) {
    const { dry, luck } = s.gear;
    const id = E.drop(s, 1);
    if (dry === 9) assert.ok(E.tier(id) >= 2);
    if (luck === 59) assert.ok(E.tier(id) >= 4);
    assert.ok(E.valid(s));
  }
  assert.ok(E.tier(E.drop(s, 0, 4)) >= 3);
  assert.ok(E.tier(E.drop(s, 1, 3)) >= 2);
  assert.equal(s.seed, seed);
});

test("merchant rejects locked, duplicate and stale trades without spending", () => {
  const s = G.fresh(1),
    n = 120,
    ms = n * E.cycle;
  s.bundles = 9;
  assert.ok(!E.buy(s, n, 2, ms));
  s.sent = 210;
  assert.ok(E.buy(s, n, 2, ms));
  const copy = structuredClone(s);
  assert.ok(!E.buy(copy, n, 2, ms + 1));
  assert.ok(!E.buy(copy, n, 2, ms + E.cycle));
  assert.ok(E.buy(copy, n + 1, 2, ms + E.cycle));
  assert.ok(!E.buy(copy, n, 2, ms));
  assert.equal(copy.bundles, 3);
  assert.equal(copy.gear.scrap, 10);
  copy.samples = 4;
  assert.ok(E.buy(copy, n + 1, 3, ms + E.cycle));
  assert.equal(copy.treasure.bonus[2], 1);
  assert.ok(E.valid(copy));
});

test("reserve is conserved across drain previews and released only once", () => {
  const s = G.fresh(23);
  s.record = 10;
  s.water = s.cap = 100;
  wear(s, 25);
  G.addWater(s, 20);
  assert.equal(s.sent, 10);
  assert.equal(G.previewDrain(s, 40).after.water, 50);
  assert.equal(s.water, 100);
  assert.equal(s.gear.reserve, 10);
  G.drain(s, 40);
  assert.equal(s.water, 50);
  assert.equal(s.gear.reserve, 0);
  assert.equal(s.sent, 70);
  assert.equal(s.pool, 70);
});

test("storm pick and submerged drill clear a column and row without recursive triggers", () => {
  const s = G.fresh(13);
  wear(s, 4);
  s.world.time = 360;
  s.gear.bolts = 23;
  G.strike(s, 0, true);
  assert.equal(s.total, 6);
  assert.equal(s.gear.bolts, 0);
  wear(s, 11);
  s.water = s.cap;
  s.gear.waves = 59;
  s.tiles[40].hp = 1;
  G.strike(s, 40);
  assert.equal(s.total, 14);
  assert.equal(s.gear.waves, 0);
});

test("offline loadout accelerates rested credit but respects the offline limit and restores the live kit", () => {
  const s = meadow();
  E.switchKit(s, 3);
  wear(s, 53);
  s.gear.away = 3;
  E.switchKit(s, 0);
  G.offline(s, 8 * 3600 + 100);
  assert.equal(s.rested, 20);
  assert.equal(s.gear.active, 0);
  assert.equal(s.harvest, 48);
});

test("manual beds stop when ripe, collect once and restart when replanted", () => {
  const s = meadow();
  s.autoPlant = false;
  G.offline(s, 7200);
  assert.ok(G.ripe(s));
  assert.equal(s.harvest, 0);
  assert.ok(!G.plant(s, 0, 1));
  assert.ok(G.collect(s));
  assert.ok(!G.collect(s));
  assert.equal(s.gear.scrap, 1);
  assert.ok(!s.gardenOn);
  assert.ok(!G.plant(s, 0, 2));
  assert.ok(G.plant(s, 0, 0));
  G.step(s, 1);
  assert.ok(G.tend(s, 0));
  assert.ok(!G.tend(s, 0));
  assert.ok(G.tend(s, 1));
  assert.equal(s.plantTime, 121);
  assert.ok(G.plant(s, 0, 1));
  assert.equal(s.plantTime, 0);
  assert.equal(s.garden.tended, 0);
});

test("blue pipes add hybrid rewards and spending the pool never undoes district unlocks", () => {
  const s = meadow();
  assert.ok(!G.irrigated(s).has(7));
  s.channels[11] = 9;
  G.offline(s, 1800);
  assert.equal(s.harvest, 3);
  assert.equal(s.breeds[0], 3);
  assert.ok(G.seedOpen(s, 3));
  assert.equal(s.gear.scrap, 5);
  s.pool = 25;
  s.irrigate = true;
  G.step(s, 1);
  assert.equal(s.pool, 0);
  assert.equal(s.sent, 210);
  assert.equal(G.town(s), 2);
  assert.equal(G.cropDuration(s), 300);
  assert.ok(G.plant(s, 1, 3));
  G.offline(s, 300);
  assert.equal(s.harvest, 4);
  assert.ok(E.valid(s));
});
