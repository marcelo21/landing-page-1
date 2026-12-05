/**
 * Welding transformer / machine voltage and power reference table.
 * Source: tabla_tension_maquinas_de_soldar.md.pdf
 * Sizing formulas: Manual de Soldadura por Resistencia (Bisbe & Abad, Cap. VIII).
 */

export const WELD_MACHINES = [
  { id: 'm-25-mp', power50Kva: 25, uo2MinV: 2.5, uo2MaxV: 3.6, taps: 4, application: 'multipunto', weightKg: 53 },
  { id: 'm-32-tg', power50Kva: 32, uo2MinV: 5.6, uo2MaxV: 5.6, taps: 1, application: 'transgun', weightKg: 21 },
  { id: 'm-32-mp', power50Kva: 32, uo2MinV: 5.0, uo2MaxV: 7.1, taps: 4, application: 'multipunto', weightKg: 65 },
  { id: 'm-36-tg', power50Kva: 36, uo2MinV: 6.3, uo2MaxV: 6.3, taps: 1, application: 'transgun', weightKg: 25 },
  { id: 'm-40-mp4', power50Kva: 40, uo2MinV: 3.6, uo2MaxV: 5.0, taps: 4, application: 'multipunto', weightKg: 70 },
  { id: 'm-40-mp1', power50Kva: 40, uo2MinV: 7.1, uo2MaxV: 7.1, taps: 1, application: 'multipunto', weightKg: 65 },
  { id: 'm-50-mp', power50Kva: 50, uo2MinV: 7.1, uo2MaxV: 10.0, taps: 4, application: 'multipunto', weightKg: 80 },
  { id: 'm-54-tg', power50Kva: 54, uo2MinV: 7.1, uo2MaxV: 7.1, taps: 1, application: 'transgun', weightKg: 30 },
  { id: 'm-61-tg', power50Kva: 61, uo2MinV: 8.0, uo2MaxV: 8.0, taps: 1, application: 'transgun', weightKg: 36 },
  { id: 'm-63-mp4', power50Kva: 63, uo2MinV: 5.5, uo2MaxV: 7.1, taps: 4, application: 'multipunto', weightKg: 90 },
  { id: 'm-63-mp1', power50Kva: 63, uo2MinV: 10.0, uo2MaxV: 10.0, taps: 1, application: 'multipunto', weightKg: 90 },
  { id: 'm-76-tg', power50Kva: 76, uo2MinV: 10.0, uo2MaxV: 10.0, taps: 1, application: 'transgun', weightKg: 40 },
  { id: 'm-80-ped', power50Kva: 80, uo2MinV: 6.1, uo2MaxV: 8.2, taps: 4, application: 'pedestal', weightKg: 110 },
  { id: 'm-100-ped', power50Kva: 100, uo2MinV: 7.1, uo2MaxV: 10.0, taps: 4, application: 'pedestal', weightKg: 120 },
  { id: 'm-125-ped', power50Kva: 125, uo2MinV: 7.9, uo2MaxV: 10.8, taps: 4, application: 'pedestal', weightKg: 150 },
  { id: 'm-160-ped', power50Kva: 160, uo2MinV: 6.8, uo2MaxV: 9.5, taps: 4, application: 'pedestal', weightKg: 220 },
  { id: 'm-180-colg', power50Kva: 180, uo2MinV: 18.0, uo2MaxV: 25.2, taps: 4, application: 'trans. Colg.', weightKg: 150 },
  { id: 'm-200-mp', power50Kva: 200, uo2MinV: 9.0, uo2MaxV: 12.5, taps: 4, application: 'multipunto', weightKg: 225 },
  { id: 'm-200-ped', power50Kva: 200, uo2MinV: 7.6, uo2MaxV: 10.6, taps: 4, application: 'pedestal', weightKg: 240 },
  { id: 'm-225-colg', power50Kva: 225, uo2MinV: 22.2, uo2MaxV: 25.0, taps: 3, application: 'trans. Colg.', weightKg: 145 },
  { id: 'm-250-ped', power50Kva: 250, uo2MinV: 7.9, uo2MaxV: 13.0, taps: 4, application: 'pedestal', weightKg: 275 },
  { id: 'm-315-ped', power50Kva: 315, uo2MinV: 9.5, uo2MaxV: 13.1, taps: 4, application: 'pedestal', weightKg: 290 },
];

export const MACHINE_APPLICATIONS = [
  { id: 'all', label: 'Todas las aplicaciones' },
  { id: 'pedestal', label: 'Pedestal' },
  { id: 'transgun', label: 'Transgun (Pinza robot/manual)' },
  { id: 'multipunto', label: 'Multipunto' },
  { id: 'trans. Colg.', label: 'Transformador colgante' },
];

/**
 * Estimate required 50% duty-cycle transformer power (kVA) and match machines from the table.
 * Uses apparent welding demand S_w = Uo2 * I_s and duty-cycle derating:
 * P_50% = S_w * sqrt(FM / 0.50), where FM = (spotsPerHour * activeSeconds) / 3600.
 */
export function recommendMachines({
  currentKa,
  activeCycles,
  frequencyHz = 50,
  spotsPerHour = 600,
  application = 'all',
} = {}) {
  if (!Number.isFinite(currentKa) || currentKa <= 0 || !Number.isFinite(activeCycles) || activeCycles <= 0) {
    return { dutyCyclePct: 0, matches: [], reason: 'Parámetros insuficientes para dimensionar transformador.' };
  }

  const activeSeconds = activeCycles / frequencyHz;
  const dutyCycle = Math.min(1, (spotsPerHour * activeSeconds) / 3600);
  const dutyCyclePct = Math.round(dutyCycle * 1000) / 10;

  const pool = application === 'all'
    ? WELD_MACHINES
    : WELD_MACHINES.filter((m) => m.application === application);

  const evaluated = pool.map((machine) => {
    // Apparent power at nominal Uo2 max (kVA = V * kA)
    const peakKva = machine.uo2MaxV * currentKa;
    // Required 50%-duty thermal rating for this machine's secondary voltage
    const required50Kva = peakKva * Math.sqrt(dutyCycle / 0.5);
    // Short-circuit / peak current margin heuristic (typical machine delivers ~2.5-3.5x nominal at 50%)
    const maxPracticalPeakKva = machine.power50Kva * 2.8;
    const thermalOk = machine.power50Kva >= required50Kva;
    const peakOk = maxPracticalPeakKva >= peakKva;
    const utilizationPct = Math.round((Math.max(required50Kva / machine.power50Kva, peakKva / maxPracticalPeakKva)) * 100);

    return {
      ...machine,
      peakKva: Math.round(peakKva * 10) / 10,
      required50Kva: Math.round(required50Kva * 10) / 10,
      utilizationPct,
      compatible: thermalOk && peakOk,
    };
  });

  const compatible = evaluated
    .filter((m) => m.compatible)
    .sort((a, b) => a.power50Kva - b.power50Kva);

  return {
    dutyCyclePct,
    spotsPerHour,
    matches: compatible.slice(0, 4),
    allCount: evaluated.length,
    compatibleCount: compatible.length,
    reason: compatible.length === 0
      ? 'La demanda térmica o de pico supera las máquinas filtradas; pruebe reducir la cadencia o elegir otra aplicación.'
      : null,
  };
}
