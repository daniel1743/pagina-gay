import { CuboidIcon } from "lucide-react";
import { isLocalDemoHostname } from "./local-demo-host";

/**
 * Entrada LOCAL al harness visual. Vive en `src/review/**` y el puente
 * dev-only la resuelve a `null` en cualquier build, así que Production no
 * incorpora ni el enlace ni el texto del botón.
 */
export function LocalDemoEntry() {
  if (typeof window === "undefined") return null;
  // Doble cierre: el componente sólo existe en serve, y además exige loopback.
  if (!import.meta.env.DEV || !isLocalDemoHostname(window.location.hostname)) return null;
  return (
    <a
      href="/__review?embed=1&audit=full&path=/ahora"
      aria-label="Abrir demo local sin iniciar sesión"
      className="fixed bottom-4 right-4 z-50 inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface/95 px-3 text-xs font-semibold text-fg-muted shadow-e2 backdrop-blur transition-colors hover:bg-surface-elevated hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:bottom-6 sm:right-6"
    >
      <CuboidIcon className="h-4 w-4" aria-hidden />
      Ver demo
    </a>
  );
}
