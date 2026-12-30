import React, { useState, lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Lock,
  Play,
  Zap,
  ShieldCheck,
  Microscope,
  Cpu,
  Sliders,
  Gauge,
  Activity,
} from 'lucide-react';
import { HmiPlcIcon } from './BrandIcons';
import styles from './Services.module.css';

const WeldCalculator = lazy(() => import('./weld-calculator/WeldCalculator'));
const RogowskiCalculator = lazy(() => import('./rogowski-calculator/RogowskiCalculator'));
const HMIMicroSimulator = lazy(() => import('./hmi-simulator/HMIMicroSimulator'));
const SpotStrengthCalculator = lazy(() => import('./spot-strength-calculator/SpotStrengthCalculator'));
const LoginModal = lazy(() => import('./LoginModal'));
const SpotWeldDetails = lazy(() => import('./SpotWeldDetails'));

const ModalFallback = () => (
  <div
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 2000,
      background: 'rgba(7, 8, 11, 0.72)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.82rem',
      letterSpacing: '0.12em',
      color: '#f8fafc',
    }}
  >
    CARGANDO HERRAMIENTA...
  </div>
);

const Services = () => {
  const [showCalculator, setShowCalculator] = useState(false);
  const [showRogowski, setShowRogowski] = useState(false);
  const [showHmi, setShowHmi] = useState(false);
  const [showSpotWeld, setShowSpotWeld] = useState(false);
  const [showSpotStrength, setShowSpotStrength] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  const handleWeldMasterClick = () => {
    if (isAuthenticated) {
      setShowCalculator(true);
    } else {
      setPendingAction('weld');
      setShowLogin(true);
    }
  };

  const handleRogowskiClick = () => {
    if (isAuthenticated) {
      setShowRogowski(true);
    } else {
      setPendingAction('rogowski');
      setShowLogin(true);
    }
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setShowLogin(false);

    if (pendingAction === 'rogowski') {
      setShowRogowski(true);
    } else if (pendingAction === 'weld') {
      setShowCalculator(true);
    }
    setPendingAction(null);
  };

  const loginAppData =
    pendingAction === 'rogowski'
      ? { name: 'Rogowski Calculator', icon: '⚡' }
      : { name: 'WeldMaster PRO', icon: '🧮' };

  const labTools = [
    {
      id: 'hmi',
      tag: 'DEMO ABIERTA',
      isOpen: true,
      accent: '#ec681f',
      code: 'LAB.01',
      title: 'HMI Micro Simulator',
      desc: 'Panel SCADA interactivo con ciclo de soldadura por etapas (sujeción, pulso, forja), alarmas, telemetría en vivo y terminal de eventos.',
      specs: ['Ciclo de estados', 'Telemetría en vivo', 'KPI de planta'],
      cta: 'Ejecutar Simulador',
      icon: <HmiPlcIcon size={34} withBadge />,
      action: () => setShowHmi(true),
    },
    {
      id: 'strength',
      tag: 'DEMO ABIERTA',
      isOpen: true,
      accent: '#00ff9d',
      code: 'LAB.02',
      title: 'Spot Strength Calculator',
      desc: 'Estimador de resistencia mecánica de puntos de soldadura (tracción/cizalla) con gráficos y visualización estructural del nugget.',
      specs: ['Cálculo de cizalla', 'Gráficos en vivo', 'Validación DT'],
      cta: 'Abrir Calculadora',
      icon: (
        <div className={styles.toolIconBox} style={{ borderColor: 'rgba(0,255,157,0.35)', color: '#00ff9d' }}>
          <Gauge size={22} />
        </div>
      ),
      action: () => setShowSpotStrength(true),
    },
    {
      id: 'weldmaster',
      tag: isAuthenticated ? 'DESBLOQUEADO' : 'ACCESO CLIENTES',
      isOpen: isAuthenticated,
      accent: '#fbbc07',
      code: 'LAB.03',
      title: 'WeldMaster PRO',
      desc: 'Cálculo avanzado de parámetros de soldadura por puntos y proyección: stackup multi-chapa, energía, fuerza y ventana de soldabilidad.',
      specs: ['Hasta 3 chapas', 'Proyección y Puntos', 'Ventana de proceso'],
      cta: isAuthenticated ? 'Abrir WeldMaster' : 'Ingresar a WeldMaster',
      icon: (
        <div className={styles.toolIconBox} style={{ borderColor: 'rgba(251,188,7,0.4)', color: '#fbbc07' }}>
          <Sliders size={22} />
        </div>
      ),
      action: handleWeldMasterClick,
    },
    {
      id: 'rogowski',
      tag: isAuthenticated ? 'DESBLOQUEADO' : 'ACCESO CLIENTES',
      isOpen: isAuthenticated,
      accent: '#22d3ee',
      code: 'LAB.04',
      title: 'Rogowski Calculator',
      desc: 'Diseño e instrumentación de bobinas Rogowski para medición de altas corrientes de soldadura, inductancia mutua M y respuesta de integrador.',
      specs: ['Inductancia mutua M', 'Visualizador 2D', 'Calibración ADC'],
      cta: isAuthenticated ? 'Abrir Rogowski' : 'Ingresar a Rogowski',
      icon: (
        <div className={styles.toolIconBox} style={{ borderColor: 'rgba(34,211,238,0.4)', color: '#22d3ee' }}>
          <Activity size={22} />
        </div>
      ),
      action: handleRogowskiClick,
    },
  ];

  const capabilities = [
    {
      code: 'CAP.01',
      icon: Zap,
      title: 'Soldadura por Puntos & Retrofitting',
      desc: 'Proyectos llave en mano, controles de precisión, sincronización de carga (Interlock), diagnóstico de potencia y blindaje Poka-Yoke.',
      actionLabel: 'Ver los 9 pilares de servicio',
      action: () => setShowSpotWeld(true),
    },
    {
      code: 'CAP.02',
      icon: Cpu,
      title: 'Hardware Electrónico & PLC a Medida',
      desc: 'Fabricación de placas de control industrial, instrumentación Rogowski y celdas de carga integradas con nuestro firmware base.',
    },
    {
      code: 'CAP.03',
      icon: ShieldCheck,
      title: 'Automatización, HMI & Trazabilidad',
      desc: 'Paneles táctiles embebidos, historian de piezas, registro de ondas de soldadura y software de gestión a medida para planta.',
    },
    {
      code: 'CAP.04',
      icon: Microscope,
      title: 'Laboratorio de Ensayos (DT / NDT)',
      desc: 'Certificación de parámetros, auditorías de repetibilidad y validación destructiva y no destructiva para estándares automotrices.',
    },
  ];

  return (
    <section id="laboratorio" className={styles.section}>
      <div className="container">
        {/* PART 1: ENGINEERING LAB */}
        <div className={styles.blockHeader}>
          <span className="mono-tag">03 // ENGINEERING LAB — PRUEBA EN NAVEGADOR</span>
          <h2>
            Herramientas reales que usamos en planta,{' '}
            <span>abiertas para probar ahora.</span>
          </h2>
          <p>
            No mostramos solo renders: probá nuestro simulador HMI y nuestras calculadoras de
            ingeniería de soldadura directamente en esta página.
          </p>
        </div>

        <div className={styles.labGrid}>
          {labTools.map((tool, index) => (
            <motion.article
              key={tool.id}
              className={styles.labCard}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: index * 0.06, ease: [0.22, 1, 0.36, 1] }}
              onClick={tool.action}
            >
              <div className={styles.labTop}>
                {tool.icon}
                <div className={styles.labBadges}>
                  <span className={styles.codePill}>{tool.code}</span>
                  <span
                    className={`${styles.accessPill} ${
                      tool.isOpen ? styles.accessOpen : styles.accessLocked
                    }`}
                  >
                    {tool.isOpen ? <Play size={11} /> : <Lock size={11} />}
                    {tool.tag}
                  </span>
                </div>
              </div>

              <h3>{tool.title}</h3>
              <p>{tool.desc}</p>

              <div className={styles.specTags}>
                {tool.specs.map((spec) => (
                  <span key={spec}>{spec}</span>
                ))}
              </div>

              <div className={styles.labCta} style={{ color: tool.accent }}>
                <span>{tool.cta}</span>
                <ArrowRight size={15} />
              </div>
            </motion.article>
          ))}
        </div>

        {/* PART 2: INDUSTRIAL CAPABILITIES */}
        <div className={styles.capDivider} />

        <div className={styles.blockHeader}>
          <span className="mono-tag">04 // SERVICIOS DE INGENIERÍA EN PLANTA</span>
          <h2>
            Cobertura integral para líneas{' '}
            <span>automotrices y manufactureras.</span>
          </h2>
        </div>

        <div className={styles.capGrid}>
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.code}
                className={`${styles.capCard} ${cap.action ? styles.capInteractive : ''}`}
                onClick={cap.action}
              >
                <div className={styles.capTop}>
                  <div className={styles.capIcon}>
                    <Icon size={20} />
                  </div>
                  <span className={styles.codePill}>{cap.code}</span>
                </div>
                <h3>{cap.title}</h3>
                <p>{cap.desc}</p>
                {cap.action && (
                  <div className={styles.capLink}>
                    <span>{cap.actionLabel}</span>
                    <ArrowRight size={15} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Suspense fallback={<ModalFallback />}>
        {showLogin && (
          <LoginModal
            onLogin={handleLoginSuccess}
            onClose={() => setShowLogin(false)}
            appName={loginAppData.name}
            appIcon={loginAppData.icon}
          />
        )}

        {showCalculator && <WeldCalculator onClose={() => setShowCalculator(false)} />}
        {showRogowski && <RogowskiCalculator onClose={() => setShowRogowski(false)} />}
        {showSpotWeld && <SpotWeldDetails onClose={() => setShowSpotWeld(false)} />}
        {showSpotStrength && <SpotStrengthCalculator onClose={() => setShowSpotStrength(false)} />}
        {showHmi && <HMIMicroSimulator onClose={() => setShowHmi(false)} />}
      </Suspense>
    </section>
  );
};

export default Services;
