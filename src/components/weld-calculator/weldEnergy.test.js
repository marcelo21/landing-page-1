import test from 'node:test';
import assert from 'node:assert/strict';
import { buildActiveTimeChoices, calculateWeldEnergy } from './weldEnergy.js';
import { estimateFromSeries } from './weldEstimate.js';
import { WELD_REFERENCES } from './weldReferences.js';

test('calculates the RMS Joule benchmark with the documented unit conversion', () => {
  const { result, reason } = calculateWeldEnergy({
    currentKa: 10,
    resistanceMicroOhm: 100,
    frequencyHz: 50,
    activeCycles: 5,
  });
  assert.equal(reason, null);
  assert.equal(result.activeTimeMs, 100);
  assert.equal(result.powerKw, 10);
  assert.equal(result.energyKj, 1);
});

test('published pauses change pause metadata but not active energy', () => {
  const shortPause = buildActiveTimeChoices({ pulses: 2, hotCycles: 5, coldCycles: 1 }).choices[0];
  const longPause = buildActiveTimeChoices({ pulses: 2, hotCycles: 5, coldCycles: 20 }).choices[0];
  assert.equal(shortPause.activeCycles, 10);
  assert.equal(shortPause.pauseCycles, 1);
  assert.equal(longPause.pauseCycles, 20);
  const energyFor = (choice) => calculateWeldEnergy({
    currentKa: 10, resistanceMicroOhm: 100, frequencyHz: 50, activeCycles: choice.activeCycles,
  }).result.energyKj;
  assert.equal(energyFor(shortPause), 2);
  assert.equal(energyFor(longPause), 2);
});

test('unpublished pulse pauses remain unknown and are excluded', () => {
  const { choices, reason } = buildActiveTimeChoices({ pulses: 3, hotCycles: 10 });
  assert.equal(reason, null);
  assert.equal(choices[0].activeCycles, 30);
  assert.equal(choices[0].pauseCycles, null);
});

test('offers explicit integer selections for published ranges and fractional estimates', () => {
  assert.deepEqual(buildActiveTimeChoices({ cycles: { min: 4, max: 6 } }).choices.map(({ cycles }) => cycles), [4, 5, 6]);
  assert.deepEqual(buildActiveTimeChoices({ cycles: { min: 4.2, max: 6.8 } }).choices.map(({ cycles }) => cycles), [5, 6]);
  assert.deepEqual(buildActiveTimeChoices({ cycles: 8.8 }).choices.map(({ cycles }) => cycles), [8, 9]);
});

test('frequency selection changes active duration and energy explicitly', () => {
  const at50 = calculateWeldEnergy({ currentKa: 10, resistanceMicroOhm: 100, frequencyHz: 50, activeCycles: 5 }).result;
  const at60 = calculateWeldEnergy({ currentKa: 10, resistanceMicroOhm: 100, frequencyHz: 60, activeCycles: 5 }).result;
  assert.equal(at50.activeTimeMs, 100);
  assert.equal(at60.activeTimeMs, 5000 / 60);
  assert.ok(Math.abs(at60.energyKj - (5 / 6)) < 1e-12);
});

test('blank, missing, zero, and invalid inputs never yield a stale or fabricated result', () => {
  for (const input of [undefined, {}, { currentKa: 10, resistanceMicroOhm: 0, frequencyHz: 50, activeCycles: 5 },
    { currentKa: Number.NaN, resistanceMicroOhm: 100, frequencyHz: 50, activeCycles: 5 }]) {
    const result = calculateWeldEnergy(input);
    assert.equal(result.result, null);
    assert.ok(result.reason);
  }
  assert.deepEqual(buildActiveTimeChoices(undefined), { choices: [], reason: 'El tiempo de soldadura no está publicado.' });
  assert.equal(buildActiveTimeChoices({ cycles: 0 }).choices.length, 0);
});

test('documentary LOOCV records interpolation errors for compatible bare A and M6 nut rows', (t) => {
  const bare = WELD_REFERENCES.find(({ id }) => id === 'bare-steel-points-light');
  const bareTarget = bare.rows.find((row) => row.thicknessMm === 1.25 && row.regime === 'A');
  const bareTraining = bare.rows.filter((row) => row.regime === 'A' && row !== bareTarget);
  const barePrediction = estimateFromSeries(bare, 1.25, bareTraining).options[0];
  const bareCurrentError = Math.abs(barePrediction.currentKa - bareTarget.currentKa);
  const bareForceError = Math.abs(barePrediction.forceKn - bareTarget.forceKn);
  assert.ok(Number.isFinite(bareCurrentError) && Number.isFinite(bareForceError));
  t.diagnostic(`LOOCV bare-steel A at 1.25 mm: |ΔI|=${bareCurrentError.toFixed(4)} kA, |ΔF|=${bareForceError.toFixed(4)} kN`);

  const nut = WELD_REFERENCES.find(({ id }) => id === 'nut-projections');
  const nutTarget = nut.rows.find((row) => row.thread.includes('M6') && row.thicknessMm === 1);
  const nutTraining = nut.rows.filter((row) => row.thread.includes('M6') && row !== nutTarget);
  const nutPrediction = estimateFromSeries(nut, 1, nutTraining).options[0];
  const nutCurrentError = Math.abs(nutPrediction.currentKa - nutTarget.currentKa);
  const nutForceError = Math.abs(nutPrediction.forceKn - nutTarget.forceKn);
  assert.ok(Number.isFinite(nutCurrentError) && Number.isFinite(nutForceError));
  t.diagnostic(`LOOCV M6 nut at 1 mm: |ΔI|=${nutCurrentError.toFixed(4)} kA, |ΔF|=${nutForceError.toFixed(4)} kN`);
});
