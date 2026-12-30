import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowUpRight, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { FemasBrandLogo } from './BrandIcons';
import ThemeToggle from './ThemeToggle';
import styles from './Navbar.module.css';

const Navbar = ({ activeRoute, onNavigate, onReplayIntro }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (route, hash = null) => {
    setIsMenuOpen(false);
    onNavigate(route, hash);
  };

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''}`}>
      <div className={`container ${styles.navInner}`}>
        {/* Brand */}
        <button
          type="button"
          className={styles.brandBtn}
          onClick={() => handleLink('home')}
          aria-label="Ir al inicio de FEMAS"
        >
          <FemasBrandLogo size={30} />
          <div className={styles.brandText}>
            <strong>FEMAS</strong>
            <span>TECNOLOGÍA INDUSTRIAL</span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className={styles.desktopNav} aria-label="Navegación principal">
          <button
            type="button"
            className={`${styles.navItem} ${activeRoute === 'home' ? styles.activeHome : ''}`}
            onClick={() => handleLink('home')}
          >
            Inicio
          </button>
          <button
            type="button"
            className={styles.navItem}
            onClick={() => handleLink('home', 'historia')}
          >
            Historia
          </button>
          <button
            type="button"
            className={`${styles.navItem} ${styles.productItem} ${
              activeRoute === 'studio' ? styles.activeStudio : ''
            }`}
            onClick={() => handleLink('studio')}
          >
            <span className={styles.dotStudio} />
            Tronador Studio
          </button>
          <button
            type="button"
            className={`${styles.navItem} ${styles.productItem} ${
              activeRoute === 'electrical' ? styles.activeElectrical : ''
            }`}
            onClick={() => handleLink('electrical')}
          >
            <span className={styles.dotElectrical} />
            Tronador Electrical
          </button>
          <button
            type="button"
            className={styles.navItem}
            onClick={() => handleLink('home', 'laboratorio')}
          >
            Lab &amp; Servicios
          </button>
        </nav>

        {/* Desktop Actions */}
        <div className={styles.actions}>
          {onReplayIntro && (
            <button
              type="button"
              className={styles.iconBtn}
              onClick={onReplayIntro}
              title="Reproducir animación de bienvenida"
              aria-label="Reproducir animación de bienvenida"
            >
              <RotateCcw size={15} />
            </button>
          )}
          <ThemeToggle />
          <button
            type="button"
            className={styles.contactBtn}
            onClick={() => handleLink('home', 'contacto')}
          >
            <span>Contacto</span>
            <ArrowUpRight size={15} />
          </button>
        </div>

        {/* Mobile Controls */}
        <div className={styles.mobileControls}>
          <ThemeToggle />
          <button
            type="button"
            className={styles.menuBtn}
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-label={isMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {isMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            className={styles.mobileDrawer}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className={styles.mobileLinks}>
              <button type="button" onClick={() => handleLink('home')}>
                <span>00</span> Inicio
              </button>
              <button type="button" onClick={() => handleLink('home', 'historia')}>
                <span>01</span> Historia &amp; Stack
              </button>
              <button
                type="button"
                className={activeRoute === 'studio' ? styles.mobileActiveStudio : ''}
                onClick={() => handleLink('studio')}
              >
                <span className={styles.textStudio}>02</span> Tronador Studio (PLC IDE)
              </button>
              <button
                type="button"
                className={activeRoute === 'electrical' ? styles.mobileActiveElectrical : ''}
                onClick={() => handleLink('electrical')}
              >
                <span className={styles.textElectrical}>03</span> Tronador Electrical (CAD IEC)
              </button>
              <button type="button" onClick={() => handleLink('home', 'laboratorio')}>
                <span>04</span> Laboratorio &amp; Servicios
              </button>
              <button type="button" onClick={() => handleLink('home', 'contacto')}>
                <span>05</span> Contacto directo
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
