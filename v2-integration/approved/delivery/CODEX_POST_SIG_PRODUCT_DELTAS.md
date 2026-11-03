# Deltas de producto para Codex después del SIG

Contrato congelado: `2.0.0-design.1`. Ningún archivo canónico se modificó para representar decisiones posteriores. SIG no otorgado; exclusivamente Daniel.

## Push — P0_MANDATORY

El manifiesto congelado clasifica `pushExternal` como `NOT_NEEDED_V2`. Esa clasificación quedó superada por una decisión de producto posterior: notificaciones Web Push/PWA reales son P0 obligatorias. Codex debe proponer y revisar el nuevo contrato antes de implementar suscripciones, entrega, preferencias y worker de mensajería. No implementar ni activar en esta entrega. Permiso del navegador no implica servicio push.

## Álbum — MVP_FEATURE

`socialAlbum` figura como `NOT_NEEDED_V2` en el contrato congelado, pero álbum/reveal por plan/Pase es una decisión posterior de MVP. Codex debe definir DTOs, puertos, autoridad servidor y saldo del propietario. Grants por receptor/foto/versión; principal obligatoria; adicional Free seleccionada por propietario; Premium/Pase amplía entitlement sin autorizar fotos. Pase cuesta 1 y lo gasta propietario Premium para receptor Free específico. Revocación y selección deben ser atómicas por relación.

## Esencias — NEW_MVP_SURFACE

Permanece fuera del contrato canónico actual. Codex debe revisar los DTOs propuestos, SQL/RLS, realtime y notificaciones antes de implementación/certificación. No hay migraciones ni integración en esta entrega.

## Asistente

Frontend preparado y congelado. Proveedor/API real debe ejecutarse server-side; nunca clave en browser. Contrato de respuestas, protección de datos, errores y disponibilidad requieren revisión de ingeniería.
