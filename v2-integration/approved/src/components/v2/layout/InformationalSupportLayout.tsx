import type { ReactNode } from 'react';
import { Logo } from '../brand/Logo';

/**
 * Marco público de la ayuda informacional antes de completar la incorporación
 * (D-SUP-01: el soporte informacional es accesible aunque la persona todavía no
 * haya completado onboarding/elegibilidad).
 *
 * Deliberadamente **no** es `AppShell`: no hay nav de Ahora, Chat, Personas ni
 * Perfil, ni menú de cuenta, ni ninguna entrada al producto. Sólo tres salidas
 * reales —inicio, la propia incorporación y las preguntas frecuentes— para que
 * esta pantalla no pueda confundirse con el árbol protegido ni usarse como
 * puerta hacia él.
 */
export function InformationalSupportLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-canvas">
      <a href="#ayuda" className="sr-only z-toast rounded-lg bg-brand px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <a href="/" aria-label="Chactivo, inicio" className="shrink-0">
            <Logo size="sm" />
          </a>
          <nav aria-label="Ayuda" className="flex items-center gap-1 sm:gap-2">
            <a href="/incorporacion" className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-fg-muted hover:text-fg">
              Volver a mi incorporación
            </a>
            <a href="/faq" className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-semibold text-fg-muted hover:text-fg">
              Preguntas frecuentes
            </a>
          </nav>
        </div>
      </header>

      <main id="ayuda" className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="mb-4 text-[12px] font-bold uppercase tracking-wide text-fg-subtle">Ayuda informativa</p>
        {children}
        {/* El hueco se declara, no se rellena: el canal de contacto es S-01, que
            sigue pendiente de decisión del owner. Aquí no hay correo, formulario
            ni buzón inventado, y el canal legal/privacidad (OI-03) tampoco se
            sustituye por esta pantalla. */}
        <p className="mt-6 text-center text-[13px] leading-relaxed text-fg-muted">
          Esta pantalla sólo explica. El envío de mensajes de soporte todavía no está habilitado y no hay un canal de
          contacto alternativo disponible aquí.
        </p>
      </main>
    </div>
  );
}
