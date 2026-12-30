import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Layers,
  FileSpreadsheet,
  Search,
  ShieldAlert,
  Cpu,
  Mail,
} from 'lucide-react';
import { TronadorElectricalIcon, TronadorStudioIcon } from '../components/BrandIcons';
import styles from './TronadorElectricalView.module.css';

const COMPONENTS = {
  Q1: {
    id: 'Q1',
    tag: '=M1/+T1-Q1',
    name: 'Protección Magnetotérmica Control 24V',
    coord: '01.A2',
    voltage: '24 VDC · 4A Curva C',
    plcSync: 'ALIMENTACIÓN MANDO',
    connections: [
      { pin: '1 (Entrada)', target: '+24V Bus Principal (=P1/+T1)', wire: '2.5 mm² Rojo' },
      { pin: '2 (Salida)', target: '-S1:13 · -A1:VCC (Módulo PLC)', wire: '1.5 mm² Azul' },
    ],
    mirror: 'Sin contactos auxiliares asociados',
  },
  S1: {
    id: 'S1',
    tag: '=M1/+P1-S1',
    name: 'Pulsador Marcha Ciclo (Contacto NA)',
    coord: '01.B2',
    voltage: '24 VDC Digital',
    plcSync: 'I0_START (DI0)',
    connections: [
      { pin: '13', target: '-Q1:2 (24V Protegido)', wire: '1.0 mm² Azul' },
      { pin: '14', target: '-X1:02 → -A1:I0 (PLC)', wire: '1.0 mm² Azul · Tag W104' },
    ],
    mirror: 'Ubicado en Pupitre Operador (+P1)',
  },
  A1: {
    id: 'A1',
    tag: '=M1/+T1-A1',
    name: 'Módulo PLC Tronador LOGIC (PLC A)',
    coord: '01.C2',
    voltage: '24 VDC · 16 DI / 12 DO',
    plcSync: 'SYNC JSON → TRONADOR STUDIO',
    connections: [
      { pin: 'I0 (DI0)', target: '-S1:14 vía bornera -X1:02', wire: '1.0 mm² · I0_START' },
      { pin: 'Q0 (DO0)', target: '-X1:04 → -K1:A1 (Bobina)', wire: '1.5 mm² · Q0_MORDAZA' },
    ],
    mirror: 'Mapa E/S exportable 1-clic a GlobalVars.var',
  },
  X1: {
    id: 'X1',
    tag: '=M1/+T1-X1:04',
    name: 'Bornera de Interfaz Tablero / Campo',
    coord: '01.C3',
    voltage: '24 VDC · Borne 2.5 mm²',
    plcSync: 'PUENTE Q0_MORDAZA',
    connections: [
      { pin: 'Lado Interno', target: '-A1:Q0 (Salida PLC)', wire: '1.5 mm² Azul' },
      { pin: 'Lado Campo', target: '-K1:A1 (Contactor Principal)', wire: '1.5 mm² Azul · Manguera M03' },
    ],
    mirror: 'Incluida en Planilla de Borneras (CSV)',
  },
  K1: {
    id: 'K1',
    tag: '=M1/+T1-K1',
    name: 'Bobina Contactor Potencia / Mordaza',
    coord: '01.D3',
    voltage: '24 VDC · Bobina A1/A2',
    plcSync: 'Q0_MORDAZA (DO0)',
    connections: [
      { pin: 'A1', target: '-X1:04 ← -A1:Q0 (Salida PLC)', wire: '1.5 mm² Azul' },
      { pin: 'A2', target: '0V Común (=P1/+T1-X0)', wire: '1.5 mm² Azul/Blanco' },
    ],
    mirror: 'Contactos espejo: NA 13-14 (02.B1) · Potencia 1-2/3-4/5-6 (02.A3)',
  },
};

const CAPABILITIES = [
  {
    icon: Layers,
    code: 'CAD.01',
    title: 'Editor CAD 2D con Ergonomía IEC',
    desc: 'Grilla de 20 px, trazado ortogonal con inversión de codo (Tab), auto-corte de cables al soltar símbolos de 2 pines, rotación (R) y paleta rápida (Ctrl+K).',
  },
  {
    icon: GitBranch,
    code: 'CAD.02',
    title: 'Proyectos Multi-Hoja IEC 81346',
    desc: 'Organización por función y ubicación (=F/+T-TAG), coordenadas automáticas (01.C4), flechas origen/destino y espejo automático de contactos bajo bobinas.',
  },
  {
    icon: Search,
    code: 'CAD.03',
    title: 'Inspector "¿Dónde está conectado?"',
    desc: 'Doble click sobre cualquier componente o cable para recorrer el grafo completo pin a pin, borneras intermedias y saltar directo a la hoja destino.',
  },
  {
    icon: ShieldAlert,
    code: 'CAD.04',
    title: 'Validación ERC y Refactor Global',
    desc: 'Detecta cortocircuitos de potencial, tags duplicados, sobrecarga de contactos, contactos huérfanos e incompatibilidad de tensión antes de armar el tablero.',
  },
  {
    icon: FileSpreadsheet,
    code: 'CAD.05',
    title: 'Salidas de Taller Listas para Armar',
    desc: 'PDF vectorial multipágina con rótulo ISO 7200, portada e índice LaTeX hyperref, BOM (CSV), Planilla de borneras (CSV) y Lista de cables (CSV).',
  },
  {
    icon: Cpu,
    code: 'CAD.06',
    title: 'Sincronización de E/S con Tronador Studio',
    desc: 'Exporta el mapa exacto de entradas y salidas del módulo PLC en JSON para importar los tags directamente en Tronador Studio sin errores de tipeo.',
  },
];

const DELIVERABLES = [
  { name: 'Planos_Tablero.pdf', desc: 'Vectorial multi-hoja + Rótulo ISO 7200' },
  { name: 'Portada_Indice.tex', desc: 'Índice automático LaTeX con enlaces' },
  { name: 'BOM_Materiales.csv', desc: 'Listado consolidado para compras' },
  { name: 'Planilla_Borneras.csv', desc: 'Borne a borne con puenteos y destinos' },
  { name: 'Lista_Cables.csv', desc: 'Secciones, colores y etiquetas de mazo' },
  { name: 'Mapa_IO_PLC.json', desc: 'Sincronización directa con Tronador Studio' },
];

const TronadorElectricalView = ({ onNavigate }) => {
  const [selectedId, setSelectedId] = useState('K1');
  const [ercDemoFault, setErcDemoFault] = useState(false);

  const selected = COMPONENTS[selectedId];

  return (
    <div className={styles.page}>
      {/* Hero */}
      <section className={`${styles.hero} tech-grid-bg`}>
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className="container">
          <div className={styles.topBar}>
            <button type="button" className={styles.backBtn} onClick={() => onNavigate('home')}>
              <ArrowLeft size={15} />
              <span>Volver a FEMAS</span>
            </button>
            <span className={styles.breadcrumb}>FEMAS SUITE // 02 · TRONADOR ELECTRICAL</span>
          </div>

          <motion.div
            className={styles.heroHeader}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.titleRow}>
              <TronadorElectricalIcon size={64} withBadge />
              <div>
                <span className={styles.kicker}>INGENIERÍA Y PLANOS ELÉCTRICOS · IEC 60617</span>
                <h1>Tronador Electrical</h1>
              </div>
            </div>

            <p className={styles.lead}>
              CAD eléctrico 2D con motor de grafo multi-hoja bajo normativa{' '}
              <strong>IEC 60617 / IEC 81346</strong>. Diseñá tableros sin errores con validación{' '}
              <strong>ERC en tiempo real</strong>, trazabilidad pin a pin y exportación directa de E/S
              hacia Tronador Studio.
            </p>

            <div className={styles.heroSpecs}>
              <div>
                <span>NORMATIVA</span>
                <strong>IEC 60617 · IEC 81346</strong>
              </div>
              <div>
                <span>MOTOR</span>
                <strong>Netlist Multi-Hoja &amp; ERC</strong>
              </div>
              <div>
                <span>DOCUMENTACIÓN</span>
                <strong>ISO 7200 · PDF · LaTeX</strong>
              </div>
              <div>
                <span>INTEGRACIÓN</span>
                <strong>Sync E/S → Tronador Studio</strong>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Blueprint Explorer */}
      <section className={styles.cadSection}>
        <div className="container">
          <div className={styles.sectionIntro}>
            <span className={styles.monoGreen}>EXPLORADOR CAD INTERACTIVO // GRAFO ELÉCTRICO</span>
            <h2>Hacé clic en cualquier símbolo para inspeccionar el netlist vivo.</h2>
            <p>
              Probá cómo funciona el inspector <strong>&ldquo;¿Dónde está conectado?&rdquo;</strong> y
              la detección instantánea de errores eléctricos (<strong>ERC</strong>).
            </p>
          </div>

          <div className={styles.cadShell}>
            {/* Top CAD Toolbar */}
            <div className={styles.cadToolbar}>
              <div className={styles.cadTitle}>
                <TronadorElectricalIcon size={20} />
                <span>TRONADOR ELECTRICAL · =M1/+T1 · Hoja 01: Mando 24VDC</span>
              </div>

              <div className={styles.cadControls}>
                <button
                  type="button"
                  className={`${styles.ercBtn} ${ercDemoFault ? styles.ercBtnFault : styles.ercBtnOk}`}
                  onClick={() => setErcDemoFault((v) => !v)}
                >
                  {ercDemoFault ? <AlertTriangle size={14} /> : <CheckCircle2 size={14} />}
                  <span>{ercDemoFault ? 'ERC: 1 ALERTA ACTIVA (Desactivar)' : 'ERC: 0 ERRORES (Simular fallo)'}</span>
                </button>
              </div>
            </div>

            <div className={styles.cadWorkspace}>
              {/* Left Interactive Blueprint SVG */}
              <div className={styles.blueprintPane}>
                <svg viewBox="0 0 560 320" className={styles.blueprintSvg} role="img" aria-label="Esquema eléctrico IEC interactivo">
                  {/* Outer ISO Border */}
                  <rect x="10" y="10" width="540" height="300" rx="6" fill="#06100d" stroke="rgba(16,185,129,0.35)" strokeWidth="1.2" />
                  {/* Column Ruler */}
                  {['01.A', '01.B', '01.C', '01.D'].map((c, idx) => (
                    <g key={c}>
                      <text x={72 + idx * 128} y="27" fill="rgba(52,211,153,0.75)" fontSize="9.5" fontFamily="JetBrains Mono">
                        {c}
                      </text>
                      {idx > 0 && (
                        <line x1={22 + idx * 128} y1="10" x2={22 + idx * 128} y2="274" stroke="rgba(16,185,129,0.09)" />
                      )}
                    </g>
                  ))}
                  <line x1="10" y1="34" x2="550" y2="34" stroke="rgba(16,185,129,0.22)" />

                  {/* Rails */}
                  <line x1="34" y1="62" x2="526" y2="62" stroke="#ef4444" strokeWidth="2" />
                  <text x="34" y="54" fill="#f87171" fontSize="9" fontFamily="JetBrains Mono">+24V DC CONTROL</text>
                  <line x1="34" y1="252" x2="526" y2="252" stroke="#38bdf8" strokeWidth="2" />
                  <text x="34" y="266" fill="#38bdf8" fontSize="9" fontFamily="JetBrains Mono">0V COMÚN</text>

                  {/* Netlist Wires */}
                  <path
                    d="M 86 62 V 104 M 86 144 V 176 H 196 V 104"
                    fill="none"
                    stroke={selectedId === 'Q1' || selectedId === 'S1' ? '#34d399' : '#475569'}
                    strokeWidth={selectedId === 'Q1' || selectedId === 'S1' ? '2.6' : '1.6'}
                  />
                  <path
                    d="M 196 144 V 176 H 294 V 126"
                    fill="none"
                    stroke={selectedId === 'S1' || selectedId === 'A1' ? '#34d399' : '#475569'}
                    strokeWidth={selectedId === 'S1' || selectedId === 'A1' ? '2.6' : '1.6'}
                  />
                  <path
                    d="M 358 148 H 374 V 196 H 462 V 178"
                    fill="none"
                    stroke={selectedId === 'A1' || selectedId === 'X1' || selectedId === 'K1' ? '#34d399' : '#475569'}
                    strokeWidth={selectedId === 'A1' || selectedId === 'X1' || selectedId === 'K1' ? '2.6' : '1.6'}
                  />
                  <line x1="462" y1="214" x2="462" y2="252" stroke="#38bdf8" strokeWidth="1.8" />

                  {/* Simulated ERC Fault Short/Warning Highlight */}
                  {ercDemoFault && (
                    <g>
                      <line x1="462" y1="62" x2="462" y2="178" stroke="#ef4444" strokeWidth="2.4" strokeDasharray="5 4" />
                      <rect x="380" y="76" width="150" height="36" rx="6" fill="rgba(239,68,68,0.18)" stroke="#ef4444" strokeWidth="1.4" />
                      <text x="390" y="92" fill="#fca5a5" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono">
                        ERC-004: CONFLICTO
                      </text>
                      <text x="390" y="104" fill="#fecaca" fontSize="8" fontFamily="JetBrains Mono">
                        +24V directo a Q0 / K1
                      </text>
                    </g>
                  )}

                  {/* Clickable Component -Q1 */}
                  <g className={styles.svgClickable} onClick={() => setSelectedId('Q1')}>
                    <rect
                      x="60"
                      y="104"
                      width="52"
                      height="40"
                      rx="5"
                      fill={selectedId === 'Q1' ? 'rgba(16,185,129,0.22)' : '#0c1d18'}
                      stroke={selectedId === 'Q1' ? '#34d399' : '#10b981'}
                      strokeWidth={selectedId === 'Q1' ? '2.2' : '1.3'}
                    />
                    <text x="72" y="128" fill="#ecfdf5" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">-Q1</text>
                    <text x="64" y="98" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">4A MCB</text>
                  </g>

                  {/* Clickable Component -S1 */}
                  <g className={styles.svgClickable} onClick={() => setSelectedId('S1')}>
                    <rect
                      x="170"
                      y="104"
                      width="52"
                      height="40"
                      rx="5"
                      fill={selectedId === 'S1' ? 'rgba(16,185,129,0.22)' : '#0c1d18'}
                      stroke={selectedId === 'S1' ? '#34d399' : '#10b981'}
                      strokeWidth={selectedId === 'S1' ? '2.2' : '1.3'}
                    />
                    <text x="183" y="128" fill="#ecfdf5" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">-S1</text>
                    <text x="169" y="98" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">MARCHA</text>
                  </g>

                  {/* Clickable Component -A1 (PLC) */}
                  <g className={styles.svgClickable} onClick={() => setSelectedId('A1')}>
                    <rect
                      x="274"
                      y="86"
                      width="84"
                      height="82"
                      rx="6"
                      fill={selectedId === 'A1' ? 'rgba(14,165,233,0.24)' : '#0b1829'}
                      stroke={selectedId === 'A1' ? '#38bdf8' : '#0ea5e9'}
                      strokeWidth={selectedId === 'A1' ? '2.2' : '1.4'}
                    />
                    <text x="288" y="108" fill="#38bdf8" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">-A1 PLC</text>
                    <text x="284" y="128" fill="#cbd5e1" fontSize="8.5" fontFamily="JetBrains Mono">I0 · START</text>
                    <text x="284" y="152" fill="#34d399" fontSize="8.5" fontFamily="JetBrains Mono">Q0 · MORDAZA</text>
                  </g>

                  {/* Clickable Component -X1 (Terminal) */}
                  <g className={styles.svgClickable} onClick={() => setSelectedId('X1')}>
                    <circle
                      cx="374"
                      cy="196"
                      r="14"
                      fill={selectedId === 'X1' ? 'rgba(251,188,7,0.24)' : '#1a180d'}
                      stroke="#fbbc07"
                      strokeWidth={selectedId === 'X1' ? '2.4' : '1.5'}
                    />
                    <text x="364" y="200" fill="#fbbc07" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono">X1</text>
                    <text x="352" y="224" fill="#fbbc07" fontSize="8" fontFamily="JetBrains Mono">-X1:04</text>
                  </g>

                  {/* Clickable Component -K1 (Coil) */}
                  <g className={styles.svgClickable} onClick={() => setSelectedId('K1')}>
                    <rect
                      x="434"
                      y="178"
                      width="56"
                      height="36"
                      rx="5"
                      fill={selectedId === 'K1' ? 'rgba(16,185,129,0.25)' : '#0c1d18'}
                      stroke={selectedId === 'K1' ? '#34d399' : '#10b981'}
                      strokeWidth={selectedId === 'K1' ? '2.2' : '1.4'}
                    />
                    <text x="450" y="200" fill="#ecfdf5" fontSize="11" fontWeight="700" fontFamily="JetBrains Mono">-K1</text>
                    <text x="434" y="228" fill="#34d399" fontSize="7.8" fontFamily="JetBrains Mono">NA: 02.B1</text>
                  </g>

                  {/* ISO 7200 Mini Title Block */}
                  <rect x="10" y="274" width="540" height="36" fill="#091914" stroke="rgba(16,185,129,0.3)" />
                  <text x="24" y="296" fill="#34d399" fontSize="9" fontFamily="JetBrains Mono">
                    RÓTULO ISO 7200 // PROYECTO: CELDA_AUTOMOTRIZ_01 · =M1/+T1 · REV 03 · HOJA 01/08
                  </text>
                </svg>

                {/* Quick selector pills for mobile / accessibility */}
                <div className={styles.componentPills}>
                  {Object.keys(COMPONENTS).map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`${styles.compPill} ${selectedId === key ? styles.compPillActive : ''}`}
                      onClick={() => setSelectedId(key)}
                    >
                      -{key}
                    </button>
                  ))}
                </div>
              </div>

              {/* Right Live Connectivity Inspector */}
              <div className={styles.inspectorPane}>
                <div className={styles.inspectorHeader}>
                  <span>¿DÓNDE ESTÁ CONECTADO?</span>
                  <span className={styles.coordBadge}>{selected.coord}</span>
                </div>

                <div className={styles.inspectorMain}>
                  <code className={styles.iecTag}>{selected.tag}</code>
                  <h3>{selected.name}</h3>
                  <div className={styles.metaRow}>
                    <span>{selected.voltage}</span>
                    <span className={styles.syncTag}>{selected.plcSync}</span>
                  </div>
                </div>

                <div className={styles.connList}>
                  <small>CONEXIONES PIN A PIN EN EL GRAFO</small>
                  {selected.connections.map((c) => (
                    <div key={c.pin} className={styles.connItem}>
                      <div className={styles.connTop}>
                        <strong>Pin {c.pin}</strong>
                        <span>{c.wire}</span>
                      </div>
                      <p>→ {c.target}</p>
                    </div>
                  ))}
                </div>

                <div className={styles.mirrorBox}>
                  <small>REFERENCIA CRUZADA / ESPEJO</small>
                  <p>{selected.mirror}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className={styles.featuresSection}>
        <div className="container">
          <div className={styles.sectionIntro}>
            <span className={styles.monoGreen}>ARQUITECTURA DE INGENIERÍA // IEC 60617 &amp; 81346</span>
            <h2>Diseñado para el ritmo real de oficina técnica y taller.</h2>
          </div>

          <div className={styles.capGrid}>
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article key={cap.code} className={styles.capCard}>
                  <div className={styles.capTop}>
                    <div className={styles.capIcon}>
                      <Icon size={20} />
                    </div>
                    <span className={styles.codeTag}>{cap.code}</span>
                  </div>
                  <h3>{cap.title}</h3>
                  <p>{cap.desc}</p>
                </article>
              );
            })}
          </div>

          {/* Deliverables Strip */}
          <div className={styles.deliverablesBox}>
            <div className={styles.deliverablesHead}>
              <span className={styles.monoGreen}>ENTREGABLES DE FABRICACIÓN</span>
              <h3>Exportación limpia en un clic para compras, tablero y PLC.</h3>
            </div>
            <div className={styles.deliverablesGrid}>
              {DELIVERABLES.map((item) => (
                <div key={item.name} className={styles.deliverableItem}>
                  <code className="mono-code">{item.name}</code>
                  <span>{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Cross-link to Tronador Studio */}
      <section className={styles.crossLinkSection}>
        <div className="container">
          <div className={styles.crossCard}>
            <div className={styles.crossLeft}>
              <TronadorStudioIcon size={50} withBadge />
              <div>
                <span className={styles.crossKicker}>CONTINUAR EL FLUJO DE LA SUITE</span>
                <h3>Tronador Studio — Programación PLC IEC 61131-3</h3>
                <p>
                  Llevá el Mapa de E/S exportado desde este plano directo a GRAFCET, Ladder, Texto
                  Estructurado y Planta Virtual.
                </p>
              </div>
            </div>
            <div className={styles.crossActions}>
              <button
                type="button"
                className="btn btn-studio"
                onClick={() => onNavigate('studio')}
              >
                <span>Ver Tronador Studio</span>
                <ArrowRight size={16} />
              </button>
              <a href="mailto:fe.mas.ingenieria@gmail.com" className="btn btn-ghost">
                <Mail size={16} />
                <span>Solicitar Demo</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default TronadorElectricalView;
