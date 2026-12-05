import React from 'react';
import { calculateFastenerStrength, calculateSheetStrength } from './spotStrengthEngine.js';

const fmt = (v, digits = 1) => (Number.isFinite(v) ? Number(v).toFixed(digits).replace(/0+$/, '').replace(/\.$/, '') : '—');

/**
 * StrengthCurveChart
 * Plots Breaking Force (kN) vs. Nugget Diameter (Sheet+Sheet) or vs. Sheet Thickness (Nut/Bolt)
 * including the low-uncertainty band [F_min, F_max] and acceptance thresholds.
 */
export const StrengthCurveChart = ({ params, results }) => {
  const isSheet = results.jointMode === 'sheet';
  const W = 440;
  const H = 250;
  const pad = { top: 24, right: 24, bottom: 42, left: 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const samples = [];
  const xMin = isSheet ? 2.0 : 0.6;
  const xMax = isSheet ? 10.0 : 4.0;
  const steps = 20;

  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const sim = isSheet
      ? calculateSheetStrength({ ...params, diameter: x })
      : calculateFastenerStrength({ ...params, thickness: x });
    samples.push({
      x,
      yNom: sim.F_real / 1000,
      yMin: sim.F_min / 1000,
      yMax: sim.F_max / 1000,
    });
  }

  const maxY = Math.max(...samples.map((s) => s.yMax), results.F_max / 1000, 1) * 1.12;
  const mapX = (x) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;
  const mapY = (y) => pad.top + plotH - (y / maxY) * plotH;

  const bandPolygon = [
    ...samples.map((s) => `${mapX(s.x).toFixed(1)},${mapY(s.yMin).toFixed(1)}`),
    ...[...samples].reverse().map((s) => `${mapX(s.x).toFixed(1)},${mapY(s.yMax).toFixed(1)}`),
  ].join(' ');

  const nomLine = samples.map((s) => `${mapX(s.x).toFixed(1)},${mapY(s.yNom).toFixed(1)}`).join(' ');

  const activeX = isSheet ? Math.max(xMin, Math.min(xMax, params.diameter)) : Math.max(xMin, Math.min(xMax, params.thickness));
  const activeY = results.F_real / 1000;
  const ax = mapX(activeX);
  const ay = mapY(activeY);

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => xMin + f * (xMax - xMin));
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);

  return (
    <div className="ssc-chart-wrapper">
      <svg viewBox={`0 0 ${W} ${H}`} className="ssc-chart-svg" role="img" aria-label="Curva de fuerza de rotura y banda de incertidumbre">
        <title>Curva de fuerza de rotura con banda de certidumbre</title>

        {/* Grid */}
        {xTicks.map((x, idx) => (
          <line key={`gx-${idx}`} x1={mapX(x)} y1={pad.top} x2={mapX(x)} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
        ))}
        {yTicks.map((y, idx) => (
          <line key={`gy-${idx}`} x1={pad.left} y1={mapY(y)} x2={pad.left + plotW} y2={mapY(y)} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
        ))}

        {/* Uncertainty Band */}
        <polygon points={bandPolygon} fill="#9ece6a" fillOpacity="0.22" />

        {/* Nominal Curve */}
        <polyline points={nomLine} fill="none" stroke="var(--primary-color, #F58220)" strokeWidth="2.5" />

        {/* AWS d_min marker (Sheet+Sheet) */}
        {isSheet && results.dMin >= xMin && results.dMin <= xMax && (
          <g>
            <line x1={mapX(results.dMin)} y1={pad.top} x2={mapX(results.dMin)} y2={pad.top + plotH} stroke="#7aa2f7" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x={mapX(results.dMin) + 4} y={pad.top + 12} fontSize="9.5" fill="#7aa2f7" fontWeight="600">
              d_min = {fmt(results.dMin, 2)} mm
            </text>
          </g>
        )}

        {/* Active Crosshairs */}
        <line x1={ax} y1={ay} x2={ax} y2={pad.top + plotH} stroke="var(--primary-color, #F58220)" strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1={pad.left} y1={ay} x2={ax} y2={ay} stroke="var(--primary-color, #F58220)" strokeWidth="1.2" strokeDasharray="3 2" />

        {/* Active Point */}
        <circle cx={ax} cy={ay} r="8" fill="var(--primary-color, #F58220)" fillOpacity="0.22" />
        <circle cx={ax} cy={ay} r="4.5" fill="var(--primary-color, #F58220)" stroke="#fff" strokeWidth="1.5" />

        {/* Live Badge */}
        <g transform={`translate(${Math.min(pad.left + plotW - 96, Math.max(pad.left + 4, ax - 48))}, ${Math.max(pad.top + 4, ay - 28)})`}>
          <rect width="96" height="19" rx="4" fill="var(--primary-color, #F58220)" />
          <text x="48" y="13" textAnchor="middle" fontSize="9.5" fill="#fff" fontWeight="700">
            {fmt(activeY, 2)} kN (±{results.uncertaintyPct}%)
          </text>
        </g>

        {/* Axes */}
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.45" />
        <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.45" />

        {/* Ticks */}
        {xTicks.map((x, idx) => (
          <text key={`xt-${idx}`} x={mapX(x)} y={pad.top + plotH + 15} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.8">
            {fmt(x, 1)}
          </text>
        ))}
        <text x={pad.left + plotW / 2} y={H - 8} textAnchor="middle" fontSize="10.5" fill="currentColor" fontWeight="600">
          {isSheet ? 'Diámetro de botón d (mm)' : 'Espesor de chapa base t (mm)'}
        </text>

        {yTicks.map((y, idx) => (
          <text key={`yt-${idx}`} x={pad.left - 7} y={mapY(y) + 3} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.8">
            {fmt(y, 1)}
          </text>
        ))}
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          fontSize="10.5"
          fill="currentColor"
          fontWeight="600"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
        >
          Fuerza de rotura (kN)
        </text>
      </svg>

      <div className="ssc-chart-legend">
        <span><i className="ssc-legend-dot safe" /> Banda de certidumbre (±{results.uncertaintyPct}%)</span>
        <span><i className="ssc-legend-dot active" /> Curva nominal</span>
      </div>
    </div>
  );
};

/**
 * TestAcceptanceChart
 * Visualizes the expected test window [Min .. Nominal .. Max] vs. Acceptance Threshold
 * for both Force (kN) and Torque (N·m when in Nut/Bolt mode).
 */
export const TestAcceptanceChart = ({ results, customTargetForceKn, customTargetTorqueNm }) => {
  const isFastener = results.jointMode !== 'sheet';
  const fMinKn = results.F_min / 1000;
  const fNomKn = results.F_real / 1000;
  const fMaxKn = results.F_max / 1000;
  const fTargetKn = Number.isFinite(customTargetForceKn) && customTargetForceKn > 0
    ? customTargetForceKn
    : (results.F_acceptMin ? results.F_acceptMin / 1000 : fMinKn * 0.85);

  const renderBar = ({ title, unit, minVal, nomVal, maxVal, thresholdVal, thresholdLabel }) => {
    const scaleMax = Math.max(maxVal, thresholdVal, 1) * 1.2;
    const pct = (v) => `${Math.max(0, Math.min(100, (v / scaleMax) * 100)).toFixed(1)}%`;
    const passes = minVal >= thresholdVal;

    return (
      <div className="ssc-acceptance-row">
        <div className="ssc-acceptance-header">
          <span>{title}</span>
          <strong className={passes ? 'text-safe' : 'text-warn'}>
            {passes ? '✓ Supera umbral' : '⚠ Revisar margen'}
          </strong>
        </div>
        <div className="ssc-bar-track">
          {/* Expected scatter band */}
          <div
            className="ssc-bar-band"
            style={{ left: pct(minVal), width: `calc(${pct(maxVal)} - ${pct(minVal)})` }}
          />
          {/* Nominal marker */}
          <div className="ssc-bar-nominal" style={{ left: pct(nomVal) }} />
          {/* Acceptance threshold line */}
          <div className="ssc-bar-threshold" style={{ left: pct(thresholdVal) }} />
        </div>
        <div className="ssc-acceptance-meta">
          <span>Esperado: <strong>{fmt(minVal, 2)} – {fmt(maxVal, 2)} {unit}</strong> (nom. {fmt(nomVal, 2)})</span>
          <span>{thresholdLabel}: <strong>{fmt(thresholdVal, 2)} {unit}</strong></span>
        </div>
      </div>
    );
  };

  return (
    <div className="ssc-acceptance-panel">
      <h4>Banda de Certidumbre para Ensayo</h4>
      <p className="ssc-control-help">
        Rango esperado con dispersión ±{results.uncertaintyPct}% frente al criterio mínimo de aceptación ({results.testNorm}).
      </p>

      {renderBar({
        title: isFastener ? 'Ensayo Axial (Arrancamiento / Push-Out)' : `Ensayo ${results.testLabel}`,
        unit: 'kN',
        minVal: fMinKn,
        nomVal: fNomKn,
        maxVal: fMaxKn,
        thresholdVal: fTargetKn,
        thresholdLabel: 'Mín. aceptación',
      })}

      {isFastener && renderBar({
        title: `Ensayo de Torque con Torquímetro (${results.thread})`,
        unit: 'N·m',
        minVal: results.T_min,
        nomVal: results.T_real,
        maxVal: results.T_max,
        thresholdVal: Number.isFinite(customTargetTorqueNm) && customTargetTorqueNm > 0 ? customTargetTorqueNm : results.T_proofMin,
        thresholdLabel: 'Torque prueba',
      })}

      <div className="ssc-bench-summary">
        <div>
          <span>Celda de carga sugerida</span>
          <strong>0 – {results.loadCellKn} kN</strong>
        </div>
        {isFastener && (
          <div>
            <span>Torquímetro sugerido</span>
            <strong>{results.torqueWrenchRangeNm}</strong>
          </div>
        )}
      </div>
    </div>
  );
};
