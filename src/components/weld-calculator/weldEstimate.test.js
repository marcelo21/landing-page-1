import test from 'node:test';
import assert from 'node:assert/strict';
import { WELD_REFERENCES } from './weldReferences.js';
import { estimateFromSeries } from './weldEstimate.js';

const bare = WELD_REFERENCES.find((series) => series.id === 'bare-steel-points-light');
const nuts = WELD_REFERENCES.find((series) => series.id === 'nut-projections');

test('exact published thickness returns every regime as a separate alternative', () => {
  const result = estimateFromSeries(bare, 1);
  assert.equal(result.reason, null);
  assert.deepEqual(result.options.map(({ regime }) => regime), ['A', 'B', 'C']);
  assert.ok(result.options.every(({ status, anchors, source, seriesId }) => (
    status === 'published' && anchors.length === 1 && source.pdfPage === 491 && seriesId === bare.id
  )));
});

test('interpolates only caller-filtered M6 rows and records both source anchors', () => {
  const m6Rows = nuts.rows.filter((row) => row.thread.includes('M6'));
  const result = estimateFromSeries(nuts, 1.1, m6Rows);
  assert.equal(result.reason, null);
  assert.equal(result.options.length, 1);
  const [option] = result.options;
  assert.equal(option.status, 'interpolated');
  assert.equal(option.currentKa, 13.72);
  assert.ok(Math.abs(option.forceKn - 6.22) < 1e-12);
  assert.deepEqual(option.time.cycles, { min: 2, max: 3 });
  assert.deepEqual(option.anchors.map(({ thicknessMm }) => thicknessMm), [1, 1.25]);
  assert.deepEqual(option.anchors.map(({ pdfPage }) => pdfPage), [undefined, undefined]);
  assert.equal(option.source.pdfPage, 520);
  assert.equal(option.seriesId, nuts.id);
});

test('interpolates single-cycle time and compatible geometry while retaining provenance', () => {
  const result = estimateFromSeries(bare, 1.1);
  const [option] = result.options.filter(({ regime }) => regime === 'A');
  assert.equal(option.currentKa, 9.9);
  assert.equal(option.forceKn, 2.56);
  assert.equal(option.time.cycles, 8.8);
  assert.ok(Math.abs(option.electrodeTipMm[0] - 5.2) < 1e-12);
  assert.ok(Math.abs(option.electrodeTipMm[1] - 5.52) < 1e-12);
  assert.ok(Math.abs(option.nugget.min - 5.2) < 1e-12);
  assert.ok(Math.abs(option.nugget.max - 5.88) < 1e-12);
  assert.equal(option.nugget.classification, 'published typical diameter');
  assert.deepEqual(option.anchors, [
    { thicknessMm: 1, pdfPage: 491 },
    { thicknessMm: 1.25, pdfPage: 492 },
  ]);
  assert.equal(option.source.pdfPage, undefined);
});

test('returns localized invalid and outside-coverage reasons without extrapolation', () => {
  const invalid = estimateFromSeries(bare, 0);
  assert.deepEqual(invalid.options, []);
  assert.match(invalid.reason, /Entrada inválida/);
  const outside = estimateFromSeries(bare, 3);
  assert.deepEqual(outside.options, []);
  assert.match(outside.reason, /fuera de cobertura/);
  assert.match(outside.reason, /no se extrapola/);
});

test('does not bridge between different regimes or across a missing interior regime row', () => {
  const series = { id: 'gap-example', source: { title: 'Test' }, conditions: {} };
  const rows = [
    { thicknessMm: 1, regime: 'A', currentKa: 10, forceKn: 2, time: { cycles: 5 } },
    { thicknessMm: 1, regime: 'B', currentKa: 8, forceKn: 3, time: { cycles: 6 } },
    { thicknessMm: 1.25, regime: 'A', currentKa: 12, forceKn: 3, time: { cycles: 7 } },
    { thicknessMm: 1.25, regime: 'B', currentKa: 9, forceKn: 4, time: { cycles: 8 } },
    { thicknessMm: 1.375, regime: 'A', currentKa: 13, forceKn: 3.5, time: { cycles: 8 } },
    { thicknessMm: 1.5, regime: 'A', currentKa: 14, forceKn: 4, time: { cycles: 9 } },
    { thicknessMm: 1.5, regime: 'B', currentKa: 11, forceKn: 5, time: { cycles: 10 } },
  ];
  const result = estimateFromSeries(series, 1.4, rows);
  assert.deepEqual(result.options.map(({ regime }) => regime), ['A']);
  assert.equal(result.options[0].status, 'interpolated');
  assert.match(result.reason, /Algunas alternativas son incompatibles/);

  const gap = estimateFromSeries(series, 1.1, [rows[0], rows[3]]);
  assert.deepEqual(gap.options, []);
  assert.match(gap.reason, /Alternativa incompatible/);
});

test('keeps pulse rows exact-only and reports incompatible interpolation', () => {
  const series = { id: 'pulse-example', source: {}, conditions: {} };
  const rows = [1, 1.25].map((thicknessMm) => ({
    thicknessMm,
    regime: 'pulse-2',
    currentKa: 10 + thicknessMm,
    forceKn: 3,
    time: { pulses: 2, hotCycles: 7, coldCycles: 1 },
  }));
  const exact = estimateFromSeries(series, 1, rows);
  assert.equal(exact.options[0].status, 'published');
  assert.deepEqual(exact.options[0].time, rows[0].time);
  const between = estimateFromSeries(series, 1.1, rows);
  assert.deepEqual(between.options, []);
  assert.match(between.reason, /Alternativa incompatible/);
});

test('interpolates only matching non-pulse time shapes and hold multipliers', () => {
  const series = { id: 'range-example', source: {}, conditions: {} };
  const rows = [
    { thicknessMm: 1, regime: 'A', currentKa: 10, forceKn: 2, time: { cycles: { min: 4, max: 6 }, holdMultiplier: 2.2 } },
    { thicknessMm: 2, regime: 'A', currentKa: 12, forceKn: 4, time: { cycles: { min: 8, max: 10 }, holdMultiplier: 2.2 } },
  ];
  const [option] = estimateFromSeries(series, 1.5, rows).options;
  assert.deepEqual(option.time, { cycles: { min: 6, max: 8 }, holdMultiplier: 2.2 });
});

test('rejects incompatible cycle shapes and omits geometry with mismatched classifications', () => {
  const series = { id: 'shape-example', source: {}, conditions: {} };
  const rows = [
    { thicknessMm: 1, regime: 'A', currentKa: 10, forceKn: 2, time: { cycles: 5 }, nugget: { meanMm: 4, classification: 'typical' } },
    { thicknessMm: 2, regime: 'A', currentKa: 12, forceKn: 4, time: { cycles: { min: 6, max: 8 } }, nugget: { meanMm: 6, classification: 'lens' } },
  ];
  const incompatibleTime = estimateFromSeries(series, 1.5, rows);
  assert.deepEqual(incompatibleTime.options, []);
  assert.match(incompatibleTime.reason, /Alternativa incompatible/);

  rows[1].time = { cycles: 7 };
  const [option] = estimateFromSeries(series, 1.5, rows).options;
  assert.equal('nugget' in option, false);
});
