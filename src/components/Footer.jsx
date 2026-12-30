import React from 'react';
import { FemasBrandLogo } from './BrandIcons';
import styles from './Footer.module.css';

const Footer = ({ onNavigate }) => {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerGrid}`}>
        <div className={styles.brandCol}>
          <div className={styles.brandHeader}>
            <FemasBrandLogo size={28} />
            <div>
              <strong>FEMAS</strong>
              <span>TECNOLOGÍA INDUSTRIAL</span>
            </div>
          </div>
          <p>
            Ingeniería de precisión en soldadura por puntos, hardware PLC y desarrollo de software
            industrial desde Córdoba, Argentina.
          </p>
        </div>

        <div className={styles.linksCol}>
          <h4>SUITE TRONADOR</h4>
          <button type="button" onClick={() => onNavigate('studio')}>
            Tronador Studio (PLC IDE)
          </button>
          <button type="button" onClick={() => onNavigate('electrical')}>
            Tronador Electrical (CAD IEC)
          </button>
        </div>

        <div className={styles.linksCol}>
          <h4>NAVEGACIÓN</h4>
          <button type="button" onClick={() => onNavigate('home')}>
            Inicio
          </button>
          <button type="button" onClick={() => onNavigate('home', 'historia')}>
            Historia &amp; Stack
          </button>
          <button type="button" onClick={() => onNavigate('home', 'laboratorio')}>
            Engineering Lab
          </button>
        </div>

        <div className={styles.linksCol}>
          <h4>CONTACTO</h4>
          <a href="mailto:fe.mas.ingenieria@gmail.com">fe.mas.ingenieria@gmail.com</a>
          <span className={styles.metaText}>Córdoba, Argentina</span>
        </div>
      </div>

      <div className={`container ${styles.bottomBar}`}>
        <span>&copy; {new Date().getFullYear()} FEMAS Tecnología Industrial. Todos los derechos reservados.</span>
        <span className={styles.monoStatus}>SYS // ONLINE · IEC 61131-3 &amp; 60617</span>
      </div>
    </footer>
  );
};

export default Footer;
