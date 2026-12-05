import assert from 'node:assert/strict';
import test from 'node:test';
import { estimateMachinedAnnularGuide } from './weldAnnular.js';

const estimate = (diameterMm, overrides = {}) => estimateMachinedAnnularGuide({
  diameterMm, materialKey: '1', confirmedProfile: true, ...overrides,
});

test('uses the circumference of the measured crest and converts electrode load from kgf', () => {
  const result = estimate(10);
  assert.equal(result.circumferenceMm, Math.PI * 10);
  assert.deepEqual(result.currentKa.map((value) => value.toFixed(2)), ['14.77', '19.79']);
  assert.deepEqual(result.forceKn.map((value) => value.toFixed(2)), ['5.55', '7.39']);
  assert.deepEqual(result.cycles, [7, 10]);
  assert.equal(estimate(20).currentKa[0], 2 * result.currentKa[0]);
  assert.equal(estimate(20).forceKn[0], 2 * result.forceKn[0]);
});

test('requires a defined V profile, supported material and a measured positive diameter', () => {
  for (const value of [undefined, null, '10', 0, -1, NaN, Infinity]) {
    assert.match(estimate(value).reason, /diámetro medido/);
  }
  assert.match(estimate(10, { confirmedProfile: false }).reason, /geométricas/);
  for (const materialKey of ['2', '3', '4', '5']) {
    assert.match(estimate(10, { materialKey }).reason, /acero desnudo/);
  }
});
