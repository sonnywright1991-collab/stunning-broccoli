// Regression coverage for the Foreman timer and rounded max-buy price.
// Run: node --test tests/regression.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, BUILDING_BY_ID, SAVE_KEY, SAVE_VERSION } from '../src/data.js';
import { unitCost, bulkCost, maxAffordable, buyBuilding, step, offlineCatchUp, totalBuildings, rates } from '../src/sim.js';
import { newState, importString, exportString, migrate } from '../src/state.js';

function richForeman() {
  const s = newState(0);
  s.res.wood = 1e300;
  s.u.u_foreman = true;
  return s;
}

test('max-buy: exactly 11 wood buys the second Lumber Camp', () => {
  const s = newState(0);
  s.b.lumber = 1;
  s.res.wood = 11;
  const b = BUILDING_BY_ID.lumber;
  assert.equal(unitCost(b, 1), 11);
  assert.equal(maxAffordable(b, 1, 10.99), 0);
  assert.equal(maxAffordable(b, 1, 11), 1);
  assert.equal(buyBuilding(s, 'lumber', maxAffordable(b, 1, s.res.wood)), 1);
  assert.equal(s.b.lumber, 2);
  assert.equal(s.res.wood, 0);
});

test('max-buy: exact unit and bulk boundaries for all eight buildings', () => {
  for (const b of BUILDINGS) {
    for (const owned of [0, 1, 2, 7, 25, 50, 100]) {
      const p = unitCost(b, owned);
      assert.equal(maxAffordable(b, owned, p - 1), 0, `${b.id}/${owned}: below unit`);
      assert.equal(maxAffordable(b, owned, p), 1, `${b.id}/${owned}: exact unit`);
      for (const k of [2, 10, 100]) {
        const budget = bulkCost(b, owned, k);
        assert.equal(maxAffordable(b, owned, budget), k, `${b.id}/${owned}/${k}: exact bulk`);
        // Only subtract 1 where it is representable at this magnitude.
        if (Number.isSafeInteger(budget)) assert.equal(maxAffordable(b, owned, budget - 1), k - 1);
      }
    }
  }
});

test('Foreman: 36 seconds means seven buys and one second left', () => {
  const s = richForeman();
  step(s, 36);
  assert.equal(totalBuildings(s), 7);
  assert.equal(s.autoT, 1);
  step(s, 4);
  assert.equal(totalBuildings(s), 8);
  assert.equal(s.autoT, 0);
});

test('Foreman: existing fractional timer carries across chunks', () => {
  const s = richForeman();
  s.autoT = 4.5;
  step(s, 36);
  assert.equal(totalBuildings(s), 8);
  assert.equal(s.autoT, 0.5);
  step(s, 4.5);
  assert.equal(totalBuildings(s), 9);
  assert.equal(s.autoT, 0);
});

test('Foreman: unaffordable intervals expire, and locked tiers remain locked', () => {
  const s = newState(0);
  s.res.wood = 0;
  s.res.stone = 1e6;
  s.res.metal = 1e6;
  s.res.energy = 1e6;
  s.u.u_foreman = true;
  step(s, 36); // 18 wood; exactly one camp is affordable.
  assert.equal(totalBuildings(s), 1);
  assert.equal(s.b.lumber, 1);
  assert.equal(s.autoT, 1);
  s.res.wood = 1000;
  step(s, 3);
  assert.equal(totalBuildings(s), 1);
  step(s, 1);
  assert.equal(totalBuildings(s), 2);
});

test('Foreman: full eight-hour Night Shift credits all 4320 affordable slots', () => {
  const s = richForeman();
  s.u.u_offline = true;
  const report = offlineCatchUp(s, 8 * 3600);
  assert.equal(report.eff, 0.75);
  assert.equal(totalBuildings(s), 4320);
  assert.equal(s.autoT, 0);
});

test('Foreman: eight-hour base efficiency credits 2880 slots and retains cap', () => {
  const s = richForeman();
  const report = offlineCatchUp(s, 30 * 3600);
  assert.equal(report.seconds, 28800);
  assert.equal(report.capped, true);
  assert.equal(report.eff, 0.5);
  assert.equal(totalBuildings(s), 2880);
  assert.equal(s.autoT, 0);
});

test('version 1 export/import retains timer, upgrades, resources and other fields', () => {
  const s = richForeman();
  s.autoT = 4.5;
  s.b.lumber = 2;
  s.seeds = 7;
  s.u.u_offline = true;
  s.buyMode = 'max';
  s.stats.clicks = 19;
  const restored = importString(exportString(s), 1000);
  assert.equal(SAVE_VERSION, 1);
  assert.equal(SAVE_KEY, 'tinycolony.save');
  assert.deepEqual(restored, { ...s, lastSeen: 1000 });
  step(restored, 0.5);
  assert.equal(restored.b.lumber, 3);
  assert.equal(restored.autoT, 0);
});

test('oversized timer accepted by old migration does not hang or leave backlog', () => {
  const raw = newState(0);
  raw.u.u_foreman = true;
  raw.res.wood = 0;
  raw.autoT = 1e300;
  const s = migrate(raw, 0);
  step(s, 1);
  assert.equal(totalBuildings(s), 0);
  assert.ok(s.autoT >= 0 && s.autoT < 5);
});
