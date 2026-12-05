import { useState } from 'react';
import { estimateProjection, PROJECTION_THREADS } from './weldProjection.js';
import { estimateSpot } from './weldSpot.js';

export const MATERIALS = {
  '1': { name: 'Acero Negro', color: '#333333' },
  '2': { name: 'Galvanizado', color: '#A0A0A0' },
  '3': { name: 'Aluminizado', color: '#E0E0E0' },
  '4': { name: 'HSLA/DP', color: '#8B4513' },
  '5': { name: 'Inoxidable', color: '#C0C0C0' },
};

const parseThicknessDraft = (draft) => {
  if (typeof draft !== 'string' || draft.trim() === '') return null;
  const value = Number(draft);
  return Number.isFinite(value) ? value : null;
};

export const useWeldLogic = () => {
  const [mode, setMode] = useState('spot');
  const [materialKey, setMaterialKey] = useState('1');
  const [spotThicknessDrafts, setSpotThicknessDrafts] = useState(['1', '1', '0']);
  const [projectionConfig, setProjectionConfig] = useState({
    rosca: 'M6',
    tipo: 'Tuerca',
    geo_proy: 'Esférica',
    annularMethod: 'table',
    t_chapa: '1.0',
    n_proy: 3,
  });

  const updateSpotThickness = (index, value) => {
    setSpotThicknessDrafts((current) => current.map((draft, draftIndex) => (
      draftIndex === index ? value : draft
    )));
  };

  const updateProjectionConfig = (field, value) => {
    setProjectionConfig((current) => ({ ...current, [field]: value }));
  };

  const spotThicknesses = spotThicknessDrafts.map(parseThicknessDraft);
  const usesAnnularGuide = mode === 'projection' && projectionConfig.geo_proy === 'Anular'
    && (projectionConfig.tipo === 'Tuerca' || projectionConfig.annularMethod === 'guide');
  const projectionThickness = usesAnnularGuide ? null : parseThicknessDraft(projectionConfig.t_chapa);
  let results;
  if (mode === 'spot') {
    const [first, second] = spotThicknesses;
    const third = spotThicknessDrafts[2]?.trim() === '' ? 0 : spotThicknesses[2];
    const result = first === null || second === null || third === null
      ? { options: [], reason: 'Complete los espesores con números válidos para consultar la referencia.' }
      : estimateSpot([first, second, third], materialKey);
    results = {
      ...result,
      materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
      materialColor: MATERIALS[materialKey]?.color,
      thicknesses: [first, second, third],
    };
  } else {
    const result = usesAnnularGuide
      ? { options: [] }
      : projectionThickness === null
      ? { options: [], reason: 'Complete el espesor con un número válido para consultar la referencia.' }
      : estimateProjection({ ...projectionConfig, t_chapa: projectionThickness }, materialKey);
    results = {
      ...result,
      materialName: MATERIALS[materialKey]?.name ?? 'Material desconocido',
      materialColor: MATERIALS[materialKey]?.color,
      thicknesses: [projectionThickness],
    };
  }

  return {
    mode,
    setMode,
    materialKey,
    setMaterialKey,
    spotThicknessDrafts,
    updateSpotThickness,
    projectionConfig,
    usesAnnularGuide,
    updateProjectionConfig,
    results,
    MATERIALS,
    PROJECTION_THREADS,
  };
};
