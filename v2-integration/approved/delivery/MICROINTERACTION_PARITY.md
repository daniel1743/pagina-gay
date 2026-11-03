# Paridad de microinteracciones — Revisión 4

Fecha: 2026-10-22. Las correcciones de la Revisión 4 fueron quirúrgicas; esta
nota documenta que las microinteracciones aprobadas en entregas anteriores se
conservan.

## Conservadas (sin cambios)

- **Motion**: `MotionConfig reducedMotion="user"` en `__root.tsx`; la navegación
  del AppShell conserva `layoutId` de framer-motion para el indicador activo.
- **Botones** (`ui/Button`): estados hover/pressed/focus-visible/disabled/loading
  intactos; el botón del asistente reutiliza el mismo componente.
- **Inputs** (`ui/Input`): foco con anillo `focus-within:ring-brand/15`, estados
  de error/válido con `aria-invalid`/`aria-describedby` intactos.
- **Diálogos** (`ui/Modal`, `ui/ConfirmDialog`): foco atrapado y cierre por Escape
  sin cambios; la confirmación explícita del Pase usa `ConfirmDialog`.
- **Navegación**: 6 destinos móviles (Ahora, OPIN, Esencias, Chat, Personas,
  Perfil) con estado activo visible — evidencia `rev4-nav-360.png` / `rev4-nav-390.png`.

## Añadidas en Revisión 4 (siguiendo los mismos patrones)

- **Asistente (héroe)**: input de 60px con `focus-within:ring-2 ring-brand`;
  chips con `focus-visible:ring-2`; fila de temas con scroll horizontal sin
  scrollbar visible; botón de envío dentro del campo con estado loading.
- **Campana de notificaciones**: `IconButton` estándar; badge sin `pointer-events`
  para no interceptar el click; oculto cuando el contador es desconocido o cero.
- **Prompt global de notificaciones**: `role="dialog"` con `aria-label`; botones
  Button estándar; el permiso nativo sólo se solicita tras el click explícito.
- **Álbum / Pase**: tiles de foto con estados compartida/privada, acciones con
  confirmación; fallos declarados con `FormAlert`.

## Evidencia

- Focus visible: `delivery/evidence/button-focus.png`, `input-focus.png`.
- Navegación móvil: `rev4-nav-360.png`, `rev4-nav-390.png`.
- Prompt educativo: `rev4-notif-prompt-390.png`.
- Landing 5 anchos: `rev4-landing-*.png`.
