import React from 'react';
import { useWeldLogic } from './useWeldLogic';
import WeldVisualizer from './WeldVisualizer';
import WeldEnergyPanel from './WeldEnergyPanel';
import WeldAnnularGuide from './WeldAnnularGuide';
import WeldabilityControl from './WeldabilityControl';
import { getCurrentBand, getWeldabilityWindow } from './weldability.js';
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
    : `${cycles}; mantenimiento/forja ×${formatNumber(time.holdMultiplier)}`;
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
  maxSheetThicknessByThreadMm: 'Espesor máximo general por rosca (mm)',
  fourProjectionsRule: 'Regla para cuatro proyecciones',
  inverter: 'Inversor',
  galvanized: 'Galvanizado',
  stainless: 'Inoxidable',
  pointStrengthDaN: 'Resistencia del punto (daN)',
  spacingMm: 'Separación (mm)',
}[key] ?? key);

const classificationLabel = (classification) => ({
  'published typical lens diameter': 'diámetro típico de lente publicado',
  'published lens diameter': 'diámetro de lente publicado',
  'published mean button diameter': 'diámetro medio de botón publicado',
}[classification] ?? classification);

const sourceLine = (option) => {
  const source = option.source ?? {};
  const pages = [...new Set((option.anchors ?? []).map(({ pdfPage }) => pdfPage).filter(Number.isFinite))];
  const resolvedPages = pages.length ? pages.map((page) => `p.${page}`).join(', ') : (source.pdfPage ? `p.${source.pdfPage}` : 'página indicada en la referencia');
  const section = source.section ? `§${source.section}; ` : '';
  return `${source.title ?? 'Referencia'}; ${section}${resolvedPages}`;
};

const ReferenceOption = ({ option, index }) => {
  const conditions = Object.entries(option.conditions ?? {}).filter(([, value]) => value !== undefined);
  const statusLabel = option.rule
    ? (option.status === 'interpolated' ? 'Derivada · interpolada' : 'Derivada de fila publicada')
    : (option.status === 'interpolated' ? 'Interpolada' : 'Publicada');
  const nuggetValue = Number.isFinite(option.nugget?.meanMm)
    ? `${formatNumber(option.nugget.meanMm)} mm`
    : (Number.isFinite(option.nugget?.min) && Number.isFinite(option.nugget?.max)
      ? `${formatNumber(option.nugget.min)}–${formatNumber(option.nugget.max)} mm`
      : 'sin dato publicado');
  return (
    <article className="result-card reference-option" aria-label={`Alternativa ${index + 1}`}>
      <div className="option-heading">
        <h4>Alternativa {index + 1}{option.regime ? ` · Régimen ${option.regime}` : ''}</h4>
        <span className={`status-badge ${option.status === 'interpolated' ? 'interpolated' : ''}`}>
          {statusLabel}
        </span>
      </div>
      {option.thicknessBasisMm !== undefined && (
        <p className="option-basis">Espesor base: {formatNumber(option.thicknessBasisMm)} mm</p>
      )}
      <dl className="option-metrics">
        <div><dt>Intensidad</dt><dd>{formatNumber(option.currentKa)} kA</dd></div>
        <div><dt>Fuerza</dt><dd>{formatNumber(option.forceKn)} kN</dd></div>
        <div><dt>Tiempo de soldadura</dt><dd>{formatTime(option.time)}</dd></div>
      </dl>
      {option.faces?.length > 0 && (
        <div className="face-results">
          {option.faces.map((face) => (
            <p key={face.face}>
              Cara {face.face} · chapa {formatNumber(face.thicknessMm)} mm: {' '}
              {face.status === 'unavailable' ? face.reason : formatDiameter(face.electrodeTipMm)}
            </p>
          ))}
        </div>
      )}
      {option.nugget && (
        <p className="quality-result">
          {classificationLabel(option.nugget.classification)}: {' '}
          {nuggetValue}
        </p>
      )}
      {option.status === 'interpolated' && (
        <p className="option-warning">
          Estimación entre {option.anchors.map(({ thicknessMm }) => `${formatNumber(thicknessMm)} mm`).join(' y ')}.
          No se garantiza una soldadura óptima.
        </p>
      )}
      {(conditions.length > 0 || option.rule || option.notes?.length > 0) && (
        <details className="option-conditions">
          <summary>Condiciones de la referencia</summary>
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

const WeldResultOptions = ({ options, window, configKey }) => {
  const [selectedIndex, selectIndex] = React.useState(0);
  const [selection, setSelection] = React.useState(null);
  if (!options.length) return null;

  const graphCycles = window ? Math.round((window.anchors[0][0] + window.anchors.at(-1)[0]) / 2) : null;
  const graphSelection = window ? (selection ?? { cycles: graphCycles, current: getCurrentBand(window, graphCycles).initial }) : null;
  const graphOption = window ? {
    seriesId: 'galvanized-window',
    status: 'interpolated',
    regime: 'margen gráfico',
    currentKa: graphSelection.current / 10,
    forceKn: window.forceKn,
    time: { cycles: graphSelection.cycles },
  } : null;
  const sources = [...new Set(options.map(sourceLine))];

  return (
    <>
      {window ? (
        <>
          <WeldabilityControl window={window} selection={graphSelection} onSelect={setSelection} />
          <details className="weld-option-list">
            <summary>Ver alternativas de tabla ({options.length})</summary>
            {options.map((option, index) => (
              <ReferenceOption key={`${option.seriesId}-${option.regime}`} option={option} index={index} />
            ))}
          </details>
        </>
      ) : (
        <>
          {options.length > 1 && (
            <div className="result-card weldability-card">
              <label htmlFor="weld-program">Programa orientativo <strong>{selectedIndex + 1} de {options.length}</strong></label>
              <input
                id="weld-program"
                type="range"
                min="0"
                max={options.length - 1}
                value={selectedIndex}
                aria-valuetext={`Alternativa ${selectedIndex + 1} de ${options.length}`}
                onChange={(event) => selectIndex(Number(event.target.value))}
              />
              <p>Cada posición elige un programa completo. Su equivalencia y el riesgo de expulsión requieren verificación.</p>
            </div>
          )}
          <ReferenceOption key={selectedIndex} option={options[selectedIndex]} index={selectedIndex} />
        </>
      )}
      <details className="weld-source-details">
        <summary>Base técnica</summary>
        {window && <p>Bisbe y Abad · §10.2.2 · gráfico p.{window.page} del PDF.</p>}
        {sources.map((source) => <p key={source}>{source}</p>)}
      </details>
      <WeldEnergyPanel
        options={graphOption ? [graphOption, ...options] : options}
        configKey={graphOption ? `${configKey}|${graphSelection.cycles}|${graphSelection.current}` : configKey}
      />
    </>
  );
};

const WeldCalculator = ({ onClose }) => {
  const [annularDiameter, setAnnularDiameter] = React.useState('');
  const [confirmedAnnularProfile, setConfirmedAnnularProfile] = React.useState(false);
  const {
    mode, setMode,
    materialKey, setMaterialKey,
    spotThicknessDrafts, updateSpotThickness,
    projectionConfig, updateProjectionConfig, usesAnnularGuide,
    results, MATERIALS, PROJECTION_THREADS,
  } = useWeldLogic();
  const materialNote = mode === 'spot' ? {
    '1': 'Acero desnudo de baja aleación.',
    '2': 'Referencia para galvanizado por inmersión de aproximadamente 240 μm.',
    '3': 'Sin serie de referencia para acero aluminizado.',
    '4': 'Sin serie de referencia para HSLA/DP.',
    '5': 'Referencia para acero inoxidable austenítico serie 300.',
  }[materialKey] : {
    '1': 'Tuercas: CA monofásica con tres protuberancias; tornillos anulares: tabla separada.',
    '2': 'No hay ajuste numérico validado para galvanizado en esta referencia de proyección.',
    '3': 'Sin serie de referencia de proyección para aluminizado.',
    '4': 'Sin serie de referencia de proyección para HSLA/DP.',
    '5': 'Sólo tuerca discreta con factores publicados; tornillo no cubierto.',
  }[materialKey];

  const changeAnnularPart = (field, value) => {
    updateProjectionConfig(field, value);
    setAnnularDiameter('');
    setConfirmedAnnularProfile(false);
  };

  const changeProjectionType = (tipo) => {
    changeAnnularPart('tipo', tipo);
    if (tipo === 'Tornillo') {
      updateProjectionConfig('n_proy', 3);
      updateProjectionConfig('annularMethod', 'table');
    }
  };

  const resultTone = results.options.length ? 'supported' : 'warning';
  const energyConfigKey = mode === 'spot'
    ? `spot|${materialKey}|${spotThicknessDrafts.join('|')}`
    : `projection|${materialKey}|${projectionConfig.rosca}|${projectionConfig.tipo}|${projectionConfig.geo_proy}|${projectionConfig.n_proy}|${projectionConfig.t_chapa}`;
  const weldabilityWindow = getWeldabilityWindow(mode, materialKey, results.thicknesses);
  const annular = mode === 'projection' && projectionConfig.geo_proy === 'Anular';

  return (
    <div className="weld-calculator-overlay">
      <div className="weld-calculator-container">
        <header className="weld-header">
          <h2><span aria-hidden="true">⚡</span> WeldMaster Pro</h2>
          <button className="close-btn" onClick={onClose} aria-label="Cerrar calculadora">&times;</button>
        </header>

        <section className="weld-panel left" aria-label="Configuración">
          <div className="toggle-group main-toggle" role="group" aria-label="Modo de soldadura">
            <button type="button" className={`toggle-btn ${mode === 'spot' ? 'active' : ''}`} aria-pressed={mode === 'spot'} onClick={() => setMode('spot')}>Puntos</button>
            <button type="button" className={`toggle-btn ${mode === 'projection' ? 'active' : ''}`} aria-pressed={mode === 'projection'} onClick={() => setMode('projection')}>Proyección</button>
          </div>

          <div className="control-group">
            <label htmlFor="weld-material">Material</label>
            <select id="weld-material" className="weld-select" value={materialKey} onChange={(event) => {
              setMaterialKey(event.target.value);
              setConfirmedAnnularProfile(false);
            }}>
              {Object.entries(MATERIALS).map(([key, material]) => <option key={key} value={key}>{material.name}</option>)}
            </select>
            <p className="control-help">{materialNote}</p>
          </div>

          {mode === 'spot' ? (
            <div className="spot-controls">
              {spotThicknessDrafts.map((draft, index) => (
                <div className="control-group" key={`sheet-${index}`}>
                  <label htmlFor={`spot-thickness-${index}`}>Espesor chapa {index + 1}{index === 2 ? ' (opcional; 0 = sin tercera chapa)' : ''}</label>
                  <div className="numeric-control">
                    <input
                      id={`spot-thickness-${index}`}
                      className="weld-input"
                      type="number"
                      inputMode="decimal"
                      min={index === 2 ? '0' : '0.1'}
                      max="8"
                      step="0.05"
                      value={draft}
                      onChange={(event) => updateSpotThickness(index, event.target.value)}
                      aria-describedby={`spot-thickness-help-${index}`}
                    />
                    <span>mm</span>
                  </div>
                  <p className="control-help" id={`spot-thickness-help-${index}`}>
                    {index === 2 ? 'Mantenga 0 para una unión de dos chapas.' : 'Ingrese el espesor real de esta chapa; el orden se conserva.'}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="projection-controls">
              <div className="control-group">
                <label htmlFor="projection-type">Pieza</label>
                <select id="projection-type" className="weld-select" value={projectionConfig.tipo} onChange={(event) => changeProjectionType(event.target.value)}>
                  <option value="Tuerca">Tuerca</option>
                  <option value="Tornillo">Tornillo</option>
                </select>
              </div>
              <div className="control-group">
                <label>Geometría</label>
                <div className="toggle-group" role="group" aria-label="Geometría de proyección">
                  <button type="button" className={`toggle-btn ${projectionConfig.geo_proy === 'Esférica' ? 'active' : ''}`} aria-pressed={projectionConfig.geo_proy === 'Esférica'} onClick={() => updateProjectionConfig('geo_proy', 'Esférica')}>Discreta</button>
                  <button type="button" className={`toggle-btn ${projectionConfig.geo_proy === 'Anular' ? 'active' : ''}`} aria-pressed={projectionConfig.geo_proy === 'Anular'} onClick={() => updateProjectionConfig('geo_proy', 'Anular')}>Anular</button>
                </div>
              </div>
              {annular && projectionConfig.tipo === 'Tornillo' && (
                <div className="control-group">
                  <label htmlFor="annular-method">Método</label>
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
                  <label htmlFor="annular-crest">Diámetro de la cresta del anillo</label>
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
                      aria-describedby="annular-crest-help"
                    />
                    <span>mm</span>
                  </div>
                  <p className="control-help" id="annular-crest-help">Mida el diámetro de la línea de contacto inicial del anillo.</p>
                  {materialKey === '1' && (
                    <label className="annular-confirmation">
                      <input type="checkbox" checked={confirmedAnnularProfile} onChange={(event) => setConfirmedAnnularProfile(event.target.checked)} />
                      <span>La pieza y la chapa son de acero desnudo de baja aleación. El anillo es mecanizado, continuo y uniforme, con perfil en V de 90°, altura de 1–2 mm y separado del borde.</span>
                    </label>
                  )}
                </div>
              )}
              {!annular && (
                <div className="control-group">
                  <label htmlFor="projection-count">Proyecciones discretas</label>
                  <select id="projection-count" className="weld-select" value={projectionConfig.n_proy} onChange={(event) => updateProjectionConfig('n_proy', Number(event.target.value))}>
                    <option value={3}>3{projectionConfig.tipo === 'Tornillo' ? ' (equivalentes)' : ''}</option>
                    {projectionConfig.tipo === 'Tuerca' && <option value={4}>4</option>}
                  </select>
                  {projectionConfig.tipo === 'Tornillo' && <p className="control-help">El valor usa parámetros numéricos equivalentes de la tabla de tuercas; verifique la geometría del tornillo.</p>}
                </div>
              )}
              {!usesAnnularGuide && <div className="control-group">
                <label htmlFor="projection-thickness">Espesor de chapa</label>
                <div className="numeric-control">
                  <input id="projection-thickness" className="weld-input" type="number" inputMode="decimal" min="0.1" max="8" step="0.05" value={projectionConfig.t_chapa} onChange={(event) => updateProjectionConfig('t_chapa', event.target.value)} />
                  <span>mm</span>
                </div>
              </div>}
            </div>
          )}
        </section>

        <section className="weld-panel center" aria-label="Esquema de unión">
          <WeldVisualizer
            mode={mode}
            thicknesses={results.thicknesses}
            materialColor={results.materialColor}
            projectionConfig={{ ...projectionConfig, t_chapa: results.thicknesses[0] }}
            schematicOnly={usesAnnularGuide}
            estimate={weldabilityWindow
              ? { faces: [{ electrodeTipMm: weldabilityWindow.tipMm }, { electrodeTipMm: weldabilityWindow.tipMm }] }
              : (results.options.length === 1 ? results.options[0] : undefined)}
            hasEstimate={results.options.length > 0}
          />
          <p className="visualizer-caption">Esquema orientativo; el calor no representa una simulación.</p>
        </section>

        <section className="weld-panel right" aria-label="Resultados de referencia" aria-live="polite">
          <div className="panel-header">
            <h3 className="panel-title">Parámetros de referencia</h3>
            <p className="result-material">{results.materialName}</p>
          </div>
          {results.reason && (
            <div className={`result-card ${resultTone}`} role={results.options.length ? 'status' : 'alert'}>
              {results.options.length ? <p>{results.reason}</p> : <><h4>{annular ? 'Sin parámetros tabulados para esta unión' : 'Sin parámetros de referencia'}</h4><p>{results.reason}</p></>}
            </div>
          )}
          {results.nearby?.length > 0 && (
            <details className="weld-source-details">
              <summary>Consultar referencias cercanas</summary>
              {results.nearby.map((item) => <p key={nearbyLabel(item)}>{nearbyLabel(item)}</p>)}
            </details>
          )}
          <WeldResultOptions key={energyConfigKey} options={results.options} window={weldabilityWindow} configKey={energyConfigKey} />
          {usesAnnularGuide && <WeldAnnularGuide materialKey={materialKey} diameter={annularDiameter} confirmedProfile={confirmedAnnularProfile} />}
          {!usesAnnularGuide && !results.options.length && !results.reason && <div className="result-card warning" role="status">No hay una alternativa disponible.</div>}
        </section>
      </div>
    </div>
  );
};

export default WeldCalculator;
