# R2_3 — Plan de reconciliación de identidad de notificaciones

Owner: Daniel. 22-10-2026, America/Santiago. **PLAN_ONLY; ningún cambio ni backfill ejecutado.** Autoridad: `CHACTIVO_V2_R2_SHARED_PRIVACY_INTEGRITY_REVIEW`; contrato cliente vigente `2.0.0-design.2`.

## Estado fresco y problema

Captura de catálogo del 22-10-2026 **19:54:33.585004Z**, proyecto `uvggszuvxdrdbaaedqyr`, mediante el endpoint oficial read-only. `notifications.user_id` es UUID nullable y su FK validada `notifications_user_id_fkey` apunta a **public.users(id) ON DELETE CASCADE**. `public.users.id` tiene default UUID, sin FK que certifique equivalencia con Auth. `profiles.id` sí referencia `auth.users(id)`.

La FK comprueba una fila legacy, no la identidad canónica del destinatario. Los productores `send_private_request`, `respond_private_request` y `send_private_message` usan UUID canónicos de sus participantes; pueden fallar si no existe el espejo legacy. No se leyeron filas para determinar cuántos casos existen. Crear espejos para hacer pasar la FK queda prohibido. Además, `public.users` permite INSERT PUBLIC con CHECK true y SELECT PUBLIC true: la existencia de una fila allí tampoco es prueba de identidad confiable.

## Destino propuesto y reglas

Destino de diseño: **recipient canónico identificado por auth.users.id**, con FK desde `notifications.user_id` a `auth.users(id)`; `profiles.id` sirve para proyección autorizada del actor, sin convertirse en requisito de crear otro espejo. Mantener ON DELETE CASCADE conserva el comportamiento actual de eliminación, sujeto a revisar la política real de retención antes de autorizar el packet. No agregar el email al DTO ni usarlo como clave pública.

El ID de la notificación no cambia. `actor_id`, `resource_type` y `resource_id` necesitan validación del productor y autorización del recurso al abrirlo; hoy no tienen FK que acredite todos esos vínculos. Tener un recipient válido no prueba legitimidad de evento, consentimiento o visibilidad del actor.

## Preflight de datos futuro, separado de esta auditoría

1. Autorizar una lectura mínima de reconciliación y una ventana controlada de writers. Identificar todos los productores desplegados y sus credenciales por rol, sin exportar secretos. Esta fase no inspeccionó Edge Functions ni tráfico desplegado.
2. Clasificar IDs de destinatarios: canónico probado, legacy con vínculo explícito probado, sin vínculo, ambiguo, NULL. Contar y registrar hashes/IDs sólo en evidencia privada. No rellenar cantidades con cifras AF1.
3. Una coincidencia de email, nombre, UUID de aspecto válido o mera fila `public.users` no autoriza una vinculación. Verificar procedencia de cualquier mapping existente, unicidad y ausencia de transferencias de cuenta. Los mecanismos de identidad existentes sólo pueden usarse después de revisar sus datos y autoridad; no se consultaron aquí.
4. Definir tratamiento explícito de cada notificación sin destinatario probado. Mantenerla fuera de entrega cliente, preservada en cuarentena privada autorizada si procede. No reasignarla a una cuenta parecida ni borrarla silenciosamente. La cuarentena es evidencia de migración, no una identidad fabricada.
5. Revisar duplicados, restricciones, impacto de locks, escrituras concurrentes y retención. Registrar el preestado exacto y la capacidad de rollback antes del primer UPDATE de datos.

## Secuencia de implementación a preparar

Primero contener INSERT cliente mediante R2_1. Después, con el preflight de datos y autorización específicos, preparar R2_3: mapping aprobado y verificable → reconciliación de destinatarios válidos → FK canónica y nulabilidad según corpus aprobado → validación → productores canónicos → transporte lector único. Si existen filas sin resolver, no ejecutar un ALTER que falle ni inventar un usuario para satisfacerlo; dividir la migración y su cuarentena de forma revisable. No introducir dual write permanente ni entregar filas ambiguas durante la transición.

Si todos los `user_id` ya son canónicos y no hay NULL entregables, el packet puede ser sólo de FK/constraints después del preflight. Si requiere reescribir valores, ese DML necesita un packet de datos y autorización propios; no queda autorizado por esta revisión de catálogo.

`notification_preferences` **no existe**. Los campos actuales `email_notifications` y `push_notifications` están en `profile_private_settings`. No crear otra tabla de preferencias por suposición. Su enforcement de push/email necesita revisar los productores desplegados; este plan no implementa R7 ni push físico.

## Contrato de lectura y marcado

Hay dos pares físicos sin sincronización observada: `message`/`body`, `read`/`is_read`, además de `type`/`notification_type`. Los tres productores capturados y los callers Supabase V1 revisados usan **message e is_read**. Son campos distintos, no aliases equivalentes. Un adapter certificado puede mapear `message` a `NotificationVM.body` e `is_read` a `isRead`; no usar `body ?? message` indiscriminadamente, porque body tiene default cadena vacía.

Antes de retirar columnas: clasificar qué writers usan cada una, reconciliar diferencias con una regla explícita, probar notificaciones anteriores y nuevas y proteger el marcado. Cambiar una columna en la UI no migra datos. No se borra ninguna en R2_1.

El destinatario sólo debería modificar `is_read` de filas propias mediante una allowlist real o una operación servidor acotada. Hoy tiene UPDATE amplio. `markAllNotificationsAsRead` valida que el usuario solicitado coincida con `auth.getUser()` y filtra `user_id`; su éxito sin error no demuestra que haya actualizado filas ni que las filas antiguas con `is_read=NULL` queden marcadas. Definir esa normalización futura antes de certificar Result/Confirmed.

## Pruebas y reversión futuras

Probar destinatario A, otro B, anon, cuenta Auth anónima, bootstrap y bloqueados. Verificar notificación legítima sin fila `public.users`, denegar INSERT falso y cambios a recipient/actor/body/resource, marcar una y todas con confirmación de resultado, no convertir error en empty y no duplicar canales. Abrir una intención reautoriza el recurso; una notificación retenida no concede acceso tras un block/revoke.

El rollback deberá partir del preestado y mapping de la ventana futura, preservar notificaciones creadas durante ella y evitar restaurar destinatarios legacy sobre writes nuevos. Un simple DROP FK/ADD FK no revierte el DML ni resuelve filas nuevas incompatibles con el esquema antiguo. Si no existe retorno seguro, abortar antes de activar writers. **No hay rollback de datos ejecutable ni migración autorizada en este documento.**

Gate R2_3: todos los destinatarios entregables canónicos y no ambiguos; FK validada; productores y lectores probados; columnas mutables acotadas; ninguna identidad ficticia; retención/cuarentena y rollback de writes nuevos aceptados por Daniel. R2_1 PASS no cerraría este gate.
