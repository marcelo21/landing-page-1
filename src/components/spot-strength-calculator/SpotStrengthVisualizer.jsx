import React from 'react';

const getStrokeColor = (hex = '#555555') => {
  const clean = hex.startsWith('#') && hex.length === 7 ? hex : '#555555';
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 128 ? '#333333' : '#cccccc';
};

/**
 * SpotStrengthVisualizer
 * Interactive SVG test-setup visualizer for:
 * - Sheet + Sheet (Lap-Shear, Cross-Tension, Peel) with corrected ratio gauge & clean labels
 * - Sheet + Nut (2/3/4 Spherical/Elongated or Annular) with Axial Push-Out + Torque arrows
 * - Sheet + Bolt (2/3 Spherical/Elongated or Annular) with Axial Pull/Push + Torque arrows
 */
const SpotStrengthVisualizer = ({
  jointMode = 'sheet',
  diameter = 5,
  thickness = 1.5,
  numSheets = 2,
  testType = 'shear',
  thread = 'M6',
  projectionShape = 'Esférica',
  projectionCount = 3,
  materialColor = '#555555',
  results,
}) => {
  const width = 500;
  const height = 340;
  const cx = width / 2 + 12;
  const cy = height / 2;

  const safeColor = '#9ece6a';
  const unsafeColor = '#f7768e';
  const accentColor = results.failureSafe ? safeColor : unsafeColor;
  const strokeCol = getStrokeColor(materialColor);

  // Corrected ratio gauge: transitionRatio = F_shear / F_PO (>= 1.0 is safe pull-out)
  const gaugeX = 32;
  const gaugeW = 16;
  const gaugeH = 140;
  const gaugeY = cy - gaugeH / 2;
  const clampedRatio = Math.min(Math.max(results.transitionRatio ?? 0, 0), 2.0);
  const gaugeFill = (clampedRatio / 2.0) * gaugeH;

  const renderHexHead = (x, y, w, h) => {
    const q = w / 4;
    return (
      <g>
        <path d={`M ${x} ${y + h * 0.1} L ${x + q} ${y} L ${x + q} ${y + h} L ${x} ${y + h} Z`} fill="url(#ssc-steelDark)" stroke="#333" strokeWidth="0.8" />
        <path d={`M ${x + q} ${y} L ${x + w - q} ${y} L ${x + w - q} ${y + h} L ${x + q} ${y + h} Z`} fill="url(#ssc-steelLight)" stroke="#333" strokeWidth="0.8" />
        <path d={`M ${x + w - q} ${y} L ${x + w} ${y + h * 0.1} L ${x + w} ${y + h} L ${x + w - q} ${y + h} Z`} fill="url(#ssc-steelDark)" stroke="#333" strokeWidth="0.8" />
      </g>
    );
  };

  const renderSheetJoint = () => {
    const scale = 16;
    const tPx = Math.max(thickness * scale, 14);
    const dPx = Math.max(diameter * scale * 0.65, 22);
    const nuggetRy = tPx * 0.52;
    const n = numSheets === 3 ? 3 : 2;
    const totalH = tPx * n;
    const startY = cy - totalH / 2;
    const sheetW = 220;

    return (
      <g>
        {/* Sheets */}
        {Array.from({ length: n }).map((_, i) => (
          <g key={i}>
            <rect
              x={cx - sheetW / 2}
              y={startY + i * tPx}
              width={sheetW}
              height={tPx}
              fill={materialColor}
              stroke={strokeCol}
              strokeWidth="1"
              style={{ transition: 'all 0.3s ease' }}
            />
            <rect
              x={cx - sheetW / 2}
              y={startY + i * tPx}
              width={sheetW}
              height={tPx}
              fill="url(#ssc-steelHatch)"
            />
          </g>
        ))}

        {/* Clean Thickness Label (top-right, no arrow overlap) */}
        <text x={cx + sheetW / 2} y={startY - 8} textAnchor="end" fill="currentColor" fontSize="10.5" fontWeight="600" opacity="0.8">
          N = {n} · t = {thickness} mm
        </text>

        {/* Nuggets */}
        {Array.from({ length: n - 1 }).map((_, i) => (
          <g key={`nugget-${i}`}>
            <ellipse
              cx={cx}
              cy={startY + (i + 1) * tPx}
              rx={dPx * 0.78}
              ry={nuggetRy * 1.35}
              fill="url(#ssc-heatGrad)"
              opacity="0.22"
            />
            <ellipse
              cx={cx}
              cy={startY + (i + 1) * tPx}
              rx={dPx / 2}
              ry={nuggetRy}
              fill="url(#ssc-nuggetGrad)"
              stroke={accentColor}
              strokeWidth="1.5"
            />
          </g>
        ))}

        {/* Force Arrows depending on test type */}
        {testType === 'cross' ? (
          <g>
            <line x1={cx} y1={startY - 6} x2={cx} y2={startY - 40} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
            <text x={cx + 8} y={startY - 26} fill="#F58220" fontSize="10.5" fontWeight="700">F_cruz</text>
            <line x1={cx} y1={startY + totalH + 6} x2={cx} y2={startY + totalH + 40} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
          </g>
        ) : testType === 'peel' ? (
          <g>
            <line x1={cx - sheetW / 2 + 12} y1={startY} x2={cx - sheetW / 2 + 12} y2={startY - 38} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
            <text x={cx - sheetW / 2 + 20} y={startY - 24} fill="#F58220" fontSize="10.5" fontWeight="700">F_peel</text>
            <line x1={cx - sheetW / 2 + 12} y1={startY + totalH} x2={cx - sheetW / 2 + 12} y2={startY + totalH + 38} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
          </g>
        ) : (
          <g>
            {/* Lap-Shear left & right arrows (cleanly outside sheet edges) */}
            <line x1={cx - sheetW / 2 - 42} y1={startY + tPx / 2} x2={cx - sheetW / 2 - 6} y2={startY + tPx / 2} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
            <text x={cx - sheetW / 2 - 48} y={startY + tPx / 2 + 4} textAnchor="end" fill="#F58220" fontSize="10.5" fontWeight="700">F</text>

            <line x1={cx + sheetW / 2 + 42} y1={startY + totalH - tPx / 2} x2={cx + sheetW / 2 + 6} y2={startY + totalH - tPx / 2} stroke="#F58220" strokeWidth="2.5" markerEnd="url(#ssc-arrowOrange)" />
            <text x={cx + sheetW / 2 + 48} y={startY + totalH - tPx / 2 + 4} textAnchor="start" fill="#F58220" fontSize="10.5" fontWeight="700">F</text>
          </g>
        )}

        {/* Diameter dimension */}
        <g>
          <line x1={cx - dPx / 2} y1={startY + totalH + 18} x2={cx + dPx / 2} y2={startY + totalH + 18} stroke="currentColor" strokeOpacity="0.6" />
          <line x1={cx - dPx / 2} y1={startY + totalH + 13} x2={cx - dPx / 2} y2={startY + totalH + 23} stroke="currentColor" strokeOpacity="0.6" />
          <line x1={cx + dPx / 2} y1={startY + totalH + 13} x2={cx + dPx / 2} y2={startY + totalH + 23} stroke="currentColor" strokeOpacity="0.6" />
          <text x={cx} y={startY + totalH + 35} textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700">
            d = {diameter} mm
          </text>
          <text x={cx} y={startY + totalH + 50} textAnchor="middle" fill={accentColor} fontSize="9.5" fontWeight="600">
            d_min (AWS) = {results.dMin?.toFixed(2)} mm
          </text>
        </g>
      </g>
    );
  };

  const renderFastenerJoint = () => {
    const tPx = Math.max(12, Math.min(36, thickness * 14));
    const sheetY = cy + 16;
    const sheetW = 240;
    const mNum = parseInt(thread.replace('M', ''), 10) || 6;
    const headW = Math.max(46, Math.min(92, mNum * 9.5));
    const headH = Math.max(24, Math.min(44, mNum * 4.5));
    const threadW = headW * 0.52;
    const shankH = 62;
    const isBolt = jointMode === 'bolt';

    return (
      <g>
        {/* Sheet */}
        <rect x={cx - sheetW / 2} y={sheetY} width={sheetW} height={tPx} fill={materialColor} stroke={strokeCol} strokeWidth="1" />
        <rect x={cx - sheetW / 2} y={sheetY} width={sheetW} height={tPx} fill="url(#ssc-steelHatch)" />

        {/* Sheet hole lines */}
        <line x1={cx - threadW / 2} y1={sheetY} x2={cx - threadW / 2} y2={sheetY + tPx} stroke={strokeCol} strokeDasharray="3 2" opacity="0.55" />
        <line x1={cx + threadW / 2} y1={sheetY} x2={cx + threadW / 2} y2={sheetY + tPx} stroke={strokeCol} strokeDasharray="3 2" opacity="0.55" />

        {/* Bolt Shank if Bolt */}
        {isBolt && (
          <g>
            <rect x={cx - threadW / 2} y={sheetY + tPx} width={threadW} height={shankH} rx="2" fill="url(#ssc-steelLight)" stroke="#333" strokeWidth="1" />
            {Array.from({ length: 6 }).map((_, i) => (
              <line key={i} x1={cx - threadW / 2} y1={sheetY + tPx + 9 + i * 8} x2={cx + threadW / 2} y2={sheetY + tPx + 12 + i * 8} stroke="rgba(0,0,0,0.35)" strokeWidth="1" />
            ))}
          </g>
        )}

        {/* Hex Head (Nut or Bolt) */}
        {renderHexHead(cx - headW / 2, sheetY - headH, headW, headH)}

        {/* Projections at interface */}
        {projectionShape === 'Anular' ? (
          <ellipse cx={cx} cy={sheetY} rx={headW * 0.38} ry={4.5} fill="none" stroke={accentColor} strokeWidth="3" />
        ) : (
          <g>
            {Array.from({ length: Math.max(2, Math.min(4, projectionCount)) }).map((_, idx, all) => {
              const spacing = all.length === 2 ? headW * 0.48 : (all.length === 4 ? headW * 0.22 : headW * 0.30);
              const px = cx + (idx - (all.length - 1) / 2) * spacing;
              if (projectionShape === 'Alargada') {
                return <rect key={idx} x={px - 6} y={sheetY - 3} width={12} height={6} rx={3} fill={accentColor} stroke="#222" strokeWidth="0.8" />;
              }
              return <circle key={idx} cx={px} cy={sheetY} r={4} fill={accentColor} stroke="#222" strokeWidth="0.8" />;
            })}
          </g>
        )}

        {/* Axial Push-Out / Pull-Out Force Arrow */}
        <line
          x1={cx}
          y1={sheetY - headH - 42}
          x2={cx}
          y2={sheetY - headH - 6}
          stroke="#F58220"
          strokeWidth="2.5"
          markerEnd="url(#ssc-arrowOrange)"
        />
        <text x={cx + 10} y={sheetY - headH - 22} fill="#F58220" fontSize="10.5" fontWeight="700">
          F_axial ({(results.F_real / 1000).toFixed(2)} kN)
        </text>

        {/* Torque Wrench Curved Indicator */}
        <path
          d={`M ${cx - headW * 0.65} ${sheetY - headH * 0.5} A ${headW * 0.72} 14 0 0 1 ${cx + headW * 0.65} ${sheetY - headH * 0.5}`}
          fill="none"
          stroke="#7aa2f7"
          strokeWidth="2"
          strokeDasharray="4 2"
        />
        <text x={cx + headW * 0.68} y={sheetY - headH * 0.5 + 4} fill="#7aa2f7" fontSize="10" fontWeight="700">
          T = {results.T_real} N·m
        </text>

        {/* Labels */}
        <text x={cx - sheetW / 2} y={sheetY + tPx + 18} textAnchor="start" fill="currentColor" fontSize="10.5" fontWeight="600" opacity="0.8">
          Chapa t = {thickness} mm
        </text>
        <text x={cx + sheetW / 2} y={sheetY + tPx + 18} textAnchor="end" fill="currentColor" fontSize="10.5" fontWeight="600" opacity="0.8">
          {thread} · {projectionShape === 'Anular' ? 'Anular 360°' : `${projectionCount} proy. ${projectionShape.toLowerCase()}`}
        </text>
      </g>
    );
  };

  return (
    <svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid meet"
      style={{ color: 'var(--text-color)' }}
      role="img"
      aria-label={`Esquema de ensayo para ${jointMode === 'sheet' ? 'Chapa + Chapa' : (jointMode === 'nut' ? 'Chapa + Tuerca' : 'Chapa + Tornillo')}`}
    >
      <defs>
        <radialGradient id="ssc-heatGrad">
          <stop offset="0%" stopColor="#ff4d4d" />
          <stop offset="50%" stopColor="#ff9933" />
          <stop offset="100%" stopColor="rgba(255,153,51,0)" />
        </radialGradient>
        <radialGradient id="ssc-nuggetGrad">
          <stop offset="0%" stopColor={accentColor} stopOpacity="0.9" />
          <stop offset="70%" stopColor={accentColor} stopOpacity="0.4" />
          <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ssc-gaugeGrad" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor="#f7768e" />
          <stop offset="50%" stopColor="#e0af68" />
          <stop offset="100%" stopColor="#9ece6a" />
        </linearGradient>
        <linearGradient id="ssc-steelLight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#888" />
          <stop offset="50%" stopColor="#e0e0e0" />
          <stop offset="100%" stopColor="#888" />
        </linearGradient>
        <linearGradient id="ssc-steelDark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#555" />
          <stop offset="50%" stopColor="#999" />
          <stop offset="100%" stopColor="#555" />
        </linearGradient>
        <pattern id="ssc-steelHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke={strokeCol} strokeWidth="0.5" strokeOpacity="0.15" />
        </pattern>
        <pattern id="ssc-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />
        </pattern>
        <marker id="ssc-arrowOrange" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#F58220" />
        </marker>
      </defs>

      <rect width="100%" height="100%" fill="url(#ssc-grid)" />

      {/* Top Failure Mode Pill */}
      <g>
        <rect
          x={cx - 105}
          y={16}
          width={210}
          height={24}
          rx="12"
          fill={results.failureSafe ? 'rgba(158,206,106,0.14)' : 'rgba(247,118,142,0.14)'}
          stroke={accentColor}
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        <text x={cx} y={32} textAnchor="middle" fill={accentColor} fontSize="10.5" fontWeight="700">
          {results.failureSafe ? '✓ ' : '✗ '}{results.failureMode}
        </text>
      </g>

      {/* Corrected Transition Ratio Gauge (F_ciz / F_PO >= 1.0 = Pull-Out Safe) */}
      <g>
        <rect x={gaugeX} y={gaugeY} width={gaugeW} height={gaugeH} rx="4" fill="none" stroke="currentColor" strokeOpacity="0.22" />
        <rect
          x={gaugeX + 2}
          y={gaugeY + gaugeH - gaugeFill + 2}
          width={gaugeW - 4}
          height={Math.max(gaugeFill - 4, 0)}
          rx="3"
          fill="url(#ssc-gaugeGrad)"
          opacity="0.85"
          style={{ transition: 'all 0.35s ease' }}
        />
        <line x1={gaugeX - 4} y1={gaugeY + gaugeH / 2} x2={gaugeX + gaugeW + 4} y2={gaugeY + gaugeH / 2} stroke="currentColor" strokeOpacity="0.4" strokeDasharray="3 2" />
        <text x={gaugeX + gaugeW / 2} y={gaugeY - 8} textAnchor="middle" fill="currentColor" fontSize="8.5" fontWeight="600" opacity="0.7">
          F_ciz/F_PO
        </text>
        <text x={gaugeX + gaugeW / 2} y={gaugeY + gaugeH + 14} textAnchor="middle" fill={accentColor} fontSize="10" fontWeight="700">
          {(results.transitionRatio ?? 0).toFixed(2)}
        </text>
      </g>

      {jointMode === 'sheet' ? renderSheetJoint() : renderFastenerJoint()}
    </svg>
  );
};

export default SpotStrengthVisualizer;
