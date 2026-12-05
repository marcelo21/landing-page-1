import { useState } from 'react';
import { estimateProjection, PROJECTION_THREADS } from './weldProjection.js';
import { estimateSpot } from './weldSpot.js';
import { estimateTucker, TUCKER_STUDS } from './weldTucker.js';

export const MATERIALS = {
  '1': { name: 'Acero Negro', color: '#333333' },
  '2': { name: 'Galvanizado', color: '#A0A0A0' },
  '3': { name: 'Aluminizado', color: '#E0E0E0' },
  '4': { name: 'HSLA/DP', color: '#8B4513' },
  '5': { name: 'Inoxidable', color: '#C0C0C0' },
  '6': { name: 'Aluminio', color: '#D8DEE9' },
};

const parseThicknessDraft = (draft) => {
  if (typeof draft !== 'string' || draft.trim() === '') return null;
  const value = Number(draft);
  return Number.isFinite(value) ? value : null;
};

export const useWeldLogic = () => {
  const [mode, setMode] = useState('spot');
  const [materialKey, setMaterialKey] = useState('1');
  const [sheetCount, setSheetCount] = useState(2);
  const [spotThicknessDrafts, setSpotThicknessDrafts] = useState(['1', '1', '1']);
  const [projectionConfig, setProjectionConfig] = useState({
    rosca: 'M6',
    tipo: 'Tuerca',
    geo_proy: 'Esférica',
    annularMethod: 'table',
    t_chapa: '1.0',
    n_proy: 3,
  });
  const [tuckerConfig, setTuckerConfig] = useState({
    studId: 'M6',
    t_chapa: '1.0',
  });
  const [allowExtrapolation, setAllowExtrapolation] = useState(false);

  const updateSpotThickness = (index, value) => {
    setSpotThicknessDrafts((current) => current.map((draft, draftIndex) => (
      draftIndex === index ? value : draft
    )));
  };

  const updateProjectionConfig = (field, value) => {
    setProjectionConfig((current) => ({ ...current, [field]: value }));
  };

  const updateTuckerConfig = (field, value) => {
    setTuckerConfig((current) => ({ ...current, [field]: value }));
  };

  const spotThicknesses = spotThicknessDrafts.map(parseThicknessDraft);
  const usesAnnularGuide = mode === 'projection' && projectionConfig.geo_proy === 'Anular'
    && (projectionConfig.tipo === 'Tuerca' || projectionConfig.annularMethod === 'guide');
  const projectionThickness = usesAnnularGuide ? null : parseThicknessDraft(projectionConfig.t_chapa);
  const tuckerThickness = parseThicknessDraft(tuckerConfig.t_chapa);

  let results;
  if (mode === 'spot') {
    const [first, second, rawThird] = spotThicknesses;
    if (sheetCount === 1) {
      results = {
        options: [],
        reason: 'La soldadura por puntos por resistencia requiere al menos 2 chapas superpuestas. Para fijar elementos sobre 1 sola chapa, utilice el modo Proyección (tuerca/tornillo) o el modo Tucker (pernos).',
        singleSheetHint: true,
        materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
        materialColor: MATERIALS[materialKey]?.color,
        thicknesses: [first ?? 1, 0, 0],
      };
    } else {
      const third = sheetCount === 3 ? rawThird : 0;
      const result = first === null || second === null || (sheetCount === 3 && third === null)
        ? { options: [], reason: 'Complete los espesores con números válidos para consultar la referencia.' }
        : estimateSpot([first, second, third], materialKey, { allowThreeSheets: true });
      results = {
        ...result,
        materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
        materialColor: MATERIALS[materialKey]?.color,
        thicknesses: [first, second, third],
      };
    }
  } else if (mode === 'projection') {
    const result = usesAnnularGuide
      ? { options: [] }
      : projectionThickness === null
        ? { options: [], reason: 'Complete el espesor con un número válido para consultar la referencia.' }
        : estimateProjection(
          { ...projectionConfig, t_chapa: projectionThickness },
          materialKey,
          { allowExtended: true, allowExtrapolation },
        );
    results = {
      ...result,
      materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
      materialColor: MATERIALS[materialKey]?.color,
      thicknesses: [projectionThickness],
    };
  } else {
    // Tucker stud-welding mode
    const result = tuckerThickness === null
      ? { options: [], reason: 'Complete el espesor de chapa con un número válido.' }
      : estimateTucker({ studId: tuckerConfig.studId, sheetThicknessMm: tuckerThickness }, materialKey);
    results = {
      ...result,
      materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
      materialColor: MATERIALS[materialKey]?.color,
      thicknesses: [tuckerThickness],
    };
  }

  return {
    mode,
    setMode,
    materialKey,
    setMaterialKey,
    sheetCount,
    setSheetCount,
    spotThicknessDrafts,
    updateSpotThickness,
    projectionConfig,
    usesAnnularGuide,
    updateProjectionConfig,
    tuckerConfig,
    updateTuckerConfig,
    allowExtrapolation,
    setAllowExtrapolation,
    results,
    MATERIALS,
    PROJECTION_THREADS,
    TUCKER_STUDS,
  };
};
