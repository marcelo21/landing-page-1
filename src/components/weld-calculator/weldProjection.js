import { estimateFromSeries } from './weldEstimate.js';
import { WELD_REFERENCES } from './weldReferences.js';

export const PROJECTION_THREADS = ['M4', 'M5', 'M6', 'M7', 'M8', 'M10', 'M12'];

// Orientative minimum proof-torque guidelines (N·m) for weld nuts/bolts (DIN 928/929 & Manual §10.9.2 p.518).
// Plant/customer specification always prevails over orientative values.
export const TORQUE_REFERENCE_NM = {
  M4: { minNm: 3.5, typicalNm: 5 },
  M5: { minNm: 6.5, typicalNm: 9 },
  M6: { minNm: 11, typicalNm: 15 },
  M7: { minNm: 16, typicalNm: 22 },
  M8: { minNm: 25, typicalNm: 35 },
  M10: { minNm: 45, typicalNm: 65 },
  M12: { minNm: 75, typicalNm: 105 },
};

const HARD_MIN_SHEET_MM = 0.5;
const round2 = (v) => Math.round(v * 100) / 100;

const getExtrapolationLimits = (rows) => {
  const thicknesses = [...new Set(rows.map((r) => r.thicknessMm))].sort((a, b) => a - b);
  const gridMin = thicknesses[0];
  const gridMax = thicknesses.at(-1);
  const extrapMin = round2(Math.max(HARD_MIN_SHEET_MM, gridMin * 0.65));
  const extrapMax = round2(Math.min(gridMax * 2.0, gridMax + 2.0));
  return { gridMin, gridMax, extrapMin, extrapMax };
};

const shiftTime = (time, deltaCycles) => {
  if (!time || !('cycles' in time)) return time;
  if (typeof time.cycles === 'number') {
    return { ...time, cycles: Math.max(1, Math.round(time.cycles + deltaCycles)) };
  }
  if (time.cycles && typeof time.cycles.min === 'number' && typeof time.cycles.max === 'number') {
    return {
      ...time,
      cycles: {
        min: Math.max(1, Math.round(time.cycles.min + deltaCycles)),
        max: Math.max(1, Math.round(time.cycles.max + deltaCycles)),
      },
    };
  }
  return time;
};

const extrapolateFromRows = (series, rows, tChapa, rosca) => {
  const sorted = [...rows].sort((a, b) => a.thicknessMm - b.thicknessMm);
  const { gridMin, gridMax, extrapMin, extrapMax } = getExtrapolationLimits(sorted);

  if (tChapa < extrapMin) {
    return unsupported(
      `Espesor ${tChapa} mm por debajo del límite físico de extrapolación (${extrapMin} mm para ${rosca}): riesgo crítico de perforación y desgarre antes de alcanzar torque mínimo.`,
    );
  }
  if (tChapa > extrapMax) {
    return unsupported(
      `Espesor ${tChapa} mm supera el límite físico de extrapolación (${extrapMax} mm para ${rosca}): la chapa absorbe demasiado calor y las protuberancias colapsan en frío antes de fundir (§10.9.1 p.517). Considere rosca mayor o soldadura por arco.`,
    );
  }

  const direction = tChapa > gridMax ? 'above' : 'below';
  const warnings = [
    'Extrapolación orientativa fuera de rango tabulado: NO se garantiza ensayo destructivo de arrancamiento/desgarre de botón en chapa. Validar aprobación mediante ensayo de torque con torquímetro.',
  ];

  let baseRow;
  let currentKa;
  let forceKn;
  let time;

  if (direction === 'above') {
    baseRow = sorted.at(-1);
    const prevRow = sorted.length >= 2 ? sorted.at(-2) : null;
    const deltaMm = tChapa - gridMax;
    const deltaRatio = deltaMm / gridMax;

    // Force saturates at +15% max so projections do not collapse cold before heating the thick sheet
    const forceFactor = 1 + 0.15 * (1 - Math.exp(-2.2 * deltaRatio));
    forceKn = round2(baseRow.forceKn * forceFactor);

    // Current uses 65% damped slope from last published interval, capped at +28%
    const lastSlope = prevRow && (baseRow.thicknessMm > prevRow.thicknessMm)
      ? Math.max(0, (baseRow.currentKa - prevRow.currentKa) / (baseRow.thicknessMm - prevRow.thicknessMm))
      : baseRow.currentKa * 0.25 / gridMax;
    const dampedCurrent = baseRow.currentKa + lastSlope * 0.65 * deltaMm;
    currentKa = round2(Math.min(baseRow.currentKa * 1.28, dampedCurrent));

    const extraCycles = deltaRatio > 0.5 ? 2 : 1;
    time = shiftTime(baseRow.time, extraCycles);

    warnings.push(
      'Chapa gruesa respecto a la rosca: la fuerza se satura (+15% máx.) para evitar colapso en frío de las protuberancias. Usar electrodo de CuW (Cobre-Tungsteno) del lado de la tuerca/tornillo (§10.9.1 p.517).',
    );
  } else {
    baseRow = sorted[0];
    const nextRow = sorted.length >= 2 ? sorted[1] : null;
    const deltaMm = gridMin - tChapa;
    const deltaRatio = deltaMm / gridMin;

    // Gentle damped reduction floored at 78% of minimum published row
    forceKn = round2(baseRow.forceKn * Math.max(0.78, 1 - 0.5 * deltaRatio));
    const firstSlope = nextRow && (nextRow.thicknessMm > baseRow.thicknessMm)
      ? Math.max(0, (nextRow.currentKa - baseRow.currentKa) / (nextRow.thicknessMm - baseRow.thicknessMm))
      : baseRow.currentKa * 0.2 / gridMin;
    currentKa = round2(Math.max(baseRow.currentKa * 0.78, baseRow.currentKa - firstSlope * 0.65 * deltaMm));
    time = shiftTime(baseRow.time, -1);

    warnings.push(
      'Chapa muy fina respecto a la rosca: alto riesgo de perforación y deformación; ajustar energía a la baja y verificar resistencia con torquímetro.',
    );
  }

  return {
    options: [{
      ...baseRow,
      thicknessMm: tChapa,
      currentKa,
      forceKn,
      time,
      source: { ...series.source },
      conditions: series.conditions,
      status: 'extrapolated',
      anchors: [{ thicknessMm: baseRow.thicknessMm, pdfPage: baseRow.pdfPage }],
      seriesId: series.id,
      extrapolation: {
        direction,
        fromThicknessMm: baseRow.thicknessMm,
        targetThicknessMm: tChapa,
        publishedRangeMm: [gridMin, gridMax],
        limitsMm: [extrapMin, extrapMax],
        torqueRefNm: TORQUE_REFERENCE_NM[rosca] ?? null,
      },
      rule: `Extrapolación física amortiguada desde ${baseRow.thicknessMm} mm (${direction === 'above' ? 'chapa gruesa, fuerza saturada' : 'chapa fina'}) · criterio de aprobación por torquímetro.`,
      warnings,
    }],
    reason: null,
  };
};

const DISCRETE_GEOMETRY = 'Esférica';
const ELONGATED_GEOMETRY = 'Alargada';
const ANNULAR_GEOMETRY = 'Anular';
const NUT_TYPE = 'Tuerca';
const BOLT_TYPE = 'Tornillo';
const UNCOATED_MATERIALS = new Set(['1']);
const GALVANIZED_MATERIAL = '2';
const STAINLESS_MATERIAL = '5';

const findSeries = (id) => WELD_REFERENCES.find((series) => series.id === id);
const nutSeries = findSeries('nut-projections');
const boltSeries = findSeries('annular-bolt-projection');

const unsupported = (reason, nearby) => ({
  options: [],
  reason,
  ...(nearby?.length ? { nearby } : {}),
});

const nearbyReference = (series, label) => ({
  source: series.source,
  conditions: series.conditions,
  label,
});

const applyRules = (options, { isBolt, twoProjections, fourNutProjections, elongated, stainlessNut, galvanizedDerived }) => options.map((option) => {
  const next = { ...option };
  const rules = option.rule ? [option.rule] : [];
  if (isBolt) {
    rules.push('Tornillo con proyecciones discretas equivalentes: se usan los parámetros numéricos de la tabla de tuercas conforme a la equivalencia indicada en §10.9.3 p.519; verifique la máquina y geometría del tornillo.');
  }
  if (twoProjections) {
    next.currentKa *= 2 / 3;
    next.forceKn *= 2 / 3;
    rules.push('Dos proyecciones discretas: corriente y fuerza ×2/3 manteniendo el tiempo según proporcionalidad ≤4 proyecciones (§10.6 Tabla 8-10 p.510 y §10.9.4 p.520).');
  }
  if (fourNutProjections) {
    next.currentKa *= 4 / 3;
    next.forceKn *= 4 / 3;
    rules.push('Tuerca con cuatro proyecciones: corriente y fuerza ×4/3 según §10.9.4 p.520.');
  }
  if (elongated) {
    next.currentKa *= 1.1;
    next.forceKn *= 1.15;
    rules.push('Protuberancia alargada/oblonga (§10.6): ajuste orientativo +10% corriente y +15% esfuerzo para colapso uniforme.');
  }
  if (stainlessNut) {
    next.currentKa *= 0.75;
    next.forceKn *= 1.6;
    rules.push('Tuerca inoxidable: corriente ×0,75 y fuerza ×1,6 según §10.9.4 p.520.');
  }
  if (galvanizedDerived) {
    next.currentKa *= 1.1;
    next.forceKn *= 1.15;
    rules.push('Chapa galvanizada (§10.6.2 p.510 y §10.9.4 p.520): orientación con mayor esfuerzo (+15%) y corriente (+10%) sin reducir esfuerzo durante las pruebas.');
  }
  if (rules.length) next.rule = rules.join(' ');
  return next;
});

const withNutLimitNotes = (options, rosca, tChapa) => {
  const maximum = nutSeries.conditions.maxSheetThicknessByThreadMm[rosca];
  if (maximum === undefined || tChapa < maximum) return options;
  if (tChapa === maximum) {
    return options.map((option) => ({
      ...option,
      warnings: [...(option.warnings ?? []), `En el límite general de espesor de p.517 para ${rosca} (${maximum} mm); revisar la nota del manual sobre electrodos CuW.`],
    }));
  }
  return options.map((option) => ({
    ...option,
    warnings: [...(option.warnings ?? []), `Fila publicada por encima del límite general de p.517 para ${rosca} (${maximum} mm); requiere validación específica del fabricante. No extrapolar fuera de las filas publicadas.`],
  }));
};

const rowsForThread = (series, rosca) => series.rows.filter((row) => row.thread.includes(rosca));

/** Resolve published projection settings for one explicitly described workpiece setup. */
export function estimateProjection(
  { rosca, tipo, geo_proy, t_chapa, n_proy } = {},
  materialKey,
  { allowExtended = false, allowExtrapolation = false } = {},
) {
  if (!rosca || !tipo || !geo_proy || !Number.isFinite(t_chapa) || t_chapa <= 0) {
    return unsupported('Entrada inválida: indique rosca, pieza, geometría y espesor positivo.');
  }
  if (!PROJECTION_THREADS.includes(rosca)) {
    return unsupported(`Rosca no admitida por los controles actuales: ${rosca}.`);
  }
  if (tipo !== NUT_TYPE && tipo !== BOLT_TYPE) {
    return unsupported(`Tipo de pieza desconocido: ${tipo}.`);
  }

  const material = String(materialKey);

  // Annular geometry does not use a discrete projection count.
  if (geo_proy === ANNULAR_GEOMETRY) {
    if (tipo === NUT_TYPE) {
      return unsupported(
        'La tabla de tornillos anulares no cubre tuercas. Para estimar por geometría se necesita identificar y medir el anillo.',
        [nearbyReference(boltSeries, 'Referencia cercana de tornillo anular; no es equivalente a una tuerca anular.')],
      );
    }
    const allowedAnnularMat = UNCOATED_MATERIALS.has(material)
      || (allowExtended && (material === GALVANIZED_MATERIAL || material === STAINLESS_MATERIAL));
    if (!allowedAnnularMat) {
      return unsupported(`Sin cobertura para material ${materialKey} en esta geometría de tornillo anular.`);
    }
    const rows = rowsForThread(boltSeries, rosca);
    if (!rows.length) {
      return unsupported(
        `Sin cobertura: la tabla de tornillos anulares no contiene filas para ${rosca}.`,
        [nearbyReference(boltSeries, `La tabla de tornillos anulares no contiene parámetros de ${rosca}.`)],
      );
    }
    let result = estimateFromSeries(boltSeries, t_chapa, rows);
    if (!result.options.length && result.reason?.includes('fuera de cobertura')) {
      const { extrapMin, extrapMax } = getExtrapolationLimits(rows);
      if (allowExtrapolation) {
        result = extrapolateFromRows(boltSeries, rows, t_chapa, rosca);
      } else if (t_chapa >= extrapMin && t_chapa <= extrapMax) {
        return { ...result, canExtrapolate: true, extrapolationLimitsMm: [extrapMin, extrapMax] };
      }
    }
    if (!result.options.length || UNCOATED_MATERIALS.has(material)) return result;
    const options = applyRules(result.options, {
      stainlessNut: material === STAINLESS_MATERIAL,
      galvanizedDerived: material === GALVANIZED_MATERIAL,
    });
    return { ...result, options };
  }

  const isDiscrete = geo_proy === DISCRETE_GEOMETRY || (allowExtended && geo_proy === ELONGATED_GEOMETRY);
  if (!isDiscrete) {
    return unsupported(`Geometría no admitida: ${geo_proy}.`);
  }
  const validBoltCounts = allowExtended ? [2, 3] : [3];
  const validNutCounts = allowExtended ? [2, 3, 4] : [3, 4];
  if (tipo === BOLT_TYPE && !validBoltCounts.includes(n_proy)) {
    return unsupported('Sin cobertura: esta aproximación del tornillo requiere tres proyecciones declaradas como equivalentes.');
  }
  if (tipo === NUT_TYPE && !validNutCounts.includes(n_proy)) {
    return unsupported('Sin cobertura: la tabla de tuercas cubre tres proyecciones y aporta una regla explícita para cuatro.');
  }

  const stainlessNut = (tipo === NUT_TYPE || allowExtended) && material === STAINLESS_MATERIAL;
  const galvanizedDerived = allowExtended && material === GALVANIZED_MATERIAL;
  if (!UNCOATED_MATERIALS.has(material) && !stainlessNut && !galvanizedDerived) {
    return unsupported(`Sin cobertura: material ${materialKey} no tiene parámetros de proyección compatibles para esta configuración.`);
  }

  const rows = rowsForThread(nutSeries, rosca);
  let result = estimateFromSeries(nutSeries, t_chapa, rows);
  if (!result.options.length && result.reason?.includes('fuera de cobertura')) {
    const { extrapMin, extrapMax } = getExtrapolationLimits(rows);
    if (allowExtrapolation) {
      result = extrapolateFromRows(nutSeries, rows, t_chapa, rosca);
    } else if (t_chapa >= extrapMin && t_chapa <= extrapMax) {
      return { ...result, canExtrapolate: true, extrapolationLimitsMm: [extrapMin, extrapMax] };
    }
  }
  if (!result.options.length) return result;

  let options = applyRules(result.options, {
    isBolt: tipo === BOLT_TYPE,
    twoProjections: n_proy === 2,
    fourNutProjections: tipo === NUT_TYPE && n_proy === 4,
    elongated: geo_proy === ELONGATED_GEOMETRY,
    stainlessNut,
    galvanizedDerived,
  });
  if (tipo === NUT_TYPE && options[0]?.status !== 'extrapolated') {
    options = withNutLimitNotes(options, rosca, t_chapa);
  }
  return { ...result, options };
}
