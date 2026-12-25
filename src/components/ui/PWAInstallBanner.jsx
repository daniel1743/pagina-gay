import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Zap, Shield, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';

const PWAInstallBanner = () => {
  const { user } = useAuth();
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [importantCount, setImportantCount] = useState(0);

  const storageKey = user?.id
    ? `chactivo:important_notifications:${user.id}`
    : 'chactivo:important_notifications:guest';

  useEffect(() => {
    // Detectar si ya está instalado como PWA
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone
      || document.referrer.includes('android-app://');

    setIsInstalled(isStandalone);

    // Verificar si el usuario ya cerró el banner
    const bannerDismissed = localStorage.getItem('pwa-banner-dismissed');

    if (isStandalone || bannerDismissed) {
      return;
    }

    // Escuchar el evento beforeinstallprompt
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);

      // Mostrar el banner después de 3 segundos
      setTimeout(() => {
        setShowBanner(true);
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Detectar cuando se instala la app
    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setShowBanner(false);
      localStorage.setItem('pwa-banner-dismissed', 'true');
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  useEffect(() => {
    const syncFromStorage = () => {
      const raw = localStorage.getItem(storageKey);
      const count = Number.parseInt(raw || '0', 10);
      setImportantCount(Number.isFinite(count) && count > 0 ? count : 0);
    };

    const handleImportantNotifications = (event) => {
      const eventUserId = event?.detail?.userId || null;
      const eventCount = Number.parseInt(String(event?.detail?.count ?? '0'), 10);
      if (user?.id && eventUserId && eventUserId !== user.id) return;
      setImportantCount(Number.isFinite(eventCount) && eventCount > 0 ? eventCount : 0);
    };

    syncFromStorage();
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener('chactivo:important-notifications', handleImportantNotifications);

    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener('chactivo:important-notifications', handleImportantNotifications);
    };
  }, [storageKey, user?.id]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      // Fallback: mostrar instrucciones manuales
      showManualInstructions();
      return;
    }

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === 'accepted') {
      console.log('Usuario aceptó instalar la PWA');
      setShowBanner(false);
      localStorage.setItem('pwa-banner-dismissed', 'true');
    }

    setDeferredPrompt(null);
  };

  const showManualInstructions = () => {
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const message = isIOS
      ? 'En Safari, toca el botón Compartir y luego "Agregar a la pantalla de inicio"'
      : 'En tu navegador, ve al menú (⋮) y selecciona "Instalar app" o "Agregar a pantalla de inicio"';

    alert(`📱 ${message}`);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('pwa-banner-dismissed', 'true');
  };

  if (isInstalled || !showBanner) {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50"
      >
        <div className="relative bg-surface rounded-2xl shadow-2xl border border-line overflow-hidden">
          {/* Efecto de brillo animado */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-line to-transparent animate-shimmer"
               style={{ backgroundSize: '200% 100%' }} />

          {/* Botón cerrar */}
          <button
            onClick={handleDismiss}
            className="absolute top-3 right-3 z-10 text-ink-subtle hover:text-ink transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative p-6">
            {/* Header con icono */}
            <div className="flex items-start gap-4 mb-4">
              <div className="flex-shrink-0 w-14 h-14 rounded-xl overflow-hidden shadow-lg border border-line bg-transparent">
                <img
                  src="/transparente_logo.png"
                  alt="Logo Chactivo"
                  className="w-full h-full object-contain"
                  onError={(event) => {
                    event.currentTarget.src = '/icon-192.png';
                  }}
                />
              </div>

              <div className="flex-1">
                <h3 className="text-lg font-bold text-ink mb-1 flex items-center gap-2">
                  Instala Chactivo
                  <span className="px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-primary text-white rounded">
                    Beta
                  </span>
                </h3>
                <p className="text-sm text-ink-muted">
                  {importantCount > 0
                    ? `Tienes ${importantCount > 9 ? '9+' : importantCount} avisos importantes pendientes`
                    : 'Acceso rápido desde tu pantalla de inicio'}
                </p>
              </div>
            </div>

            {/* Beneficios */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="text-center p-2 bg-canvas rounded-lg backdrop-blur-sm">
                <Zap className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-[10px] text-ink-muted font-medium">Súper rápido</p>
              </div>
              <div className="text-center p-2 bg-canvas rounded-lg backdrop-blur-sm">
                <Shield className="w-5 h-5 text-primary mx-auto mb-1" />
                <p className="text-[10px] text-ink-muted font-medium">Instalación opcional</p>
              </div>
              <div className="text-center p-2 bg-canvas rounded-lg backdrop-blur-sm">
                <Wifi className="w-5 h-5 text-active mx-auto mb-1" />
                <p className="text-[10px] text-ink-muted font-medium">Acceso desde tu inicio</p>
              </div>
            </div>

            {/* Info adicional */}
            <div className="bg-canvas rounded-lg p-3 mb-4 backdrop-blur-sm border border-line">
              <p className="text-xs text-ink-muted leading-relaxed">
                ✨ <span className="font-semibold text-ink">No necesitas descargar nada</span> de una tienda de apps.
                <br />
                💾 <span className="font-semibold text-ink">Ocupa solo ~2MB</span> - nada de espacio desperdiciado.
                <br />
                🔒 <span className="font-semibold text-ink">Siempre actualizado</span> automáticamente.
              </p>
            </div>

            {/* Botones */}
            <div className="flex gap-2">
              <Button
                onClick={handleInstallClick}
                className="relative flex-1 bg-primary hover:bg-primary-hover text-white font-bold py-3 rounded-xl shadow-lg transition-all hover:scale-105"
              >
                <Download className="w-4 h-4 mr-2" />
                Instalar Ahora
                {importantCount > 0 && (
                  <span className="absolute -top-2 -right-2 h-6 min-w-6 px-1 rounded-full bg-danger text-white text-xs font-bold flex items-center justify-center border-2 border-surface">
                    {importantCount > 9 ? '9+' : importantCount}
                  </span>
                )}
              </Button>
              <Button
                onClick={handleDismiss}
                variant="ghost"
                className="px-4 text-ink-subtle hover:text-ink hover:bg-canvas"
              >
                Después
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

// Animación shimmer para el CSS
const shimmerKeyframes = `
  @keyframes shimmer {
    0% {
      background-position: -200% 0;
    }
    100% {
      background-position: 200% 0;
    }
  }
`;

// Agregar keyframes al documento
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = shimmerKeyframes;
  document.head.appendChild(style);
}

export default PWAInstallBanner;
