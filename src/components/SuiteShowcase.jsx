import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { TronadorStudioIcon, TronadorElectricalIcon } from './BrandIcons';
import styles from './SuiteShowcase.module.css';

const SuiteShowcase = ({ onNavigate }) => {
  return (
    <section id="suite-tronador" className={`${styles.suiteSection} tech-grid-bg`}>
      <div className="container">
        <div className={styles.header}>
          <span className="mono-tag">02 // SUITE TRONADOR — VISTAS DEDICADAS</span>
          <h2>
            Dos herramientas de ingeniería.{' '}
            <span>Un solo flujo sincronizado.</span>
          </h2>
          <p>
            Explorá en detalle cada plataforma en su propia vista dedicada: arquitectura técnica,
            demostraciones interactivas y cómo eliminan la fricción entre el tablero eléctrico y el PLC.
          </p>
        </div>

        {/* Sync Bridge Indicator */}
        <div className={styles.syncBar}>
          <span className={styles.syncNodeBlue}>Tronador Studio (.fplc)</span>
          <span className={styles.syncBridge}>
            <ArrowLeftRight size={14} />
            <span>SINCRONIZACIÓN BIDIRECCIONAL DE E/S (JSON ↔ GlobalVars)</span>
          </span>
          <span className={styles.syncNodeGreen}>Tronador Electrical (.teproj)</span>
        </div>

        <div className={styles.cardsGrid}>
          {/* TRONADOR STUDIO CARD */}
          <motion.article
            className={`${styles.productCard} ${styles.studioCard}`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onNavigate('studio')}
          >
            <div className={styles.cardGlowStudio} aria-hidden="true" />
            <div className={styles.cardTop}>
              <div className={styles.productIdentity}>
                <TronadorStudioIcon size={48} withBadge />
                <div>
                  <span className={styles.kickerStudio}>PLC IDE · IEC 61131-3</span>
                  <h3>Tronador Studio</h3>
                </div>
              </div>
              <span className={styles.indexTag}>VISTA 01</span>
            </div>

            <p className={styles.productDesc}>
              Entorno completo para especificar secuencias en <strong>GRAFCET</strong>, programar en{' '}
              <strong>Ladder (LD) y Texto Estructurado (ST)</strong>, validar en{' '}
              <strong>Planta Virtual</strong> y descargar programas verificados a controladores industriales.
            </p>

            <div className={styles.featurePills}>
              <span>Secuencia GRAFCET</span>
              <span>Editores LD / ST / FBD</span>
              <span>SoftPLC + Planta Virtual</span>
              <span>Descarga Atómica A/B</span>
              <span>Hardware Modular</span>
            </div>

            <ul className={styles.highlights}>
              <li>
                <CheckCircle2 size={15} />
                Puesta en marcha virtual antes de energizar la máquina física.
              </li>
              <li>
                <CheckCircle2 size={15} />
                Seguridad operativa estricta: validación de placa, CRC32 y control explícito RUN/STOP.
              </li>
            </ul>

            <div className={styles.cardFooter}>
              <button
                type="button"
                className="btn btn-studio"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('studio');
                }}
              >
                <span>Abrir vista Tronador Studio</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.article>

          {/* TRONADOR ELECTRICAL CARD */}
          <motion.article
            className={`${styles.productCard} ${styles.electricalCard}`}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onNavigate('electrical')}
          >
            <div className={styles.cardGlowElectrical} aria-hidden="true" />
            <div className={styles.cardTop}>
              <div className={styles.productIdentity}>
                <TronadorElectricalIcon size={48} withBadge />
                <div>
                  <span className={styles.kickerElectrical}>CAD ELÉCTRICO · IEC 60617</span>
                  <h3>Tronador Electrical</h3>
                </div>
              </div>
              <span className={styles.indexTag}>VISTA 02</span>
            </div>

            <p className={styles.productDesc}>
              Ingeniería y planos eléctricos CAD 2D bajo normativa <strong>IEC 60617 / IEC 81346</strong>,
              con motor de grafo multi-hoja, trazador <strong>&ldquo;¿Dónde está conectado?&rdquo;</strong>,
              validación ERC en vivo y salidas de taller listas para fabricación.
            </p>

            <div className={styles.featurePills}>
              <span>Símbolos IEC 60617</span>
              <span>Netlist Multi-Hoja</span>
              <span>Validación ERC</span>
              <span>¿Dónde está conectado?</span>
              <span>BOM · Borneras · PDF</span>
            </div>

            <ul className={styles.highlights}>
              <li>
                <CheckCircle2 size={15} />
                Espejo automático de contactos bajo bobinas con salto directo por coordenadas (01.C4).
              </li>
              <li>
                <CheckCircle2 size={15} />
                Exportación directa de Mapa de E/S PLC hacia Tronador Studio sin recargar tags a mano.
              </li>
            </ul>

            <div className={styles.cardFooter}>
              <button
                type="button"
                className="btn btn-electrical"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate('electrical');
                }}
              >
                <span>Abrir vista Tronador Electrical</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
};

export default SuiteShowcase;
