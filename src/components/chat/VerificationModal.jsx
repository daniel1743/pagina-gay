import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PartyPopper, Clock, LogIn, UserPlus, Sparkles } from 'lucide-react';
import QuickSignupModal from '@/components/auth/QuickSignupModal';
import { getTotalEngagementTime } from '@/services/engagementService';
import { motion } from 'framer-motion';

const VerificationModal = ({ onClose, engagementTime }) => {
  const navigate = useNavigate();
  const [showQuickSignup, setShowQuickSignup] = useState(false);

  const handleNavigate = (path) => {
    onClose();
    navigate(path);
  };

  const handleQuickSignup = () => {
    setShowQuickSignup(true);
  };

  return (
    <>
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="bg-surface border border-line text-ink max-w-md rounded-2xl overflow-hidden">
          {/* Confetti effect */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 rounded-full"
                style={{
                  background: ['#E4007C', '#00D9FF', '#FFD700', '#FF1493'][i % 4],
                  left: `${Math.random() * 100}%`,
                  top: '-10px',
                }}
                animate={{
                  y: [0, 400],
                  x: [0, (Math.random() - 0.5) * 100],
                  rotate: [0, 360],
                  opacity: [1, 0],
                }}
                transition={{
                  duration: 2 + Math.random() * 2,
                  delay: Math.random() * 0.5,
                  ease: 'easeOut',
                }}
              />
            ))}
          </div>

          <DialogHeader className="items-center text-center relative z-10">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', duration: 0.6 }}
              className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mb-4 shadow-2xl"
            >
              <PartyPopper className="w-10 h-10 text-white" />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <DialogTitle className="text-ink text-3xl font-extrabold mb-2 flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                ¡Uff, Qué Enganche!
                <Sparkles className="w-6 h-6 text-primary" />
              </DialogTitle>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <DialogDescription className="text-ink-muted pt-3 text-lg leading-relaxed">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Clock className="w-5 h-5 text-primary" />
                  <span className="font-bold text-primary text-xl">
                    ¡Ya llevas {engagementTime || '1 hora'} en nuestro sitio!
                  </span>
                </div>
                <p className="text-base">
                  Eso significa que <span className="font-bold text-primary">te gusta estar aquí</span>.
                  <br />
                  <span className="text-sm text-ink-muted mt-2 block">
                    Regístrate en <span className="font-bold">30 segundos</span> y continúa sin límites.
                    ¡Es gratis siempre!
                  </span>
                </p>
              </DialogDescription>
            </motion.div>
          </DialogHeader>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex flex-col gap-3 mt-6 relative z-10"
          >
            <Button
              onClick={handleQuickSignup}
              className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-6 text-lg shadow-xl hover:shadow-2xl transition-all transform hover:scale-105"
            >
              <UserPlus className="w-5 h-5 mr-2" />
              Registro Rápido (30s) - ¡Gratis!
            </Button>
            <Button
              onClick={() => handleNavigate('/auth')}
              variant="outline"
              className="w-full border-2 border-primary text-primary font-semibold py-4 hover:bg-primary-soft transition-all"
            >
              <LogIn className="w-5 h-5 mr-2" />
              Ya tengo cuenta
            </Button>

            <p className="text-xs text-center text-ink-subtle mt-2">
              Acceso gratuito al chat público • ⚡ Registro rápido sin email cuando corresponda
            </p>
          </motion.div>
        </DialogContent>
      </Dialog>

      {/* Modal de registro rápido */}
      {showQuickSignup && (
        <QuickSignupModal
          isOpen={showQuickSignup}
          onClose={() => {
            setShowQuickSignup(false);
            onClose();
          }}
          redirectTo="/chat/principal"
        />
      )}
    </>
  );
};

export default VerificationModal;