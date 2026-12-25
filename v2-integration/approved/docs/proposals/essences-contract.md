# Propuesta: Esencias — contrato de presentación

Estado: **propuesta**, no forma parte del contrato canónico `2.0.0-design.2`. Ningún tipo de Esencias está en `src/contracts/`; los DTO y puertos propuestos viven en `src/proposals/essences.ts` y requieren aprobación de ingeniería antes de cualquier adapter.

## Concepto

Ventana de expresión breve separada de OPIN: no mezcla feeds, no reutiliza `OpinPostVM`. Contenido de texto solamente; sin media, sin conteos históricos, sin promesas de disponibilidad.

## DTO propuestos

- `EssenceDTO`: id, autor (`AuthorVM` del contrato canónico, reutilizado sólo como referencia de presentación), contenido, tipo (`texto`), tema opcional, fechas, conteos (likes, respuestas, reposts, guardados), estados propios del visor (`myLike`, `isSaved`, `myRepost`) y capabilities por entidad (`canLike`, `canReply`, `canRepost`, `canSave`, `canShare`, `canReport`, `canRemove`).
- `EssenceReplyDTO`: id, essenceId, autor, contenido, createdAt, `canRemove`, `canReport`.
- `EssenceFeedFilter`: `recientes | destacadas | siguiendo | guardadas` — etiquetas de presentación; la semántica de ranking la define el backend.

## Operaciones propuestas

`essences.list`, `essences.get`, `essences.listReplies`, `essences.create`, `essences.reply`, `essences.setLike`, `essences.setSave`, `essences.repost`, `essences.shareIntent`, `essences.report`, `essences.remove`.

Reglas idénticas a las del contrato canónico: `Page<T>` con cursor, mutaciones con `clientMutationId` estable por payload entre reintentos, `Result<T>` con `Failure`, nunca éxito sin `Result` real.

## Comportamiento de la entrega actual

- Producción usa `createUnavailableEssencesPorts()`: cada operación devuelve `BACKEND_NOT_READY` ("Función pendiente de habilitación."). El feed se muestra vacío/error sin datos fabricados.
- El repost conserva `originEssenceId`/`originAuthorDisplayName` como atribución recibida; no se inventan autores.
- Compartir devuelve un enlace interno confirmado por el adapter; no promete acceso público.
- Reportar delega en categorías del adapter; no hay categorías inventadas en producción.

## Trabajo de ingeniería pendiente

1. Confirmar DTO, operaciones y reglas de paginación/límites reales (la UI no hardcodea límites de página de Esencias: el adapter propuesto debe entregarlos, análogo a `app.getRules`).
2. Definir streams/tiempo real: la propuesta no suscribe streams; `streamForOperation` no conoce Esencias a propósito.
3. Autorización servidor por entidad para cada capability, igual que en OPIN.
