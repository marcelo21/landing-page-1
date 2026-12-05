import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateSpot } from './weldSpot.js';

test('equal 1 mm bare-steel sheets preserve A/B/C alternatives and published face geometry', () => {
  const result = estimateSpot([1, 1, 0], '1');
  assert.equal(result.reason, null);
  assert.equal(result.options.length, 3);
  assert.deepEqual(result.options.map(({ regime }) => regime), ['A', 'B', 'C']);
  assert.ok(result.options.every(({ thicknessBasisMm, faces, status }) => (
    thicknessBasisMm === 1 && status === 'published' && faces.length === 2
      && faces[0].thicknessMm === 1 && faces[1].thicknessMm === 1
      && faces[0].electrodeTipMm[0] === 5 && faces[1].electrodeTipMm[1] === 5.2
  )));
  assert.equal(result.options[0].nugget.classification, 'published typical lens diameter');
});

test('1+2 sheets use the thinner-sheet basis, retain order, and resolve each same-regime face', () => {
  const forward = estimateSpot([1, 2], '1');
  const reverse = estimateSpot([2, 1], '1');
  const forwardA = forward.options.find(({ regime }) => regime === 'A');
  const reverseA = reverse.options.find(({ regime }) => regime === 'A');
  assert.equal(forwardA.currentKa, reverseA.currentKa);
  assert.equal(forwardA.forceKn, reverseA.forceKn);
  assert.equal(forwardA.thicknessBasisMm, 1);
  assert.deepEqual(forwardA.stackOrderMm, [1, 2]);
  assert.deepEqual(reverseA.stackOrderMm, [2, 1]);
  assert.deepEqual(forwardA.faces.map(({ thicknessMm }) => thicknessMm), [1, 2]);
  assert.deepEqual(reverseA.faces.map(({ thicknessMm }) => thicknessMm), [2, 1]);
  assert.deepEqual(forwardA.faces[0].electrodeTipMm, [5, 5.2]);
  assert.deepEqual(forwardA.faces[1].electrodeTipMm, [7, 7.3]);
  assert.deepEqual(reverseA.faces[0].electrodeTipMm, [7, 7.3]);
  assert.deepEqual(reverseA.faces[1].electrodeTipMm, [5, 5.2]);
  assert.equal(forwardA.faces[1].seriesId, 'bare-steel-points-light');
  assert.ok(forwardA.notes.some((note) => note.includes('§3.2.2 p.126')));
});

test('1.5+1.5 sheets interpolate same-regime alternatives without collapsing regimes', () => {
  const result = estimateSpot([1.5, 1.5], '1');
  assert.equal(result.options.length, 3);
  assert.deepEqual(result.options.map(({ regime }) => regime), ['A', 'B', 'C']);
  assert.ok(result.options.every(({ status, anchors, thicknessBasisMm }) => (
    status === 'interpolated' && thicknessBasisMm === 1.5
      && anchors.map(({ thicknessMm }) => thicknessMm).join(',') === '1.25,1.6'
  )));
  assert.ok(result.options.every(({ faces }) => faces.every((face) => face.status === 'interpolated')));
});

test('bare-steel 2.5 mm overlap returns distinct light and thick source alternatives', () => {
  const result = estimateSpot([2.5, 2.5], '1');
  assert.equal(result.options.length, 6);
  assert.equal(new Set(result.options.map(({ seriesId }) => seriesId)).size, 2);
  assert.equal(result.options.filter(({ seriesId }) => seriesId === 'bare-steel-points-light').length, 3);
  assert.equal(result.options.filter(({ seriesId }) => seriesId === 'bare-steel-points-thick').length, 3);
});

test('three-sheet stacks return unsupported with ordered stack and p.128 context', () => {
  const result = estimateSpot([1, 1.25, 2], '1');
  assert.deepEqual(result.options, []);
  assert.deepEqual(result.stackOrderMm, [1, 1.25, 2]);
  assert.match(result.reason, /1 \+ 1\.25 \+ 2 mm/);
  assert.equal(result.nearby[0].source.section, '3.2.3');
  assert.equal(result.nearby[0].source.pdfPage, 128);
  assert.match(result.nearby[0].label, /§3\.2\.3 p\.128/);
});

test('galvanized values retain coating applicability, regimes, pulse structure, and measured-button classification', () => {
  const equal = estimateSpot([1, 1], '2');
  assert.equal(equal.options.length, 2);
  assert.ok(equal.options.every(({ conditions }) => conditions.material.includes('240 μm')));
  assert.ok(equal.options.every(({ nugget }) => nugget.classification === 'published mean button diameter'));
  assert.ok(equal.options.every(({ source }) => source.pdfPage === 496));

  const pulsed = estimateSpot([2, 2], '2').options.find(({ regime }) => regime === 'A');
  assert.deepEqual(pulsed.time, { pulses: 3, hotCycles: 10 });
});

test('stainless single and pulse regimes retain hold timing and mean-button labels', () => {
  const single = estimateSpot([1, 1], '5').options[0];
  assert.equal(single.regime, 'single');
  assert.deepEqual(single.time, { cycles: { min: 5, max: 6 }, holdMultiplier: 2.2 });
  assert.equal(single.nugget.meanMm, 4);
  assert.equal(single.nugget.classification, 'published mean button diameter');

  const programs = estimateSpot([2.5, 2.5], '5').options;
  assert.deepEqual(programs.map(({ regime }) => regime), ['single', 'pulse-2']);
  assert.equal(programs[1].nugget.meanMm, 8);
});

test('unsupported material and missing compatible face geometry never return stale settings', () => {
  for (const material of ['3', '4', 'unknown']) {
    const result = estimateSpot([1, 1], material);
    assert.deepEqual(result.options, []);
    assert.match(result.reason, /Sin cobertura/);
  }

  const missingFace = estimateSpot([1.6, 4], '5');
  assert.equal(missingFace.options.length, 1);
  assert.match(missingFace.reason, /geometría publicada compatible/);
  assert.equal(missingFace.options[0].faces[1].status, 'unavailable');
  assert.equal('electrodeTipMm' in missingFace.options[0].faces[1], false);
});

test('unsupported coverage reports source range, and invalid stack inputs are rejected', () => {
  const outside = estimateSpot([0.7, 0.7], '2');
  assert.deepEqual(outside.options, []);
  assert.match(outside.reason, /galvanized-points \(pp\.495–498\)/);
  assert.match(outside.reason, /no se extrapola/);

  for (const stack of [[0, 1], [1, -1], [1], [1, 1, -1]]) {
    const invalid = estimateSpot(stack, '1');
    assert.deepEqual(invalid.options, []);
    assert.match(invalid.reason, /Entrada inválida/);
  }
});
