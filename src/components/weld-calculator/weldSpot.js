import { estimateFromSeries } from './weldEstimate.js';
import { REFERENCE_COVERAGE, WELD_REFERENCES } from './weldReferences.js';

const bareSeries = WELD_REFERENCES.filter((series) => (
  series.id === 'bare-steel-points-light' || series.id === 'bare-steel-points-thick'
));
const materialSeries = {
  '1': bareSeries,
  '2': WELD_REFERENCES.filter((series) => series.id === 'galvanized-points'),
  '5': WELD_REFERENCES.filter((series) => series.id === 'stainless-300-points'),
};

const seriesPageLabel = (series) => {
  const pages = [...new Set(series.rows.map((row) => row.pdfPage).filter(Number.isFinite))].sort((a, b) => a - b);
  if (!pages.length) return 'página no indicada por fila';
  if (pages.length === 1) return `p.${pages[0]}`;
  return `pp.${pages[0]}–${pages.at(-1)}`;
};

const sourceForStackingNote = (pdfPage) => {
  const source = bareSeries[0]?.source ?? {};
  return { ...source, section: pdfPage === 128 ? '3.2.3' : '3.2.2', pdfPage };
};

const unsupported = (reason, extras = {}) => ({ options: [], reason, ...extras });

const nuggetClassification = (series, nugget) => {
  if (!nugget) return undefined;
  if (series.id === 'bare-steel-points-light') return 'published typical lens diameter';
  if (series.id === 'bare-steel-points-thick') return 'published lens diameter';
  return 'published mean button diameter';
};

const faceFromOption = (face, thicknessMm, option, series) => {
  const result = {
    face,
    thicknessMm,
    source: option.source,
    anchors: option.anchors,
    status: option.status,
    seriesId: series.id,
  };
  if (option.electrodeTipMm !== undefined) result.electrodeTipMm = option.electrodeTipMm;
  return result;
};

const geometryAtThickness = (series, thicknessMm, regime) => {
  const result = estimateFromSeries(series, thicknessMm);
  const option = result.options.find((candidate) => candidate.regime === regime && candidate.electrodeTipMm !== undefined);
  return option ? { option, series } : null;
};

const resolveFace = (face, thicknessMm, regime, preferredSeries, allSeries) => {
  const preferred = geometryAtThickness(preferredSeries, thicknessMm, regime);
  if (preferred) return faceFromOption(face, thicknessMm, preferred.option, preferred.series);

  const alternatives = allSeries
    .filter((series) => series.id !== preferredSeries.id)
    .map((series) => geometryAtThickness(series, thicknessMm, regime))
    .filter(Boolean);
  if (alternatives.length === 1) return faceFromOption(face, thicknessMm, alternatives[0].option, alternatives[0].series);

  if (alternatives.length > 1) {
    const tips = new Set(alternatives.map(({ option }) => JSON.stringify(option.electrodeTipMm)));
    if (tips.size === 1) return faceFromOption(face, thicknessMm, alternatives[0].option, alternatives[0].series);
  }
  return {
    face,
    thicknessMm,
    status: 'unavailable',
    reason: `No hay geometría de cara publicada para ${thicknessMm} mm en el régimen ${regime}.`,
  };
};

const sourceNearby = (series, label) => ({
  source: series.source,
  conditions: series.conditions,
  label,
});

/** Resolve an ordered two-sheet spot-weld stack using only compatible published series. */
export function estimateSpot(thicknesses, materialKey) {
  if (!Array.isArray(thicknesses) || thicknesses.length < 2 || thicknesses.length > 3) {
    return unsupported('Entrada inválida: indique dos espesores y, opcionalmente, un tercer espesor igual a cero si no se usa.');
  }
  const [first, second, third = 0] = thicknesses;
  if (![first, second, third].every(Number.isFinite) || first <= 0 || second <= 0 || third < 0) {
    return unsupported('Entrada inválida: los dos primeros espesores deben ser positivos y el tercero debe ser cero o positivo.');
  }
  const stackOrderMm = [first, second, ...(third > 0 ? [third] : [])];
  if (third > 0) {
    return unsupported(
      `Sin cobertura para tres chapas ordenadas ${stackOrderMm.join(' + ')} mm: los parámetros dependen del orden relativo y no hay una regla universal.`,
      {
        stackOrderMm,
        nearby: [sourceNearby(
          { ...bareSeries[0], source: sourceForStackingNote(128) },
          REFERENCE_COVERAGE.pointStacking,
        )],
      },
    );
  }

  const families = materialSeries[String(materialKey)];
  if (!families?.length) {
    return unsupported(`Sin cobertura de referencia para el material ${materialKey}.`, { stackOrderMm });
  }

  const thicknessBasisMm = Math.min(first, second);
  const resultSets = families.map((series) => ({ series, result: estimateFromSeries(series, thicknessBasisMm) }));
  const selected = resultSets.flatMap(({ series, result }) => result.options.map((option) => ({ series, option })));
  if (!selected.length) {
    const detail = resultSets.map(({ series, result }) => `${series.id} (${seriesPageLabel(series)}): ${result.reason}`).join(' ');
    return unsupported(`Sin parámetros publicados para el espesor base ${thicknessBasisMm} mm. ${detail}`, { stackOrderMm, thicknessBasisMm });
  }

  let missingFace = false;
  const notes = [
    'Para dos chapas de distinto espesor se usan los parámetros de la más delgada según §3.2.2 p.126.',
    'Se conserva el orden de las chapas; el diámetro de cara corresponde a la chapa que toca cada electrodo. La tabla no define la orientación física de caras distintas, por lo que cualquier cara sin geometría compatible queda sin dato.',
  ];
  const options = selected.map(({ series, option }) => {
    const firstFace = first === thicknessBasisMm
      ? faceFromOption(1, first, option, series)
      : resolveFace(1, first, option.regime, series, families);
    const secondFace = second === thicknessBasisMm
      ? faceFromOption(2, second, option, series)
      : resolveFace(2, second, option.regime, series, families);
    if (firstFace.status === 'unavailable' || secondFace.status === 'unavailable') missingFace = true;

    const nugget = option.nugget ? {
      ...option.nugget,
      classification: nuggetClassification(series, option.nugget),
    } : undefined;
    return {
      ...option,
      ...(nugget ? { nugget } : {}),
      thicknessBasisMm,
      stackOrderMm: [first, second],
      faces: [firstFace, secondFace],
      conditions: series.conditions,
      notes,
    };
  });

  const reasons = [];
  if (missingFace) reasons.push('Una o más caras carecen de geometría publicada compatible; esas caras se dejan sin dato.');
  const basisReasons = resultSets
    .map(({ result }) => result.reason)
    .filter((reason) => reason && !reason.includes('fuera de cobertura'));
  if (basisReasons.length && selected.length) reasons.push('Algunas alternativas del espesor base no están disponibles en la cobertura: ' + [...new Set(basisReasons)].join(' '));
  return { options, reason: reasons.length ? reasons.join(' ') : null, stackOrderMm, thicknessBasisMm };
}
