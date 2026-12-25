# Gate 2 — Anti Gravity nonfunctional control cleanup

## Dictamen

`DECLARED_VERDICT = MVP_NONFUNCTIONAL_CONTROLS_CLEANED`

`ACTUAL_VERDICT = REGRESSION_FOUND`

## Verificación estática

Positivo:

- `ProfileTabs` oculta por defecto `Comentarios`, `Mis OPIN` y `Reacciones` (`includePending=false`).
- El perfil conserva `Fotos`, edición propia y navegación a `Ver como otros` cuando el contrato lo permite.
- Los filtros mágicos de Personas no se renderizan; sólo quedan `Todos`, `En línea` y búsqueda real.
- QuickView y navegación `Ver perfil` existen.

Negativo:

- `src/routes/_app/perfil.tsx:68-74` todavía renderiza un botón disabled visible `Agregar foto` con el texto `Fotos adicionales aún no disponibles`.
- `src/routes/_app/personas.tsx:83-108` todavía renderiza `Solicitar chat` disabled cuando `p.canRequestPrivateChat` es true, o `Chat no disponible` disabled.
- Esa misma ruta importa y consulta `requests.send`/`privateChat.open`, dos capacidades V2.1 apagadas.
- La afirmación “future people actions hidden” no se sostiene: los controles se muestran como disabled, no están ocultos.

## Pruebas

El baseline Git no permite comparar `TEST_BEFORE` y `TEST_AFTER`: `git ls-files v2-integration/approved = 0`; el diff de esos archivos no puede demostrar ausencia de cambios.

La suite de adapter fue 26/26 y `tsgo --noEmit` terminó con código 0. Las pruebas Vitest de UI abortaron antes de ejecutar casos por `EPERM` de cache temporal en el sandbox. No se acepta el reporte narrativo `8/8`, `19/19`, `9/9` como prueba independiente suficiente.

## Impacto

La fricción de botones apagados y la visibilidad de acciones privadas contradicen el objetivo de cleanup y dejan una puerta conceptual a V2.1. No se observó una regresión en la navegación segura `QuickView -> Ver perfil`, pero el alcance declarado es más fuerte que el comportamiento real.

## Recomendación

Owner: Anti Gravity. Reabrir el gate con una matriz de controles visibles/ocultos y pruebas de render que incluyan `Agregar foto`, `Solicitar chat`, `Chat no disponible`, QuickView y perfil ajeno. No modificar tests para acomodar la implementación.
