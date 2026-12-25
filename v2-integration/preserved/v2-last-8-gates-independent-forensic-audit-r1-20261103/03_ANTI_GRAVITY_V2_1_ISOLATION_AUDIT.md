# Gate 3 — Anti Gravity V2.1 entrypoint isolation

## Dictamen

`DECLARED_VERDICT = CERTIFIED / FROZEN_100`

`ACTUAL_VERDICT = REGRESSION_FOUND`

## Evidencia de rutas

`src/routeTree.gen.ts` contiene como rutas reales:

- `/chat/solicitudes`
- `/chat/privados`
- `/chat/privados/$threadId`
- `/opin`, `/opin/new`, `/opin/$opinId`
- `/esencias`, `/esencias/$essenceId`

OPIN y Esencias sí devuelven `HiddenSurface` fuera del review harness. Eso es aislamiento funcional razonable para esas dos familias, aunque siguen siendo deep links reconocibles.

La misma protección no existe para privados/solicitudes:

- `src/routes/_app/chat/solicitudes.tsx` monta `ChatShell section="solicitudes"`.
- `src/routes/_app/chat/privados/index.tsx` monta `ChatShell section="privados"`.
- `src/routes/_app/chat/privados/$threadId.tsx` consulta `privateChat.open`, `privateChat.getMessages` y monta `Composer`.
- `src/routes/_app/ahora.tsx:91-114,200-201` enlaza y consulta privados/solicitudes desde la superficie MVP.
- `src/routes/_app/personas.tsx:89-100` construye navegación/acción de solicitud.

Las capacidades `requests.*` y `privateChat.*` aparecen `available:false` en `capabilities.json`. Eso evita operaciones certificadas, pero no satisface el requisito de aislar entrypoints y copy: la superficie todavía se puede alcanzar por ruta directa y deep link.

## Fallos de cobertura

`hidden-surfaces.test.tsx` cubre OPIN y Esencias y comprueba que no estén en la navegación. No cubre `/chat/privados`, `/chat/solicitudes`, `/ahora` ni notificaciones/deep links de esas funciones. Por tanto `FROZEN_100` no está demostrado.

## Impacto

Un usuario autenticado puede llegar a pantallas y copy de funciones V2.1 aunque el backend falle cerrado. Esto contradice “no basta con que no aparezcan en el menú” y deja una regresión de alcance/UX; no convierte OPIN o Esencias en blocker de MVP si permanecen hidden.

## Recomendación

Owner: Anti Gravity. Definir una política única: o bien esas rutas se consideran explícitamente post-launch y retornan `HiddenSurface`, o bien se elimina su exposición del árbol MVP. Añadir pruebas de ruta directa, deep link, link programático, notification link y render de `Ahora`.
