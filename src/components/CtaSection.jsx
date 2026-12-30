import React from 'react';
import { Mail, ArrowRight, MapPin } from 'lucide-react';
import styles from './CtaSection.module.css';

const CtaSection = ({ onNavigate }) => {
  return (
    <section id="contacto" className={`${styles.ctaSection} tech-grid-bg`}>
      <div className="container">
        <div className={styles.ctaCard}>
          <div className={styles.ctaGlow} aria-hidden="true" />
          <div className={styles.ctaContent}>
            <span className="mono-tag">05 // CONTACTO DIRECTO DE INGENIERÍA</span>
            <h2>
              ¿Querés llevar tu línea o tablero al{' '}
              <span>siguiente nivel técnico?</span>
            </h2>
            <p>
              Coordinemos una demostración de <strong>Tronador Studio</strong> y{' '}
              <strong>Tronador Electrical</strong>, o analicemos tu proyecto de soldadura por
              puntos y automatización en planta.
            </p>

            <div className={styles.ctaActions}>
              <a href="mailto:fe.mas.ingenieria@gmail.com" className="btn btn-primary">
                <Mail size={17} />
                <span>fe.mas.ingenieria@gmail.com</span>
              </a>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onNavigate('studio')}
              >
                <span>Ver Tronador Studio</span>
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => onNavigate('electrical')}
              >
                <span>Ver Tronador Electrical</span>
                <ArrowRight size={16} />
              </button>
            </div>

            <div className={styles.locationMeta}>
              <MapPin size={14} />
              <span>CÓRDOBA, ARGENTINA · 31°25&apos;S 64°11&apos;W · COBERTURA INDUSTRIAL NACIONAL</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CtaSection;
