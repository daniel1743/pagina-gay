# R23 — diagnóstico de procesamiento de foto

## Causa raíz comprobada en el candidato `de176daae23188e664239d0bce6a08dfc900339a`

1. `photo_activate` cambia la fila a `processing` y emite `pg_notify('photo_processing', version_id)`.
2. `src/server/photo/derivative/processor.ts` contiene `processPhotoJob`, `drainPhotoJobs` y `pollProcessingJobs`, pero no hay una importación ni un arranque de ese drenaje en `src/server.ts`, en una ruta Nitro, en una función Edge ni en un cron del candidato.
3. `pollProcessingJobs` es solo una función exportada: no se ejecuta automáticamente.
4. El motor por defecto es `unavailableEngine`; `sharp` no está en `package.json`. Por tanto, aun si se invocara el procesador sin un hook autorizado, no puede producir `blur-v1`.
5. El cliente sondea `photo.getOperation` durante un máximo acotado y luego muestra `PHOTO_PROCESSING`; desmontar la pantalla no crea un worker ni confirma el derivado.

Conclusión: la espera de varios minutos no era un problema del contador visual. La operación queda sin consumidor server-side certificado y no existe un motor de blur conectado al runtime Vercel.

## Cambio local R23

- Si `onboarding_get_state()` ya devuelve explícitamente `TEMPORARY_AVATAR_ACTIVE`, `canParticipate=true` y el permiso temporal público es verdadero, la pantalla permite ir a Principal sin esperar el blur.
- `AppShell` revalida silenciosamente el estado de una operación pendiente mientras la pestaña está visible, sin llamadas simultáneas y sin reiniciar el plazo temporal. Al detectar una nueva versión confirmada, invalida el scope para sincronizar navbar, perfil y vistas.
- No se declara éxito de la foto: el avatar temporal permanece marcado como temporal hasta que el servidor confirme `ready`.
- Los originales siguen detrás de la ruta server-side y nunca se exponen al cliente.

## Bloqueo server-side pendiente

Para que el blur termine automáticamente falta una decisión/autorización de infraestructura: conectar un worker o función durable con `service_role`, un motor real `sharp` compatible con `blur-v1`, el drenaje de `pg_notify` y el respaldo periódico de `pollProcessingJobs`. Esa solución debe mantener idempotencia, timeout, reintento sobre la misma ruta y `photo_set_derivative` como única puerta a `ready`.

No se aplicó SQL, no se modificó RLS y no se escribieron datos remotos. La consulta al conector de Supabase para logs/esquema fue rechazada por permisos (`MCP error -32600: You do not have permission to perform this action`), por lo que no se atribuyen estados o duraciones concretas a una cuenta real.
