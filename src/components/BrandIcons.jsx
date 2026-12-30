import React from 'react';

const FUSELAGE_ON_DARK = '#F1F5F9';
const FUSELAGE_ON_LIGHT = '#1E293B';

/**
 * Official FEMAS isometric cube mark (aligned with @femas/brand).
 * Supports animatedFaces class hooks for the splash sequence.
 */
export const FemasBrandLogo = ({ size = 40, className = '', animatedFaces = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 27.016926 28.000036"
    fill="none"
    aria-label="FEMAS Tecnología Industrial"
    className={`femas-logo-svg ${className}`.trim()}
  >
    <g transform="translate(-115.931224,-130.439581)">
      <path
        className={animatedFaces ? 'femas-cube-face femas-face-left' : undefined}
        d="m 117.38736,137.66831 12.54088,7.13333 c 0.28432,0.17397 0.34392,0.25973 0.32471,0.60701 l 0.0192,10.41698 c 6.5e-4,0.35017 -0.39914,0.29251 -0.63054,0.184 l -8.5345,-5.14788 c -0.30222,-0.17504 -0.51229,-0.17164 -0.49466,-0.0101 l -5e-5,2.54125 c 0.10642,0.16692 0.20661,0.34189 0.29931,0.52437 0.95738,1.8856 0.75346,3.84924 -0.45513,4.38586 -1.2088,0.53661 -2.96464,-0.55679 -3.92195,-2.44235 -0.95738,-1.88553 -0.75347,-3.84917 0.45516,-4.38586 0.12846,-0.0571 0.26313,-0.0955 0.40247,-0.11662 v -6.14899 c 0.005,-0.21078 0.20516,-0.16257 0.49962,0.0101 l 8.52945,5.07225 c 0.33733,0.16926 0.50703,0.1641 0.50463,-0.0202 l 0.005,-3.172 -9.53894,-5.4988 z m 0.70936,15.80299 c 0.49466,-0.21974 1.21313,0.22779 1.60496,0.9994 0.39183,0.7716 0.30833,1.57517 -0.18633,1.79478 -0.49466,0.21965 -1.21309,-0.22788 -1.60489,-0.99942 -0.39176,-0.77167 -0.3084,-1.57521 0.18626,-1.79476"
        fill="#f18a17"
        fillRule="evenodd"
      />
      <path
        className={animatedFaces ? 'femas-cube-face femas-face-top' : undefined}
        d="m 131.02638,141.9711 1.95646,1.16696 h 0.85485 l 2.37539,-1.70095 0.28287,-0.24139 -2.66046,-1.35652 c 0.0629,-1.23916 -1.45637,-2.32583 -3.4584,-2.44941 -2.0515,-0.12653 -3.83296,0.80615 -3.97859,2.08357 -0.14567,1.27709 1.39943,2.41527 3.45103,2.5418 0.40652,0.0251 0.8023,0.008 1.17685,-0.044 z m -13.63902,-4.30279 12.40501,-7.14264 c 0.22157,-0.10233 0.46147,-0.1266 0.73691,0 l 12.41887,7.16369 -3.49086,1.90089 -8.88789,-5.16829 c -0.26503,-0.13189 -0.52994,-0.13725 -0.79492,0 l -8.87585,5.24365 z m 11.07926,1.85154 c 0.0655,-0.57436 0.86639,-0.99366 1.78885,-0.93682 0.92259,0.0569 1.61707,0.56869 1.55154,1.14295 -0.0654,0.57425 -0.86626,0.99366 -1.78871,0.93675 -0.92255,-0.057 -1.61708,-0.56862 -1.55168,-1.14288"
        fill="#fbbc07"
        fillRule="evenodd"
      />
      <path
        className={animatedFaces ? 'femas-cube-face femas-face-right' : undefined}
        d="m 139.45729,139.55886 3.49086,-1.8695 -0.0266,14.78473 -9.91513,5.60215 v -0.11557 l -0.0236,-14.82261 3.51311,-1.94234 v 11.11107 l 2.96134,-1.81259 z"
        fill="#ec681f"
        fillRule="evenodd"
      />
    </g>
  </svg>
);

const TronadorRocketCore = ({ fuselage, accent }) => (
  <g>
    <path
      d="M 37 29 C 18 38, 8.5 54, 14 63 C 18.5 70, 30 67.5, 41.5 57.5 C 33 67.5, 28.5 77, 33 82 C 37.5 87, 49 83.5, 62 74.5 L 59.5 70.5 C 49.5 77.5, 41 79.5, 38 76 C 35 72.5, 39 63.5, 47.5 54 L 44 50.5 C 34 59.5, 24 62.5, 20 57.5 C 16 52.5, 22 39.5, 37 29 Z"
      fill={accent}
    />
    <path
      d="M 45.5 25 C 27 30, 14 44.5, 17.5 55 C 20 62, 29.5 59.5, 41.5 48.5 L 38.5 45.5 C 30 52.5, 23.5 53.5, 22 49 C 20 42, 29.5 31.5, 45.5 25 Z"
      fill={fuselage}
    />
    <g transform="translate(60, 36.5) rotate(45)">
      <polygon points="-9.2,1.5 -18,9 -18,17.5 -9.2,12.8" fill={accent} />
      <polygon points="9.2,1.5 18,9 18,17.5 9.2,12.8" fill={accent} />
      <path
        d="M 0,-33 C 4.4,-27 6.7,-21 6.9,-16 L 1.1,-16 L 1.1,-25.8 L -1.1,-25.8 L -1.1,-16 L -6.9,-16 C -6.7,-21 -4.4,-27 0,-33 Z"
        fill={fuselage}
      />
      <path
        d="M -6.9,-13.6 L -1.1,-13.6 L -1.1,-4.2 L 1.1,-4.2 L 1.1,-13.6 L 6.9,-13.6 L 6.9,-3.8 L -6.9,-3.8 Z"
        fill={fuselage}
      />
      <rect x="-6.9" y="-1.5" width="13.8" height="5" fill={accent} />
      <path
        d="M -6.9,5.8 L 6.9,5.8 L 6.9,17 L 3.1,17 L 3.1,10.7 C 3.1,8.5 -3.1,8.5 -3.1,10.7 L -3.1,17 L -6.9,17 Z"
        fill={fuselage}
      />
      <path d="M -1.5,11 C -1.5,9.6 1.5,9.6 1.5,11 L 1.5,21 L 0,25 L -1.5,21 Z" fill={accent} />
      <rect x="-6.7" y="19" width="4.2" height="4" rx="0.5" fill={fuselage} />
      <rect x="2.5" y="19" width="4.2" height="4" rx="0.5" fill={fuselage} />
    </g>
  </g>
);

export const TronadorStudioIcon = ({ size = 32, surface = 'dark', withBadge = false, className = '' }) => {
  const fuselage = withBadge || surface === 'dark' ? FUSELAGE_ON_DARK : FUSELAGE_ON_LIGHT;
  const accent = '#0EA5E9';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-label="Tronador Studio" className={className}>
      {withBadge && (
        <rect x="4" y="4" width="92" height="92" rx="21" fill="#0B1120" stroke={accent} strokeWidth="3.5" />
      )}
      <g transform={withBadge ? 'translate(5, 5) scale(0.9)' : undefined}>
        <TronadorRocketCore fuselage={fuselage} accent={accent} />
        <path
          d="M 49 52.5 C 42 61.5, 39.5 69.5, 42.5 72.8 C 45.5 76, 53.5 72.5, 62 66.5 L 78 50.5"
          stroke={fuselage}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M 61 73.5 L 83.5 51" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
        <path
          d="M 50.5 85.5 L 61.5 80 L 65 83.5"
          stroke={accent}
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M 66.5 83 L 88.5 61" stroke={fuselage} strokeWidth="3.4" strokeLinecap="round" />
        <line x1="66" y1="68.5" x2="72.3" y2="74.8" stroke={accent} strokeWidth="3.1" />
        <line x1="71.5" y1="63" x2="77.8" y2="69.3" stroke={accent} strokeWidth="3.1" />
        <line x1="77" y1="57.5" x2="83.3" y2="63.8" stroke={accent} strokeWidth="3.1" />
        <rect x="83.5" y="39.5" width="6.8" height="6.8" transform="rotate(45 86.9 42.9)" fill={accent} />
        <rect x="88" y="49.5" width="6.8" height="6.8" transform="rotate(45 91.4 52.9)" fill={accent} />
      </g>
    </svg>
  );
};

export const TronadorElectricalIcon = ({ size = 32, surface = 'dark', withBadge = false, className = '' }) => {
  const fuselage = withBadge || surface === 'dark' ? FUSELAGE_ON_DARK : FUSELAGE_ON_LIGHT;
  const accent = '#10B981';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-label="Tronador Electrical" className={className}>
      {withBadge && (
        <rect x="4" y="4" width="92" height="92" rx="21" fill="#0B1120" stroke={accent} strokeWidth="3.5" />
      )}
      <g transform={withBadge ? 'translate(5, 5) scale(0.9)' : undefined}>
        <TronadorRocketCore fuselage={fuselage} accent={accent} />
        <path
          d="M 49 52.5 C 42 61.5, 39.5 69.5, 42.5 72.8 C 45.5 76, 53.5 72.5, 62 66.5 L 65.5 63 M 74.5 54 L 79.5 49"
          stroke={fuselage}
          strokeWidth="3.3"
          strokeLinecap="round"
        />
        <path d="M 60.5 73 L 66 67.5 M 75.5 58 L 81.5 52" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="84.5" cy="48.8" r="3.6" stroke={accent} strokeWidth="3.1" />
        <path
          d="M 50.5 85.5 L 61.5 80.5 L 66.5 75.5 M 77.5 64.5 L 86 56"
          stroke={fuselage}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M 65.5 83.5 L 69.5 79.5" stroke={fuselage} strokeWidth="3.1" strokeLinecap="round" />
        <circle cx="89.2" cy="59.2" r="3.6" stroke={fuselage} strokeWidth="3.1" />
        <polygon points="68.5,52 69.2,66.5 73.2,63.8 75.8,78 75,62 71,64.8" fill={accent} />
      </g>
    </svg>
  );
};

export const HmiPlcIcon = ({ size = 32, surface = 'dark', withBadge = false, className = '' }) => {
  const fuselage = withBadge || surface === 'dark' ? FUSELAGE_ON_DARK : FUSELAGE_ON_LIGHT;
  const accent = '#EC681F';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-label="FEMAS HMI-PLC" className={className}>
      {withBadge && (
        <rect x="4" y="4" width="92" height="92" rx="21" fill="#0B1120" stroke={accent} strokeWidth="3.5" />
      )}
      <g transform={withBadge ? 'translate(5, 5) scale(0.9)' : undefined}>
        <path
          d="M 35 18 C 14.5 26.5, 6.5 46.5, 12 63 C 16.5 76, 30 80.5, 44 76 L 42 71 C 30.5 74, 20.5 70, 17.5 59.5 C 13.5 47, 21.5 30.5, 35 18 Z"
          fill={accent}
        />
        <path
          d="M 38 24 C 23 31, 15.5 45.5, 19.5 57.5 C 22 65, 28.5 67.5, 33 66.5 L 33 61.5 C 29 61.8, 25.8 59.5, 24.2 54 C 21.5 45.5, 27.5 33, 38 24 Z"
          fill={fuselage}
        />
        <path
          d="M 38 38 V 30.5 C 38 27.2 40.7 24.5 44 24.5 H 79 C 82.3 24.5 85 27.2 85 30.5 V 36.5"
          stroke={fuselage}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 85 57.5 V 63.5 C 85 66.8 82.3 69.5 79 69.5 H 44 C 40.7 69.5 38 66.8 38 63.5 V 56"
          stroke={fuselage}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48" cy="79" r="2.7" fill={fuselage} />
        <line x1="56" y1="79" x2="76" y2="79" stroke={accent} strokeWidth="4.8" strokeLinecap="round" />
        <path
          d="M 31 47 H 44.5 L 50.5 32.5 L 59 60.5 L 67 38.5 L 72.5 48 H 81.5 L 89 40.5"
          stroke={accent}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="91.5" cy="38" r="3.7" fill={accent} />
        <rect x="87.5" y="46.5" width="6" height="6" transform="rotate(45 90.5 49.5)" fill={fuselage} />
      </g>
    </svg>
  );
};
