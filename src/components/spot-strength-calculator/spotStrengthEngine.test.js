import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFastenerStrength, calculateSheetStrength } from './spotStrengthEngine.js';

test('Sheet+Sheet predicts Pull-Out when d >= 4t and Interfacial when d < 4t, with bounded uncertainty', () => {
  const safe = calculateSheetStrength({ materialKey: '1', diameter: 6.2, thickness: 1.5, numSheets: 2, testType: 'shear' });
  assert.equal(safe.failureSafe, true);
  assert.equal(safe.status, 'accepted');
  assert.ok(safe.transitionRatio >= 1.0);
  assert.ok(safe.F_min < safe.F_real && safe.F_real < safe.F_max);
  assert.ok(safe.loadCellKn >= safe.F_max / 1000);

  const interfacial = calculateSheetStrength({ materialKey: '1', diameter: 5.0, thickness: 1.5, numSheets: 2, testType: 'shear' });
  assert.equal(interfacial.failureSafe, false);
  assert.ok(interfacial.transitionRatio < 1.0);
});

test('Sheet+Sheet alignment and peel corrective flags actually reduce estimated breaking force', () => {
  const base = calculateSheetStrength({ materialKey: '1', diameter: 6.0, thickness: 1.5, useEtaAlignment: false, useEtaPeel: false });
  const aligned = calculateSheetStrength({ materialKey: '1', diameter: 6.0, thickness: 1.5, useEtaAlignment: true, etaAlignment: 0.85 });
  const peeled = calculateSheetStrength({ materialKey: '1', diameter: 6.0, thickness: 1.5, useEtaPeel: true, etaPeel: 0.40 });

  assert.ok(aligned.F_real < base.F_real);
  assert.ok(peeled.F_real < aligned.F_real);
});

test('Sheet+Nut calculates axial push-out, torque bounds, and scales across 2/3/4 projections and geometries', () => {
  const two = calculateFastenerStrength({ jointMode: 'nut', thread: 'M6', thickness: 1.2, projectionShape: 'Esférica', projectionCount: 2 });
  const three = calculateFastenerStrength({ jointMode: 'nut', thread: 'M6', thickness: 1.2, projectionShape: 'Esférica', projectionCount: 3 });
  const elongated = calculateFastenerStrength({ jointMode: 'nut', thread: 'M6', thickness: 1.2, projectionShape: 'Alargada', projectionCount: 3 });
  const annular = calculateFastenerStrength({ jointMode: 'nut', thread: 'M6', thickness: 1.2, projectionShape: 'Anular' });

  assert.ok(three.F_real > two.F_real);
  assert.ok(three.T_real > two.T_real);
  assert.ok(elongated.F_real > three.F_real);
  assert.ok(annular.F_real > three.F_real);
  assert.equal(three.T_proofMin, 11);
  assert.ok(three.torqueWrenchRangeNm.includes('N·m'));
});

test('Sheet+Bolt evaluates bolt shank tensile limit (8.8 vs 10.9) alongside weld interface', () => {
  const bolt88 = calculateFastenerStrength({ jointMode: 'bolt', thread: 'M6', thickness: 2.0, projectionShape: 'Anular', boltClass: '8.8' });
  const bolt109 = calculateFastenerStrength({ jointMode: 'bolt', thread: 'M6', thickness: 2.0, projectionShape: 'Anular', boltClass: '10.9' });

  assert.ok(bolt88.F_boltShank > 0);
  assert.ok(bolt109.F_boltShank > bolt88.F_boltShank);
});
