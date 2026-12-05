export const ANNULAR_GUIDE = {
  title: 'TWI · Recommendations for Resistance Welding Annular Projections',
  url: 'https://www.twi-global.com/technical-knowledge/faqs/faq-are-there-any-general-recommendations-on-the-dimensions-and-use-of-annular-projections-in-resistance-welding',
};

const NEWTONS_PER_KILOGRAM_FORCE = 9.80665;

// TWI §1 gives typical linear load and current for a machined V ring.
// «kg» is interpreted here as kgf because TWI labels it electrode force.
export function estimateMachinedAnnularGuide({ diameterMm, confirmedProfile, materialKey }) {
  if (String(materialKey) !== '1') {
    return { reason: 'La aplicación de esta guía se limita a acero desnudo de baja aleación.' };
  }
  if (!confirmedProfile) {
    return { reason: 'Confirme que la pieza cumple las condiciones geométricas indicadas.' };
  }
  if (!Number.isFinite(diameterMm) || diameterMm <= 0) {
    return { reason: 'Ingrese el diámetro medido de la cresta del anillo en milímetros.' };
  }

  const circumferenceMm = Math.PI * diameterMm;
  const currentKa = [0.47 * circumferenceMm, 0.63 * circumferenceMm];
  const forceKn = [18, 24].map((kgfPerMm) => kgfPerMm * circumferenceMm * NEWTONS_PER_KILOGRAM_FORCE / 1000);
  if (![...currentKa, ...forceKn].every(Number.isFinite)) {
    return { reason: 'Revise el diámetro ingresado.' };
  }

  return { circumferenceMm, currentKa, forceKn, cycles: [7, 10] };
}
