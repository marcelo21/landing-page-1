import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateSpot } from './weldSpot.js';
import { estimateProjection } from './weldProjection.js';
import { estimateTucker } from './weldTucker.js';
import { buildWeldabilityModel } from './weldExpert.js';
import { recommendMachines, WELD_MACHINES } from './weldMachines.js';

test('3-sheet spot estimation works with allowThreeSheets and applies §3.2.3 virtual thickness & ratio warning', () => {
  const res = estimateSpot([1, 1, 1], '1', { allowThreeSheets: true });
  assert.ok(res.options.length >= 3);
  assert.equal(res.thicknessBasisMm, 1.2);
  assert.match(res.options[0].rule, /3 chapas/);

  const extremeRatio = estimateSpot([0.8, 1.0, 3.2], '1', { allowThreeSheets: true });
  assert.ok(extremeRatio.options[0].warnings.some((w) => w.includes('3:1')));
});

test('2-projection nut and bolt work with allowExtended and scale by 2/3', () => {
  const twoNut = estimateProjection({ rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 1, n_proy: 2 }, '1', { allowExtended: true });
  assert.equal(twoNut.options.length, 1);
  assert.ok(Math.abs(twoNut.options[0].currentKa - (13.4 * 2 / 3)) < 1e-9);
  assert.match(twoNut.options[0].rule, /×2\/3/);

  const twoBolt = estimateProjection({ rosca: 'M6', tipo: 'Tornillo', geo_proy: 'Alargada', t_chapa: 1, n_proy: 2 }, '1', { allowExtended: true });
  assert.equal(twoBolt.options.length, 1);
  assert.match(twoBolt.options[0].rule, /alargada/i);
});

test('Expert iso-energy navigator trades off speed vs spatter while keeping I^2*t constant in spot welding', () => {
  const spot = estimateSpot([1, 1, 0], '1');
  const slow = buildWeldabilityModel({ mode: 'spot', options: spot.options, selectedIndex: 1, tradeoff: 10 });
  const nominal = buildWeldabilityModel({ mode: 'spot', options: spot.options, selectedIndex: 1, tradeoff: 50 });
  const fast = buildWeldabilityModel({ mode: 'spot', options: spot.options, selectedIndex: 1, tradeoff: 90 });

  assert.ok(slow.active.time > nominal.active.time);
  assert.ok(fast.active.time < nominal.active.time);
  assert.ok(slow.active.current < nominal.active.current);
  assert.ok(fast.active.current > nominal.active.current);
  assert.ok(Math.abs(slow.active.energyRetentionPct - 100) <= 5);
  assert.ok(Math.abs(fast.active.energyRetentionPct - 100) <= 5);
  assert.equal(slow.lobe.isoCurve.length, 21);
});

test('Expert iso-energy navigator works for Tucker mode (I*t constant)', () => {
  const tucker = estimateTucker({ studId: 'M6', sheetThicknessMm: 1.0 }, '1');
  const slow = buildWeldabilityModel({ mode: 'tucker', options: tucker.options, tradeoff: 15 });
  const fast = buildWeldabilityModel({ mode: 'tucker', options: tucker.options, tradeoff: 85 });

  assert.ok(slow.active.time > fast.active.time);
  assert.ok(slow.active.current < fast.active.current);
  assert.equal(slow.lobe.unitX, 'ms');
  assert.equal(slow.lobe.unitY, 'A');
});

test('Machine table includes all 22 models from PDF and recommends compatible transformers', () => {
  assert.equal(WELD_MACHINES.length, 22);
  const rec = recommendMachines({ currentKa: 9.5, activeCycles: 8, spotsPerHour: 600, application: 'pedestal' });
  assert.ok(rec.matches.length > 0);
  assert.ok(rec.matches.every((m) => m.application === 'pedestal' && m.compatible));
  assert.ok(rec.dutyCyclePct > 0);
});
