import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Flame, Cpu, Code2, Cable } from 'lucide-react';
import styles from './StorySection.module.css';

const CHAPTERS = [
  {
    id: 'origen',
    code: '01 // EL PULSO FÍSICO',
    coord: '01.A1',
    accent: '#ec681f',
    icon: Flame,
    title: 'Nacimos donde cada milisegundo define una unión.',
    lead: 'En las líneas automotrices de Córdoba descubrimos que soldar por puntos no es solo cerrar un circuito: es controlar corriente de miles de amperes, fuerza mecánica y energía térmica sin margen de error.',
    details: [
      'Medición de corriente en banda real con bobinas Rogowski y calibración trazable.',
      'Blindaje Poka-Yoke y ensayos destructivos/no destructivos para cero defectos.',
      'Retrofitting de controles existentes con monitoreo HMI de repetibilidad.',
    ],
    metric: { label: 'PRECISIÓN DE MUESTREO', value: '8.0 kHz · 12-bit' },
  },
  {
    id: 'hardware',
    code: '02 // CONTROL PROPIO',
    coord: '02.B2',
    accent: '#fbbc07',
    icon: Cpu,
    title: 'Cuando las cajas negras no alcanzaron, diseñamos el hardware.',
    lead: 'Dependiendo de controladores cerrados era imposible diagnosticar fallos críticos en minutos o integrar instrumentación a medida. Construimos nuestra propia plataforma PLC determinística.',
    details: [
      'Arquitectura desacoplada: núcleo de control separado de la lógica de usuario.',
      'Configuraciones modulares de E/S digitales, analógicas e instrumentación de soldadura.',
      'Conectividad industrial preparada para planta, monitoreo HMI y expansión remota.',
    ],
    metric: { label: 'ARQUITECTURA HARDWARE', value: 'CONTROL MODULAR PROPIO' },
  },
  {
    id: 'studio',
    code: '03 // LA LÓGICA DE MÁQUINA',
    coord: '03.C1',
    accent: '#0ea5e9',
    icon: Code2,
    title: 'Tronador Studio: programar y probar antes de tocar la planta.',
    lead: 'Creamos un IDE industrial bajo IEC 61131-3 para diseñar secuencias GRAFCET, programar en Ladder o Texto Estructurado y simular el comportamiento en una Planta Virtual antes de descargar.',
    details: [
      'Flujo top-down desde especificación GRAFCET (IEC 60848) hasta bloques LD / ST / FBD.',
      'SoftPLC integrado + Planta Virtual para puesta en marcha sin riesgo físico.',
      'Descarga atómica A/B con verificación CRC32 y confirmación segura de RUN/STOP.',
    ],
    metric: { label: 'ESTÁNDAR IDE', value: 'IEC 61131-3 · FPLC v1' },
    route: 'studio',
    cta: 'Explorar vista Tronador Studio',
  },
  {
    id: 'electrical',
    code: '04 // EL PLANO VIVO',
    coord: '04.D4',
    accent: '#10b981',
    icon: Cable,
    title: 'Tronador Electrical: del esquema IEC directo al PLC.',
    lead: 'El último puente roto en la industria estaba entre el tablero eléctrico y el software del PLC. Con Tronador Electrical cada cable, bornera y contacto vive en un grafo eléctrico sincronizado.',
    details: [
      'CAD 2D bajo IEC 60617 / IEC 81346 con netlist multi-hoja y coordenadas automáticas.',
      'Modal "¿Dónde está conectado?" y validación eléctrica ERC en tiempo real.',
      'Exportación directa de BOM, borneras, cables y Mapa de E/S para Tronador Studio.',
    ],
    metric: { label: 'NORMATIVA CAD', value: 'IEC 60617 · ISO 7200' },
    route: 'electrical',
    cta: 'Explorar vista Tronador Electrical',
  },
];

const StageVisual = ({ chapterId }) => {
  if (chapterId === 'origen') {
    return (
      <div className={styles.stageGraphic}>
        <svg viewBox="0 0 420 260" className={styles.stageSvg} role="img" aria-label="Núcleo de soldadura por puntos">
          <defs>
            <radialGradient id="nuggetHeat" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff7ed" />
              <stop offset="35%" stopColor="#fbbc07" />
              <stop offset="70%" stopColor="#ec681f" />
              <stop offset="100%" stopColor="#ec681f" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Electrodes */}
          <path d="M 185 18 H 235 V 68 L 222 92 H 198 L 185 68 Z" fill="#b45309" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M 185 242 H 235 V 192 L 222 168 H 198 L 185 192 Z" fill="#b45309" stroke="#f59e0b" strokeWidth="1.5" />
          {/* Steel Sheets */}
          <rect x="44" y="92" width="332" height="36" rx="3" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
          <rect x="44" y="132" width="332" height="36" rx="3" fill="#172033" stroke="#475569" strokeWidth="1.5" />
          {/* Pulsing Fusion Nugget */}
          <motion.ellipse
            cx="210"
            cy="130"
            rx="46"
            ry="23"
            fill="url(#nuggetHeat)"
            animate={{ rx: [38, 48, 42], opacity: [0.82, 1, 0.88] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <ellipse cx="210" cy="130" rx="22" ry="10" fill="#fef3c7" opacity="0.85" />
          {/* Force Arrows */}
          <path d="M 210 4 V 14 M 204 10 L 210 15 L 216 10" stroke="#22d3ee" strokeWidth="2" fill="none" />
          <path d="M 210 256 V 246 M 204 250 L 210 245 L 216 250" stroke="#22d3ee" strokeWidth="2" fill="none" />
          {/* Dimension annotations */}
          <line x1="164" y1="186" x2="256" y2="186" stroke="#fbbc07" strokeWidth="1" strokeDasharray="3 3" />
          <text x="166" y="201" fill="#fbbc07" fontSize="10" fontFamily="JetBrains Mono">
            Ø NUGGET: 5.8 mm
          </text>
          <text x="52" y="82" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono">
            CHAPA A · 1.2 mm (DP600)
          </text>
          <text x="52" y="182" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono">
            CHAPA B · 1.5 mm (ACERO)
          </text>
          <text x="278" y="48" fill="#22d3ee" fontSize="9.5" fontFamily="JetBrains Mono">
            F = 3.6 kN
          </text>
          <text x="278" y="64" fill="#ec681f" fontSize="9.5" fontFamily="JetBrains Mono">
            I = 11.4 kA RMS
          </text>
        </svg>
      </div>
    );
  }

  if (chapterId === 'hardware') {
    const leds = [1, 1, 0, 1, 0, 1, 1, 0];
    return (
      <div className={styles.stageGraphic}>
        <svg viewBox="0 0 420 260" className={styles.stageSvg} role="img" aria-label="Arquitectura hardware PLC FEMAS">
          {/* PCB Frame */}
          <rect x="28" y="24" width="364" height="212" rx="12" fill="#0b1220" stroke="#fbbc07" strokeOpacity="0.45" strokeWidth="1.5" />
          {/* Top Terminal Block DI */}
          <text x="48" y="48" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono">
            ENTRADAS AISLADAS · 16 DI (24 VDC)
          </text>
          {leds.map((on, i) => (
            <g key={`di-${i}`} transform={`translate(${48 + i * 42}, 58)`}>
              <rect width="30" height="22" rx="4" fill="#131c2e" stroke="rgba(255,255,255,0.12)" />
              <motion.circle
                cx="15"
                cy="11"
                r="4.5"
                fill={on ? '#00ff9d' : '#334155'}
                animate={on ? { opacity: [0.55, 1, 0.55] } : undefined}
                transition={{ duration: 1.5, delay: i * 0.16, repeat: Infinity }}
              />
            </g>
          ))}
          {/* Center Core Bus */}
          <rect x="48" y="100" width="144" height="62" rx="8" fill="#151f33" stroke="#fbbc07" strokeWidth="1.3" />
          <text x="64" y="124" fill="#fbbc07" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">
            PLC CORE
          </text>
          <text x="64" y="142" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono">
            CONTROL DETERMINÍSTICO
          </text>

          <rect x="212" y="100" width="160" height="62" rx="8" fill="#151f33" stroke="#22d3ee" strokeWidth="1.3" />
          <text x="228" y="124" fill="#22d3ee" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">
            ADQUISICIÓN &amp; RED
          </text>
          <text x="228" y="142" fill="#cbd5e1" fontSize="9" fontFamily="JetBrains Mono">
            TELEMETRÍA · E/S · BUS
          </text>

          {/* Animated Bus Connector */}
          <motion.line
            x1="192"
            y1="131"
            x2="212"
            y2="131"
            stroke="#fbbc07"
            strokeWidth="2.5"
            strokeDasharray="4 3"
            animate={{ strokeDashoffset: [0, -14] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
          />

          {/* Bottom Terminal Block DO */}
          <text x="48" y="186" fill="#94a3b8" fontSize="9.5" fontFamily="JetBrains Mono">
            SALIDAS DE POTENCIA · 12 DO + SCR SYNC
          </text>
          {[0, 1, 1, 0, 1, 0, 1, 1].map((on, i) => (
            <g key={`do-${i}`} transform={`translate(${48 + i * 42}, 196)`}>
              <rect width="30" height="22" rx="4" fill="#131c2e" stroke="rgba(255,255,255,0.12)" />
              <motion.circle
                cx="15"
                cy="11"
                r="4.5"
                fill={on ? '#ec681f' : '#334155'}
                animate={on ? { opacity: [0.5, 1, 0.5] } : undefined}
                transition={{ duration: 1.8, delay: i * 0.2, repeat: Infinity }}
              />
            </g>
          ))}
        </svg>
      </div>
    );
  }

  if (chapterId === 'studio') {
    return (
      <div className={styles.stageGraphic}>
        <svg viewBox="0 0 420 260" className={styles.stageSvg} role="img" aria-label="Vista previa de Tronador Studio">
          {/* Window chrome */}
          <rect x="14" y="14" width="392" height="232" rx="10" fill="#090f1d" stroke="#0ea5e9" strokeOpacity="0.45" strokeWidth="1.4" />
          <rect x="14" y="14" width="392" height="30" rx="10" fill="#0f172a" />
          <circle cx="32" cy="29" r="4" fill="#ef4444" />
          <circle cx="46" cy="29" r="4" fill="#f59e0b" />
          <circle cx="60" cy="29" r="4" fill="#10b981" />
          <text x="80" y="33" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">
            TRONADOR STUDIO // GRAFCET + LADDER · SOFTPLC RUN
          </text>

          {/* Left: Mini GRAFCET */}
          <rect x="34" y="62" width="44" height="30" rx="4" fill="#0ea5e9" fillOpacity="0.18" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="48" y="81" fill="#e0f2fe" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">00</text>
          <line x1="56" y1="92" x2="56" y2="132" stroke="#38bdf8" strokeWidth="1.6" />
          <line x1="44" y1="112" x2="68" y2="112" stroke="#fbbc07" strokeWidth="2.4" />
          <text x="74" y="115" fill="#fbbc07" fontSize="8.5" fontFamily="JetBrains Mono">I0 · ¬EMG</text>
          <motion.rect
            x="34"
            y="132"
            width="44"
            height="30"
            rx="4"
            fill="#0ea5e9"
            fillOpacity="0.28"
            stroke="#00ff9d"
            strokeWidth="2"
            animate={{ strokeOpacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <text x="48" y="151" fill="#ffffff" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">01</text>
          <line x1="78" y1="147" x2="96" y2="147" stroke="#00ff9d" strokeWidth="1.4" />
          <rect x="96" y="135" width="70" height="24" rx="4" fill="#0f2922" stroke="#00ff9d" strokeWidth="1.2" />
          <text x="104" y="151" fill="#00ff9d" fontSize="9" fontFamily="JetBrains Mono">N Q0_WELD</text>
          <line x1="56" y1="162" x2="56" y2="202" stroke="#475569" strokeWidth="1.5" />
          <rect x="34" y="202" width="44" height="28" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          <text x="48" y="220" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono">02</text>

          {/* Divider */}
          <line x1="184" y1="54" x2="184" y2="236" stroke="rgba(255,255,255,0.08)" />

          {/* Right: Ladder Rungs */}
          <text x="200" y="72" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">
            LADDER (LD) · RUNG 01
          </text>
          <line x1="202" y1="84" x2="202" y2="210" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="386" y1="84" x2="386" y2="210" stroke="#38bdf8" strokeWidth="2.5" />

          {/* Rung 1 energized */}
          <motion.line
            x1="202"
            y1="112"
            x2="386"
            y2="112"
            stroke="#00ff9d"
            strokeWidth="2"
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          <rect x="228" y="100" width="32" height="24" fill="#090f1d" stroke="#00ff9d" strokeWidth="1.6" />
          <text x="235" y="116" fill="#00ff9d" fontSize="9" fontFamily="JetBrains Mono">I0</text>
          <rect x="284" y="100" width="34" height="24" fill="#090f1d" stroke="#38bdf8" strokeWidth="1.6" />
          <text x="290" y="116" fill="#38bdf8" fontSize="9" fontFamily="JetBrains Mono">TON</text>
          <circle cx="356" cy="112" r="12" fill="#090f1d" stroke="#00ff9d" strokeWidth="2" />
          <text x="349" y="115" fill="#00ff9d" fontSize="8.5" fontFamily="JetBrains Mono">Q0</text>

          {/* Rung 2 */}
          <line x1="202" y1="168" x2="386" y2="168" stroke="#475569" strokeWidth="1.6" />
          <rect x="228" y="156" width="32" height="24" fill="#090f1d" stroke="#64748b" strokeWidth="1.4" />
          <text x="234" y="172" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">I1</text>
          <circle cx="356" cy="168" r="12" fill="#090f1d" stroke="#64748b" strokeWidth="1.5" />
          <text x="349" y="171" fill="#94a3b8" fontSize="8.5" fontFamily="JetBrains Mono">Q1</text>

          <text x="202" y="226" fill="#38bdf8" fontSize="8.5" fontFamily="JetBrains Mono">
            CRC32: 0x9F4A21C0 · 42/512 INST
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className={styles.stageGraphic}>
      <svg viewBox="0 0 420 260" className={styles.stageSvg} role="img" aria-label="Vista previa de Tronador Electrical">
        <rect x="14" y="14" width="392" height="232" rx="10" fill="#07120e" stroke="#10b981" strokeOpacity="0.45" strokeWidth="1.4" />
        {/* IEC Coordinate Rulers */}
        {['A', 'B', 'C', 'D'].map((col, idx) => (
          <text key={col} x={68 + idx * 92} y="32" fill="#10b981" fillOpacity="0.65" fontSize="9" fontFamily="JetBrains Mono">
            01.{col}
          </text>
        ))}
        <line x1="14" y1="40" x2="406" y2="40" stroke="rgba(16,185,129,0.22)" />

        {/* Power Rail +24V / 0V */}
        <line x1="42" y1="62" x2="378" y2="62" stroke="#ef4444" strokeWidth="1.8" />
        <text x="42" y="56" fill="#f87171" fontSize="8.5" fontFamily="JetBrains Mono">+24V DC</text>
        <line x1="42" y1="214" x2="378" y2="214" stroke="#38bdf8" strokeWidth="1.8" />
        <text x="42" y="230" fill="#38bdf8" fontSize="8.5" fontFamily="JetBrains Mono">0V COM</text>

        {/* Active Netlist Trace */}
        <motion.path
          d="M 94 62 V 98 H 94 M 94 128 V 164 H 194 V 104 H 286 V 144"
          fill="none"
          stroke="#10b981"
          strokeWidth="2.4"
          initial={{ pathLength: 0.2 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        />

        {/* -Q1 Breaker */}
        <rect x="76" y="98" width="36" height="30" rx="4" fill="#0d231c" stroke="#10b981" strokeWidth="1.5" />
        <text x="83" y="117" fill="#ecfdf5" fontSize="10" fontFamily="JetBrains Mono">-Q1</text>

        {/* -X1 Terminal */}
        <circle cx="194" cy="134" r="9" fill="#0d231c" stroke="#fbbc07" strokeWidth="1.8" />
        <text x="150" y="138" fill="#fbbc07" fontSize="9" fontFamily="JetBrains Mono">-X1:04</text>

        {/* -K1 Coil */}
        <rect x="266" y="144" width="40" height="32" rx="4" fill="#0d231c" stroke="#10b981" strokeWidth="1.8" />
        <text x="276" y="164" fill="#10b981" fontSize="10" fontWeight="700" fontFamily="JetBrains Mono">-K1</text>
        <line x1="286" y1="176" x2="286" y2="214" stroke="#38bdf8" strokeWidth="1.6" />

        {/* Sync Badge to Studio */}
        <rect x="218" y="72" width="166" height="28" rx="6" fill="rgba(16,185,129,0.14)" stroke="#10b981" strokeWidth="1" />
        <text x="230" y="90" fill="#34d399" fontSize="8.8" fontFamily="JetBrains Mono">
          ERC: 0 ERRORES · SYNC Q0
        </text>
      </svg>
    </div>
  );
};

const StorySection = ({ onNavigate }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepRefs = useRef([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.stepIndex);
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        });
      },
      { rootMargin: '-38% 0px -42% 0px', threshold: 0.1 }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const currentChapter = CHAPTERS[activeIndex] || CHAPTERS[0];

  const scrollToStep = (idx) => {
    setActiveIndex(idx);
    stepRefs.current[idx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <section id="historia" className={styles.storySection}>
      <div className="container">
        <div className={styles.sectionHeader}>
          <span className="mono-tag">01 // HISTORIA &amp; ARQUITECTURA VERTICAL</span>
          <h2>
            Cómo evolucionamos de un taller de soldadura a un{' '}
            <span>ecosistema completo de ingeniería.</span>
          </h2>
          <p>
            Cada herramienta de software que creamos nació para resolver un problema real en planta.
            Deslizá para recorrer las cuatro capas que hoy conectan el hierro con el código.
          </p>
        </div>

        {/* Interactive Timeline Selector */}
        <div className={styles.chapterTabs} role="tablist" aria-label="Capítulos de la historia FEMAS">
          {CHAPTERS.map((chap, idx) => (
            <button
              key={chap.id}
              type="button"
              role="tab"
              aria-selected={activeIndex === idx}
              className={`${styles.chapterTab} ${activeIndex === idx ? styles.chapterTabActive : ''}`}
              style={activeIndex === idx ? { borderColor: chap.accent } : undefined}
              onClick={() => scrollToStep(idx)}
            >
              <span className={styles.tabCoord} style={{ color: chap.accent }}>
                {chap.coord}
              </span>
              <strong>{chap.code.split('//')[1]?.trim()}</strong>
            </button>
          ))}
        </div>

        {/* Sticky Scrollytelling Grid */}
        <div className={styles.storyGrid}>
          {/* Left Narrative Column */}
          <div className={styles.narrativeCol}>
            {CHAPTERS.map((chap, idx) => {
              const Icon = chap.icon;
              const isActive = activeIndex === idx;
              return (
                <article
                  key={chap.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  data-step-index={idx}
                  className={`${styles.chapterCard} ${isActive ? styles.chapterCardActive : ''}`}
                  style={isActive ? { borderColor: `${chap.accent}66` } : undefined}
                  onClick={() => setActiveIndex(idx)}
                >
                  <div className={styles.chapterTop}>
                    <span className={styles.chapterBadge} style={{ color: chap.accent }}>
                      <Icon size={15} />
                      {chap.code}
                    </span>
                    <span className={styles.coordTag}>{chap.coord}</span>
                  </div>

                  <h3>{chap.title}</h3>
                  <p className={styles.chapterLead}>{chap.lead}</p>

                  <ul className={styles.detailList}>
                    {chap.details.map((item) => (
                      <li key={item}>
                        <span style={{ background: chap.accent }} />
                        {item}
                      </li>
                    ))}
                  </ul>

                  {chap.route && (
                    <button
                      type="button"
                      className={styles.chapterAction}
                      style={{ color: chap.accent, borderColor: `${chap.accent}55` }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(chap.route);
                      }}
                    >
                      <span>{chap.cta}</span>
                      <ArrowRight size={15} />
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          {/* Right Sticky Telemetry Stage */}
          <div className={styles.stageCol}>
            <div className={styles.stickyStage}>
              <div
                className={styles.stageCard}
                style={{ borderColor: `${currentChapter.accent}44` }}
              >
                <div className={styles.stageHeader}>
                  <div className={styles.stageMeta}>
                    <span
                      className={styles.stageDot}
                      style={{
                        background: currentChapter.accent,
                        boxShadow: `0 0 12px ${currentChapter.accent}`,
                      }}
                    />
                    <span>CAPA {String(activeIndex + 1).padStart(2, '0')} / 04</span>
                  </div>
                  <span className={styles.stageCoord}>{currentChapter.coord}</span>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentChapter.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <StageVisual chapterId={currentChapter.id} />
                  </motion.div>
                </AnimatePresence>

                <div className={styles.stageFooter}>
                  <div>
                    <small>{currentChapter.metric.label}</small>
                    <strong className="mono-code" style={{ color: currentChapter.accent }}>
                      {currentChapter.metric.value}
                    </strong>
                  </div>

                  <div className={styles.progressDots}>
                    {CHAPTERS.map((chap, idx) => (
                      <button
                        key={chap.id}
                        type="button"
                        aria-label={`Ir al capítulo ${idx + 1}`}
                        className={`${styles.progressDot} ${activeIndex === idx ? styles.progressDotActive : ''}`}
                        style={activeIndex === idx ? { background: chap.accent } : undefined}
                        onClick={() => scrollToStep(idx)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StorySection;
