import { estimateFromSeries } from './weldEstimate.js';
import { WELD_REFERENCES } from './weldReferences.js';

export const PROJECTION_THREADS = ['M4', 'M5', 'M6', 'M7', 'M8', 'M10', 'M12'];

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
  const rules = [];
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
  { allowExtended = false } = {},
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
    const result = estimateFromSeries(boltSeries, t_chapa, rows);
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
  const result = estimateFromSeries(nutSeries, t_chapa, rows);
  if (!result.options.length) return result;

  let options = applyRules(result.options, {
    isBolt: tipo === BOLT_TYPE,
    twoProjections: n_proy === 2,
    fourNutProjections: tipo === NUT_TYPE && n_proy === 4,
    elongated: geo_proy === ELONGATED_GEOMETRY,
    stainlessNut,
    galvanizedDerived,
  });
  if (tipo === NUT_TYPE) options = withNutLimitNotes(options, rosca, t_chapa);
  return { ...result, options };
}
