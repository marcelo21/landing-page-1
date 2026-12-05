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


test('Projection controlled extrapolation saturates force on thick sheets, warns CuW & torque, and respects physical limits', () => {
  // Without allowExtrapolation, M6 on 2.0 mm is rejected but signals canExtrapolate
  const strict = estimateProjection(
    { rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 2.0, n_proy: 3 },
    '1',
    { allowExtended: true },
  );
  assert.equal(strict.options.length, 0);
  assert.equal(strict.canExtrapolate, true);
  assert.deepEqual(strict.extrapolationLimitsMm, [0.5, 2.5]);

  // With allowExtrapolation, M6 on 2.0 mm extrapolates with saturated force <= 1.15 * 7.0 kN
  const extrapUp = estimateProjection(
    { rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 2.0, n_proy: 3 },
    '1',
    { allowExtended: true, allowExtrapolation: true },
  );
  assert.equal(extrapUp.options.length, 1);
  const [optUp] = extrapUp.options;
  assert.equal(optUp.status, 'extrapolated');
  assert.ok(optUp.forceKn > 7.0 && optUp.forceKn <= 7.0 * 1.15);
  assert.ok(optUp.currentKa > 14.2 && optUp.currentKa <= 14.2 * 1.28);
  assert.equal(optUp.extrapolation.torqueRefNm.minNm, 11);
  assert.ok(optUp.warnings.some((w) => w.includes('torquímetro')));
  assert.ok(optUp.warnings.some((w) => w.includes('CuW')));

  // Lower extrapolation (M6 on 0.55 mm)
  const extrapDown = estimateProjection(
    { rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 0.55, n_proy: 3 },
    '1',
    { allowExtended: true, allowExtrapolation: true },
  );
  assert.equal(extrapDown.options.length, 1);
  assert.equal(extrapDown.options[0].status, 'extrapolated');
  assert.ok(extrapDown.options[0].warnings.some((w) => w.includes('perforación')));

  // Hard physical limits are rejected even with allowExtrapolation: true
  const tooThick = estimateProjection(
    { rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 3.5, n_proy: 3 },
    '1',
    { allowExtended: true, allowExtrapolation: true },
  );
  assert.equal(tooThick.options.length, 0);
  assert.match(tooThick.reason, /límite físico de extrapolación/);

  const tooThin = estimateProjection(
    { rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 0.3, n_proy: 3 },
    '1',
    { allowExtended: true, allowExtrapolation: true },
  );
  assert.equal(tooThin.options.length, 0);
  assert.match(tooThin.reason, /límite físico de extrapolación/);
});
