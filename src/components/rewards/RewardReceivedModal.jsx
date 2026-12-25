import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Camera, Crown, Gift, Shield, Sparkles, Star, X, Zap } from 'lucide-react';
import { REWARD_TYPES } from '@/services/rewardsService';

const typeConfig = {
  [REWARD_TYPES.PREMIUM_1_MONTH]: {
    icon: Crown,
    title: 'Premium por 1 mes',
    accent: 'from-[#B45309] to-[#B45309]',
  },
  [REWARD_TYPES.VERIFIED_1_MONTH]: {
    icon: Shield,
    title: 'Verificacion por 1 mes',
    accent: 'from-[#0E50D0] to-[#0E50D0]',
  },
  [REWARD_TYPES.SPECIAL_AVATAR]: {
    icon: Star,
    title: 'Avatar especial',
    accent: 'from-[#0D47B8] to-[#1560EF]',
  },
  [REWARD_TYPES.FEATURED_USER]: {
    icon: Award,
    title: 'Usuario destacado',
    accent: 'from-[#1560EF] to-[#1560EF]',
  },
  [REWARD_TYPES.MODERATOR_1_MONTH]: {
    icon: Shield,
    title: 'Moderador por 1 mes',
    accent: 'from-[#0E50D0] to-[#15803D]',
  },
  [REWARD_TYPES.PRO_USER]: {
    icon: Zap,
    title: 'Premio PRO',
    accent: 'from-[#B45309] to-[#B45309]',
  },
  [REWARD_TYPES.CHAT_PHOTO_ACCESS]: {
    icon: Camera,
    title: 'Acceso a fotos en chat',
    accent: 'from-[#15803D] to-[#15803D]',
  },
};

const RewardReceivedModal = ({ isOpen, reward, onAccept, username }) => {
  if (!isOpen || !reward) return null;

  const config = typeConfig[reward.type] || {
    icon: Gift,
    title: 'Recompensa especial',
    accent: 'from-[#15803D] to-[#15803D]',
  };
  const Icon = config.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 12 }}
          transition={{ type: 'spring', stiffness: 220, damping: 24 }}
          className="relative w-full max-w-md rounded-2xl overflow-hidden border border-white/10 bg-[#1f1b30] shadow-2xl"
        >
          <motion.div
            className="absolute left-0 top-0 h-full w-10 bg-gradient-to-r from-[#1560EF]/35 to-transparent"
            animate={{ x: [0, 3, 0] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          />
          <motion.div
            className="absolute right-0 top-0 h-full w-10 bg-gradient-to-l from-[#0E50D0]/30 to-transparent"
            animate={{ x: [0, -3, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, delay: 0.4 }}
          />

          <button
            type="button"
            onClick={onAccept}
            className="absolute right-3 top-3 z-20 rounded-full p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10 p-6">
            <div className="mb-4 flex justify-center">
              <motion.div
                className={`flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${config.accent} shadow-[0_0_24px_rgba(99,102,241,0.4)]`}
                animate={{ y: [0, -4, 0], rotate: [0, 4, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <Icon className="w-10 h-10 text-white" />
              </motion.div>
            </div>

            <h2 className="text-center text-2xl font-extrabold text-white">
              {username ? `Felicidades, ${username}` : 'Felicidades'}
            </h2>
            <p className="mt-2 text-center text-base font-semibold text-cyan-300">
              Recibiste: {config.title}
            </p>

            {reward.reasonDescription && (
              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-sm leading-relaxed text-gray-200">{reward.reasonDescription}</p>
              </div>
            )}

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-300">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
              <span>Tu premio ya fue aplicado a tu cuenta</span>
            </div>

            {reward.type === REWARD_TYPES.PRO_USER && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                <p className="text-xs text-amber-100">
                  Ve a <strong>Baul → Mi tarjeta</strong> para subir tu segunda foto. Tu tarjeta ya queda destacada y tu perfil muestra borde arcoiris + badge PRO.
                </p>
              </div>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={onAccept}
              className={`mt-6 w-full rounded-xl bg-gradient-to-r ${config.accent} px-4 py-3 text-sm font-bold text-white shadow-lg`}
            >
              Aceptar premio
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default RewardReceivedModal;
