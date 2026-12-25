# Álbum y Pase — propuesta de presentación, revisión 5

Fuera del contrato canónico `2.0.0-design.2` en cuanto a DTOs y puertos; design.2 sólo clasifica la capacidad `socialAlbum` como `NOT_IMPLEMENTED_YET` (`available: false`). Producción permanece indisponible. Codex debe definir y certificar DTOs, autoridad y transacciones servidor antes de integración.

## Dirección y autoridad

- Sólo el propietario Premium utiliza **su** saldo: coste 1 Pase para **un receptor Free específico**. `ownerPassBalance` pertenece a la cuenta del actor propietario, jamás a la cuenta visitante.
- `OwnerSharingPanel`, en el perfil de la persona destinataria: “Compartir mis fotos con esta persona”. Consulta sus grants, concede principal, elige adicional, concede varias para Premium o Free con Pase, revoca una o todas.
- `ViewerAlbumPanel`: “Fotos que esta persona comparte conmigo”. Es exclusivamente lectura; nunca monta gasto de Pase ni modificación de grants del propietario.
- `AlbumPhoto` no tiene `ownerShared`. `AlbumGrant` lleva `viewerProfileId`, `photoId`, `photoVersion`, revocación y bloqueo. Un grant de otra persona o versión nunca autoriza esta relación.

## Matriz

- Free sin Pase: principal autorizada + **una adicional seleccionada explícitamente por el propietario para ese receptor**, máximo 2. `selectedAdditionalPhotoId` no se deduce del orden del álbum. Elegir otra adicional debe reemplazar transaccionalmente la selección Free de esa relación, sin afectar otras personas.
- Premium: todas las fotos explícitamente autorizadas para ese receptor. Plan Premium no concede permisos.
- Free con Pase: amplía el entitlement de esa relación, no autoriza fotos nuevas. El propietario sigue eligiendo cada grant.
- Cualquier adicional exige principal autorizada vigente. Revocar principal debe retirar/cerrar acceso adicional en esa relación; la presentación ya devuelve cero si falta principal vigente.
- Revocación específica, revocación total, bloqueo y cambio de versión eliminan sólo los accesos afectados. El adapter futuro debe hacer cumplir la misma regla servidor.

## Puertos propuestos

`getSharingAlbum({ viewerProfileId })`, `grantPhoto({ viewerProfileId, photoId, photoVersion, selectAsFreeAdditional, clientMutationId })`, `revokePhoto`, `revokeAll`, `useAlbumPass({ viewerProfileId, clientMutationId })` y `revokeAlbumAccess` identifican al receptor. El actor propietario se deriva de sesión en el futuro adapter, nunca de un owner ID proporcionado por el cliente.

Lecturas y acciones de producción usan `createUnavailableAlbumPorts()`. Cada acción exige certificación independiente, available, evidencia, scope y permiso de entidad. Pruebas/evidencia usan adapters aislados, no productivos. Confirmación explícita del Pase; IDs estables al reintentar; ningún descuento, grant o éxito local simulado. Tras confirmación se vuelve a leer el recurso.

## Pendiente Codex

Contrato y autorización servidor por relación/foto/version; saldo y transacción idempotente de 1 Pase; selección Free atómica; revocaciones/caducidad; lectura binaria autorizada por opaque handle. Las tarjetas actuales identifican fotos, no descargan originales ni inventan miniaturas. Integración de bytes del álbum requiere nuevos puertos certificados. Ver `delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md`.
