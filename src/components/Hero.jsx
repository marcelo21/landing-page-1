import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowDown, Cpu, Activity, Layers, Zap } from 'lucide-react';
import { TronadorStudioIcon, TronadorElectricalIcon } from './BrandIcons';
import styles from './Hero.module.css';

const PHASES = [
  { id: 'CLAMP', label: 'SUJECIÓN', current: '0.0 kA', force: '3.4 kN', color: '#22d3ee' },
  { id: 'WELD', label: 'PULSO WELD', current: '11.4 kA', force: '3.6 kN', color: '#ec681f' },
  { id: 'HOLD', label: 'FORJA / HOLD', current: '0.2 kA', force: '3.8 kN', color: '#fbbc07' },
  { id: 'PASS', label: 'NÚCLEO OK', current: '0.0 kA', force: '0.0 kN', color: '#00ff9d' },
];

const Hero = ({ onNavigate }) => {
  const [phaseIdx, setPhaseIdx] = useState(1);

  useEffect(() => {
    const timer = setInterval(() => {
      setPhaseIdx((prev) => (prev + 1) % PHASES.length);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  const activePhase = PHASES[phaseIdx];

  return (
    <section className={`${styles.hero} tech-grid-bg`}>
      <div className={styles.ambientLeft} aria-hidden="true" />
      <div className={styles.ambientRight} aria-hidden="true" />

      <div className={`container ${styles.heroGrid}`}>
        {/* Editorial Left Column */}
        <motion.div
          className={styles.copyCol}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.eyebrow}>
            <span className="status-pulse" />
            <span>CÓRDOBA, ARGENTINA // INGENIERÍA VERTICAL</span>
          </div>

          <h1 className={styles.title}>
            Del pulso en el metal{' '}
            <span className={styles.titleAccent}>al código en planta.</span>
          </h1>

          <p className={styles.subtitle}>
            Diseñamos sistemas de soldadura por puntos, hardware determinístico y la{' '}
            <strong>Suite Tronador</strong>: software propio de ingeniería eléctrica IEC y
            programación PLC para la industria automotriz y manufacturera.
          </p>

          <div className={styles.ctaRow}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('home', 'suite-tronador')}
            >
              <span>Explorar Suite Tronador</span>
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => onNavigate('home', 'historia')}
            >
              <span>Recorrer la historia</span>
              <ArrowDown size={16} />
            </button>
          </div>

          <div className={styles.specStrip}>
            <div className={styles.specItem}>
              <span className={styles.specValue}>IEC 61131-3</span>
              <span className={styles.specLabel}>GRAFCET · LD · ST</span>
            </div>
            <div className={styles.specDivider} />
            <div className={styles.specItem}>
              <span className={styles.specValue}>IEC 60617</span>
              <span className={styles.specLabel}>CAD Netlist &amp; ERC</span>
            </div>
            <div className={styles.specDivider} />
            <div className={styles.specItem}>
              <span className={styles.specValue}>8 kHz DSP</span>
              <span className={styles.specLabel}>Telemetría Rogowski</span>
            </div>
          </div>
        </motion.div>

        {/* Live Telemetry & Stack Console (Right Column) */}
        <motion.div
          className={styles.consoleCol}
          initial={{ opacity: 0, y: 16, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.46, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.consoleCard}>
            {/* Registration crosshairs */}
            <span className={`${styles.cross} ${styles.crossTL}`} aria-hidden="true">+</span>
            <span className={`${styles.cross} ${styles.crossTR}`} aria-hidden="true">+</span>
            <span className={`${styles.cross} ${styles.crossBL}`} aria-hidden="true">+</span>
            <span className={`${styles.cross} ${styles.crossBR}`} aria-hidden="true">+</span>

            {/* Console Header */}
            <div className={styles.consoleHeader}>
              <div className={styles.consoleTitle}>
                <Activity size={14} />
                <span>FEMAS // TELEMETRÍA EN VIVO</span>
              </div>
              <div
                className={styles.phasePill}
                style={{ borderColor: `${activePhase.color}55`, color: activePhase.color }}
              >
                <span className={styles.phaseDot} style={{ background: activePhase.color }} />
                {activePhase.label}
              </div>
            </div>

            {/* Live Oscilloscope SVG */}
            <div className={styles.scopeWrap}>
              <svg viewBox="0 0 420 148" className={styles.scopeSvg} role="img" aria-label="Señal de corriente de soldadura">
                <defs>
                  <linearGradient id="weldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ec681f" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#ec681f" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="weldStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#22d3ee" />
                    <stop offset="35%" stopColor="#ec681f" />
                    <stop offset="68%" stopColor="#fbbc07" />
                    <stop offset="100%" stopColor="#00ff9d" />
                  </linearGradient>
                </defs>

                {/* Grid */}
                {[28, 60, 92, 124].map((y) => (
                  <line key={y} x1="0" y1={y} x2="420" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 5" />
                ))}
                {[70, 140, 210, 280, 350].map((x) => (
                  <line key={x} x1={x} y1="8" x2={x} y2="140" stroke="rgba(255,255,255,0.05)" />
                ))}

                {/* Force envelope */}
                <path
                  d="M 10 124 L 64 124 L 84 62 L 312 62 L 336 124 L 410 124"
                  fill="none"
                  stroke="rgba(34, 211, 238, 0.35)"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                />

                {/* Weld AC/MFDC current waveform area */}
                <path
                  d="M 10 124 L 105 124 L 118 42 L 130 96 L 143 32 L 156 92 L 170 28 L 184 90 L 198 28 L 212 92 L 226 32 L 240 94 L 254 38 L 268 124 L 410 124 L 410 138 L 10 138 Z"
                  fill="url(#weldAreaGrad)"
                />

                {/* Animated Stroke */}
                <motion.path
                  d="M 10 124 L 105 124 L 118 42 L 130 96 L 143 32 L 156 92 L 170 28 L 184 90 L 198 28 L 212 92 L 226 32 L 240 94 L 254 38 L 268 124 L 410 124"
                  fill="none"
                  stroke="url(#weldStrokeGrad)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0.15, opacity: 0.8 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 2.2, ease: 'easeInOut', repeat: Infinity, repeatType: 'reverse' }}
                />

                {/* Phase markers */}
                <text x="20" y="19" fill="rgba(148,163,184,0.65)" fontSize="8.5" fontFamily="JetBrains Mono">
                  CH1: I_RMS (ROGOWSKI)
                </text>
                <text x="290" y="19" fill="rgba(34,211,238,0.75)" fontSize="8.5" fontFamily="JetBrains Mono">
                  CH2: FUERZA (kN)
                </text>
              </svg>

              {/* Telemetry Readouts */}
              <div className={styles.readoutBar}>
                <div>
                  <span>CORRIENTE</span>
                  <strong className="mono-code">{activePhase.current}</strong>
                </div>
                <div>
                  <span>FUERZA</span>
                  <strong className="mono-code">{activePhase.force}</strong>
                </div>
                <div>
                  <span>VENTANA</span>
                  <strong className="mono-code">220 ms</strong>
                </div>
                <div>
                  <span>ESTADO</span>
                  <strong className="mono-code" style={{ color: activePhase.color }}>
                    {activePhase.id}
                  </strong>
                </div>
              </div>
            </div>

            {/* Direct Gateway to Suite Views */}
            <div className={styles.stackLinks}>
              <div className={styles.stackLabel}>
                <Layers size={13} />
                <span>ECOSISTEMA DE INGENIERÍA ACTIVO</span>
              </div>

              <div className={styles.nodeGrid}>
                <button
                  type="button"
                  className={`${styles.nodeBtn} ${styles.nodeStudio}`}
                  onClick={() => onNavigate('studio')}
                >
                  <TronadorStudioIcon size={30} withBadge />
                  <div className={styles.nodeMeta}>
                    <strong>Tronador Studio</strong>
                    <span>PLC IDE · GRAFCET · Planta Virtual</span>
                  </div>
                  <ArrowRight size={15} className={styles.nodeArrow} />
                </button>

                <button
                  type="button"
                  className={`${styles.nodeBtn} ${styles.nodeElectrical}`}
                  onClick={() => onNavigate('electrical')}
                >
                  <TronadorElectricalIcon size={30} withBadge />
                  <div className={styles.nodeMeta}>
                    <strong>Tronador Electrical</strong>
                    <span>CAD IEC 60617 · Netlist · ERC</span>
                  </div>
                  <ArrowRight size={15} className={styles.nodeArrow} />
                </button>
              </div>

              <div className={styles.hwFooter}>
                <span>
                  <Cpu size={13} /> Control Industrial Modular
                </span>
                <span>
                  <Zap size={13} /> Soldadura &amp; HMI SCADA
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Hero;
