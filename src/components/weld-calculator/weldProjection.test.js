import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateProjection, PROJECTION_THREADS } from './weldProjection.js';

const nut = (overrides = {}, materialKey = '1') => estimateProjection({
  rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 1, n_proy: 3,
  ...overrides,
}, materialKey);

test('exposes the existing projection thread choices, including M7', () => {
  assert.deepEqual(PROJECTION_THREADS, ['M4', 'M5', 'M6', 'M7', 'M8', 'M10', 'M12']);
});

test('uses published M6 three-projection nut values with source metadata', () => {
  const result = nut();
  assert.equal(result.reason, null);
  assert.equal(result.options.length, 1);
  const [option] = result.options;
  assert.equal(option.status, 'published');
  assert.equal(option.currentKa, 13.4);
  assert.equal(option.forceKn, 5.7);
  assert.equal(option.source.pdfPage, 520);
  assert.deepEqual(option.anchors, [{ thicknessMm: 1, pdfPage: undefined }]);
  assert.equal(option.seriesId, 'nut-projections');
  assert.equal('rule' in option, false);
});

test('applies 4/3 only to four-projection nuts and preserves provenance', () => {
  const [option] = nut({ n_proy: 4 }).options;
  assert.ok(Math.abs(option.currentKa - (13.4 * 4 / 3)) < 1e-12);
  assert.ok(Math.abs(option.forceKn - (5.7 * 4 / 3)) < 1e-12);
  assert.match(option.rule, /×4\/3/);
  assert.equal(option.status, 'published');
  assert.equal(option.anchors[0].thicknessMm, 1);
});

test('interpolates M6 nut reference rows at 1.1 mm', () => {
  const [option] = nut({ t_chapa: 1.1 }).options;
  assert.equal(option.status, 'interpolated');
  assert.equal(option.currentKa, 13.72);
  assert.ok(Math.abs(option.forceKn - 6.22) < 1e-12);
  assert.deepEqual(option.anchors.map(({ thicknessMm }) => thicknessMm), [1, 1.25]);
});

test('does not apply the nut 4/3 rule to a three-projection bolt equivalent', () => {
  const result = estimateProjection({
    rosca: 'M6', tipo: 'Tornillo', geo_proy: 'Esférica', t_chapa: 1, n_proy: 3,
  }, '1');
  const [option] = result.options;
  assert.equal(option.currentKa, 13.4);
  assert.equal(option.forceKn, 5.7);
  assert.match(option.rule, /equivalentes/);
  assert.doesNotMatch(option.rule, /×4\/3/);

  const unsupportedFour = estimateProjection({
    rosca: 'M6', tipo: 'Tornillo', geo_proy: 'Esférica', t_chapa: 1, n_proy: 4,
  }, '1');
  assert.deepEqual(unsupportedFour.options, []);
  assert.match(unsupportedFour.reason, /tres proyecciones declaradas como equivalentes/);
});

test('keeps annular bolt and annular nut references distinct and ignores count for annular geometry', () => {
  const exact = estimateProjection({
    rosca: 'M6', tipo: 'Tornillo', geo_proy: 'Anular', t_chapa: 1, n_proy: 999,
  }, '1');
  assert.equal(exact.options.length, 1);
  assert.equal(exact.options[0].seriesId, 'annular-bolt-projection');
  assert.equal(exact.options[0].currentKa, 16);
  assert.equal(exact.options[0].forceKn, 4.5);

  const outside = estimateProjection({
    rosca: 'M6', tipo: 'Tornillo', geo_proy: 'Anular', t_chapa: 2, n_proy: null,
  }, '1');
  assert.deepEqual(outside.options, []);
  assert.match(outside.reason, /fuera de cobertura/);

  const missingThread = estimateProjection({
    rosca: 'M12', tipo: 'Tornillo', geo_proy: 'Anular', t_chapa: 1, n_proy: null,
  }, '1');
  assert.deepEqual(missingThread.options, []);
  assert.match(missingThread.reason, /no contiene filas para M12/);
  assert.doesNotMatch(missingThread.reason, /Entrada inválida/);
  assert.equal(missingThread.nearby[0].source.pdfPage, 519);

  const nutAnnular = estimateProjection({
    rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Anular', t_chapa: 2, n_proy: undefined,
  }, '1');
  assert.deepEqual(nutAnnular.options, []);
  assert.match(nutAnnular.reason, /se necesita identificar y medir el anillo/);
  assert.match(nutAnnular.nearby[0].label, /no es equivalente/);
});

test('returns published values above general p.517 limit with manufacturer warning; labels exact limit CuW note', () => {
  const above = estimateProjection({
    rosca: 'M8', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 2, n_proy: 3,
  }, '1');
  assert.equal(above.options.length, 1);
  assert.equal(above.options[0].status, 'published');
  assert.match(above.options[0].warnings[0], /límite general de p\.517/);
  assert.match(above.options[0].warnings[0], /validación específica del fabricante/);

  const atLimit = estimateProjection({
    rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 1.25, n_proy: 3,
  }, '1');
  assert.match(atLimit.options[0].warnings[0], /electrodos CuW/);
});

test('supports stainless nut factors and refuses unsupported material equivalents', () => {
  const stainless = nut({}, '5');
  const [stainlessOption] = stainless.options;
  assert.equal(stainlessOption.currentKa, 10.05);
  assert.ok(Math.abs(stainlessOption.forceKn - 9.12) < 1e-12);
  assert.match(stainlessOption.rule, /corriente ×0,75 y fuerza ×1,6/);

  for (const unsupportedMaterial of ['2', '3', '4']) {
    const unsupportedSetup = nut({}, unsupportedMaterial);
    assert.deepEqual(unsupportedSetup.options, []);
    assert.match(unsupportedSetup.reason, /Sin cobertura/);
    assert.equal('nearby' in unsupportedSetup, false);
  }

  const unknown = nut({}, 'unknown');
  assert.deepEqual(unknown.options, []);
});

test('rejects unsupported counts, geometry, and invalid inputs', () => {
  const two = nut({ n_proy: 2 });
  assert.deepEqual(two.options, []);
  assert.match(two.reason, /cubre tres proyecciones/);

  const unknownGeometry = nut({ geo_proy: 'unknown' });
  assert.deepEqual(unknownGeometry.options, []);
  assert.match(unknownGeometry.reason, /Geometría no admitida/);

  const invalid = estimateProjection({ ...{
    rosca: 'M6', tipo: 'Tuerca', geo_proy: 'Esférica', t_chapa: 0, n_proy: 3,
  } }, '1');
  assert.deepEqual(invalid.options, []);
  assert.match(invalid.reason, /Entrada inválida/);
});
