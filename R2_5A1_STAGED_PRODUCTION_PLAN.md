# R2_5A1 — Plan de contención por etapas

## Stage A — SAFE_BACKEND_SURFACES

Preparar y revisar `r25_safe_profile_read` con `city` opcional user-declared, `r25_safe_presence_read` sin cambios, el predicado bilateral de bloqueo y las guardas de identidad. Aplicar sólo con autorización separada, captura fresca y postestado independiente. Los raw reads permanecen durante esta etapa.

## Stage B — CALLER_MIGRATION_DEPLOYMENT

Desplegar el adapter central y los query ports para `people.list`, `profile.get`, `profile.getOwn`, `ahora.getSummary`, `privateChat.list` y el author adapter histórico. `city` se mapea desde la superficie segura, admite `null` y conserva búsqueda/orden/paginación. `comuna`, ubicación exacta y presencia raw quedan fuera.

## Stage C — RAW_READ_RETIREMENT

Sólo después de PASS de A, PASS de B y verificación runtime: retirar/narrow `profiles_public_read`, eliminar `room_presence_select_public` y retirar cualquier raw presence/profile query. No combinar C antes de probar callers desplegados.

R2_5A1 sólo certifica preparación local; producción no fue modificada ni desplegada.
