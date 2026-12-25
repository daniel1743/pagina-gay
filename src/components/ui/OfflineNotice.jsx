import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ConnectionState } from '@/components/brand/ConnectionState';

/**
 * Aviso de conexión (superficie tomada del prototipo).
 *
 * El prototipo tiene un estado de conexión de marca; Chactivo rastreaba
 * presencia pero nunca lo mostraba. Este aviso lo expone: aparece flotando
 * abajo al centro cuando el navegador queda sin red, y se retira solo al
 * volver.
 *
 * Solo lectura de `navigator.onLine` + sus eventos: no altera ningún flujo
 * de datos ni de autenticación.
 */
export function OfflineNotice() {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  return (
    <AnimatePresence>
      {offline && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="pointer-events-none fixed inset-x-0 bottom-6 z-[9998] flex justify-center px-4"
        >
          <div className="rounded-panel border border-line bg-surface px-6 py-4 shadow-pop">
            <ConnectionState state="offline" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default OfflineNotice;
