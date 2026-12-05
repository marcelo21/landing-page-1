import React, { useState } from 'react';
import { useSpotStrengthLogic } from './useSpotStrengthLogic';
import SpotStrengthVisualizer from './SpotStrengthVisualizer';
import { StrengthCurveChart, TestAcceptanceChart } from './SpotStrengthCharts';
import './SpotStrengthCalculator.css';

const fmt = (v, digits = 2) => (Number.isFinite(v) ? Number(v).toFixed(digits).replace(/0+$/, '').replace(/\.$/, '') : '—');

const SpotStrengthCalculator = ({ onClose }) => {
  const [expertMode, setExpertMode] = useState(false);
  const [activeTab, setActiveTab] = useState('schematic'); // 'schematic' | 'curve' | 'acceptance'
  const [customTargetForceKn, setCustomTargetForceKn] = useState('');
  const [customTargetTorqueNm, setCustomTargetTorqueNm] = useState('');

  const {
    jointMode, setJointMode,
    materialKey, setMaterialKey,
    customUts, setCustomUts,
    diameter, setDiameter,
    thickness, setThickness,
    numSheets, setNumSheets,
    testType, setTestType,
    thread, setThread,
    projectionShape, setProjectionShape,
    projectionCount, setProjectionCount,
    annularDiameter, setAnnularDiameter,
    boltClass, setBoltClass,
    etaQuality, setEtaQuality,
    etaProcess, setEtaProcess,
    etaAlignment, setEtaAlignment,
    etaPeel, setEtaPeel,
    useEtaAlignment, setUseEtaAlignment,
    useEtaPeel, setUseEtaPeel,
    activeParams,
    results,
    MATERIALS,
    FASTENER_THREADS,
    PROJECTION_SHAPES,
    SHEET_TEST_TYPES,
    BOLT_CLASSES,
  } = useSpotStrengthLogic();

  const isSheet = jointMode === 'sheet';
  const isAnnular = !isSheet && projectionShape === 'Anular';

  const parsedTargetForce = customTargetForceKn.trim() === '' ? null : Number(customTargetForceKn);
  const parsedTargetTorque = customTargetTorqueNm.trim() === '' ? null : Number(customTargetTorqueNm);

  return (
    <div className="spot-strength-overlay">
      <div className="spot-strength-container">
        {/* ── Header (Standardized to WeldMaster PRO) ── */}
        <header className="ssc-header">
          <div className="ssc-header-brand">
            <h2><span aria-hidden="true">🔬</span> Estimador de Fuerza de Rotura</h2>
            <span className="ssc-subtitle">Parámetros de Ensayo y Certidumbre</span>
          </div>
          <div className="ssc-header-actions">
            <div className="ssc-level-toggle" role="group" aria-label="Nivel de interfaz">
              <button
                type="button"
                className={`ssc-level-btn ${!expertMode ? 'active' : ''}`}
                aria-pressed={!expertMode}
                onClick={() => setExpertMode(false)}
              >
                Básico
              </button>
              <button
                type="button"
                className={`ssc-level-btn ${expertMode ? 'active' : ''}`}
                aria-pressed={expertMode}
                onClick={() => setExpertMode(true)}
              >
                Modo Experto
              </button>
            </div>
            <button className="ssc-close-btn" onClick={onClose} aria-label="Cerrar estimador">&times;</button>
          </div>
        </header>

        {/* ── LEFT PANEL: Configuration ── */}
        <section className="ssc-panel left" aria-label="Configuración del ensayo">
          <div className="ssc-toggle-group ssc-main-toggle" role="group" aria-label="Tipo de unión">
            <button type="button" className={`ssc-toggle-btn ${jointMode === 'sheet' ? 'active' : ''}`} aria-pressed={jointMode === 'sheet'} onClick={() => setJointMode('sheet')}>Chapa+Chapa</button>
            <button type="button" className={`ssc-toggle-btn ${jointMode === 'nut' ? 'active' : ''}`} aria-pressed={jointMode === 'nut'} onClick={() => setJointMode('nut')}>+ Tuerca</button>
            <button type="button" className={`ssc-toggle-btn ${jointMode === 'bolt' ? 'active' : ''}`} aria-pressed={jointMode === 'bolt'} onClick={() => setJointMode('bolt')}>+ Tornillo</button>
          </div>

          <div className="ssc-control-group">
            <label htmlFor="ssc-material">Material de chapa</label>
            <select id="ssc-material" className="ssc-select" value={materialKey} onChange={(e) => setMaterialKey(e.target.value)}>
              {Object.entries(MATERIALS).map(([key, mat]) => (
                <option key={key} value={key}>
                  {mat.name}{key !== '8' ? ` (${mat.uts} MPa)` : ''}
                </option>
              ))}
            </select>
          </div>

          {materialKey === '8' && (
            <div className="ssc-control-group">
              <label htmlFor="ssc-custom-uts">
                Resistencia σ_UTS: <span className="ssc-slider-value">{customUts} MPa</span>
              </label>
              <input id="ssc-custom-uts" type="range" className="ssc-slider" min="150" max="1400" step="10" value={customUts} onChange={(e) => setCustomUts(Number(e.target.value))} />
            </div>
          )}

          {isSheet ? (
            <>
              <div className="ssc-control-group">
                <label htmlFor="ssc-diameter">
                  Diámetro Botón (d): <span className="ssc-slider-value">{diameter} mm</span>
                </label>
                <input id="ssc-diameter" type="range" className="ssc-slider" min="2" max="10" step="0.1" value={diameter} onChange={(e) => setDiameter(Number(e.target.value))} />
                <p className="ssc-control-help">Mínimo AWS D8.1: {results.dMin?.toFixed(2)} mm · Crítico: {results.dCrit?.toFixed(2)} mm</p>
              </div>

              <div className="ssc-control-group">
                <label htmlFor="ssc-thickness">
                  Espesor Chapa Fina (t): <span className="ssc-slider-value">{thickness} mm</span>
                </label>
                <input id="ssc-thickness" type="range" className="ssc-slider" min="0.5" max="4.0" step="0.1" value={thickness} onChange={(e) => setThickness(Number(e.target.value))} />
              </div>

              <div className="ssc-control-group">
                <label>Chapas Apiladas (N)</label>
                <div className="ssc-toggle-group">
                  {[2, 3].map((n) => (
                    <button key={n} type="button" className={`ssc-toggle-btn ${numSheets === n ? 'active' : ''}`} onClick={() => setNumSheets(n)}>
                      {n} chapas
                    </button>
                  ))}
                </div>
              </div>

              <div className="ssc-control-group">
                <label htmlFor="ssc-test-type">Tipo de ensayo destructivo</label>
                <select id="ssc-test-type" className="ssc-select" value={testType} onChange={(e) => setTestType(e.target.value)}>
                  {Object.entries(SHEET_TEST_TYPES).map(([key, spec]) => (
                    <option key={key} value={key}>{spec.label}</option>
                  ))}
                </select>
              </div>
            </>
          ) : (
            <>
              <div className="ssc-control-group">
                <label htmlFor="ssc-thread">Rosca ({jointMode === 'nut' ? 'Tuerca' : 'Tornillo'})</label>
                <select id="ssc-thread" className="ssc-select" value={thread} onChange={(e) => setThread(e.target.value)}>
                  {FASTENER_THREADS.map((th) => <option key={th} value={th}>{th}</option>)}
                </select>
              </div>

              <div className="ssc-control-group">
                <label>Forma de protuberancia</label>
                <div className="ssc-toggle-group" role="group" aria-label="Forma de protuberancia">
                  {Object.keys(PROJECTION_SHAPES).map((shapeKey) => (
                    <button
                      key={shapeKey}
                      type="button"
                      className={`ssc-toggle-btn ${projectionShape === shapeKey ? 'active' : ''}`}
                      onClick={() => setProjectionShape(shapeKey)}
                    >
                      {shapeKey}
                    </button>
                  ))}
                </div>
              </div>

              {!isAnnular ? (
                <div className="ssc-control-group">
                  <label>Cantidad de protuberancias</label>
                  <div className="ssc-toggle-group" role="group" aria-label="Cantidad de protuberancias">
                    {[2, 3, ...(jointMode === 'nut' ? [4] : [])].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        className={`ssc-toggle-btn ${projectionCount === cnt ? 'active' : ''}`}
                        onClick={() => setProjectionCount(cnt)}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="ssc-control-group">
                  <label htmlFor="ssc-annular-diam">Diámetro cresta anillo (opcional)</label>
                  <div className="ssc-numeric-control">
                    <input
                      id="ssc-annular-diam"
                      type="number"
                      className="ssc-input"
                      min="4"
                      max="40"
                      step="0.5"
                      placeholder="Auto según rosca"
                      value={annularDiameter}
                      onChange={(e) => setAnnularDiameter(e.target.value)}
                    />
                    <span>mm</span>
                  </div>
                </div>
              )}

              <div className="ssc-control-group">
                <label htmlFor="ssc-fastener-thickness">
                  Espesor de Chapa (t): <span className="ssc-slider-value">{thickness} mm</span>
                </label>
                <input id="ssc-fastener-thickness" type="range" className="ssc-slider" min="0.5" max="4.0" step="0.1" value={thickness} onChange={(e) => setThickness(Number(e.target.value))} />
              </div>

              {jointMode === 'bolt' && (
                <div className="ssc-control-group">
                  <label htmlFor="ssc-bolt-class">Clase mecánica del tornillo</label>
                  <select id="ssc-bolt-class" className="ssc-select" value={boltClass} onChange={(e) => setBoltClass(e.target.value)}>
                    {Object.entries(BOLT_CLASSES).map(([cls, info]) => (
                      <option key={cls} value={cls}>{info.label}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          {/* Expert Mode: Corrective Factors (η) */}
          {expertMode && (
            <div className="ssc-expert-box">
              <div className="ssc-expert-title">Factores Correctivos (η = {results.etaProduct.toFixed(2)})</div>

              <div className="ssc-factor-item">
                <label>η Calidad botón <span>{etaQuality.toFixed(2)}</span></label>
                <input type="range" className="ssc-slider" min="0.75" max="1.00" step="0.01" value={etaQuality} onChange={(e) => setEtaQuality(Number(e.target.value))} />
              </div>

              <div className="ssc-factor-item">
                <label>η Estabilidad proceso <span>{etaProcess.toFixed(2)}</span></label>
                <input type="range" className="ssc-slider" min="0.80" max="0.98" step="0.01" value={etaProcess} onChange={(e) => setEtaProcess(Number(e.target.value))} />
              </div>

              <div className="ssc-factor-item">
                <label className="ssc-check-label">
                  <input type="checkbox" checked={useEtaAlignment} onChange={(e) => setUseEtaAlignment(e.target.checked)} />
                  <span>η Desalineación</span>
                  <strong>{useEtaAlignment ? etaAlignment.toFixed(2) : 'Off'}</strong>
                </label>
                {useEtaAlignment && (
                  <input type="range" className="ssc-slider" min="0.80" max="1.00" step="0.01" value={etaAlignment} onChange={(e) => setEtaAlignment(Number(e.target.value))} />
                )}
              </div>

              {isSheet && testType !== 'peel' && (
                <div className="ssc-factor-item">
                  <label className="ssc-check-label">
                    <input type="checkbox" checked={useEtaPeel} onChange={(e) => setUseEtaPeel(e.target.checked)} />
                    <span>η Efecto Peel</span>
                    <strong>{useEtaPeel ? etaPeel.toFixed(2) : 'Off'}</strong>
                  </label>
                  {useEtaPeel && (
                    <input type="range" className="ssc-slider" min="0.25" max="0.60" step="0.01" value={etaPeel} onChange={(e) => setEtaPeel(Number(e.target.value))} />
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ── CENTER PANEL: Tabbed Visuals (Standardized to WeldMaster PRO) ── */}
        <section className="ssc-panel center" aria-label="Visualización y curvas de ensayo">
          <div className="ssc-center-tabs" role="tablist" aria-label="Vistas del estimador">
            <button type="button" role="tab" aria-selected={activeTab === 'schematic'} className={`ssc-center-tab ${activeTab === 'schematic' ? 'active' : ''}`} onClick={() => setActiveTab('schematic')}>
              Esquema de ensayo
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'curve'} className={`ssc-center-tab ${activeTab === 'curve' ? 'active' : ''}`} onClick={() => setActiveTab('curve')}>
              Curva de rotura
            </button>
            <button type="button" role="tab" aria-selected={activeTab === 'acceptance'} className={`ssc-center-tab ${activeTab === 'acceptance' ? 'active' : ''}`} onClick={() => setActiveTab('acceptance')}>
              Banda de certidumbre
            </button>
          </div>

          <div className="ssc-center-stage">
            {activeTab === 'schematic' && (
              <SpotStrengthVisualizer
                jointMode={jointMode}
                diameter={diameter}
                thickness={thickness}
                numSheets={numSheets}
                testType={testType}
                thread={thread}
                projectionShape={projectionShape}
                projectionCount={projectionCount}
                materialColor={results.materialColor}
                results={results}
              />
            )}
            {activeTab === 'curve' && (
              <StrengthCurveChart params={activeParams} results={results} />
            )}
            {activeTab === 'acceptance' && (
              <TestAcceptanceChart
                results={results}
                customTargetForceKn={parsedTargetForce}
                customTargetTorqueNm={parsedTargetTorque}
              />
            )}
          </div>

          <div className="ssc-status-bar">
            <span><strong>Norma:</strong> {results.testNorm}</span>
            <span><strong>Incertidumbre:</strong> ±{results.uncertaintyPct}%</span>
            <span><strong>Celda sugerida:</strong> 0–{results.loadCellKn} kN</span>
          </div>
        </section>

        {/* ── RIGHT PANEL: Results & Test-Bench Criteria ── */}
        <section className="ssc-panel right" aria-label="Resultados de ensayo" aria-live="polite">
          <div className="ssc-panel-header">
            <h3 className="ssc-panel-title">Parámetros para Ensayo</h3>
            <p className="ssc-result-material">
              {results.materialName} · {isSheet ? `Chapa+Chapa (${numSheets}ch)` : (jointMode === 'nut' ? `Tuerca ${thread}` : `Tornillo ${thread}`)}
            </p>
          </div>

          {/* Primary KPIs */}
          <div className="ssc-kpi-grid">
            <div className="ssc-result-card primary">
              <div className="ssc-result-label">
                {isSheet ? 'Fuerza de Rotura Esperada' : 'Fuerza Axial (Push-Out)'}
              </div>
              <div className="ssc-result-value">
                {fmt(results.F_real / 1000, 2)}
                <span className="ssc-result-unit">kN</span>
              </div>
              <div className="ssc-result-subinfo">
                <span>Banda (±{results.uncertaintyPct}%)</span>
                <strong>{fmt(results.F_min / 1000, 2)} – {fmt(results.F_max / 1000, 2)} kN ({results.F_real} N)</strong>
              </div>
            </div>

            {!isSheet && (
              <div className="ssc-result-card torque">
                <div className="ssc-result-label">Torque de Rotura / Torquímetro</div>
                <div className="ssc-result-value">
                  {fmt(results.T_real, 1)}
                  <span className="ssc-result-unit">N·m</span>
                </div>
                <div className="ssc-result-subinfo">
                  <span>Banda esperada</span>
                  <strong>{fmt(results.T_min, 1)} – {fmt(results.T_max, 1)} N·m (Prueba ≥ {results.T_proofMin})</strong>
                </div>
              </div>
            )}

            <div className="ssc-result-card info">
              <div className="ssc-result-label">Modo de Falla Predicho</div>
              <div className={`ssc-badge ${results.failureSafe ? 'safe' : 'unsafe'}`}>
                {results.failureSafe ? '✓' : '✗'} {results.failureMode}
              </div>
              <div className="ssc-result-subinfo">
                <span>τ_corte: {results.tau} MPa</span>
                <strong>F_ciz/F_PO = {results.transitionRatio.toFixed(2)}</strong>
              </div>
            </div>
          </div>

          {/* Status Banner */}
          <div className={`ssc-status-banner ${results.status}`}>
            {results.status === 'accepted' && '✅ '}
            {results.status === 'warning' && '⚠️ '}
            {results.status === 'rejected' && '❌ '}
            {results.statusMessage}
          </div>

          {/* Test-Bench Setup Card */}
          <div className="ssc-result-card bench">
            <div className="ssc-result-label">Guía de Banco de Ensayo</div>
            <dl className="ssc-metrics-list">
              <div><dt>Ensayo</dt><dd>{results.testLabel}</dd></div>
              <div><dt>Celda de carga</dt><dd>0 – {results.loadCellKn} kN</dd></div>
              {isSheet ? (
                <div><dt>Mín. aceptación</dt><dd>≥ {fmt(results.F_acceptMin / 1000, 2)} kN ({results.F_acceptMin} N)</dd></div>
              ) : (
                <>
                  <div><dt>Torquímetro</dt><dd>{results.torqueWrenchRangeNm}</dd></div>
                  <div><dt>Torque prueba ({thread})</dt><dd>≥ {results.T_proofMin} N·m</dd></div>
                </>
              )}
              {results.F_boltShank && (
                <div><dt>Límite vástago ({boltClass})</dt><dd>{fmt(results.F_boltShank / 1000, 1)} kN</dd></div>
              )}
            </dl>
          </div>

          {/* Expert Mode: Custom Plant Acceptance Targets & Force Breakdown */}
          {expertMode && (
            <div className="ssc-result-card expert-targets">
              <div className="ssc-result-label">Especificación de Planta (Opcional)</div>
              <div className="ssc-input-grid">
                <div className="ssc-control-group compact">
                  <label htmlFor="ssc-target-f">Fuerza mín. (kN)</label>
                  <input id="ssc-target-f" type="number" className="ssc-input" min="0.1" step="0.1" placeholder={fmt((results.F_acceptMin ?? results.F_min) / 1000, 2)} value={customTargetForceKn} onChange={(e) => setCustomTargetForceKn(e.target.value)} />
                </div>
                {!isSheet && (
                  <div className="ssc-control-group compact">
                    <label htmlFor="ssc-target-t">Torque mín. (N·m)</label>
                    <input id="ssc-target-t" type="number" className="ssc-input" min="0.5" step="0.5" placeholder={String(results.T_proofMin)} value={customTargetTorqueNm} onChange={(e) => setCustomTargetTorqueNm(e.target.value)} />
                  </div>
                )}
              </div>
              <details className="ssc-details">
                <summary>Desglose analítico de fuerzas</summary>
                <dl className="ssc-metrics-list">
                  <div><dt>Arrancamiento chapa (F_PO)</dt><dd>{results.F_PO} N</dd></div>
                  <div><dt>Cizalladura interfaz (F_ciz)</dt><dd>{results.F_shear} N</dd></div>
                  <div><dt>Factor η combinado</dt><dd>{results.etaProduct.toFixed(2)}</dd></div>
                </dl>
              </details>
            </div>
          )}

          <div className="ssc-disclaimer">
            Ref: {results.testNorm}. Modelo analítico de baja incertidumbre para preparación de ensayos destructivos y control con torquímetro.
          </div>
        </section>
      </div>
    </div>
  );
};

export default SpotStrengthCalculator;
