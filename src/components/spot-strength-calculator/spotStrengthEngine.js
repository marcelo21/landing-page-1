/**
 * Spot & Projection Weld Breaking Strength & Test-Parameter Estimator
 *
 * Covers:
 * 1. Sheet + Sheet (2 or 3 sheets): Lap-Shear (ISO 14273 / AWS D8.1), Cross-Tension (ISO 14272), Peel (ISO 14270)
 * 2. Sheet + Nut (2, 3, 4 discrete Spherical/Elongated or Annular): Axial Push-Out (N/kN) + Proof/Failure Torque (N·m)
 * 3. Sheet + Bolt (2, 3 discrete Spherical/Elongated or Annular): Axial Pull/Push-Out (N/kN) + Torque (N·m) + Bolt Shank Check (ISO 898-1)
 *
 * Returns bounded low-uncertainty bands [min, nominal, max] and exact test-bench parameters
 * (load cell / torque wrench target, acceptance thresholds, predicted failure mode).
 */

export const STRENGTH_MATERIALS = {
  '1': { name: 'Acero Bajo Carbono', uts: 350, color: '#555555', ductilityFactor: 1.0, uncertaintyPct: 6 },
  '2': { name: 'Galvanizado', uts: 380, color: '#A0A0A0', ductilityFactor: 0.96, uncertaintyPct: 8 },
  '3': { name: 'HSLA / DP 600', uts: 600, color: '#6B4226', ductilityFactor: 0.85, uncertaintyPct: 9 },
  '4': { name: 'TRIP 780', uts: 780, color: '#8B2500', ductilityFactor: 0.78, uncertaintyPct: 10 },
  '5': { name: 'Inoxidable 304/316', uts: 580, color: '#C0C0C0', ductilityFactor: 0.95, uncertaintyPct: 7 },
  '6': { name: 'Aluminio 5xxx', uts: 260, color: '#C8C8C8', ductilityFactor: 0.82, uncertaintyPct: 10 },
  '7': { name: 'Aluminio 6xxx', uts: 310, color: '#D8D8D8', ductilityFactor: 0.80, uncertaintyPct: 10 },
  '8': { name: 'Personalizado', uts: 400, color: '#777777', ductilityFactor: 0.95, uncertaintyPct: 8 },
};

// Standardized thread geometry for weld nuts/bolts (DIN 928/929, ISO 8167, ISO 898-1, Manual §10.9.2 p.518)
export const FASTENER_SPECS = {
  M4: { pitchRadiusMm: 4.0, projDiameterMm: 2.2, annularDiamMm: 7.5, annularWidthMm: 0.9, stressAreaMm2: 8.78, minProofTorqueNm: 3.5 },
  M5: { pitchRadiusMm: 4.8, projDiameterMm: 2.6, annularDiamMm: 9.0, annularWidthMm: 1.0, stressAreaMm2: 14.2, minProofTorqueNm: 6.5 },
  M6: { pitchRadiusMm: 5.8, projDiameterMm: 3.0, annularDiamMm: 10.8, annularWidthMm: 1.15, stressAreaMm2: 20.1, minProofTorqueNm: 11.0 },
  M7: { pitchRadiusMm: 6.6, projDiameterMm: 3.3, annularDiamMm: 12.2, annularWidthMm: 1.25, stressAreaMm2: 28.9, minProofTorqueNm: 16.0 },
  M8: { pitchRadiusMm: 7.5, projDiameterMm: 3.8, annularDiamMm: 14.0, annularWidthMm: 1.4, stressAreaMm2: 36.6, minProofTorqueNm: 25.0 },
  M10: { pitchRadiusMm: 9.5, projDiameterMm: 4.5, annularDiamMm: 17.5, annularWidthMm: 1.6, stressAreaMm2: 58.0, minProofTorqueNm: 45.0 },
  M12: { pitchRadiusMm: 11.2, projDiameterMm: 5.2, annularDiamMm: 21.0, annularWidthMm: 1.8, stressAreaMm2: 84.3, minProofTorqueNm: 75.0 },
};

export const FASTENER_THREADS = Object.keys(FASTENER_SPECS);

export const BOLT_CLASSES = {
  '8.8': { label: 'Clase 8.8 (800 MPa)', utsMpa: 800, proofMpa: 580 },
  '10.9': { label: 'Clase 10.9 (1000 MPa)', utsMpa: 1000, proofMpa: 830 },
};

export const SHEET_TEST_TYPES = {
  shear: { label: 'Tracción-Cizalladura (ISO 14273)', factor: 1.0, norm: 'ISO 14273 / AWS D8.1' },
  cross: { label: 'Tracción en Cruz (ISO 14272)', factor: 0.62, norm: 'ISO 14272' },
  peel: { label: 'Desgarre / Peel (ISO 14270)', factor: 0.35, norm: 'ISO 14270' },
};

export const PROJECTION_SHAPES = {
  Esférica: { label: 'Esférica (ISO 8167)', areaFactor: 1.0, perimeterFactor: 1.0, uncertaintyBonus: 0 },
  Alargada: { label: 'Alargada / Oblonga', areaFactor: 1.22, perimeterFactor: 1.18, uncertaintyBonus: 1 },
  Anular: { label: 'Anular (360°)', areaFactor: 1.0, perimeterFactor: 1.0, uncertaintyBonus: 2 },
};

const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;

const recommendLoadCellKn = (maxForceN) => {
  const maxKn = maxForceN / 1000;
  const standardCells = [2, 5, 10, 20, 50, 100];
  return standardCells.find((cap) => cap >= maxKn * 1.35) ?? Math.ceil(maxKn * 1.5);
};

/**
 * Calculate Sheet + Sheet spot-weld breaking strength & test bench parameters.
 */
export function calculateSheetStrength({
  materialKey = '1',
  customUts = 400,
  diameter = 5.0,
  thickness = 1.5,
  numSheets = 2,
  testType = 'shear',
  etaQuality = 0.92,
  etaProcess = 0.92,
  etaAlignment = 0.95,
  useEtaAlignment = false,
  etaPeel = 0.50,
  useEtaPeel = false,
} = {}) {
  const mat = STRENGTH_MATERIALS[String(materialKey)] ?? STRENGTH_MATERIALS['1'];
  const sigmaUts = String(materialKey) === '8' ? Math.max(100, customUts) : mat.uts;
  const tau = sigmaUts / Math.sqrt(3); // von Mises shear strength [MPa = N/mm²]

  const d = Math.max(1.5, diameter);
  const t = Math.max(0.4, thickness);
  const N = numSheets === 3 ? 3 : 2;
  const shearPlanes = N - 1;

  // AWS D8.1 / ISO 14373 critical nugget diameters
  const dMin = 4.0 * Math.sqrt(t);
  const dCrit = 3.5 * Math.sqrt(t);

  // Pull-Out (button tearing around circumference) vs Interfacial Shear (through nugget plane)
  const F_PO = Math.PI * d * t * tau; // [N]
  const F_shear = (Math.PI * d * d / 4) * tau; // [N]
  const F_base = Math.min(F_PO, F_shear);

  // Transition ratio: >= 1.0 means F_shear >= F_PO (button pull-out wins -> SAFE!)
  const transitionRatio = F_PO > 0 ? F_shear / F_PO : 0;
  const failureSafe = F_shear >= F_PO;
  const failureMode = failureSafe ? 'Arrancamiento de Botón' : 'Falla Interfacial';

  const testSpec = SHEET_TEST_TYPES[testType] ?? SHEET_TEST_TYPES.shear;
  // For 3 sheets, effective resistance scales by 1.0 for single critical interface in lap-shear unless double-shear
  const planeFactor = N === 3 ? 1.35 : 1.0;

  const effAlign = useEtaAlignment ? etaAlignment : 1.0;
  const effPeel = testType === 'peel' ? 1.0 : (useEtaPeel ? etaPeel : 1.0);
  const etaProduct = etaQuality * etaProcess * effAlign * effPeel;

  const F_nominal = F_base * planeFactor * testSpec.factor * mat.ductilityFactor * etaProduct;

  // Low-uncertainty band based on material scatter + process control
  const uncPct = mat.uncertaintyPct + (useEtaAlignment ? 1.5 : 0) + (failureSafe ? 0 : 3);
  const F_min = F_nominal * (1 - uncPct / 100);
  const F_max = F_nominal * (1 + uncPct / 100);

  // Minimum acceptance threshold (AWS D8.1 conservative floor at d_min)
  const F_acceptMin = Math.min(Math.PI * dMin * t * tau, (Math.PI * dMin * dMin / 4) * tau)
    * testSpec.factor * mat.ductilityFactor * 0.78;

  let status;
  let statusMessage;
  if (d < dCrit) {
    status = 'rejected';
    statusMessage = `Diámetro insuficiente (d < 3,5√t = ${dCrit.toFixed(2)} mm). Alta probabilidad de falla interfacial prematura.`;
  } else if (d < dMin) {
    status = 'warning';
    statusMessage = `Diámetro bajo el mínimo AWS D8.1 (d < 4√t = ${dMin.toFixed(2)} mm). Riesgo moderado en ensayo.`;
  } else if (!failureSafe) {
    status = 'warning';
    statusMessage = `Falla interfacial predicha (d = ${d.toFixed(1)} mm < 4t = ${(4 * t).toFixed(1)} mm). Aumentar botón para lograr arrancamiento.`;
  } else {
    status = 'accepted';
    statusMessage = 'Unión aprobable: falla dúctil por arrancamiento de botón con baja dispersión.';
  }

  return {
    jointMode: 'sheet',
    sigmaUts,
    tau: round1(tau),
    dMin: round2(dMin),
    dCrit: round2(dCrit),
    F_PO: Math.round(F_PO),
    F_shear: Math.round(F_shear),
    F_real: Math.round(F_nominal),
    F_min: Math.round(F_min),
    F_max: Math.round(F_max),
    F_acceptMin: Math.round(F_acceptMin),
    uncertaintyPct: round1(uncPct),
    etaProduct: round2(etaProduct),
    transitionRatio: round2(transitionRatio),
    failureMode,
    failureSafe,
    status,
    statusMessage,
    shearPlanes,
    testNorm: testSpec.norm,
    testLabel: testSpec.label,
    loadCellKn: recommendLoadCellKn(F_max),
    materialName: mat.name,
    materialColor: mat.color,
  };
}

/**
 * Calculate Sheet + Nut or Sheet + Bolt breaking strength (Axial Push-Out + Torque)
 * with low uncertainty bands and exact test-bench guidance.
 */
export function calculateFastenerStrength({
  jointMode = 'nut', // 'nut' | 'bolt'
  materialKey = '1',
  customUts = 400,
  thread = 'M6',
  thickness = 1.2,
  projectionShape = 'Esférica', // 'Esférica' | 'Alargada' | 'Anular'
  projectionCount = 3, // 2, 3, 4 (nut) | 2, 3 (bolt)
  annularDiameterMm = null,
  boltClass = '8.8',
  etaQuality = 0.92,
  etaProcess = 0.92,
  etaAlignment = 0.95,
  useEtaAlignment = false,
} = {}) {
  const mat = STRENGTH_MATERIALS[String(materialKey)] ?? STRENGTH_MATERIALS['1'];
  const sigmaUts = String(materialKey) === '8' ? Math.max(100, customUts) : mat.uts;
  const tau = sigmaUts / Math.sqrt(3);
  const spec = FASTENER_SPECS[thread] ?? FASTENER_SPECS.M6;
  const shape = PROJECTION_SHAPES[projectionShape] ?? PROJECTION_SHAPES.Esférica;

  const t = Math.max(0.5, thickness);
  const isAnnular = projectionShape === 'Anular';
  const count = isAnnular ? 1 : Math.max(2, Math.min(jointMode === 'nut' ? 4 : 3, Number(projectionCount) || 3));

  // Weld interface shear area & sheet pull-out perimeter
  let weldShearAreaMm2;
  let sheetPulloutAreaMm2;
  let leverRadiusMm;

  if (isAnnular) {
    const ringDiam = Number.isFinite(annularDiameterMm) && annularDiameterMm > 3
      ? annularDiameterMm
      : spec.annularDiamMm;
    const ringCircumference = Math.PI * ringDiam;
    weldShearAreaMm2 = ringCircumference * spec.annularWidthMm;
    // Sheet tearing along outer ring perimeter (two shear walls or single perimeter depending on support)
    sheetPulloutAreaMm2 = ringCircumference * t;
    leverRadiusMm = ringDiam / 2;
  } else {
    const dp = spec.projDiameterMm;
    const singleShearArea = (Math.PI * dp * dp / 4) * shape.areaFactor;
    const singlePulloutArea = (Math.PI * dp * t) * shape.perimeterFactor;
    // Distribution efficiency: 2 projections = 0.98, 3 = 0.94 (statically determinate), 4 = 0.86 (coplanarity loss)
    const countEfficiency = count === 2 ? 0.98 : (count === 3 ? 0.94 : 0.86);
    weldShearAreaMm2 = count * singleShearArea * countEfficiency;
    sheetPulloutAreaMm2 = count * singlePulloutArea * countEfficiency;
    leverRadiusMm = spec.pitchRadiusMm;
  }

  const effAlign = useEtaAlignment ? etaAlignment : 1.0;
  const etaProduct = etaQuality * etaProcess * effAlign;

  // Axial Push-Out / Pull-Out forces [N]
  const F_weldShear = weldShearAreaMm2 * tau * 1.12; // weld metal slightly harder than base sheet
  const F_sheetPullout = sheetPulloutAreaMm2 * tau;
  let F_base = Math.min(F_weldShear, F_sheetPullout);

  // Bolt shank tensile limit check (only for bolt mode)
  let F_boltShank = null;
  if (jointMode === 'bolt') {
    const bClass = BOLT_CLASSES[boltClass] ?? BOLT_CLASSES['8.8'];
    F_boltShank = spec.stressAreaMm2 * bClass.utsMpa;
  }

  // Determine governing failure mode
  let failureMode;
  let failureSafe;
  if (F_boltShank !== null && F_boltShank < F_base) {
    F_base = F_boltShank;
    failureMode = 'Rotura de Vástago (Soldadura más fuerte)';
    failureSafe = true;
  } else if (F_sheetPullout <= F_weldShear) {
    failureMode = 'Arrancamiento en Chapa (Botón)';
    failureSafe = true;
  } else {
    failureMode = 'Cizalladura en Protuberancias (Interfaz)';
    failureSafe = false;
  }

  // Final axial push-out force [N]
  const F_real = F_base * mat.ductilityFactor * etaProduct;

  // Torque resistance at weld interface: T = F_shear_interface * R_lever [N·m]
  // Note: In torsion, projections resist tangential shear at leverRadiusMm (mm -> m = /1000)
  const T_nominal = (Math.min(F_weldShear, F_sheetPullout * 1.15) * (leverRadiusMm / 1000)) * mat.ductilityFactor * etaProduct;

  const uncPct = mat.uncertaintyPct + shape.uncertaintyBonus + (count === 4 ? 2 : 0) + (useEtaAlignment ? 1.5 : 0);
  const F_min = F_real * (1 - uncPct / 100);
  const F_max = F_real * (1 + uncPct / 100);
  const T_min = T_nominal * (1 - uncPct / 100);
  const T_max = T_nominal * (1 + uncPct / 100);

  const T_proofMin = spec.minProofTorqueNm;
  const torqueMarginRatio = T_proofMin > 0 ? T_min / T_proofMin : 1;

  // Transition ratio >= 1 means sheet pull-out governs (desirable)
  const transitionRatio = F_sheetPullout > 0 ? F_weldShear / F_sheetPullout : 0;

  let status;
  let statusMessage;
  if (T_min < T_proofMin * 0.85) {
    status = 'rejected';
    statusMessage = `Torque mínimo esperado (${T_min.toFixed(1)} N·m) por debajo del requisito de prueba (${T_proofMin} N·m para ${thread}). Aumentar protuberancias o espesor.`;
  } else if (!failureSafe || T_min < T_proofMin) {
    status = 'warning';
    statusMessage = !failureSafe
      ? `Chapa gruesa respecto a protuberancias: se predice corte en interfaz. Aprobar mediante ensayo de torquímetro (≥ ${T_proofMin} N·m).`
      : `Margen de torque ajustado frente a ${T_proofMin} N·m. Verificar con torquímetro calibrado.`;
  } else {
    status = 'accepted';
    statusMessage = `Unión aprobable: supera torque de prueba (${T_proofMin} N·m) con falla dúctil en chapa y baja incertidumbre (±${uncPct.toFixed(0)}%).`;
  }

  return {
    jointMode,
    thread,
    projectionShape,
    projectionCount: count,
    sigmaUts,
    tau: round1(tau),
    F_PO: Math.round(F_sheetPullout),
    F_shear: Math.round(F_weldShear),
    F_boltShank: F_boltShank ? Math.round(F_boltShank) : null,
    F_real: Math.round(F_real),
    F_min: Math.round(F_min),
    F_max: Math.round(F_max),
    T_real: round1(T_nominal),
    T_min: round1(T_min),
    T_max: round1(T_max),
    T_proofMin,
    torqueMarginRatio: round2(torqueMarginRatio),
    leverRadiusMm: round1(leverRadiusMm),
    uncertaintyPct: round1(uncPct),
    etaProduct: round2(etaProduct),
    transitionRatio: round2(transitionRatio),
    failureMode,
    failureSafe,
    status,
    statusMessage,
    testNorm: 'DIN EN ISO 10447 / Manual §10.9.2 p.518',
    testLabel: 'Arrancamiento Axial + Torquímetro',
    loadCellKn: recommendLoadCellKn(F_max),
    torqueWrenchRangeNm: T_max <= 25 ? '5–25 N·m' : (T_max <= 60 ? '10–60 N·m' : (T_max <= 120 ? '20–120 N·m' : '40–200 N·m')),
    materialName: mat.name,
    materialColor: mat.color,
  };
}
