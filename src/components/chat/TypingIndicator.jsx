import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DotsLoader } from '@/components/brand/DotsLoader';

/**
 * Indicador de "escribiendo" con lógica inteligente
 * - Si hay 1-2 usuarios escribiendo: muestra nombre "Juan está escribiendo..."
 * - Si hay 3+ usuarios: solo muestra "escribiendo..." sin nombres
 * - Si hay muchos usuarios conectados (>10): solo muestra puntos sin texto
 */
const TypingIndicator = ({ typingUsers = [], totalUsersInRoom = 0 }) => {
  // Si no hay usuarios escribiendo, no mostrar nada
  if (!typingUsers || typingUsers.length === 0) {
    return null;
  }

  // Lógica inteligente basada en cantidad de usuarios
  const showName = typingUsers.length <= 2 && totalUsersInRoom <= 10;
  const showText = totalUsersInRoom <= 20;
  const typingUser = typingUsers[0];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 10 }}
        className="px-4 pb-2 h-6 flex items-center"
      >
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          {showName && typingUser.username && (
            <span className="font-semibold text-ink">
              {typingUser.username}
            </span>
          )}
          {showText && (
            <span>{showName ? 'está escribiendo' : 'escribiendo'}</span>
          )}
          {/* Puntos de marca (Magic Patterns) — reemplazan los puntos cyan
              sueltos. La lógica de arriba (cuántos escriben, si se muestra el
              nombre) queda intacta. */}
          <DotsLoader size="sm" />
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default TypingIndicator;