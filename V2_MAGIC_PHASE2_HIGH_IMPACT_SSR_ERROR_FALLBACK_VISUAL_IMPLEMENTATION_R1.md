# V2_MAGIC_PHASE2_HIGH_IMPACT_SSR_ERROR_FALLBACK_VISUAL_IMPLEMENTATION_R1

## Superficie

`SSR / catastrophic error fallback`

Archivo modificado:

`v2-integration/approved/src/lib/error-page.ts`

## Inventario antes de editar

| Elemento | Current | Magic/V2 target | Owner-visible delta | Acción |
|---|---|---|---|---|
| Structure | HTML mínimo con `body` centrado y un bloque sin superficie | Shell público con marca, header, frame contextual y acciones | Alta | Crear composición completa route-independent |
| Typography | `15px` system, heading `20px` | Inter/system V2, heading display `28–36px` extrabold | Alta | Jerarquía y tracking V2 |
| Colors | `#fafafa`, `#111`, grises legacy | canvas/surface/chrome/brand/danger V2 | Alta | Tokens estáticos equivalentes, sin negro puro |
| Spacing | card `2rem`, acciones simples | padding responsive, ritmo vertical y gaps consistentes | Alta | Frame y acciones responsive |
| Actions | botón/link genéricos, radio pequeño | primary brand + secondary surface, 44px, hover/focus/active | Alta | Jerarquía y estados locales |
| Focus | sin estilo explícito | focus-visible brand con offset | Media | Añadir anillos accesibles |
| Responsive | sólo padding global | mobile full-width, acciones en columna a 420px | Alta | Breakpoints 420/640px |
| Branding | sin identidad Chactivo | logo, tagline, header público V2 | Alta | Asset oficial `/favicon-chactivo.svg` |
| Error semantics | mensaje genérico y acciones honestas | mismo comportamiento, estado visual de error reconocible | Alta | Icono de alerta inline; no cambia el flujo |

## Implementación

- Se añadió un header público de Chactivo con logo oficial, tagline y salida a inicio.
- Se sustituyó la composición blanca sin marco por un frame `surface` con borde, radio 24px, sombra y decoración brand-soft sutil.
- Se añadió iconografía de alerta inline, sin dependencia nueva ni cambio de comportamiento.
- Se elevó la jerarquía a heading display responsive (`clamp(28px, 4vw, 36px)`) y copy 16px/1.65.
- Se mantuvieron exactamente las dos acciones existentes: `location.reload()` y `href="/"`.
- Se añadieron estados hover, focus-visible y active scale a acciones y navegación.
- En 420px o menos, las acciones ocupan el ancho disponible y no generan overflow horizontal.
- El error sigue siendo genérico y honesto; no se expone stack, causa inventada, backend ni información técnica falsa.

## Resultado

```text
SURFACE = SSR_ERROR_FALLBACK
OWNER_VISIBLE_DELTA = HIGH
TARGETED_VISUAL_DELTAS = 10
CLOSED = 10
REMAINING = 0

CODE_CHANGED = YES
APPROVED_CHANGED = YES
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

TYPECHECK = PASS
```

## Frozen / alcance

```text
FROZEN_ELEMENTS_PRESERVED = 11/11
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
```

No se tocaron Perfil, Settings, C2, Solicitudes, Privados, Salas, AppShell, Modal, backend, Supabase ni SQL. No se añadieron capacidades, endpoints ni cambios de producción.

## Veredicto

`V2_MAGIC_PHASE2_HIGH_IMPACT_SSR_ERROR_FALLBACK_VISUAL_IMPLEMENTATION_READY`
