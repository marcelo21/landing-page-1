// Bisbe y Abad, §10.2.2. Visual readings at labeled integer cycles,
// inside the horizontal extent of both drawn boundaries.
// Each anchor is [cycles, lower current (kA), expulsion boundary (kA)].
const GALVANIZED_WINDOWS = {
  0.8: { page: 495, forceKn: 2.1, tipMm: 5.5, anchors: [[7, 9.9, 11.8], [11, 9.1, 11.1]] },
  1: { page: 496, forceKn: 2.6, tipMm: 6, anchors: [[9, 9.5, 12], [13, 8.8, 11.3]] },
  1.25: { page: 496, forceKn: 3.2, tipMm: 7, anchors: [[9, 11.8, 14.4], [15, 10.2, 12.7]] },
  1.6: { page: 497, forceKn: 4.1, tipMm: 7, anchors: [[10, 13.1, 15.7], [17, 11.6, 13.8]] },
  2: { page: 498, forceKn: 5, tipMm: 8, anchors: [[20, 14.8, 17.7], [29, 12.3, 16.2]] },
};

// An editorial buffer against choosing a traced boundary, not a statistical tolerance.
export const GRAPH_BUFFER_KA = 0.3;

export function getWeldabilityWindow(mode, materialKey, [first, second, third] = []) {
  if (mode !== 'spot' || materialKey !== '2' || first !== second || third !== 0) return null;
  return GALVANIZED_WINDOWS[first] ?? null;
}

export function getCurrentBand(window, cycles) {
  const [[first, lowerStart, upperStart], [last, lowerEnd, upperEnd]] = window.anchors;
  if (!Number.isInteger(cycles) || cycles < first || cycles > last) return null;
  const fraction = (cycles - first) / (last - first);
  const lower = lowerStart + (lowerEnd - lowerStart) * fraction;
  const upper = upperStart + (upperEnd - upperStart) * fraction;
  // Use integer tenths so rounding can only move the selector inward.
  const min = Math.ceil((lower + GRAPH_BUFFER_KA) * 10 - 1e-9);
  const max = Math.floor((upper - GRAPH_BUFFER_KA) * 10 + 1e-9);
  if (min > max) return null;
  return { lower, upper, min, max, initial: min + Math.round((max - min) / 4) };
}
