import assert from 'node:assert/strict';
import test from 'node:test';
import { getCurrentBand, getWeldabilityWindow, GRAPH_BUFFER_KA } from './weldability.js';

const galvanized = (thickness) => getWeldabilityWindow('spot', '2', [thickness, thickness, 0]);

test('uses the graph setup rather than the table setup at 1.25 mm', () => {
  const window = galvanized(1.25);
  assert.equal(window.page, 496);
  assert.equal(window.forceKn, 3.2);
  assert.equal(window.tipMm, 7);
  const band = getCurrentBand(window, 12);
  assert.equal(band.lower, 11);
  assert.equal(band.upper, 13.55);
  assert.equal(band.min, 113);
  assert.equal(band.max, 132);
  assert.equal(band.initial, 118);
});

test('all selectable values are set inside both boundaries of their graph', () => {
  for (const thickness of [0.8, 1, 1.25, 1.6, 2]) {
    const window = galvanized(thickness);
    const [[first], [last]] = window.anchors;
    for (let cycles = first; cycles <= last; cycles++) {
      const band = getCurrentBand(window, cycles);
      assert.ok(band.min / 10 >= band.lower + GRAPH_BUFFER_KA - 1e-9);
      assert.ok(band.max / 10 <= band.upper - GRAPH_BUFFER_KA + 1e-9);
      assert.ok(band.initial >= band.min && band.initial < (band.min + band.max) / 2);
    }
    assert.equal(getCurrentBand(window, first - 1), null);
    assert.equal(getCurrentBand(window, last + 1), null);
    assert.equal(getCurrentBand(window, first + 0.5), null);
  }
});

test('does not infer a graph for different material, thickness, stack, or process', () => {
  for (const [mode, material, sheets] of [
    ['projection', '2', [1, 1, 0]],
    ['spot', '1', [1, 1, 0]],
    ['spot', '2', [1, 1.25, 0]],
    ['spot', '2', [1, 1, 1]],
    ['spot', '2', [1.1, 1.1, 0]],
    ['spot', '2', [2.5, 2.5, 0]],
    ['spot', '2', [null, null, 0]],
  ]) assert.equal(getWeldabilityWindow(mode, material, sheets), null);
});
