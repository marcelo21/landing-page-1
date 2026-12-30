import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Play,
  Square,
  Cpu,
  ShieldCheck,
  Workflow,
  Code2,
  Factory,
  UploadCloud,
  CheckCircle2,
  Mail,
} from 'lucide-react';
import { TronadorStudioIcon, TronadorElectricalIcon } from '../components/BrandIcons';
import styles from './TronadorStudioView.module.css';

const WORKSPACES = [
  { id: 'grafcet', label: '01 · Secuencia GRAFCET', icon: Workflow },
  { id: 'editors', label: '02 · Ladder & ST', icon: Code2 },
  { id: 'plant', label: '03 · Planta Virtual', icon: Factory },
  { id: 'deploy', label: '04 · Descarga FPLC A/B', icon: UploadCloud },
];

const GRAFCET_STEPS = [
  { id: '00', name: 'REPOSO', cond: 'I0_START · ¬I1_EMG', action: 'Q3_READY (N)', desc: 'Espera pieza en posición y autorización de seguridad.' },
  { id: '01', name: 'SUJECIÓN', cond: 'I2_PRESION_OK', action: 'Q0_MORDAZA (S)', desc: 'Cierre de electrodos y verificación de presión neumática.' },
  { id: '02', name: 'PULSO WELD', cond: 'T1 / 220ms', action: 'Q1_DISPARO (L)', desc: 'Disparo controlado con medición de corriente Rogowski.' },
  { id: '03', name: 'FORJA & FIN', cond: 'T2 / 140ms', action: 'Q0_MORDAZA (R) · C := C + 1', desc: 'Enfriamiento bajo presión y conteo de pieza validada.' },
];

const DEPLOY_STEPS = [
  { step: '01', title: 'Compilación y Validación', detail: 'Verificación de reglas IEC, uso de recursos e integridad CRC32 antes de transferir' },
  { step: '02', title: 'Verificación de Controlador', detail: 'Validación automática de compatibilidad con el equipo conectado y sesión segura' },
  { step: '03', title: 'Confirmación STOP', detail: 'Transición RUN → STOP explícita del operador antes de escribir memoria' },
  { step: '04', title: 'Transferencia Atómica A/B', detail: 'Escritura verificada en banco alterno con rollback automático ante cortes' },
  { step: '05', title: 'Arranque Seguro RUN', detail: 'El equipo permanece en STOP tras activar; el operador confirma Inicio CPU (RUN)' },
];

const TronadorStudioView = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState('grafcet');
  const [isSimulating, setIsSimulating] = useState(true);
  const [simStep, setSimStep] = useState(1);

  useEffect(() => {
    if (!isSimulating) return undefined;
    const timer = setInterval(() => {
      setSimStep((prev) => (prev + 1) % 4);
    }, 1900);
    return () => clearInterval(timer);
  }, [isSimulating]);

  return (
    <div className={styles.page}>
      {/* Top Hero */}
      <section className={`${styles.hero} tech-grid-bg`}>
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className="container">
          <div className={styles.topBar}>
            <button type="button" className={styles.backBtn} onClick={() => onNavigate('home')}>
              <ArrowLeft size={15} />
              <span>Volver a FEMAS</span>
            </button>
            <span className={styles.breadcrumb}>FEMAS SUITE // 01 · TRONADOR STUDIO</span>
          </div>

          <motion.div
            className={styles.heroHeader}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.titleRow}>
              <TronadorStudioIcon size={64} withBadge />
              <div>
                <span className={styles.kicker}>IDE DE AUTOMATIZACIÓN PLC · IEC 61131-3</span>
                <h1>Tronador Studio</h1>
              </div>
            </div>

            <p className={styles.lead}>
              Diseñado bajo filosofía <strong>TIA Portal / CODESYS</strong> para nuestra plataforma
              de control industrial. Especificá en <strong>GRAFCET</strong>, programá en{' '}
              <strong>Ladder o Texto Estructurado</strong>, probá en <strong>Planta Virtual</strong> y
              descargá programas verificados sin detener ni arriesgar la línea.
            </p>

            <div className={styles.heroSpecs}>
              <div>
                <span>LENGUAJES</span>
                <strong>GRAFCET · LD · ST · FBD</strong>
              </div>
              <div>
                <span>SIMULACIÓN</span>
                <strong>SoftPLC + Planta Virtual</strong>
              </div>
              <div>
                <span>DESPLIEGUE</span>
                <strong>Bytecode FPLC A/B · CRC32</strong>
              </div>
              <div>
                <span>ARQUITECTURA</span>
                <strong>Tauri v2 · Rust · React</strong>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive IDE Workbench Showcase */}
      <section className={styles.workbenchSection}>
        <div className="container">
          <div className={styles.sectionIntro}>
            <span className={styles.monoBlue}>EXPERIENCIA INTERACTIVA // EXPLORÁ EL IDE</span>
            <h2>Cuatro entornos integrados en un solo ciclo de vida PLC.</h2>
            <p>
              Cambiá entre vistas del IDE y encendé o pausá el SoftPLC para ver cómo fluye un ciclo
              real de máquina desde la secuencia hasta la memoria flash del controlador.
            </p>
          </div>

          {/* IDE Shell Frame */}
          <div className={styles.ideFrame}>
            {/* Top Lifecycle Toolbar */}
            <div className={styles.ideToolbar}>
              <div className={styles.ideTitle}>
                <TronadorStudioIcon size={20} />
                <span>TRONADOR STUDIO · Proyecto_Celda_Soldadura.tsproj</span>
              </div>

              <div className={styles.ideControls}>
                <div className={styles.cpuLeds}>
                  <span className={isSimulating ? styles.ledRunOn : styles.ledOff}>● RUN</span>
                  <span className={!isSimulating ? styles.ledStopOn : styles.ledOff}>● STOP</span>
                </div>
                <button
                  type="button"
                  className={`${styles.simBtn} ${isSimulating ? styles.simBtnActive : ''}`}
                  onClick={() => setIsSimulating((v) => !v)}
                >
                  {isSimulating ? <Square size={13} /> : <Play size={13} />}
                  <span>{isSimulating ? 'Detener SoftPLC' : 'Simular SoftPLC'}</span>
                </button>
              </div>
            </div>

            {/* Workspace Tabs */}
            <div className={styles.ideTabs} role="tablist">
              {WORKSPACES.map((ws) => {
                const Icon = ws.icon;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === ws.id}
                    className={`${styles.ideTab} ${activeTab === ws.id ? styles.ideTabActive : ''}`}
                    onClick={() => setActiveTab(ws.id)}
                  >
                    <Icon size={15} />
                    <span>{ws.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Stage */}
            <div className={styles.ideBody}>
              <AnimatePresence mode="wait">
                {activeTab === 'grafcet' && (
                  <motion.div
                    key="grafcet"
                    className={styles.grafcetGrid}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                  >
                    <div className={styles.grafcetChain}>
                      {GRAFCET_STEPS.map((st, idx) => {
                        const active = simStep === idx;
                        return (
                          <div
                            key={st.id}
                            className={`${styles.grafcetNode} ${active ? styles.grafcetNodeActive : ''}`}
                            onClick={() => {
                              setIsSimulating(false);
                              setSimStep(idx);
                            }}
                          >
                            <div className={styles.stepBox}>
                              <span>ETAPA</span>
                              <strong>{st.id}</strong>
                            </div>
                            <div className={styles.stepInfo}>
                              <div className={styles.stepHeader}>
                                <strong>{st.name}</strong>
                                <span className={styles.actionPill}>{st.action}</span>
                              </div>
                              <p>{st.desc}</p>
                              <div className={styles.transRow}>
                                <span>TRANSICIÓN:</span>
                                <code>{st.cond}</code>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className={styles.sideNotes}>
                      <h4>Flujo Top-Down IEC 60848</h4>
                      <p>
                        En Tronador Studio la secuencia GRAFCET es la vista inicial de ingeniería:
                        permite modelar etapas, calificadores (<code>N</code>, <code>S</code>,{' '}
                        <code>R</code>, <code>D</code>, <code>L</code>) y condiciones <code>Y/O</code>{' '}
                        antes de exportar automáticamente bloques sincronizados a Ladder o ST.
                      </p>
                      <div className={styles.ioBoard}>
                        <span>TABLERO E/S EN VIVO</span>
                        <div className={styles.ioRow}>
                          <em className={simStep >= 1 ? styles.ioOn : ''}>I0_START</em>
                          <em className={simStep === 1 || simStep === 2 ? styles.ioOn : ''}>Q0_MORDAZA</em>
                          <em className={simStep === 2 ? styles.ioHot : ''}>Q1_DISPARO</em>
                          <em className={simStep === 0 ? styles.ioOn : ''}>Q3_READY</em>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'editors' && (
                  <motion.div
                    key="editors"
                    className={styles.editorsGrid}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                  >
                    <div className={styles.codePanel}>
                      <div className={styles.panelLabel}>TEXTO ESTRUCTURADO (ST) · MainControl.st</div>
                      <pre className={styles.codePre}>
{`PROGRAM MainControl
VAR
  T_Weld : TON;
  CicloActivo : BOOL;
END_VAR

(* Interlock de seguridad y disparo *)
IF I0_START AND NOT I1_EMG THEN
  Q0_MORDAZA := TRUE;
  T_Weld(IN := I2_PRESION_OK, PT := T#220ms);
  Q1_DISPARO := I2_PRESION_OK AND NOT T_Weld.Q;
ELSE
  Q0_MORDAZA := FALSE;
  Q1_DISPARO := FALSE;
END_IF;
END_PROGRAM`}
                      </pre>
                    </div>

                    <div className={styles.codePanel}>
                      <div className={styles.panelLabel}>LADDER (LD) + VALIDACIÓN FPLC</div>
                      <svg viewBox="0 0 420 184" className={styles.ladderSvg}>
                        <line x1="18" y1="20" x2="18" y2="162" stroke="#38bdf8" strokeWidth="3" />
                        <line x1="402" y1="20" x2="402" y2="162" stroke="#38bdf8" strokeWidth="3" />
                        {/* Rung 1 */}
                        <line x1="18" y1="54" x2="402" y2="54" stroke={simStep >= 1 ? '#00ff9d' : '#475569'} strokeWidth="2.2" />
                        <rect x="44" y="38" width="78" height="32" rx="4" fill="#090f1d" stroke="#00ff9d" strokeWidth="1.6" />
                        <text x="83" y="58" textAnchor="middle" fill="#00ff9d" fontSize="9.5" fontFamily="JetBrains Mono">I0_START</text>
                        <rect x="148" y="38" width="76" height="32" rx="4" fill="#090f1d" stroke="#38bdf8" strokeWidth="1.6" />
                        <text x="186" y="58" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">/I1_EMG</text>
                        <circle cx="352" cy="54" r="18" fill="#090f1d" stroke={simStep >= 1 ? '#00ff9d' : '#475569'} strokeWidth="2" />
                        <text x="352" y="58" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontFamily="JetBrains Mono">Q0</text>
                        {/* Rung 2 */}
                        <line x1="18" y1="124" x2="402" y2="124" stroke={simStep === 2 ? '#ec681f' : '#475569'} strokeWidth="2.2" />
                        <rect x="44" y="108" width="78" height="32" rx="4" fill="#090f1d" stroke="#38bdf8" strokeWidth="1.6" />
                        <text x="83" y="128" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontFamily="JetBrains Mono">I2_PRES</text>
                        <rect x="148" y="102" width="104" height="44" rx="4" fill="#0f172a" stroke="#fbbc07" strokeWidth="1.6" />
                        <text x="200" y="120" textAnchor="middle" fill="#fbbc07" fontSize="9.5" fontFamily="JetBrains Mono">TON · 220ms</text>
                        <text x="200" y="135" textAnchor="middle" fill="#94a3b8" fontSize="8" fontFamily="JetBrains Mono">T_Weld</text>
                        <circle cx="352" cy="124" r="18" fill="#090f1d" stroke={simStep === 2 ? '#ec681f' : '#475569'} strokeWidth="2" />
                        <text x="352" y="128" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontFamily="JetBrains Mono">Q1</text>
                      </svg>
                      <div className={styles.resourceMeters}>
                        <div>
                          <span>INSTRUCCIONES FPLC</span>
                          <strong>48 / 512 (9.4%)</strong>
                        </div>
                        <div>
                          <span>REGISTROS</span>
                          <strong>14 / 128 (10.9%)</strong>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'plant' && (
                  <motion.div
                    key="plant"
                    className={styles.plantGrid}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                  >
                    <div className={styles.plantCanvas}>
                      <svg viewBox="0 0 480 230" className={styles.plantSvg}>
                        {/* Conveyor Base */}
                        <rect x="30" y="168" width="420" height="26" rx="13" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                        {[70, 140, 210, 280, 350, 410].map((cx) => (
                          <circle key={cx} cx={cx} cy="181" r="7" fill="#0f172a" stroke="#64748b" />
                        ))}

                        {/* Welding Press Frame */}
                        <path d="M 176 22 H 304 V 54 H 264 V 90 H 216 V 54 H 176 Z" fill="#172033" stroke="#38bdf8" strokeWidth="1.4" />
                        {/* Moving Pneumatic Cylinder Piston */}
                        <motion.g
                          animate={{ y: simStep === 1 || simStep === 2 ? 32 : 0 }}
                          transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                        >
                          <rect x="228" y="88" width="24" height="32" fill="#94a3b8" />
                          <polygon points="224,120 256,120 248,136 232,136" fill="#d97706" />
                        </motion.g>

                        {/* Workpiece */}
                        <motion.rect
                          x={simStep === 0 ? 78 : simStep === 3 ? 344 : 208}
                          y="146"
                          width="64"
                          height="20"
                          rx="3"
                          fill="#334155"
                          stroke="#94a3b8"
                          strokeWidth="1.4"
                          animate={{ x: simStep === 0 ? 78 : simStep === 3 ? 344 : 208 }}
                          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                        />

                        {/* Weld Spark Glow when step === 2 */}
                        {simStep === 2 && (
                          <motion.circle
                            cx="240"
                            cy="152"
                            r="20"
                            fill="#ec681f"
                            initial={{ opacity: 0.3, scale: 0.7 }}
                            animate={{ opacity: [0.4, 1, 0.4], scale: [0.8, 1.25, 0.9] }}
                            transition={{ duration: 0.45, repeat: Infinity }}
                          />
                        )}

                        {/* Beacon Tower */}
                        <rect x="404" y="54" width="26" height="72" rx="6" fill="#0f172a" stroke="#475569" />
                        <circle cx="417" cy="70" r="7" fill={simStep === 2 ? '#ec681f' : '#334155'} />
                        <circle cx="417" cy="90" r="7" fill={simStep === 1 ? '#fbbc07' : '#334155'} />
                        <circle cx="417" cy="110" r="7" fill={simStep === 0 || simStep === 3 ? '#00ff9d' : '#334155'} />

                        <text x="36" y="34" fill="#38bdf8" fontSize="10" fontFamily="JetBrains Mono">
                          PLANTA VIRTUAL // ESTADO: {GRAFCET_STEPS[simStep].name}
                        </text>
                        <text x="36" y="50" fill="#94a3b8" fontSize="9" fontFamily="JetBrains Mono">
                          ACTUADOR C1: {simStep === 1 || simStep === 2 ? 'EXTENDIDO' : 'RETRAÍDO'} · PULSO:{' '}
                          {simStep === 2 ? 'ACTIVO (11.4 kA)' : 'OFF'}
                        </text>
                      </svg>
                    </div>
                    <div className={styles.sideNotes}>
                      <h4>Virtual Commissioning en 1 clic</h4>
                      <p>
                        Generá una escena de Planta Virtual conectada directamente a los puertos
                        simbólicos de tu GRAFCET. Validá cilindros, sensores, cintas y balizas en vista
                        dividida antes de energizar un solo contactor real.
                      </p>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'deploy' && (
                  <motion.div
                    key="deploy"
                    className={styles.deployGrid}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                  >
                    {DEPLOY_STEPS.map((d) => (
                      <div key={d.step} className={styles.deployRow}>
                        <span className={styles.deployNum}>{d.step}</span>
                        <div>
                          <strong>{d.title}</strong>
                          <p>{d.detail}</p>
                        </div>
                        <CheckCircle2 size={18} className={styles.deployOk} />
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* Simplified Hardware & Safety Pillars */}
      <section className={styles.hwSection}>
        <div className="container">
          <div className={styles.sectionIntro}>
            <span className={styles.monoBlue}>CONTROLADORES &amp; SEGURIDAD OPERATIVA</span>
            <h2>Integración nativa con hardware industrial modular.</h2>
            <p>
              Tronador Studio se adapta a distintas configuraciones de entradas/salidas digitales,
              analógicas e instrumentación de soldadura, validando siempre la compatibilidad del
              equipo antes de transferir.
            </p>
          </div>

          <div className={styles.pillarsGrid}>
            <div className={styles.pillarCard}>
              <Cpu size={22} />
              <h3>Arquitectura Modular</h3>
              <p>
                Compatible con nuestra familia de controladores industriales para automatización
                general, control de soldadura e instrumentación de proceso con conectividad en planta.
              </p>
            </div>
            <div className={styles.pillarCard}>
              <ShieldCheck size={22} />
              <h3>Seguridad Operativa Estricta</h3>
              <p>
                Ninguna descarga detiene o inicia un PLC físico silenciosamente: el equipo arranca en
                estado seguro y cada cambio <code>RUN / STOP</code> exige confirmación explícita.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cross-link to Tronador Electrical */}
      <section className={styles.crossLinkSection}>
        <div className="container">
          <div className={styles.crossCard}>
            <div className={styles.crossLeft}>
              <TronadorElectricalIcon size={50} withBadge />
              <div>
                <span className={styles.crossKicker}>SIGUIENTE VISTA DE LA SUITE</span>
                <h3>Tronador Electrical — Ingeniería y Planos IEC 60617</h3>
                <p>
                  Descubrí cómo nacen los planos eléctricos multi-hoja, la validación ERC y el Mapa de
                  E/S que alimenta directamente a Tronador Studio.
                </p>
              </div>
            </div>
            <div className={styles.crossActions}>
              <button
                type="button"
                className="btn btn-electrical"
                onClick={() => onNavigate('electrical')}
              >
                <span>Ver Tronador Electrical</span>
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

export default TronadorStudioView;
