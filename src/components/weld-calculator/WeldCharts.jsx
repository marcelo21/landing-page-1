import React from 'react';

const fmt = (value, digits = 1) => {
  if (!Number.isFinite(value)) return '—';
  return Number.isInteger(value) ? String(value) : Number(value).toFixed(digits).replace(/0+$/, '').replace(/\.$/, '');
};

/**
 * Interactive SVG Weldability Lobe Chart (Corriente vs. Tiempo)
 * Shows lower limit (pegado), upper limit (proyecciones), safe weldability zone,
 * iso-energy curve (E = cte), manual reference points, and live active operating point.
 */
export const WeldabilityLobeChart = ({ model, expertMode = false, onTradeoffChange }) => {
  if (!model?.lobe || !model?.active) {
    return (
      <div className="chart-empty">
        <p>Seleccione una configuración con cobertura para visualizar el gráfico de margen de soldabilidad.</p>
      </div>
    );
  }

  const { lobe, active } = model;
  const W = 440;
  const H = 260;
  const pad = { top: 24, right: 24, bottom: 44, left: 54 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const tSpan = Math.max(1e-6, lobe.timeMax - lobe.timeMin);
  const iSpan = Math.max(1e-6, lobe.currentMax - lobe.currentMin);

  const mapX = (t) => pad.left + ((t - lobe.timeMin) / tSpan) * plotW;
  const mapY = (i) => pad.top + plotH - ((i - lobe.currentMin) / iSpan) * plotH;

  const toPolyline = (pts) => pts.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.i).toFixed(1)}`).join(' ');

  // Safe polygon between lowerCurve and reversed upperCurve
  const safePolygon = [
    ...lobe.lowerCurve.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.i).toFixed(1)}`),
    ...[...lobe.upperCurve].reverse().map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.i).toFixed(1)}`),
  ].join(' ');

  // Expulsion zone polygon (above upperCurve to top edge)
  const expulsionPolygon = [
    ...lobe.upperCurve.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.i).toFixed(1)}`),
    `${(pad.left + plotW).toFixed(1)},${pad.top}`,
    `${pad.left},${pad.top}`,
  ].join(' ');

  // No-fusion zone polygon (below lowerCurve to bottom edge)
  const coldPolygon = [
    ...lobe.lowerCurve.map((p) => `${mapX(p.t).toFixed(1)},${mapY(p.i).toFixed(1)}`),
    `${(pad.left + plotW).toFixed(1)},${(pad.top + plotH).toFixed(1)}`,
    `${pad.left},${(pad.top + plotH).toFixed(1)}`,
  ].join(' ');

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => lobe.timeMin + f * tSpan);
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => lobe.currentMin + f * iSpan);

  const ax = mapX(active.time);
  const ay = mapY(active.current);

  const handleSvgClick = (event) => {
    if (!expertMode || !onTradeoffChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = ((event.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(pad.left, Math.min(pad.left + plotW, relX));
    // Left = faster (tradeoff 100), Right = slower/lower spatter (tradeoff 0)
    const fracFromLeft = (clampedX - pad.left) / plotW;
    const nextTradeoff = Math.round((1 - fracFromLeft) * 100);
    onTradeoffChange(Math.max(0, Math.min(100, nextTradeoff)));
  };

  return (
    <div className="weld-chart-wrapper">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`weld-chart-svg ${expertMode ? 'interactive' : ''}`}
        role="img"
        aria-label={`Gráfico de margen de soldabilidad: ${fmt(active.current)} ${lobe.unitY} en ${fmt(active.time)} ${lobe.unitX}`}
        onClick={handleSvgClick}
      >
        <title>Margen de soldabilidad (Corriente vs. Tiempo) y curva iso-energía</title>

        {/* Grid lines */}
        {xTicks.map((t, idx) => (
          <line key={`gx-${idx}`} x1={mapX(t)} y1={pad.top} x2={mapX(t)} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
        ))}
        {yTicks.map((i, idx) => (
          <line key={`gy-${idx}`} x1={pad.left} y1={mapY(i)} x2={pad.left + plotW} y2={mapY(i)} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="3 3" />
        ))}

        {/* Shaded zones */}
        <polygon points={expulsionPolygon} fill="#f7768e" fillOpacity="0.12" />
        <polygon points={coldPolygon} fill="#7aa2f7" fillOpacity="0.10" />
        <polygon points={safePolygon} fill="#9ece6a" fillOpacity="0.22" />

        {/* Zone labels */}
        <text x={pad.left + plotW - 6} y={pad.top + 14} textAnchor="end" fontSize="9.5" fill="#f7768e" fontWeight="600">
          Proyecciones / Expulsión
        </text>
        <text x={pad.left + 8} y={pad.top + plotH - 8} textAnchor="start" fontSize="9.5" fill="#7aa2f7" fontWeight="600">
          Falta de fusión / Pegado
        </text>

        {/* Boundary curves */}
        <polyline points={toPolyline(lobe.upperCurve)} fill="none" stroke="#f7768e" strokeWidth="2" />
        <polyline points={toPolyline(lobe.lowerCurve)} fill="none" stroke="#7aa2f7" strokeWidth="2" />

        {/* Iso-Energy Curve */}
        <polyline points={toPolyline(lobe.isoCurve)} fill="none" stroke="var(--primary-color, #F58220)" strokeWidth="2" strokeDasharray="5 3" />

        {/* Reference points (e.g. A, B, C) */}
        {lobe.referencePoints.map((pt, idx) => {
          const rx = mapX(pt.t);
          const ry = mapY(pt.i);
          if (rx < pad.left - 2 || rx > pad.left + plotW + 2) return null;
          return (
            <g key={`ref-${idx}`}>
              <circle cx={rx} cy={ry} r="3.5" fill="var(--bg-surface, #fff)" stroke="currentColor" strokeWidth="1.5" />
              <text x={rx} y={ry - 7} textAnchor="middle" fontSize="9" fill="currentColor" fontWeight="600">
                {pt.label}
              </text>
            </g>
          );
        })}

        {/* Active Operating Point Crosshairs */}
        <line x1={ax} y1={ay} x2={ax} y2={pad.top + plotH} stroke="var(--primary-color, #F58220)" strokeWidth="1.2" strokeDasharray="3 2" />
        <line x1={pad.left} y1={ay} x2={ax} y2={ay} stroke="var(--primary-color, #F58220)" strokeWidth="1.2" strokeDasharray="3 2" />

        {/* Active Point Marker */}
        <circle cx={ax} cy={ay} r="8" fill="var(--primary-color, #F58220)" fillOpacity="0.22" />
        <circle cx={ax} cy={ay} r="4.5" fill="var(--primary-color, #F58220)" stroke="#fff" strokeWidth="1.5" />

        {/* Live Badge */}
        <g transform={`translate(${Math.min(pad.left + plotW - 92, Math.max(pad.left + 4, ax - 44))}, ${Math.max(pad.top + 4, ay - 28)})`}>
          <rect width="88" height="19" rx="4" fill="var(--primary-color, #F58220)" />
          <text x="44" y="13" textAnchor="middle" fontSize="9.5" fill="#fff" fontWeight="700">
            {fmt(active.current)} {lobe.unitY} · {fmt(active.time)} {lobe.unitX}
          </text>
        </g>

        {/* Axes */}
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.45" />
        <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke="currentColor" strokeOpacity="0.45" />

        {/* X Axis Ticks */}
        {xTicks.map((t, idx) => (
          <text key={`xt-${idx}`} x={mapX(t)} y={pad.top + plotH + 15} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.8">
            {fmt(t, 1)}
          </text>
        ))}
        <text x={pad.left + plotW / 2} y={H - 8} textAnchor="middle" fontSize="10.5" fill="currentColor" fontWeight="600">
          Tiempo de soldadura ({lobe.unitX}) {expertMode ? '← Más rápida | Menor proyecciones →' : ''}
        </text>

        {/* Y Axis Ticks */}
        {yTicks.map((i, idx) => (
          <text key={`yt-${idx}`} x={pad.left - 7} y={mapY(i) + 3} textAnchor="end" fontSize="10" fill="currentColor" opacity="0.8">
            {fmt(i, lobe.unitY === 'A' ? 0 : 1)}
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
          Corriente ({lobe.unitY})
        </text>
      </svg>

      <div className="chart-legend">
        <span><i className="legend-dot safe" /> Margen seguro</span>
        <span><i className="legend-line iso" /> Curva iso-energía (E = cte)</span>
        <span><i className="legend-dot active" /> Punto activo</span>
      </div>
      {expertMode && (
        <p className="chart-hint">Tip Experto: haga clic en el gráfico o use el deslizador para moverse sobre la curva de igual energía.</p>
      )}
    </div>
  );
};

/**
 * Weld Cycle Timing Diagram (Apriete -> Soldadura / Pulsos -> Mantenimiento / Forja)
 * Also supports Tucker Drawn-Arc sequence (Contacto -> Elevación -> Arco -> Inmersión).
 */
export const WeldCycleChart = ({ mode, option, active }) => {
  if (!option) {
    return (
      <div className="chart-empty">
        <p>Sin ciclo activo para graficar.</p>
      </div>
    );
  }

  const W = 440;
  const H = 200;
  const pad = { top: 24, right: 20, bottom: 38, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  if (mode === 'tucker') {
    const timeMs = active?.time ?? option.timeMs ?? 30;
    const currentA = active?.current ?? option.currentA ?? 750;
    const liftMm = option.liftMm ?? 1.2;
    const plungeMm = option.plungeMm ?? 2.0;

    // 4 phases: Contact (0-18%), Lift + Arc (18-68%), Plunge (68-82%), Solidify (82-100%)
    const x0 = pad.left;
    const x1 = pad.left + plotW * 0.18;
    const x2 = pad.left + plotW * 0.25;
    const x3 = pad.left + plotW * 0.68;
    const x4 = pad.left + plotW * 0.78;
    const x5 = pad.left + plotW;

    const baseLine = pad.top + plotH * 0.88;
    const midLine = pad.top + plotH * 0.52;
    const highLine = pad.top + plotH * 0.16;

    return (
      <div className="weld-chart-wrapper">
        <svg viewBox={`0 0 ${W} ${H}`} className="weld-chart-svg" role="img" aria-label="Diagrama de ciclo Tucker">
          <title>Ciclo de soldadura Tucker (Arco estirado de ciclo corto)</title>

          {/* Phase dividers */}
          {[x1, x3, x4].map((x, idx) => (
            <line key={idx} x1={x} y1={pad.top} x2={x} y2={baseLine} stroke="currentColor" strokeOpacity="0.15" strokeDasharray="3 3" />
          ))}

          {/* Arc Current Pulse */}
          <polygon
            points={`${x1},${baseLine} ${x1},${highLine} ${x3},${highLine} ${x3},${baseLine}`}
            fill="var(--primary-color, #F58220)"
            fillOpacity="0.22"
            stroke="var(--primary-color, #F58220)"
            strokeWidth="2"
          />

          {/* Stud Lift / Plunge Position Curve */}
          <polyline
            points={`${x0},${midLine} ${x1},${midLine} ${x2},${pad.top + plotH * 0.28} ${x3},${pad.top + plotH * 0.28} ${x4},${pad.top + plotH * 0.78} ${x5},${pad.top + plotH * 0.78}`}
            fill="none"
            stroke="#9ece6a"
            strokeWidth="2.5"
          />

          {/* Labels */}
          <text x={(x0 + x1) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="currentColor">Contacto</text>
          <text x={(x1 + x3) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="var(--primary-color, #F58220)" fontWeight="700">
            Arco ({timeMs} ms)
          </text>
          <text x={(x3 + x4) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="#9ece6a" fontWeight="600">Inmersión</text>
          <text x={(x4 + x5) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="currentColor">Solidif.</text>

          <text x={(x1 + x3) / 2} y={highLine - 6} textAnchor="middle" fontSize="10" fill="var(--primary-color, #F58220)" fontWeight="700">
            I = {currentA} A · Lift {liftMm} mm
          </text>
          <text x={x4 + 6} y={pad.top + plotH * 0.72} textAnchor="start" fontSize="9.5" fill="#9ece6a" fontWeight="600">
            Plunge {plungeMm} mm
          </text>

          <line x1={pad.left} y1={baseLine} x2={x5} y2={baseLine} stroke="currentColor" strokeOpacity="0.4" />
        </svg>
        <div className="chart-legend">
          <span><i className="legend-dot active" /> Corriente de arco (A)</span>
          <span><i className="legend-dot safe" /> Posición del perno (Lift / Plunge)</span>
        </div>
      </div>
    );
  }

  // Resistance welding cycle (Spot / Projection)
  const currentKa = active?.current ?? option.currentKa ?? 10;
  const forceKn = active?.forceKn ?? option.forceKn ?? 3;
  const timeObj = option.time ?? {};
  const pulses = timeObj.pulses && timeObj.pulses > 1 ? timeObj.pulses : 1;
  const weldCycles = active?.time ?? (timeObj.pulses ? timeObj.pulses * timeObj.hotCycles : (typeof timeObj.cycles === 'number' ? timeObj.cycles : 10));
  const holdMult = timeObj.holdMultiplier ?? 1;

  const baseLine = pad.top + plotH * 0.88;
  const forceY = pad.top + plotH * 0.34;
  const currentY = pad.top + plotH * 0.16;

  const xStart = pad.left;
  const xSqueezeEnd = pad.left + plotW * 0.22;
  const xWeldEnd = pad.left + plotW * 0.68;
  const xHoldEnd = pad.left + plotW * 0.90;
  const xEnd = pad.left + plotW;

  const weldWidth = xWeldEnd - xSqueezeEnd;
  const pulseBlocks = [];
  if (pulses === 1) {
    pulseBlocks.push({ x1: xSqueezeEnd, x2: xWeldEnd });
  } else {
    const gap = Math.min(8, weldWidth / (pulses * 3));
    const blockW = (weldWidth - gap * (pulses - 1)) / pulses;
    for (let p = 0; p < pulses; p++) {
      const bx1 = xSqueezeEnd + p * (blockW + gap);
      pulseBlocks.push({ x1: bx1, x2: bx1 + blockW });
    }
  }

  return (
    <div className="weld-chart-wrapper">
      <svg viewBox={`0 0 ${W} ${H}`} className="weld-chart-svg" role="img" aria-label="Diagrama de ciclo de soldadura por resistencia">
        <title>Ciclo de soldadura: Apriete, Soldadura y Mantenimiento</title>

        {/* Phase dividers */}
        {[xSqueezeEnd, xWeldEnd, xHoldEnd].map((x, idx) => (
          <line key={idx} x1={x} y1={pad.top} x2={x} y2={baseLine} stroke="currentColor" strokeOpacity="0.15" strokeDasharray="3 3" />
        ))}

        {/* Current pulse(s) */}
        {pulseBlocks.map((b, idx) => (
          <polygon
            key={idx}
            points={`${b.x1},${baseLine} ${b.x1},${currentY} ${b.x2},${currentY} ${b.x2},${baseLine}`}
            fill="var(--primary-color, #F58220)"
            fillOpacity="0.22"
            stroke="var(--primary-color, #F58220)"
            strokeWidth="2"
          />
        ))}

        {/* Electrode Force Envelope */}
        <polyline
          points={`${xStart},${baseLine} ${xStart + 16},${forceY} ${xHoldEnd},${forceY} ${xHoldEnd + 14},${baseLine} ${xEnd},${baseLine}`}
          fill="none"
          stroke="#9ece6a"
          strokeWidth="2.5"
        />

        {/* Labels */}
        <text x={(xStart + xSqueezeEnd) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="currentColor">Apriete</text>
        <text x={(xSqueezeEnd + xWeldEnd) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="var(--primary-color, #F58220)" fontWeight="700">
          Soldadura ({fmt(weldCycles)} c{pulses > 1 ? ` · ${pulses}p` : ''})
        </text>
        <text x={(xWeldEnd + xHoldEnd) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9.5" fill="#9ece6a" fontWeight="600">
          Forja{holdMult > 1 ? ` ×${fmt(holdMult)}` : ''}
        </text>
        <text x={(xHoldEnd + xEnd) / 2} y={baseLine + 16} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.7">Fin</text>

        <text x={(xSqueezeEnd + xWeldEnd) / 2} y={currentY - 6} textAnchor="middle" fontSize="10" fill="var(--primary-color, #F58220)" fontWeight="700">
          I = {fmt(currentKa, 2)} kA
        </text>
        <text x={xStart + 22} y={forceY - 6} textAnchor="start" fontSize="9.5" fill="#9ece6a" fontWeight="600">
          F = {fmt(forceKn, 2)} kN
        </text>

        <line x1={pad.left} y1={baseLine} x2={xEnd} y2={baseLine} stroke="currentColor" strokeOpacity="0.4" />
      </svg>
      <div className="chart-legend">
        <span><i className="legend-dot active" /> Corriente de soldadura (kA)</span>
        <span><i className="legend-dot safe" /> Fuerza de electrodos (kN)</span>
      </div>
    </div>
  );
};
