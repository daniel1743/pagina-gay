# V2_MAGIC_PHASE2_HIGH_IMPACT_AHORA_CONTINUE_AVAILABLE_VISUAL_IMPLEMENTATION_R1

## Superficie

`AHORA`

Archivo modificado:

`v2-integration/approved/src/routes/_app/ahora.tsx`

## Inventario antes / target / acción

| Elemento | Current V2 | Magic target | Owner-visible delta | Visual correctable now | Acción |
|---|---|---|---|---|---|
| Continuar · composición | tarjetas compactas con densidad baja | bloque de continuidad con cards más presentes y footer legible | Alta | Sí | cards con 72px mínimos, borde/superficie/shadow y focus local |
| Continuar · fallback QA | usaba nombres de Personas con copy inventado de solicitud/mensaje | sólo información de conversación o solicitud realmente disponible | Alta | Sí | eliminar copy sintético; fallback vuelve a estado real |
| Continuar · responsive | tiles pequeños, hover genérico | cards estables, wrap y truncation controlados | Media | Sí | `min-w-0`, `min-h`, radio y focus responsive |
| Disponibles ahora · distribución | filas verticales | tira de avatares en móvil y grid denso en desktop | Alta | Sí | strip horizontal móvil + cuatro columnas desde `sm` |
| Disponibles ahora · avatar | avatar de fila mediano | avatar grande con presencia visible | Alta | Sí | `PresenceAvatar size="lg"`, dot sólo con `presence === online` |
| Disponibles ahora · card | fila con nombre/ciudad | card vertical con nombre y ciudad | Alta | Sí | card `rounded-2xl`, surface-muted, border y hover/focus |
| Disponibles ahora · datos | producción oculta sin capability; QA sólo datos reales | no inventar disponibilidad | Alta | Sí | se conserva `presence.join` fail-closed y se filtran sólo perfiles online |
| Bloques ausentes | OPIN, Esencias, Novedades, mensaje de solicitud | quedan bloqueados por decisión/contrato | Alta | No | no activar ni fabricar datos |

## Resultado

```text
SURFACE = AHORA
TARGET_BLOCKS = 2
CONTINUE_WHERE_YOU_LEFT = PARTIAL
AVAILABLE_NOW = CLOSED

OWNER_VISIBLE_DELTA = HIGH
TARGETED_VISUAL_DELTAS = 8
CLOSED = 8
BLOCKED_BY_CONTRACT = 1
BLOCKED_BY_DATA = 2
FABRICATED_DATA = 0

OPIN_ACTIVATED = NO
ESENCIAS_ACTIVATED = NO
NOVEDADES_FAKE_IMPLEMENTED = NO
```

`CONTINUE_WHERE_YOU_LEFT` queda `PARTIAL` únicamente porque el modelo no contiene mensaje/origen de solicitud; no se añadió ningún bloque sintético. La composición visual sí quedó ajustada.

## Integridad del slice

Slice de este gate: `src/routes/_app/ahora.tsx`.

```text
AHORA_SLICE_SHA256_BEFORE = BD0B8C3619A9516040F5A025CA58CB7C105BF9BFA9C8CA72A24BE444212928D9
AHORA_SLICE_SHA256_AFTER  = D3D7D57888979B6156DF69187DC0E76C6E8DA7A874A88B211E406034231922DE
```

El hash sólo cambia por este gate. No se tocaron archivos de otras superficies.

## Validación

```text
FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0
TYPECHECK = PASS
BUILD = ENVIRONMENT_BLOCKED
```

- `npm run typecheck`: PASS.
- `npm run build`: `ENVIRONMENT_BLOCKED`; el script requiere Bun y Bun no está disponible.

No se modificó el entorno, `node_modules`, backend, contratos, Supabase ni SQL.

```text
CODE_CHANGED = YES
APPROVED_CHANGED = YES
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

## AHORA_LOOK_HERE para la comparación posterior

1. Bloque **Continuar donde ibas**: cards más altas, con borde/surface y sin copy inventado en fallback.
2. Header de **Disponibles ahora** y su enlace a Personas.
3. Tira horizontal de perfiles en 390/430 y grid de cuatro cards en desktop.
4. Avatar grande, punto de presencia y nombre/ciudad dentro de cada card.
5. Wrap, truncation y focus al cambiar entre 390x844 y 1440x900.

## Veredicto

`V2_MAGIC_PHASE2_HIGH_IMPACT_AHORA_CONTINUE_AVAILABLE_VISUAL_IMPLEMENTATION_READY`
