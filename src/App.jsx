import React, { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import WelcomeSplash from './components/WelcomeSplash';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import StorySection from './components/StorySection';
import SuiteShowcase from './components/SuiteShowcase';
import Services from './components/Services';
import CtaSection from './components/CtaSection';
import Footer from './components/Footer';
import './App.css';

const TronadorStudioView = lazy(() => import('./views/TronadorStudioView'));
const TronadorElectricalView = lazy(() => import('./views/TronadorElectricalView'));

const ViewFallback = () => (
  <div
    style={{
      minHeight: '75vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'var(--font-mono)',
      fontSize: '0.8rem',
      letterSpacing: '0.12em',
      color: 'var(--text-subtle)',
    }}
  >
    CARGANDO VISTA...
  </div>
);

function routeFromPath(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '').toLowerCase();
  if (clean === '/tronador-studio') return 'studio';
  if (clean === '/tronador-electrical') return 'electrical';
  return 'home';
}

function pathFromRoute(route) {
  if (route === 'studio') return '/tronador-studio';
  if (route === 'electrical') return '/tronador-electrical';
  return '/';
}

function App() {
  const [route, setRoute] = useState(() =>
    typeof window !== 'undefined' ? routeFromPath(window.location.pathname) : 'home'
  );
  const [showSplash, setShowSplash] = useState(true);
  const [splashKey, setSplashKey] = useState(0);

  // Ensure initial dark-first theme is applied immediately
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }, []);

  // Sync browser back/forward buttons
  useEffect(() => {
    const handlePop = () => {
      setRoute(routeFromPath(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Update document title per view
  useEffect(() => {
    if (route === 'studio') {
      document.title = 'Tronador Studio — PLC IDE | FEMAS Tecnología Industrial';
    } else if (route === 'electrical') {
      document.title = 'Tronador Electrical — CAD IEC 60617 | FEMAS Tecnología Industrial';
    } else {
      document.title = 'FEMAS — Tecnología Industrial & Suite Tronador';
    }
  }, [route]);

  const handleNavigate = useCallback((targetRoute, hash = null) => {
    const targetPath = pathFromRoute(targetRoute);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(targetRoute);

    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    setSplashKey((k) => k + 1);
    setShowSplash(true);
  }, []);

  return (
    <div className="App">
      {showSplash && (
        <WelcomeSplash key={splashKey} onComplete={() => setShowSplash(false)} />
      )}

      <Navbar
        activeRoute={route}
        onNavigate={handleNavigate}
        onReplayIntro={handleReplayIntro}
      />

      <main style={{ flex: 1 }}>
        <AnimatePresence mode="wait">
          {route === 'home' && (
            <motion.div
              key="view-home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <Hero onNavigate={handleNavigate} />
              <StorySection onNavigate={handleNavigate} />
              <SuiteShowcase onNavigate={handleNavigate} />
              <Services />
              <CtaSection onNavigate={handleNavigate} />
            </motion.div>
          )}

          {route === 'studio' && (
            <motion.div
              key="view-studio"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <Suspense fallback={<ViewFallback />}>
                <TronadorStudioView onNavigate={handleNavigate} />
              </Suspense>
            </motion.div>
          )}

          {route === 'electrical' && (
            <motion.div
              key="view-electrical"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <Suspense fallback={<ViewFallback />}>
                <TronadorElectricalView onNavigate={handleNavigate} />
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}

export default App;
