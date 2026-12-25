import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLoader } from './BrandLoader';

/**
 * Initial-load splash. Only appears if real boot work (fonts) takes longer than 200ms,
 * and disappears as soon as it is done — never delays access artificially.
 */
export function SplashScreen({ forceVisible }) {
  const [phase, setPhase] = useState('pending');

  useEffect(() => {
    let finished = false;
    const showTimer = window.setTimeout(() => !finished && setPhase('visible'), 200);
    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => window.setTimeout(r, 2000))]).then(() => {
      finished = true;
      setPhase('done');
    });
    return () => window.clearTimeout(showTimer);
  }, []);

  const visible = forceVisible || phase === 'visible';

  return (
    <AnimatePresence>
      {visible &&
      <motion.div
        key="splash"
        initial={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
        className="fixed inset-0 z-[60] flex items-center justify-center bg-surface">
        
          <BrandLoader showWordmark />
        </motion.div>
      }
    </AnimatePresence>);
}
