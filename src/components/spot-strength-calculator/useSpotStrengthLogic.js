import { useMemo, useState } from 'react';
import {
  BOLT_CLASSES,
  calculateFastenerStrength,
  calculateSheetStrength,
  FASTENER_THREADS,
  PROJECTION_SHAPES,
  SHEET_TEST_TYPES,
  STRENGTH_MATERIALS,
} from './spotStrengthEngine.js';

export const useSpotStrengthLogic = () => {
  const [jointMode, setJointMode] = useState('sheet'); // 'sheet' | 'nut' | 'bolt'
  const [materialKey, setMaterialKey] = useState('1');
  const [customUts, setCustomUts] = useState(400);

  // Sheet + Sheet params
  const [diameter, setDiameter] = useState(5.5);
  const [thickness, setThickness] = useState(1.5);
  const [numSheets, setNumSheets] = useState(2);
  const [testType, setTestType] = useState('shear');

  // Nut / Bolt params
  const [thread, setThread] = useState('M6');
  const [projectionShape, setProjectionShape] = useState('Esférica');
  const [projectionCount, setProjectionCount] = useState(3);
  const [annularDiameter, setAnnularDiameter] = useState('');
  const [boltClass, setBoltClass] = useState('8.8');

  // Expert corrective factors (η) — fixed dependency array!
  const [etaQuality, setEtaQuality] = useState(0.92);
  const [etaProcess, setEtaProcess] = useState(0.92);
  const [etaAlignment, setEtaAlignment] = useState(0.95);
  const [etaPeel, setEtaPeel] = useState(0.50);
  const [useEtaAlignment, setUseEtaAlignment] = useState(false);
  const [useEtaPeel, setUseEtaPeel] = useState(false);

  const changeJointMode = (nextMode) => {
    setJointMode(nextMode);
    if (nextMode === 'bolt' && projectionCount === 4) {
      setProjectionCount(3);
    }
  };

  const parsedAnnularDiam = annularDiameter.trim() === '' ? null : Number(annularDiameter);

  const activeParams = useMemo(() => ({
    jointMode,
    materialKey,
    customUts,
    diameter,
    thickness,
    numSheets,
    testType,
    thread,
    projectionShape,
    projectionCount,
    annularDiameterMm: parsedAnnularDiam,
    boltClass,
    etaQuality,
    etaProcess,
    etaAlignment,
    useEtaAlignment,
    etaPeel,
    useEtaPeel,
  }), [
    jointMode, materialKey, customUts, diameter, thickness, numSheets, testType,
    thread, projectionShape, projectionCount, parsedAnnularDiam, boltClass,
    etaQuality, etaProcess, etaAlignment, useEtaAlignment, etaPeel, useEtaPeel,
  ]);

  const results = useMemo(() => (
    jointMode === 'sheet'
      ? calculateSheetStrength(activeParams)
      : calculateFastenerStrength(activeParams)
  ), [jointMode, activeParams]);

  return {
    jointMode,
    setJointMode: changeJointMode,
    materialKey,
    setMaterialKey,
    customUts,
    setCustomUts,
    diameter,
    setDiameter,
    thickness,
    setThickness,
    numSheets,
    setNumSheets,
    testType,
    setTestType,
    thread,
    setThread,
    projectionShape,
    setProjectionShape,
    projectionCount,
    setProjectionCount,
    annularDiameter,
    setAnnularDiameter,
    boltClass,
    setBoltClass,
    etaQuality,
    setEtaQuality,
    etaProcess,
    setEtaProcess,
    etaAlignment,
    setEtaAlignment,
    etaPeel,
    setEtaPeel,
    useEtaAlignment,
    setUseEtaAlignment,
    useEtaPeel,
    setUseEtaPeel,
    activeParams,
    results,
    MATERIALS: STRENGTH_MATERIALS,
    FASTENER_THREADS,
    PROJECTION_SHAPES,
    SHEET_TEST_TYPES,
    BOLT_CLASSES,
  };
};
