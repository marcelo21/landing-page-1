import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateTucker, TUCKER_STUDS } from './weldTucker.js';

test('Tucker stud catalog includes M5, M6, M8, T-studs, and Christmas-tree stud', () => {
  const ids = TUCKER_STUDS.map((s) => s.id);
  assert.ok(ids.includes('M5') && ids.includes('M6') && ids.includes('M8'));
  assert.ok(ids.includes('T5') && ids.includes('T6') && ids.includes('X5'));
});

test('estimates M6 bare-steel Tucker stud with valid ISO 14555 ranges and DCEN polarity', () => {
  const result = estimateTucker({ studId: 'M6', sheetThicknessMm: 1.0 }, '1');
  assert.equal(result.reason, null);
  assert.equal(result.options.length, 1);
  const [opt] = result.options;
  assert.equal(opt.currentA, 750);
  assert.equal(opt.timeMs, 30);
  assert.equal(opt.liftMm, 1.25);
  assert.equal(opt.plungeMm, 2.0);
  assert.match(opt.polarity, /DCEN/);
  assert.equal(opt.warnings.length, 0);
});

test('applies DCEP polarity and CleanJet Argon warning for aluminum Tucker studs', () => {
  const result = estimateTucker({ studId: 'M5', sheetThicknessMm: 1.0 }, '6');
  const [opt] = result.options;
  assert.match(opt.polarity, /DCEP/);
  assert.match(opt.shieldingGas, /Argón/);
  assert.ok(opt.warnings.some((w) => w.includes('DCEP')));
});

test('warns on burn-through risk when sheet is thinner than minimum recommended', () => {
  const result = estimateTucker({ studId: 'M8', sheetThicknessMm: 0.5 }, '1');
  assert.ok(result.options[0].warnings.some((w) => w.includes('perforación')));
});

test('rejects invalid stud, thickness, or unsupported material', () => {
  assert.equal(estimateTucker({ studId: 'M99', sheetThicknessMm: 1 }, '1').options.length, 0);
  assert.equal(estimateTucker({ studId: 'M6', sheetThicknessMm: 0 }, '1').options.length, 0);
  assert.equal(estimateTucker({ studId: 'M6', sheetThicknessMm: 1 }, '4').options.length, 0);
});
