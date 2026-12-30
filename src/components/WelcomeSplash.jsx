import React, { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { FemasBrandLogo } from './BrandIcons';
import styles from './WelcomeSplash.module.css';

function hash2d(col, row) {
  const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates an exact Golden Ratio / Fibonacci tiling of squares spiraling outward
 * from the center (cx, cy) until the entire viewport [0..width] x [0..height] is covered.
 * Nothing is drawn as a guide — this geometry strictly governs the block deconstruction order.
 */
function buildFibonacciSquares(cx, cy, width, height, unit) {
  const squares = [];
  let fPrev = 1;
  let fCurr = 1;

  // Square 0: 1x1 centered directly behind the FEMAS logo
  let minX = cx - unit / 2;
  let maxX = cx + unit / 2;
  let minY = cy - unit / 2;
  let maxY = cy + unit / 2;

  squares.push({
    k: 0,
    x: minX,
    y: minY,
    w: unit,
    h: unit,
    flow: 'center',
  });

  let k = 1;
  while (minX > 0 || maxX < width || minY > 0 || maxY < height) {
    const size = fCurr * unit;
    const dir = (k - 1) % 4;
    let x = minX;
    let y = minY;
    let flow = 'down';

    if (dir === 0) {
      // Place Right, cascade flows Down
      x = maxX;
      y = minY;
      maxX += size;
      flow = 'down';
    } else if (dir === 1) {
      // Place Down, cascade flows Left
      x = minX;
      y = maxY;
      maxY += size;
      flow = 'left';
    } else if (dir === 2) {
      // Place Left, cascade flows Up
      x = minX - size;
      y = minY;
      minX -= size;
      flow = 'up';
    } else {
      // Place Up, cascade flows Right
      x = minX;
      y = minY - size;
      minY -= size;
      flow = 'right';
    }

    squares.push({ k, x, y, w: size, h: size, flow });

    const next = fPrev + fCurr;
    fPrev = fCurr;
    fCurr = next;
    k += 1;
    if (k > 18) break;
  }

  return squares;
}

const WelcomeSplash = ({ onComplete }) => {
  const canvasRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const skipRequestedRef = useRef(false);
  const [logoPhase, setLogoPhase] = useState('assemble'); // assemble | dissolve

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        skipRequestedRef.current = true;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useLayoutEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      const timer = window.setTimeout(() => onCompleteRef.current?.(), 180);
      return () => window.clearTimeout(timer);
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      onCompleteRef.current?.();
      return undefined;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      onCompleteRef.current?.();
      return undefined;
    }

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const colorCurtain = isLight ? '#f4f4f0' : '#07080b';
    const colorCoreZone = isLight ? '#ffffff' : '#0d1017';
    const colorGrid = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    const colorOrange = '#ec681f';
    const colorAmber = '#f18a17';
    const colorGold = '#fbbc07';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Crisp square mosaic (matching Nexus 60fps canvas approach)
    const cols = Math.max(12, Math.min(26, Math.round(width / 54)));
    const tile = width / cols;
    const rows = Math.ceil(height / tile);

    const cx = width / 2;
    const cy = height / 2;
    const logoZoneR = Math.min(120, width * 0.26);

    // Fibonacci tiling unit anchored to mosaic tile size so golden squares align cleanly from logo center
    const fibUnit = Math.max(tile * 0.9, 32);
    const fibSquares = buildFibonacciSquares(cx, cy, width, height, fibUnit);

    // Assign every mosaic cell its exact continuous position along the Golden Ratio (Fibonacci) spiral
    const rawCells = [];
    let maxOrder = 1;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = (col + 0.5) * tile;
        const py = (row + 0.5) * tile;

        // Locate containing Fibonacci square
        let sq = fibSquares[fibSquares.length - 1];
        for (let s = 0; s < fibSquares.length; s++) {
          const cand = fibSquares[s];
          if (px >= cand.x && px <= cand.x + cand.w && py >= cand.y && py <= cand.y + cand.h) {
            sq = cand;
            break;
          }
        }

        // Compute progression [0..1] along this Fibonacci square's spiral direction
        let localFlow = 0;
        if (sq.flow === 'down') {
          localFlow = (py - sq.y) / sq.h;
        } else if (sq.flow === 'left') {
          localFlow = 1 - (px - sq.x) / sq.w;
        } else if (sq.flow === 'up') {
          localFlow = 1 - (py - sq.y) / sq.h;
        } else if (sq.flow === 'right') {
          localFlow = (px - sq.x) / sq.w;
        }
        localFlow = Math.max(0, Math.min(1, localFlow));

        const order = sq.k + localFlow;
        if (order > maxOrder) maxOrder = order;

        const dist = Math.hypot(px - cx, py - cy);
        const pick = hash2d(col + 7, row + 13);
        const accentColor = pick < 0.42 ? colorOrange : pick < 0.76 ? colorAmber : colorGold;

        rawCells.push({
          col,
          row,
          order,
          accentColor,
          isLogoZone: dist <= logoZoneR,
        });
      }
    }

    const cells = rawCells.map((c) => {
      const orderNorm = maxOrder > 0 ? c.order / maxOrder : 0;
      const jitter = (hash2d(c.col, c.row) - 0.5) * 0.045;
      const start = Math.max(0, Math.min(0.76, orderNorm * 0.74 + jitter));
      const duration = 0.2 + hash2d(c.col + 19, c.row + 37) * 0.08;
      return {
        ...c,
        start,
        duration,
      };
    });

    const holdDurationMs = 580; // Brief logo assembly before center deconstruction begins
    const deconstructDurationMs = 980; // Golden-ratio Fibonacci cascade from logo center outward
    const startTime = performance.now();
    let dissolveTriggered = false;
    let skipStartMs = null;
    let rafId = 0;

    const renderFrame = (now) => {
      let elapsed = now - startTime;

      if (skipRequestedRef.current) {
        if (skipStartMs === null) {
          skipStartMs = elapsed < holdDurationMs ? holdDurationMs : elapsed;
        }
        elapsed = holdDurationMs + (now - startTime - (skipStartMs - holdDurationMs)) * 2.2;
      }

      const inDeconstruct = elapsed >= holdDurationMs;
      if (inDeconstruct && !dissolveTriggered) {
        dissolveTriggered = true;
        setLogoPhase('dissolve');
      }

      const rawT = inDeconstruct ? Math.min(1, (elapsed - holdDurationMs) / deconstructDurationMs) : 0;
      // Smooth slight ease-out for crisp finish (like Nexus)
      const progress = inDeconstruct ? 1 - (1 - rawT) * (1 - rawT) * 0.3 - (1 - rawT) * 0.7 : 0;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const x = Math.floor(cell.col * tile);
        const y = Math.floor(cell.row * tile);
        const w = Math.ceil(tile) + 0.5;
        const h = Math.ceil(tile) + 0.5;

        const local = inDeconstruct ? (progress - cell.start) / cell.duration : -1;

        if (local <= 0) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = cell.isLogoZone ? colorCoreZone : colorCurtain;
          ctx.fillRect(x, y, w, h);

          ctx.strokeStyle = colorGrid;
          ctx.globalAlpha = cell.isLogoZone ? 0.5 : 0.24;
          ctx.lineWidth = 0.75;
          ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
          continue;
        }

        if (local >= 1) {
          continue;
        }

        // 3 discrete tonal steps on the deconstruction wavefront (Nexus-style block dissolve)
        if (local < 0.34) {
          ctx.globalAlpha = 0.96;
          ctx.fillStyle = cell.accentColor;
          ctx.fillRect(x, y, w, h);
        } else if (local < 0.68) {
          ctx.globalAlpha = 0.56;
          ctx.fillStyle = cell.accentColor;
          const inset = Math.round(tile * 0.08);
          ctx.fillRect(x + inset, y + inset, Math.max(1, w - inset * 2), Math.max(1, h - inset * 2));
        } else {
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = colorGold;
          const inset = Math.round(tile * 0.18);
          ctx.fillRect(x + inset, y + inset, Math.max(1, w - inset * 2), Math.max(1, h - inset * 2));
        }
      }

      ctx.globalAlpha = 1;

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        onCompleteRef.current?.();
      }
    };

    renderFrame(startTime);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSkip = () => {
    skipRequestedRef.current = true;
  };

  return (
    <div
      className={`${styles.overlay} ${logoPhase === 'dissolve' ? styles.isDissolving : ''}`}
      onClick={handleSkip}
      role="dialog"
      aria-label="Animación de bienvenida FEMAS"
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />

      <div className={styles.centerStage}>
        <div className={`${styles.logoBox} ${logoPhase === 'dissolve' ? styles.logoDissolve : styles.logoAssemble}`}>
          <FemasBrandLogo size={88} className={styles.cubeSvg} animatedFaces />
        </div>

        <div className={styles.wordmark}>
          <strong>FEMAS</strong>
          <span>TECNOLOGÍA INDUSTRIAL</span>
        </div>
      </div>
    </div>
  );
};

export default WelcomeSplash;
