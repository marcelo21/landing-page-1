import React, { useMemo, useState } from 'react';
import { useWeldLogic } from './useWeldLogic';
import WeldVisualizer from './WeldVisualizer';
import WeldEnergyPanel from './WeldEnergyPanel';
import WeldAnnularGuide from './WeldAnnularGuide';
import WeldabilityControl from './WeldabilityControl';
import { WeldabilityLobeChart, WeldCycleChart } from './WeldCharts';
import { getCurrentBand, getWeldabilityWindow } from './weldability.js';
import { buildWeldabilityModel, extractNominalTime } from './weldExpert.js';
import { MACHINE_APPLICATIONS, recommendMachines } from './weldMachines.js';
import './WeldCalculator.css';

const formatNumber = (value) => {
  if (!Number.isFinite(value)) return 'sin dato';
  return Number.isInteger(value) ? String(value) : Number(value).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
};

const formatDiameter = (value) => {
  if (Array.isArray(value)) return `${formatNumber(value[0])}–${formatNumber(value[1])} mm`;
  if (typeof value === 'number') return `${formatNumber(value)} mm`;
  return 'sin dato publicado';
};

const formatTime = (time = {}) => {
  if ('ms' in time) {
    return `${formatNumber(time.ms)} ms (${formatNumber(time.cycles)} c @50Hz)`;
  }
  if ('pulses' in time) {
    const pause = time.coldCycles === undefined
      ? 'pausa no publicada'
      : `pausa ${formatNumber(time.coldCycles)} ciclos`;
    return `${formatNumber(time.pulses)} pulsos × ${formatNumber(time.hotCycles)} ciclos (${pause})`;
  }
  const cycles = typeof time.cycles === 'number'
    ? `${formatNumber(time.cycles)} ciclos`
    : `${formatNumber(time.cycles?.min)}–${formatNumber(time.cycles?.max)} ciclos`;
  return time.holdMultiplier === undefined
    ? cycles
    : `${cycles}; forja ×${formatNumber(time.holdMultiplier)}`;
};

const formatCondition = (value) => {
  if (Array.isArray(value)) return value.join('–');
  if (value && typeof value === 'object') return Object.entries(value).map(([key, item]) => `${key}: ${item}`).join(', ');
  return String(value);
};

const conditionLabel = (key) => ({
  material: 'Material',
  electrode: 'Electrodo',
  thicknessRangeMm: 'Rango de espesores (mm)',
  note: 'Notas de aplicación',
  workpiece: 'Pieza',
  machine: 'Máquina',
  polarity: 'Polaridad',
  gas: 'Gas de protección',
  maxSheetThicknessByThreadMm: 'Espesor máximo general por rosca (mm)',
  fourProjectionsRule: 'Regla para cuatro proyecciones',
  inverter: 'Inversor',
  galvanized: 'Galvanizado',
  stainless: 'Inoxidable',
  pointStrengthDaN: 'Resistencia del punto (daN)',
  spacingMm: 'Separación (mm)',
}[key] ?? key);

const classificationLabel = (classification) => ({
  'published typical lens diameter': 'Diámetro típico de lenteja',
  'published lens diameter': 'Diámetro de lenteja',
  'published mean button diameter': 'Diámetro medio de botón',
}[classification] ?? classification);

const sourceLine = (option) => {
  const source = option.source ?? {};
  const pages = [...new Set((option.anchors ?? []).map(({ pdfPage }) => pdfPage).filter(Number.isFinite))];
  const resolvedPages = pages.length ? pages.map((page) => `p.${page}`).join(', ') : (source.pdfPage ? `p.${source.pdfPage}` : '');
  const section = source.section ? `§${source.section}` : '';
  return [source.title ?? 'Referencia', section, resolvedPages].filter(Boolean).join(' · ');
};

const ReferenceOption = ({ option, index }) => {
  const conditions = Object.entries(option.conditions ?? {}).filter(([, value]) => value !== undefined);
  const statusLabel = option.status === 'extrapolated'
    ? 'Extrapolada · Torquímetro'
    : (option.rule
      ? (option.status === 'interpolated' ? 'Derivada · interpolada' : 'Derivada')
      : (option.status === 'interpolated' ? 'Interpolada' : 'Publicada'));
  const badgeClass = option.status === 'extrapolated'
    ? 'extrapolated'
    : (option.status === 'interpolated' ? 'interpolated' : '');
  const nuggetValue = Number.isFinite(option.nugget?.meanMm)
    ? `${formatNumber(option.nugget.meanMm)} mm`
    : (Number.isFinite(option.nugget?.min) && Number.isFinite(option.nugget?.max)
      ? `${formatNumber(option.nugget.min)}–${formatNumber(option.nugget.max)} mm`
      : null);

  return (
    <article className="result-card reference-option" aria-label={`Alternativa ${index + 1}`}>
      <div className="option-heading">
        <h4>{option.regime ? `Régimen ${option.regime}` : `Alternativa ${index + 1}`}</h4>
        <span className={`status-badge ${badgeClass}`}>
          {statusLabel}
        </span>
      </div>
      {option.thicknessBasisMm !== undefined && (
        <p className="option-basis">Espesor base de cálculo: {formatNumber(option.thicknessBasisMm)} mm</p>
      )}
      {option.faces?.length > 0 && (
        <div className="face-results">
          {option.faces.map((face) => (
            <p key={face.face}>
              Electrodo cara {face.face} ({formatNumber(face.thicknessMm)} mm): {' '}
              <strong>{face.status === 'unavailable' ? face.reason : formatDiameter(face.electrodeTipMm)}</strong>
            </p>
          ))}
        </div>
      )}
      {option.nugget && nuggetValue && (
        <p className="quality-result">
          {classificationLabel(option.nugget.classification)}: <strong>{nuggetValue}</strong>
        </p>
      )}
      {option.polarity && (
        <p className="quality-result">Polaridad: <strong>{option.polarity}</strong></p>
      )}
      {option.shieldingGas && (
        <p className="quality-result">Gas: <strong>{option.shieldingGas}</strong></p>
      )}
      {option.status === 'interpolated' && option.anchors && (
        <p className="option-warning">
          Estimación interpolada entre {option.anchors.map(({ thicknessMm }) => `${formatNumber(thicknessMm)} mm`).join(' y ')}. Verificar en probeta.
        </p>
      )}
      {(conditions.length > 0 || option.rule || option.notes?.length > 0) && (
        <details className="option-conditions">
          <summary>Condiciones y notas técnicas</summary>
          <dl>{conditions.map(([key, value]) => (
            <div key={key}><dt>{conditionLabel(key)}</dt><dd>{formatCondition(value)}</dd></div>
          ))}</dl>
          {option.rule && <p className="option-rule">{option.rule}</p>}
          {option.notes?.map((note) => <p className="option-note" key={note}>{note}</p>)}
        </details>
      )}
      {option.warnings?.map((warning) => <p className="option-warning" key={warning}>{warning}</p>)}
    </article>
  );
};

const nearbyLabel = (item) => {
  const source = item.source ?? {};
  const page = source.pdfPage ? ` · p.${source.pdfPage}` : '';
  return `${item.label ?? 'Referencia cercana'} — ${source.title ?? 'Manual'}${page}`;
};

const MachineSelectorPanel = ({ currentKa, activeCycles }) => {
  const [application, setApplication] = useState('all');
  const [spotsPerHour, setSpotsPerHour] = useState(600);

  const rec = useMemo(() => recommendMachines({
    currentKa,
    activeCycles,
    spotsPerHour,
    application,
  }), [currentKa, activeCycles, spotsPerHour, application]);

  return (
    <section className="result-card expert-machine-card" aria-label="Transformador recomendado">
      <div className="option-heading">
        <h4>Transformador / Máquina compatible</h4>
        <span className="status-badge">FM {rec.dutyCyclePct}%</span>
      </div>
      <p className="control-help">Basado en tabla de tensiones Uo2 y potencia al 50% (Manual Cap. VIII).</p>
      <div className="energy-input-grid">
        <div className="energy-control">
          <label htmlFor="machine-app">Aplicación</label>
          <select id="machine-app" value={application} onChange={(e) => setApplication(e.target.value)}>
            {MACHINE_APPLICATIONS.map((app) => (
              <option key={app.id} value={app.id}>{app.label}</option>
            ))}
          </select>
        </div>
        <div className="energy-control">
          <label htmlFor="machine-cadence">Cadencia (pts/h)</label>
          <input
            id="machine-cadence"
            type="number"
            min="60"
            max="3600"
            step="60"
            value={spotsPerHour}
            onChange={(e) => setSpotsPerHour(Math.max(60, Number(e.target.value) || 600))}
          />
        </div>
      </div>

      {rec.matches.length > 0 ? (
        <ul className="machine-list">
          {rec.matches.map((m) => (
            <li key={m.id} className="machine-item">
              <div>
                <strong>{m.power50Kva} kVA</strong> · <span className="machine-app-tag">{m.application}</span>
                <div className="machine-meta">
                  Uo2: {m.uo2MinV === m.uo2MaxV ? `${m.uo2MaxV} V` : `${m.uo2MinV}–${m.uo2MaxV} V`} · {m.taps} toma{m.taps > 1 ? 's' : ''} · ~{m.weightKg} kg
                </div>
              </div>
              <span className="machine-util">{m.utilizationPct}% uso</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="option-warning">{rec.reason}</p>
      )}
    </section>
  );
};

const WeldCalculator = ({ onClose }) => {
  const [expertMode, setExpertMode] = useState(false);
  const [activeChartTab, setActiveChartTab] = useState('schematic'); // 'schematic' | 'lobe' | 'cycle'
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [tradeoff, setTradeoff] = useState(50);
  const [windowSelection, setWindowSelection] = useState(null);
  const [annularDiameter, setAnnularDiameter] = useState('');
  const [confirmedAnnularProfile, setConfirmedAnnularProfile] = useState(false);
  const [customTorqueNm, setCustomTorqueNm] = useState('');

  const {
    mode, setMode,
    materialKey, setMaterialKey,
    sheetCount, setSheetCount,
    spotThicknessDrafts, updateSpotThickness,
    projectionConfig, updateProjectionConfig, usesAnnularGuide,
    tuckerConfig, updateTuckerConfig,
    allowExtrapolation, setAllowExtrapolation,
    results, MATERIALS, PROJECTION_THREADS, TUCKER_STUDS,
  } = useWeldLogic();

  const materialNote = mode === 'spot' ? {
    '1': 'Acero desnudo de baja aleación (Manual §10.1 / §10.8).',
    '2': 'Galvanizado por inmersión ~240 μm (Manual §10.2).',
    '3': 'Sin serie de referencia publicada para acero aluminizado.',
    '4': 'Sin serie de referencia publicada para HSLA/DP.',
    '5': 'Acero inoxidable austenítico serie 300 (Manual §10.3).',
    '6': 'Aluminio disponible en modo Tucker; sin tabla cargada para puntos.',
  }[materialKey] : mode === 'projection' ? {
    '1': 'Acero desnudo: tuercas (§10.9.4) y tornillos anulares (§10.9.3).',
    '2': 'Galvanizado: factores orientativos +15% fuerza y +10% corriente (§10.6.2).',
    '3': 'Sin serie de referencia de proyección para aluminizado.',
    '4': 'Sin serie de referencia de proyección para HSLA/DP.',
    '5': 'Inoxidable: corriente ×0,75 y fuerza ×1,6 (§10.9.4).',
    '6': 'Aluminio no cubierto en proyección de tuercas/tornillos.',
  }[materialKey] : {
    '1': 'Acero al carbono: polaridad DCEN, sin gas hasta Ø8 mm (ISO 14555).',
    '2': 'Galvanizado: requiere +8% corriente y gas/aire para evacuar vapor de Zn.',
    '3': 'Aluminizado no cubierto en tabla Tucker.',
    '4': 'HSLA/DP no cubierto en tabla Tucker.',
    '5': 'Inoxidable: corriente ×0,90 y gas Argón recomendado.',
    '6': 'Aluminio: polaridad inversa DCEP + gas Argón CleanJet obligatorio.',
  }[materialKey];

  const changeMode = (nextMode) => {
    setMode(nextMode);
    setSelectedIndex(0);
    setTradeoff(50);
    setWindowSelection(null);
  };

  const changeAnnularPart = (field, value) => {
    updateProjectionConfig(field, value);
    setAnnularDiameter('');
    setConfirmedAnnularProfile(false);
  };

  const changeProjectionType = (tipo) => {
    changeAnnularPart('tipo', tipo);
    if (tipo === 'Tornillo') {
      if (projectionConfig.n_proy === 4) updateProjectionConfig('n_proy', 3);
      updateProjectionConfig('annularMethod', 'table');
    }
  };

  const safeSelectedIndex = selectedIndex < results.options.length ? selectedIndex : 0;
  const activeOption = results.options[safeSelectedIndex] ?? null;

  const weldabilityWindow = getWeldabilityWindow(mode, materialKey, results.thicknesses);
  const graphCycles = weldabilityWindow ? Math.round((weldabilityWindow.anchors[0][0] + weldabilityWindow.anchors.at(-1)[0]) / 2) : null;
  const graphSelection = weldabilityWindow
    ? (windowSelection ?? { cycles: graphCycles, current: getCurrentBand(weldabilityWindow, graphCycles).initial })
    : null;

  // Build unified weldability & iso-energy model
  const weldModel = useMemo(() => buildWeldabilityModel({
    mode,
    options: results.options,
    selectedIndex: safeSelectedIndex,
    window: weldabilityWindow,
    tradeoff: expertMode ? tradeoff : 50,
  }), [mode, results.options, safeSelectedIndex, weldabilityWindow, expertMode, tradeoff]);

  const energyConfigKey = mode === 'spot'
    ? `spot|${materialKey}|${sheetCount}|${spotThicknessDrafts.join('|')}|${expertMode ? tradeoff : 50}`
    : mode === 'projection'
      ? `projection|${materialKey}|${projectionConfig.rosca}|${projectionConfig.tipo}|${projectionConfig.geo_proy}|${projectionConfig.n_proy}|${projectionConfig.t_chapa}|${expertMode ? tradeoff : 50}`
      : `tucker|${materialKey}|${tuckerConfig.studId}|${tuckerConfig.t_chapa}|${expertMode ? tradeoff : 50}`;

  const annular = mode === 'projection' && projectionConfig.geo_proy === 'Anular';
  const resultTone = results.options.length ? 'supported' : 'warning';
  const sources = [...new Set(results.options.map(sourceLine))];

  // Effective display values (Expert Iso-Energy overrides nominal when expertMode is active)
  const displayCurrent = weldModel?.active?.current ?? (mode === 'tucker' ? activeOption?.currentA : activeOption?.currentKa);
  const displayCurrentUnit = mode === 'tucker' ? 'A' : 'kA';
  const displayTime = weldModel?.active?.time ?? extractNominalTime(activeOption, mode);
  const displayTimeUnit = mode === 'tucker' ? 'ms' : 'ciclos';
  const displayForce = weldModel?.active?.forceKn ?? activeOption?.forceKn;

  const expertEnergyOption = activeOption && mode !== 'tucker' && weldModel ? {
    ...activeOption,
    regime: expertMode ? `Experto (${weldModel.active.tradeoff}%)` : activeOption.regime,
    currentKa: weldModel.active.current,
    forceKn: weldModel.active.forceKn ?? activeOption.forceKn,
    time: activeOption.time?.pulses ? activeOption.time : { cycles: Math.max(1, Math.round(weldModel.active.time)) },
  } : null;

  return (
    <div className="weld-calculator-overlay">
      <div className="weld-calculator-container">
        <header className="weld-header">
          <div className="weld-header-brand">
            <h2><span aria-hidden="true">⚡</span> WeldMaster PRO</h2>
            <span className="weld-subtitle">Parámetros y Margen de Soldabilidad</span>
          </div>
          <div className="weld-header-actions">
            <div className="mode-level-toggle" role="group" aria-label="Nivel de interfaz">
              <button
                type="button"
                className={`level-btn ${!expertMode ? 'active' : ''}`}
                aria-pressed={!expertMode}
                onClick={() => { setExpertMode(false); setTradeoff(50); }}
              >
                Básico
              </button>
              <button
                type="button"
                className={`level-btn ${expertMode ? 'active' : ''}`}
                aria-pressed={expertMode}
                onClick={() => {
                  setExpertMode(true);
                  if (activeChartTab === 'schematic' && results.options.length > 0) {
                    setActiveChartTab('lobe');
                  }
                }}
              >
                Modo Experto
              </button>
            </div>
            <button className="close-btn" onClick={onClose} aria-label="Cerrar calculadora">&times;</button>
          </div>
        </header>

        {/* LEFT PANEL: CONFIGURATION */}
        <section className="weld-panel left" aria-label="Configuración">
          <div className="toggle-group main-toggle" role="group" aria-label="Modo de soldadura">
            <button type="button" className={`toggle-btn ${mode === 'spot' ? 'active' : ''}`} aria-pressed={mode === 'spot'} onClick={() => changeMode('spot')}>Puntos</button>
            <button type="button" className={`toggle-btn ${mode === 'projection' ? 'active' : ''}`} aria-pressed={mode === 'projection'} onClick={() => changeMode('projection')}>Proyección</button>
            <button type="button" className={`toggle-btn ${mode === 'tucker' ? 'active' : ''}`} aria-pressed={mode === 'tucker'} onClick={() => changeMode('tucker')}>Tucker</button>
          </div>

          <div className="control-group">
            <label htmlFor="weld-material">Material</label>
            <select id="weld-material" className="weld-select" value={materialKey} onChange={(event) => {
              setMaterialKey(event.target.value);
              setSelectedIndex(0);
              setWindowSelection(null);
              setConfirmedAnnularProfile(false);
            }}>
              {Object.entries(MATERIALS).map(([key, material]) => (
                <option key={key} value={key}>{material.name}</option>
              ))}
            </select>
            <p className="control-help">{materialNote}</p>
          </div>

          {mode === 'spot' && (
            <div className="spot-controls">
              <div className="control-group">
                <label>Cantidad de chapas</label>
                <div className="toggle-group" role="group" aria-label="Cantidad de chapas">
                  {[1, 2, 3].map((count) => (
                    <button
                      key={count}
                      type="button"
                      className={`toggle-btn ${sheetCount === count ? 'active' : ''}`}
                      aria-pressed={sheetCount === count}
                      onClick={() => { setSheetCount(count); setSelectedIndex(0); setWindowSelection(null); }}
                    >
                      {count} {count === 1 ? 'chapa' : 'chapas'}
                    </button>
                  ))}
                </div>
              </div>

              {Array.from({ length: sheetCount }).map((_, index) => (
                <div className="control-group" key={`sheet-${index}`}>
                  <label htmlFor={`spot-thickness-${index}`}>Espesor chapa {index + 1}</label>
                  <div className="numeric-control">
                    <input
                      id={`spot-thickness-${index}`}
                      className="weld-input"
                      type="number"
                      inputMode="decimal"
                      min="0.1"
                      max="8"
                      step="0.05"
                      value={spotThicknessDrafts[index]}
                      onChange={(event) => { updateSpotThickness(index, event.target.value); setWindowSelection(null); }}
                    />
                    <span>mm</span>
                  </div>
                </div>
              ))}
              {sheetCount === 3 && (
                <p className="control-help">Unión de 3 chapas calculada por espesor virtual (§3.2.3 pp. 128–129).</p>
              )}
            </div>
          )}

          {mode === 'projection' && (
            <div className="projection-controls">
              <div className="control-group">
                <label htmlFor="projection-type">Elemento a soldar</label>
                <select id="projection-type" className="weld-select" value={projectionConfig.tipo} onChange={(event) => changeProjectionType(event.target.value)}>
                  <option value="Tuerca">Chapa + Tuerca</option>
                  <option value="Tornillo">Chapa + Tornillo</option>
                </select>
              </div>
              <div className="control-group">
                <label>Geometría de protuberancia</label>
                <div className="toggle-group" role="group" aria-label="Geometría de proyección">
                  <button type="button" className={`toggle-btn ${projectionConfig.geo_proy === 'Esférica' ? 'active' : ''}`} aria-pressed={projectionConfig.geo_proy === 'Esférica'} onClick={() => updateProjectionConfig('geo_proy', 'Esférica')}>Esférica</button>
                  <button type="button" className={`toggle-btn ${projectionConfig.geo_proy === 'Alargada' ? 'active' : ''}`} aria-pressed={projectionConfig.geo_proy === 'Alargada'} onClick={() => updateProjectionConfig('geo_proy', 'Alargada')}>Alargada</button>
                  <button type="button" className={`toggle-btn ${projectionConfig.geo_proy === 'Anular' ? 'active' : ''}`} aria-pressed={projectionConfig.geo_proy === 'Anular'} onClick={() => updateProjectionConfig('geo_proy', 'Anular')}>Anular</button>
                </div>
              </div>
              {annular && projectionConfig.tipo === 'Tornillo' && (
                <div className="control-group">
                  <label htmlFor="annular-method">Método anular</label>
                  <select id="annular-method" className="weld-select" value={projectionConfig.annularMethod} onChange={(event) => updateProjectionConfig('annularMethod', event.target.value)}>
                    <option value="table">Tabla de tornillos</option>
                    <option value="guide">Diámetro del anillo</option>
                  </select>
                </div>
              )}
              {!usesAnnularGuide && (
                <div className="control-group">
                  <label htmlFor="projection-thread">Rosca</label>
                  <select id="projection-thread" className="weld-select" value={projectionConfig.rosca} onChange={(event) => changeAnnularPart('rosca', event.target.value)}>
                    {PROJECTION_THREADS.map((thread) => <option key={thread} value={thread}>{thread}</option>)}
                  </select>
                </div>
              )}
              {usesAnnularGuide && (
                <div className="control-group">
                  <label htmlFor="annular-crest">Diámetro cresta del anillo</label>
                  <div className="numeric-control">
                    <input
                      id="annular-crest"
                      className="weld-input"
                      type="number"
                      inputMode="decimal"
                      step="any"
                      min="0"
                      value={annularDiameter}
                      onChange={(event) => setAnnularDiameter(event.target.value)}
                    />
                    <span>mm</span>
                  </div>
                  <p className="control-help">Diámetro de la línea de contacto inicial del anillo.</p>
                  {materialKey === '1' && (
                    <label className="annular-confirmation">
                      <input type="checkbox" checked={confirmedAnnularProfile} onChange={(event) => setConfirmedAnnularProfile(event.target.checked)} />
                      <span>Acero desnudo, anillo mecanizado en V de 90°, altura 1–2 mm.</span>
                    </label>
                  )}
                </div>
              )}
              {!annular && (
                <div className="control-group">
                  <label htmlFor="projection-count">Cantidad de protuberancias</label>
                  <div className="toggle-group" role="group" aria-label="Cantidad de protuberancias">
                    {[2, 3, ...(projectionConfig.tipo === 'Tuerca' ? [4] : [])].map((count) => (
                      <button
                        key={count}
                        type="button"
                        className={`toggle-btn ${projectionConfig.n_proy === count ? 'active' : ''}`}
                        aria-pressed={projectionConfig.n_proy === count}
                        onClick={() => updateProjectionConfig('n_proy', count)}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {!usesAnnularGuide && (
                <div className="control-group">
                  <label htmlFor="projection-thickness">Espesor de chapa</label>
                  <div className="numeric-control">
                    <input
                      id="projection-thickness"
                      className="weld-input"
                      type="number"
                      inputMode="decimal"
                      min="0.1"
                      max="8"
                      step="0.05"
                      value={projectionConfig.t_chapa}
                      onChange={(event) => updateProjectionConfig('t_chapa', event.target.value)}
                    />
                    <span>mm</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {mode === 'tucker' && (
            <div className="tucker-controls">
              <div className="control-group">
                <label htmlFor="tucker-stud">Tipo de perno (Tucker)</label>
                <select
                  id="tucker-stud"
                  className="weld-select"
                  value={tuckerConfig.studId}
                  onChange={(event) => updateTuckerConfig('studId', event.target.value)}
                >
                  {TUCKER_STUDS.map((stud) => (
                    <option key={stud.id} value={stud.id}>{stud.label}</option>
                  ))}
                </select>
                <p className="control-help">Arco estirado de ciclo corto (Short-Cycle Drawn Arc · ISO 14555).</p>
              </div>
              <div className="control-group">
                <label htmlFor="tucker-thickness">Espesor de chapa base</label>
                <div className="numeric-control">
                  <input
                    id="tucker-thickness"
                    className="weld-input"
                    type="number"
                    inputMode="decimal"
                    min="0.4"
                    max="6"
                    step="0.1"
                    value={tuckerConfig.t_chapa}
                    onChange={(event) => updateTuckerConfig('t_chapa', event.target.value)}
                  />
                  <span>mm</span>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* CENTER PANEL: VISUALIZER + INTERACTIVE CHARTS */}
        <section className="weld-panel center" aria-label="Visualización y gráficos">
          <div className="center-tabs" role="tablist" aria-label="Vistas gráficas">
            <button
              type="button"
              role="tab"
              aria-selected={activeChartTab === 'schematic'}
              className={`center-tab ${activeChartTab === 'schematic' ? 'active' : ''}`}
              onClick={() => setActiveChartTab('schematic')}
            >
              Esquema de unión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeChartTab === 'lobe'}
              className={`center-tab ${activeChartTab === 'lobe' ? 'active' : ''}`}
              onClick={() => setActiveChartTab('lobe')}
            >
              Margen de soldabilidad
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeChartTab === 'cycle'}
              className={`center-tab ${activeChartTab === 'cycle' ? 'active' : ''}`}
              onClick={() => setActiveChartTab('cycle')}
            >
              Ciclo de soldadura
            </button>
          </div>

          <div className="center-stage">
            {activeChartTab === 'schematic' && (
              <WeldVisualizer
                mode={mode}
                thicknesses={results.thicknesses}
                materialColor={results.materialColor}
                projectionConfig={{ ...projectionConfig, t_chapa: results.thicknesses[0] }}
                tuckerConfig={tuckerConfig}
                schematicOnly={usesAnnularGuide}
                estimate={weldabilityWindow
                  ? { faces: [{ electrodeTipMm: weldabilityWindow.tipMm }, { electrodeTipMm: weldabilityWindow.tipMm }] }
                  : activeOption}
                hasEstimate={results.options.length > 0}
              />
            )}
            {activeChartTab === 'lobe' && (
              <WeldabilityLobeChart
                model={weldModel}
                expertMode={expertMode}
                onTradeoffChange={setTradeoff}
              />
            )}
            {activeChartTab === 'cycle' && (
              <WeldCycleChart
                mode={mode}
                option={activeOption}
                active={weldModel?.active}
              />
            )}
          </div>

          {weldModel && (
            <div className="center-status-bar">
              <span><strong>Perfil:</strong> {weldModel.active.speedProfile}</span>
              <span><strong>Proyecciones:</strong> {weldModel.active.spatterRisk}</span>
              <span><strong>Energía:</strong> {weldModel.active.energyRetentionPct}% cte</span>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: RESULTS & EXPERT CONTROLS */}
        <section className="weld-panel right" aria-label="Resultados de referencia" aria-live="polite">
          <div className="panel-header">
            <h3 className="panel-title">Parámetros de Soldadura</h3>
            <p className="result-material">
              {results.materialName} · {mode === 'spot' ? `Puntos (${sheetCount}ch)` : mode === 'projection' ? `Proyección (${projectionConfig.tipo})` : `Tucker (${tuckerConfig.studId})`}
            </p>
          </div>

          {/* Simple-to-interpret Primary KPIs */}
          {activeOption && (
            <div className="kpi-grid">
              <div className="result-card current">
                <div className="result-label">Corriente</div>
                <div className="result-value">
                  {formatNumber(displayCurrent)}
                  <span className="result-unit">{displayCurrentUnit}</span>
                </div>
                {weldModel && (
                  <div className="result-subinfo">
                    <span>Margen</span>
                    <strong>{formatNumber(weldModel.active.lowerLimit)}–{formatNumber(weldModel.active.upperLimit)} {displayCurrentUnit}</strong>
                  </div>
                )}
              </div>

              {mode === 'tucker' ? (
                <div className="result-card force">
                  <div className="result-label">Elevación / Plunge</div>
                  <div className="result-value">
                    {formatNumber(activeOption.liftMm)}
                    <span className="result-unit">mm</span>
                  </div>
                  <div className="result-subinfo">
                    <span>Inmersión</span>
                    <strong>{formatNumber(activeOption.plungeMm)} mm</strong>
                  </div>
                </div>
              ) : (
                <div className="result-card force">
                  <div className="result-label">Fuerza</div>
                  <div className="result-value">
                    {formatNumber(displayForce)}
                    <span className="result-unit">kN</span>
                  </div>
                  <div className="result-subinfo">
                    <span>Equiv.</span>
                    <strong>{Math.round(displayForce * 100)} daN</strong>
                  </div>
                </div>
              )}

              <div className="result-card time">
                <div className="result-label">Tiempo</div>
                <div className="result-value">
                  {formatNumber(displayTime)}
                  <span className="result-unit">{displayTimeUnit}</span>
                </div>
                <div className="result-subinfo">
                  <span>{mode === 'tucker' ? 'Energía arco' : 'Equiv. 50Hz'}</span>
                  <strong>{mode === 'tucker' ? `${activeOption.energyJ} J` : `${Math.round(displayTime * 20)} ms`}</strong>
                </div>
              </div>
            </div>
          )}

          {/* EXPERT MODE: ISO-ENERGY WELDABILITY NAVIGATOR */}
          {expertMode && weldModel && (
            <section className="result-card expert-navigator" aria-labelledby="expert-nav-title">
              <div className="option-heading">
                <h4 id="expert-nav-title">Navegador Iso-Energía</h4>
                <span className="status-badge">E = {weldModel.active.energyRetentionPct}% cte</span>
              </div>
              <p className="control-help">
                Desplace el punto manteniendo la misma energía de soldadura para priorizar menor expulsión o mayor velocidad de ciclo.
              </p>
              <div className="expert-slider-labels">
                <span>Menor proyecciones</span>
                <span>Más rápida</span>
              </div>
              <input
                id="expert-iso-slider"
                type="range"
                min="0"
                max="100"
                value={tradeoff}
                aria-label="Equilibrio entre menor proyecciones y soldadura más rápida"
                onChange={(e) => setTradeoff(Number(e.target.value))}
              />
              <div className="expert-presets">
                <button type="button" className={tradeoff <= 20 ? 'active' : ''} onClick={() => setTradeoff(10)}>Suave</button>
                <button type="button" className={tradeoff > 20 && tradeoff < 80 ? 'active' : ''} onClick={() => setTradeoff(50)}>Nominal</button>
                <button type="button" className={tradeoff >= 80 ? 'active' : ''} onClick={() => setTradeoff(90)}>Rápida</button>
              </div>
            </section>
          )}

          {/* Published Regime Selector (when multiple regimes A/B/C exist) */}
          {results.options.length > 1 && (
            <div className="result-card weldability-card">
              <label htmlFor="weld-program">
                Régimen base <strong>{activeOption?.regime ?? `${safeSelectedIndex + 1} de ${results.options.length}`}</strong>
              </label>
              <div className="regime-pills">
                {results.options.map((opt, idx) => (
                  <button
                    key={`${opt.seriesId}-${opt.regime}-${idx}`}
                    type="button"
                    className={`regime-pill ${idx === safeSelectedIndex ? 'active' : ''}`}
                    onClick={() => { setSelectedIndex(idx); setTradeoff(50); }}
                  >
                    {opt.regime ? `Rég. ${opt.regime}` : `Op. ${idx + 1}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Alerts / Single-Sheet Quick Switch / Controlled Extrapolation Opt-In */}
          {results.reason && (
            <div className={`result-card ${resultTone}`} role={results.options.length ? 'status' : 'alert'}>
              {!results.options.length && <h4>{annular ? 'Sin parámetros tabulados' : 'Aviso de configuración'}</h4>}
              <p>{results.reason}</p>
              {results.singleSheetHint && (
                <div className="quick-switch-actions">
                  <button type="button" className="quick-btn" onClick={() => changeMode('tucker')}>Ir a modo Tucker</button>
                  <button type="button" className="quick-btn" onClick={() => changeMode('projection')}>Ir a Proyección</button>
                </div>
              )}
              {results.canExtrapolate && (
                <div className="extrapolation-optin">
                  <p className="control-help">
                    Espesor dentro del límite físico de extrapolación ({formatNumber(results.extrapolationLimitsMm[0])}–{formatNumber(results.extrapolationLimitsMm[1])} mm). No se garantiza arrancamiento destructivo de botón; validar por torquímetro.
                  </p>
                  <button
                    type="button"
                    className="quick-btn extrap-btn"
                    onClick={() => setAllowExtrapolation(true)}
                  >
                    Habilitar extrapolación (criterio torquímetro)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Torque-Criterion Validation Card when Extrapolated */}
          {activeOption?.status === 'extrapolated' && activeOption.extrapolation && (
            <section className="result-card torque-validation-card" aria-label="Validación por torquímetro">
              <div className="option-heading">
                <h4>Validación por Torquímetro</h4>
                <button
                  type="button"
                  className="link-reset-btn"
                  onClick={() => setAllowExtrapolation(false)}
                >
                  Desactivar extrapolación
                </button>
              </div>
              <p className="control-help">
                Extrapolado desde {formatNumber(activeOption.extrapolation.fromThicknessMm)} mm (rango físico permitido: {formatNumber(activeOption.extrapolation.limitsMm[0])}–{formatNumber(activeOption.extrapolation.limitsMm[1])} mm). Aprobar solo si supera el torque mínimo sin rotación.
              </p>
              {activeOption.extrapolation.torqueRefNm && (
                <div className="torque-ref-row">
                  <span>Torque orientativo ({projectionConfig.rosca}):</span>
                  <strong>
                    ≥ {formatNumber(activeOption.extrapolation.torqueRefNm.minNm)} N·m (típ. {formatNumber(activeOption.extrapolation.torqueRefNm.typicalNm)} N·m)
                  </strong>
                </div>
              )}
              <div className="energy-control">
                <label htmlFor="custom-torque-nm">Torque objetivo de planta (N·m, opcional)</label>
                <input
                  id="custom-torque-nm"
                  type="number"
                  min="0.5"
                  step="0.5"
                  placeholder={activeOption.extrapolation.torqueRefNm ? `Ej. ${activeOption.extrapolation.torqueRefNm.minNm}` : 'Ingresar N·m'}
                  value={customTorqueNm}
                  onChange={(e) => setCustomTorqueNm(e.target.value)}
                />
              </div>
            </section>
          )}

          {/* Published Galvanized Graph Control (when applicable in non-expert mode) */}
          {!expertMode && weldabilityWindow && graphSelection && (
            <WeldabilityControl window={weldabilityWindow} selection={graphSelection} onSelect={setWindowSelection} />
          )}

          {/* Detailed Reference Card */}
          {activeOption && <ReferenceOption option={activeOption} index={safeSelectedIndex} />}

          {/* Expert Mode: Machine / Transformer Recommender (from tabla_tension_maquinas_de_soldar.md.pdf) */}
          {expertMode && activeOption && mode !== 'tucker' && (
            <MachineSelectorPanel
              currentKa={displayCurrent}
              activeCycles={displayTime}
            />
          )}

          {/* Annular TWI Guide */}
          {usesAnnularGuide && (
            <WeldAnnularGuide
              materialKey={materialKey}
              diameter={annularDiameter}
              confirmedProfile={confirmedAnnularProfile}
            />
          )}

          {/* Expert Mode: Optional Explicit Joule Energy Panel */}
          {expertMode && mode !== 'tucker' && results.options.length > 0 && (
            <WeldEnergyPanel
              options={expertEnergyOption ? [expertEnergyOption, ...results.options] : results.options}
              configKey={energyConfigKey}
            />
          )}

          {/* Technical Sources */}
          {sources.length > 0 && (
            <details className="weld-source-details">
              <summary>Base técnica y referencias</summary>
              {weldabilityWindow && <p>Bisbe y Abad · §10.2.2 · gráfico p.{weldabilityWindow.page}.</p>}
              {sources.map((source) => <p key={source}>{source}</p>)}
            </details>
          )}

          {results.nearby?.length > 0 && (
            <details className="weld-source-details">
              <summary>Referencias cercanas</summary>
              {results.nearby.map((item) => <p key={nearbyLabel(item)}>{nearbyLabel(item)}</p>)}
            </details>
          )}
        </section>
      </div>
    </div>
  );
};

export default WeldCalculator;
