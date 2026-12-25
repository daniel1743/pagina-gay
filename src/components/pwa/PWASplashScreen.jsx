import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChactivoSymbol } from '@/components/brand/ChactivoSymbol';
import { wordmarkClass } from '@/components/brand/ChactivoLogo';

/**
 * Splash Screen de marca para PWA.
 *
 * Identidad canónica (Magic Patterns): canvas claro, símbolo respirando,
 * wordmark en navy. Reemplaza el degradado violeta→verde sobre navy oscuro,
 * que era de la identidad anterior.
 *
 * La lógica de temporización (2.5 s + 500 ms de salida) y el callback
 * onComplete quedan intactos: solo cambió la cáscara visual.
 */
export const PWASplashScreen = ({ onComplete }) => {
  const [show, setShow] = useState(true);

  useEffect(() => {
    // Duración del splash screen: 2.5 segundos
    const timer = setTimeout(() => {
      setShow(false);
      setTimeout(() => {
        if (onComplete) onComplete();
      }, 500); // Esperar a que termine la animación de salida
    }, 2500);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-6 bg-canvas"
          role="status"
          aria-live="polite"
        >
          <ChactivoSymbol size={96} motion="loading" />
          <span className={`${wordmarkClass} text-[32px] text-navy`}>Chactivo</span>
          <p className="text-sm font-medium text-ink-muted">Comunidad LGBT+ Chile</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PWASplashScreen;
