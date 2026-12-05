/**
 * Expert Mode Iso-Energy Weldability Navigator
 *
 * Allows navigating along a constant-energy curve inside the weldability lobe:
 * - Resistance welding (Spot / Projection): E = I^2 * R * t  =>  I(t) = sqrt(K / t), K = I0^2 * t0
 * - Drawn-Arc Stud welding (Tucker):        E = V * I * t    =>  I(t) = K / t,       K = I0 * t0
 *
 * Tradeoff scale (0..100):
 *   0   = Menor proyecciones / Suave (longer time, lower current, lower expulsion risk)
 *   50  = Punto nominal de referencia
 *   100 = Más rápida / Alta productividad (shorter time, higher current, higher force)
 */

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const round2 = (value) => Math.round(value * 100) / 100;
const round1 = (value) => Math.round(value * 10) / 10;

export function extractNominalTime(option, mode) {
  if (!option) return null;
  if (mode === 'tucker') {
    return Number.isFinite(option.timeMs) ? option.timeMs : null;
  }
  const time = option.time;
  if (!time) return null;
  if ('pulses' in time && Number.isFinite(time.pulses) && Number.isFinite(time.hotCycles)) {
    return time.pulses * time.hotCycles;
  }
  if (typeof time.cycles === 'number' && Number.isFinite(time.cycles)) {
    return time.cycles;
  }
  if (time.cycles && Number.isFinite(time.cycles.min) && Number.isFinite(time.cycles.max)) {
    return (time.cycles.min + time.cycles.max) / 2;
  }
  return null;
}

export function buildWeldabilityModel({
  mode = 'spot',
  options = [],
  selectedIndex = 0,
  window = null,
  tradeoff = 50,
} = {}) {
  const safeTradeoff = clamp(Number.isFinite(tradeoff) ? tradeoff : 50, 0, 100);
  const option = options[selectedIndex] ?? options[0];
  if (!option) return null;

  const isTucker = mode === 'tucker';
  const unitX = isTucker ? 'ms' : 'ciclos';
  const unitY = isTucker ? 'A' : 'kA';

  let t0 = extractNominalTime(option, mode);
  let i0 = isTucker ? option.currentA : option.currentKa;
  let f0 = isTucker ? null : option.forceKn;

  if (!Number.isFinite(t0) || t0 <= 0 || !Number.isFinite(i0) || i0 <= 0) return null;

  // Determine navigable time bounds [tMin, tMax] and lobe boundaries
  let tMin;
  let tMax;
  let sourceType = 'iso-energy-lobe';
  let lowerAt;
  let upperAt;

  if (window && !isTucker) {
    // Use published galvanized weldability window from Manual §10.2.2
    const [[firstT, lowerStart, upperStart], [lastT, lowerEnd, upperEnd]] = window.anchors;
    tMin = firstT;
    tMax = lastT;
    t0 = (firstT + lastT) / 2;
    const midLower = (lowerStart + lowerEnd) / 2;
    const midUpper = (upperStart + upperEnd) / 2;
    i0 = midLower + (midUpper - midLower) * 0.42;
    f0 = window.forceKn;
    sourceType = 'published-graph';

    lowerAt = (t) => {
      const frac = (t - firstT) / Math.max(1e-6, lastT - firstT);
      return lowerStart + (lowerEnd - lowerStart) * frac;
    };
    upperAt = (t) => {
      const frac = (t - firstT) / Math.max(1e-6, lastT - firstT);
      return upperStart + (upperEnd - upperStart) * frac;
    };
  } else if (isTucker && option.weldabilityRange) {
    const r = option.weldabilityRange;
    tMin = r.minTimeMs;
    tMax = r.maxTimeMs;
    sourceType = 'tucker-iso14555';
    const k = i0 * t0;
    lowerAt = (t) => clamp((k / t) * 0.86, r.minCurrentA * 0.88, r.maxCurrentA * 0.92);
    upperAt = (t) => clamp((k / t) * 1.14, r.minCurrentA * 1.08, r.maxCurrentA * 1.05);
  } else {
    // Check if multiple single-pulse regimes exist (e.g. A, B, C in bare steel)
    const regimeTimes = options
      .map((opt) => ({
        opt,
        t: extractNominalTime(opt, mode),
        i: opt.currentKa,
      }))
      .filter(({ t, i }) => Number.isFinite(t) && Number.isFinite(i));

    if (regimeTimes.length >= 2) {
      const times = regimeTimes.map((r) => r.t);
      tMin = Math.max(1, Math.min(...times));
      tMax = Math.max(...times);
      // Center reference at the selected option, clamped inside [tMin, tMax]
      t0 = clamp(t0, tMin, tMax);
    } else {
      tMin = Math.max(1, round1(t0 * 0.65));
      tMax = Math.max(tMin + 2, round1(t0 * 1.55));
    }

    const k = i0 * i0 * t0;
    const bandHalf = option.status === 'extrapolated'
      ? 0.09
      : (mode === 'projection' ? 0.11 : 0.13);
    lowerAt = (t) => Math.sqrt(k / t) * (1 - bandHalf);
    upperAt = (t) => Math.sqrt(k / t) * (1 + bandHalf);
  }

  // Constant-energy parameter K
  const energyConstant = isTucker ? i0 * t0 : i0 * i0 * t0;
  const isoCurrentAt = (t) => (isTucker ? energyConstant / t : Math.sqrt(energyConstant / t));

  // Map tradeoff (0 = slow/low-spatter -> tMax, 50 = nominal -> t0, 100 = fast -> tMin)
  let activeTime;
  if (safeTradeoff <= 50) {
    const frac = (50 - safeTradeoff) / 50; // 0 at 50, 1 at 0
    activeTime = t0 + (tMax - t0) * frac;
  } else {
    const frac = (safeTradeoff - 50) / 50; // 0 at 50, 1 at 100
    activeTime = t0 - (t0 - tMin) * frac;
  }
  activeTime = isTucker ? Math.round(activeTime) : round1(activeTime);

  const rawIsoCurrent = isoCurrentAt(activeTime);
  const lowerBound = lowerAt(activeTime);
  const upperBound = upperAt(activeTime);
  // Keep active current safely inside the lobe boundaries
  const safeMinI = lowerBound + (upperBound - lowerBound) * 0.12;
  const safeMaxI = upperBound - (upperBound - lowerBound) * 0.12;
  const activeCurrent = isTucker
    ? Math.round(clamp(rawIsoCurrent, safeMinI, safeMaxI))
    : round2(clamp(rawIsoCurrent, safeMinI, safeMaxI));

  // Gentle force compensation for resistance welding: higher speed needs slightly higher force to suppress spatter
  const forceFactor = 0.92 + (safeTradeoff / 100) * 0.18; // 0.92 at 0, 1.01 at 50, 1.10 at 100
  const activeForceKn = f0 !== null ? round2(f0 * (safeTradeoff === 50 ? 1 : forceFactor)) : null;

  // Build curve sample points for SVG charting
  const steps = 20;
  const lowerCurve = [];
  const upperCurve = [];
  const isoCurve = [];
  let minY = Infinity;
  let maxY = -Infinity;

  for (let s = 0; s <= steps; s++) {
    const t = tMin + ((tMax - tMin) * s) / steps;
    const lo = lowerAt(t);
    const hi = upperAt(t);
    const iso = clamp(isoCurrentAt(t), lo * 0.96, hi * 1.04);
    lowerCurve.push({ t: round2(t), i: round2(lo) });
    upperCurve.push({ t: round2(t), i: round2(hi) });
    isoCurve.push({ t: round2(t), i: round2(iso) });
    minY = Math.min(minY, lo);
    maxY = Math.max(maxY, hi);
  }

  const referencePoints = options
    .map((opt, idx) => {
      const t = extractNominalTime(opt, mode);
      const i = isTucker ? opt.currentA : opt.currentKa;
      if (!Number.isFinite(t) || !Number.isFinite(i)) return null;
      return {
        label: opt.regime ? `${opt.regime}` : `Op.${idx + 1}`,
        t: round2(t),
        i: round2(i),
        selected: idx === selectedIndex,
      };
    })
    .filter(Boolean);

  for (const pt of referencePoints) {
    minY = Math.min(minY, pt.i * 0.9);
    maxY = Math.max(maxY, pt.i * 1.1);
  }

  const spatterRisk = safeTradeoff >= 75
    ? 'Moderado-Alto (vigilar expulsión)'
    : (safeTradeoff <= 30 ? 'Muy Bajo (mínimas proyecciones)' : 'Bajo (zona equilibrada)');

  const speedProfile = safeTradeoff >= 70
    ? 'Soldadura rápida (alta productividad)'
    : (safeTradeoff <= 30 ? 'Soldadura suave (menor proyecciones)' : 'Equilibrada (referencia nominal)');

  const energyRetentionPct = Math.round(
    ((isTucker ? activeCurrent * activeTime : activeCurrent * activeCurrent * activeTime) / energyConstant) * 100,
  );

  return {
    active: {
      time: activeTime,
      current: activeCurrent,
      forceKn: activeForceKn,
      tradeoff: safeTradeoff,
      energyConstant: round2(energyConstant),
      energyRetentionPct,
      spatterRisk,
      speedProfile,
      lowerLimit: isTucker ? Math.round(lowerBound) : round2(lowerBound),
      upperLimit: isTucker ? Math.round(upperBound) : round2(upperBound),
      marginSpan: isTucker ? Math.round(upperBound - lowerBound) : round2(upperBound - lowerBound),
    },
    lobe: {
      timeMin: round2(tMin),
      timeMax: round2(tMax),
      currentMin: round2(minY * 0.9),
      currentMax: round2(maxY * 1.08),
      lowerCurve,
      upperCurve,
      isoCurve,
      referencePoints,
      unitX,
      unitY,
      sourceType,
    },
  };
}
