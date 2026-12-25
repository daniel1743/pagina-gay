import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Heart, Shield, Users, MessageSquare, Sparkles } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Modal de reglas y normas del chat
 * Se muestra antes de chatear por primera vez
 */
const ChatRulesModal = ({ isOpen, onAccept }) => {
  const { user } = useAuth();
  const [hasReadAll, setHasReadAll] = useState(false);

  const rules = [
    {
      icon: Heart,
      title: 'Respeto y Tolerancia',
      description: 'Trata a todos con respeto. No toleramos discriminación, acoso o lenguaje ofensivo.',
      color: 'bg-primary-soft',
    },
    {
      icon: Shield,
      title: 'Privacidad',
      description: 'No compartas información personal (teléfono, dirección, etc.) en el chat público.',
      color: 'bg-primary-soft',
    },
    {
      icon: Users,
      title: 'Mayores de 18 años',
      description: 'Este espacio es exclusivo para mayores de 18 años. Verificamos la edad de todos los usuarios.',
      color: 'bg-primary-soft',
    },
    {
      icon: XCircle,
      title: 'Contenido Prohibido',
      description: 'Está prohibido: spam, contenido ilegal, venta de drogas, acoso, amenazas o contenido que viole los términos de servicio.',
      color: 'bg-danger-soft',
    },
    {
      icon: MessageSquare,
      title: 'Conversación Natural',
      description: 'Mantén conversaciones naturales y auténticas. Evita comportamientos sospechosos o automatizados.',
      color: 'bg-active-soft',
    },
    {
      icon: Sparkles,
      title: 'Disfruta y Sé Tú Mismo',
      description: 'Este es un espacio seguro para ser quien eres. ¡Relájate, diviértete y conoce gente increíble!',
      color: 'bg-primary-soft',
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={() => {}} modal={true}>
          <DialogContent className="bg-surface border border-line text-ink max-w-3xl max-h-[90vh] rounded-3xl p-0 overflow-hidden flex flex-col">

            {/* Header */}
            <div className="relative z-10 p-6 pb-4 border-b border-line">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", damping: 15, stiffness: 200 }}
                className="flex justify-center mb-4"
              >
                <div className="relative">
                  <div className="relative w-24 h-24 bg-primary rounded-full flex items-center justify-center shadow-pop">
                    <Shield className="w-12 h-12 text-white" />
                  </div>
                </div>
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-3xl font-extrabold text-center mb-2 text-primary"
              >
                Reglas del Chat
              </motion.h2>
              <p className="text-center text-muted-foreground text-sm">
                Por favor, lee y acepta las reglas antes de chatear
              </p>
            </div>

            {/* Contenido con scroll */}
            <div className="relative z-10 p-6 overflow-y-auto scrollbar-hide flex-1 min-h-0">
              <div className="space-y-4">
                {rules.map((rule, index) => {
                  const Icon = rule.icon;
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="bg-canvas rounded-xl p-4 border border-line hover:border-line-strong transition-all"
                    >
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-full ${rule.color} flex items-center justify-center flex-shrink-0`}>
                          <Icon className="w-6 h-6 text-ink" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg mb-1 text-ink">{rule.title}</h3>
                          <p className="text-sm text-ink-muted leading-relaxed">{rule.description}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Advertencia importante */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="mt-6 bg-danger-soft border border-danger/30 rounded-xl p-4"
              >
                <div className="flex items-start gap-3">
                  <XCircle className="w-6 h-6 text-danger flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-danger mb-1">⚠️ Importante</h4>
                    <p className="text-sm text-ink-muted">
                      El incumplimiento de estas reglas puede resultar en advertencias, suspensiones temporales o ban permanente. 
                      Nuestro equipo de moderadores revisa el contenido constantemente.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Footer con checkbox y botón */}
            <div className="relative z-10 p-6 pt-4 border-t border-line bg-surface">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
                className="space-y-4"
              >
                <label className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={hasReadAll}
                    onChange={(e) => setHasReadAll(e.target.checked)}
                    className="w-5 h-5 rounded border-2 border-line-strong bg-transparent checked:bg-primary checked:border-transparent focus:ring-2 focus:ring-primary transition-all"
                  />
                  <span className="text-sm text-ink-muted group-hover:text-ink transition-colors">
                    He leído y acepto las reglas del chat. Entiendo que el incumplimiento puede resultar en sanciones.
                  </span>
                </label>

                <Button
                  onClick={() => {
                    if (hasReadAll) {
                      onAccept();
                    }
                  }}
                  disabled={!hasReadAll}
                  className="w-full bg-primary hover:bg-primary-hover text-white font-bold py-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg"
                >
                  <CheckCircle className="w-6 h-6 mr-2" />
                  Acepto las Reglas y Quiero Chatear
                </Button>
              </motion.div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
};

export default ChatRulesModal;

