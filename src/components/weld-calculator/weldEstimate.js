const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const sameKeys = (left, right) => {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length && leftKeys.every((key, index) => key === rightKeys[index]);
};
const sameValue = (left, right) => {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => sameValue(value, right[index]));
  }
  if (!isRecord(left) || !isRecord(right) || !sameKeys(left, right)) return false;
  return Object.keys(left).every((key) => sameValue(left[key], right[key]));
};

const canInterpolateShape = (left, right) => {
  if (typeof left === 'number' && typeof right === 'number') return true;
  if (Array.isArray(left) && Array.isArray(right) && left.length === right.length) {
    return left.every((value, index) => canInterpolateShape(value, right[index]));
  }
  if (isRecord(left) && isRecord(right) && sameKeys(left, right)) {
    return Object.keys(left).every((key) => canInterpolateShape(left[key], right[key]));
  }
  return sameValue(left, right);
};

const interpolateShape = (left, right, ratio) => {
  if (!canInterpolateShape(left, right)) return undefined;
  if (typeof left === 'number' && typeof right === 'number') {
    return left + ((right - left) * ratio);
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length === right.length) {
    return left.map((value, index) => interpolateShape(value, right[index], ratio));
  }
  if (isRecord(left) && isRecord(right) && sameKeys(left, right)) {
    return Object.fromEntries(Object.keys(left).map((key) => [key, interpolateShape(left[key], right[key], ratio)]));
  }
  return sameValue(left, right) ? left : undefined;
};

const compatibleCycleValues = (left, right) => {
  if (typeof left === 'number' && typeof right === 'number') return true;
  return isRecord(left) && isRecord(right)
    && sameKeys(left, right)
    && Object.keys(left).length > 0
    && Object.values(left).every((value) => typeof value === 'number')
    && Object.values(right).every((value) => typeof value === 'number');
};

const compatibleTimes = (left, right) => {
  if (!isRecord(left) || !isRecord(right) || !sameKeys(left, right)) return false;
  if ('pulses' in left || 'pulses' in right) return false;
  if (!('cycles' in left) || !compatibleCycleValues(left.cycles, right.cycles)) return false;
  if ('holdMultiplier' in left && left.holdMultiplier !== right.holdMultiplier) return false;
  return Object.keys(left).every((key) => key === 'cycles' || key === 'holdMultiplier');
};

const interpolateTime = (left, right, ratio) => {
  const cycles = interpolateShape(left.cycles, right.cycles, ratio);
  return {
    cycles,
    ...('holdMultiplier' in left ? { holdMultiplier: left.holdMultiplier } : {}),
  };
};

const resolveSource = (series, anchors) => {
  const source = { ...series.source };
  const pages = anchors.map(({ pdfPage }) => pdfPage);
  const allPagesKnown = pages.length > 0 && pages.every((page) => page !== undefined);
  const uniquePages = [...new Set(pages)];
  if (allPagesKnown && uniquePages.length === 1) source.pdfPage = uniquePages[0];
  else if (pages.some((page) => page !== undefined)) delete source.pdfPage;
  return source;
};

const optionFromExact = (series, row) => {
  const anchors = [{ thicknessMm: row.thicknessMm, pdfPage: row.pdfPage }];
  return {
    ...row,
    source: resolveSource(series, anchors),
    conditions: series.conditions,
    status: 'published',
    anchors,
    seriesId: series.id,
  };
};

const interpolateOption = (series, lower, upper, thicknessMm) => {
  if (!compatibleTimes(lower.time, upper.time)) return null;
  const ratio = (thicknessMm - lower.thicknessMm) / (upper.thicknessMm - lower.thicknessMm);
  const anchors = [lower, upper].map(({ thicknessMm: anchorThickness, pdfPage }) => ({
    thicknessMm: anchorThickness,
    pdfPage,
  }));
  const result = {
    thicknessMm,
    currentKa: lower.currentKa + ((upper.currentKa - lower.currentKa) * ratio),
    forceKn: lower.forceKn + ((upper.forceKn - lower.forceKn) * ratio),
    time: interpolateTime(lower.time, upper.time, ratio),
    regime: lower.regime,
  };

  for (const key of new Set([...Object.keys(lower), ...Object.keys(upper)])) {
    if (['thicknessMm', 'currentKa', 'forceKn', 'time', 'regime', 'pdfPage', 'electrodeTipMm', 'nugget'].includes(key)) continue;
    if (sameValue(lower[key], upper[key])) result[key] = lower[key];
  }

  for (const key of ['electrodeTipMm', 'nugget']) {
    if (!(key in lower) || !(key in upper)) continue;
    const value = interpolateShape(lower[key], upper[key], ratio);
    if (value !== undefined) result[key] = value;
  }

  return {
    ...result,
    source: resolveSource(series, anchors),
    conditions: series.conditions,
    status: 'interpolated',
    anchors,
    seriesId: series.id,
  };
};

/**
 * Resolve exact published alternatives and safe interpolation from one already-filtered series.
 * Callers must filter composite dimensions such as thread or stack before calling this function.
 */
export function estimateFromSeries(series, thicknessMm, rows = series?.rows) {
  if (!isRecord(series) || !Array.isArray(rows) || !Number.isFinite(thicknessMm) || thicknessMm <= 0
    || rows.some((row) => !isRecord(row) || !Number.isFinite(row.thicknessMm))) {
    return { options: [], reason: 'Entrada inválida: se requiere una serie, filas válidas y un espesor positivo.' };
  }
  if (rows.length === 0 || rows.some((row) => !Number.isFinite(row.currentKa) || !Number.isFinite(row.forceKn) || !isRecord(row.time))) {
    return { options: [], reason: 'Entrada inválida: la serie debe contener filas con corriente, fuerza y tiempo válidos.' };
  }

  const grid = [...new Set(rows.map((row) => row.thicknessMm))].sort((a, b) => a - b);
  if (thicknessMm < grid[0] || thicknessMm > grid.at(-1)) {
    return { options: [], reason: `Espesor ${thicknessMm} mm fuera de cobertura (${grid[0]}–${grid.at(-1)} mm); no se extrapola.` };
  }

  const groups = new Map();
  for (const row of rows) {
    const key = row.regime ?? null;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }

  const options = [];
  let incompatible = false;
  const atGridThickness = grid.includes(thicknessMm);
  for (const groupRows of groups.values()) {
    const exactRows = groupRows.filter((row) => row.thicknessMm === thicknessMm);
    if (exactRows.length > 0) {
      options.push(...exactRows.map((row) => optionFromExact(series, row)));
      continue;
    }

    // A missing regime at a listed grid thickness is a documented gap, not a bridge.
    if (atGridThickness) {
      incompatible = true;
      continue;
    }
    const upperIndex = grid.findIndex((value) => value > thicknessMm);
    const lowerThickness = grid[upperIndex - 1];
    const upperThickness = grid[upperIndex];
    const lower = groupRows.find((row) => row.thicknessMm === lowerThickness);
    const upper = groupRows.find((row) => row.thicknessMm === upperThickness);
    if (!lower || !upper) {
      incompatible = true;
      continue;
    }
    const option = interpolateOption(series, lower, upper, thicknessMm);
    if (option) options.push(option);
    else incompatible = true;
  }

  if (options.length > 0) {
    return {
      options,
      reason: incompatible ? 'Algunas alternativas son incompatibles por falta de régimen adyacente o por un esquema de tiempo distinto.' : null,
    };
  }
  if (incompatible) {
    return { options: [], reason: 'Alternativa incompatible: falta el mismo régimen en espesores adyacentes o cambia el esquema de tiempo; no se interpoló.' };
  }
  return { options: [], reason: 'No hay filas compatibles para ese espesor en la serie filtrada.' };
}
