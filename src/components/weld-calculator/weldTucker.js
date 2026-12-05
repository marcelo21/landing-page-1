/**
 * Tucker Stud Welding (Soldadura de pernos por arco estirado de ciclo corto)
 * Reference: ISO 14555 Short-Cycle Drawn-Arc Stud Welding & Stanley Tucker engineering guidelines.
 */

export const TUCKER_STUDS = [
  { id: 'M5', label: 'Perno roscado M5 (Ø5 mm)', diameterMm: 5, type: 'Roscado' },
  { id: 'M6', label: 'Perno roscado M6 (Ø6 mm)', diameterMm: 6, type: 'Roscado' },
  { id: 'M8', label: 'Perno roscado M8 (Ø8 mm)', diameterMm: 8, type: 'Roscado' },
  { id: 'T5', label: 'Perno T (T-Stud Ø5 mm)', diameterMm: 5, type: 'T-Stud' },
  { id: 'T6', label: 'Perno T (T-Stud Ø6 mm)', diameterMm: 6, type: 'T-Stud' },
  { id: 'X5', label: 'Perno Pino / Árbol Ø5 mm', diameterMm: 5, type: 'Árbol de Navidad' },
];

export const TUCKER_MATERIALS = {
  '1': {
    name: 'Acero Negro',
    currentFactor: 1.0,
    timeFactor: 1.0,
    polarity: 'DCEN (Perno − / Chapa +)',
    gas: 'Opcional (sin gas hasta Ø8 mm en acero al carbono; Ar/CO₂ reduce proyecciones)',
    arcVoltageV: 22,
  },
  '2': {
    name: 'Galvanizado',
    currentFactor: 1.08,
    timeFactor: 1.15,
    polarity: 'DCEN (Perno − / Chapa +)',
    gas: 'Recomendado (Ar + 18% CO₂ o aire comprimido dirigido para evacuar vapor de Zn)',
    arcVoltageV: 23,
    warning: 'El recubrimiento de zinc aumenta la tendencia a porosidad y proyecciones; usar elevación ligeramente mayor o gas protector.',
  },
  '5': {
    name: 'Inoxidable',
    currentFactor: 0.9,
    timeFactor: 1.0,
    polarity: 'DCEN (Perno − / Chapa +)',
    gas: 'Recomendado (Ar puro o Ar + 2% O₂ para evitar oxidación del cordón)',
    arcVoltageV: 22,
  },
  '6': {
    name: 'Aluminio',
    currentFactor: 1.15,
    timeFactor: 0.85,
    polarity: 'DCEP (Perno + / Chapa −)',
    gas: 'Obligatorio (Argón 99,99% tipo Tucker CleanJet)',
    arcVoltageV: 24,
    warning: 'Aluminio requiere polaridad inversa (DCEP) y gas inerte Argón limpio para romper la capa de alúmina.',
  },
};

// Base ISO 14555 / Tucker short-cycle drawn-arc parameters for unalloyed steel
const BASE_BY_DIAMETER = {
  5: {
    currentA: { min: 500, nominal: 600, max: 700 },
    timeMs: { min: 15, nominal: 22, max: 30 },
    liftMm: { min: 0.8, nominal: 1.0, max: 1.2 },
    plungeMm: { min: 1.5, nominal: 1.8, max: 2.0 },
    minSheetMm: 0.6,
    recommendedSheetMm: 0.8,
  },
  6: {
    currentA: { min: 600, nominal: 750, max: 900 },
    timeMs: { min: 20, nominal: 30, max: 40 },
    liftMm: { min: 1.0, nominal: 1.25, max: 1.5 },
    plungeMm: { min: 1.5, nominal: 2.0, max: 2.5 },
    minSheetMm: 0.6,
    recommendedSheetMm: 1.0,
  },
  8: {
    currentA: { min: 800, nominal: 1000, max: 1200 },
    timeMs: { min: 30, nominal: 45, max: 60 },
    liftMm: { min: 1.2, nominal: 1.6, max: 2.0 },
    plungeMm: { min: 2.0, nominal: 2.5, max: 3.0 },
    minSheetMm: 0.8,
    recommendedSheetMm: 1.2,
  },
};

const round1 = (v) => Math.round(v * 10) / 10;
const round0 = (v) => Math.round(v);

/**
 * Estimate Tucker short-cycle drawn-arc stud welding parameters and weldability window.
 */
export function estimateTucker({ studId = 'M6', sheetThicknessMm = 1.0 } = {}, materialKey = '1') {
  const stud = TUCKER_STUDS.find((item) => item.id === studId);
  if (!stud) {
    return { options: [], reason: `Tipo de perno Tucker no reconocido: ${studId}.` };
  }
  if (!Number.isFinite(sheetThicknessMm) || sheetThicknessMm <= 0) {
    return { options: [], reason: 'Ingrese un espesor de chapa positivo en milímetros.' };
  }
  const mat = TUCKER_MATERIALS[String(materialKey)];
  if (!mat) {
    return {
      options: [],
      reason: `Sin referencia Tucker para el material seleccionado (${materialKey}). Materiales cubiertos: Acero Negro, Galvanizado, Inoxidable y Aluminio.`,
    };
  }

  const base = BASE_BY_DIAMETER[stud.diameterMm];
  const warnings = [];

  if (sheetThicknessMm < base.minSheetMm) {
    warnings.push(
      `Espesor ${sheetThicknessMm} mm por debajo del mínimo recomendado (${base.minSheetMm} mm) para Ø${stud.diameterMm} mm: alto riesgo de perforación (burn-through).`,
    );
  } else if (sheetThicknessMm < base.recommendedSheetMm) {
    warnings.push(
      `Chapa fina (${sheetThicknessMm} mm): usar ciclo más corto y verificar deformación en la cara opuesta.`,
    );
  }
  if (sheetThicknessMm > 4.0) {
    warnings.push(
      'Espesor superior a 4 mm: puede requerir ciclo largo o mayor energía de arco para fusión completa de la brida.',
    );
  }
  if (mat.warning) warnings.push(mat.warning);

  // Sheet-thickness adjustment within safe bounds (thinner sheets prefer slightly shorter time)
  const thicknessFactor = sheetThicknessMm < base.recommendedSheetMm
    ? 0.92
    : (sheetThicknessMm > 2.0 ? 1.08 : 1.0);

  const currentA = round0(base.currentA.nominal * mat.currentFactor);
  const timeMs = round0(base.timeMs.nominal * mat.timeFactor * thicknessFactor);
  const minCurrentA = round0(base.currentA.min * mat.currentFactor);
  const maxCurrentA = round0(base.currentA.max * mat.currentFactor);
  const minTimeMs = round0(base.timeMs.min * mat.timeFactor);
  const maxTimeMs = round0(base.timeMs.max * mat.timeFactor);
  const energyJ = round0(currentA * mat.arcVoltageV * (timeMs / 1000));

  const option = {
    seriesId: 'tucker-short-cycle',
    status: 'published',
    regime: 'Ciclo corto (ISO 14555)',
    stud,
    sheetThicknessMm,
    currentA,
    currentKa: round1(currentA / 1000),
    timeMs,
    time: { ms: timeMs, cycles: round1((timeMs / 1000) * 50) },
    liftMm: base.liftMm.nominal,
    liftRangeMm: [base.liftMm.min, base.liftMm.max],
    plungeMm: base.plungeMm.nominal,
    plungeRangeMm: [base.plungeMm.min, base.plungeMm.max],
    polarity: mat.polarity,
    shieldingGas: mat.gas,
    arcVoltageV: mat.arcVoltageV,
    energyJ,
    weldabilityRange: {
      minCurrentA,
      maxCurrentA,
      minTimeMs,
      maxTimeMs,
    },
    source: {
      title: 'ISO 14555 · Soldadura de espárragos por arco estirado de ciclo corto (Tucker)',
      section: 'Short-Cycle Drawn Arc',
    },
    conditions: {
      material: mat.name,
      workpiece: stud.label,
      polarity: mat.polarity,
      gas: mat.gas,
      note: 'Verificación de calidad ISO 14555: cordón/collarín uniforme 360° y ensayo de doblado a 60° sin fractura en la soldadura.',
    },
    warnings,
  };

  return {
    options: [option],
    reason: null,
    thicknesses: [sheetThicknessMm],
  };
}
