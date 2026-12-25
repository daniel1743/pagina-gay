# R2_3 — Productores confiables de notificaciones

**Owner:** Daniel · **Lane:** NOTIFICATION_IDENTITY · **Modo:** STRICT_READ_ONLY_PARALLEL_REVIEW
**Estado:** `R2_3_REVIEW_COMPLETE` · diseño: `R2_3_DESIGN_READY_FOR_POST_R2_2_REVIEW`
**Evidencia:** cuerpos completos vía `pg_get_functiondef` en la captura `2026-10-22T23:45:36.410031Z` (`sql_sha256 569a4138…e2ed0b`); catálogo de privilegios y constraints de la misma captura.
**Ejecución:** ningún RPC invocado. Comportamiento derivado del cuerpo y del catálogo, no de una llamada.

---

## 1. Inventario clasificado

| Objeto | Clasificación | Existe | Escribe notificación | Destinatario |
|---|---|---|---|---|
| `public.send_private_request` | `EXISTS_LIVE` · `TRUSTED_SECURITY_DEFINER` · `SERVER_PRODUCER` | sí | sí | `target_user_id` |
| `public.respond_private_request` | `EXISTS_LIVE` · `TRUSTED_SECURITY_DEFINER` · `SERVER_PRODUCER` | sí | sí | `request_row.from_user_id` |
| `public.send_private_message` | `EXISTS_LIVE` · `TRUSTED_SECURITY_DEFINER` · `SERVER_PRODUCER` | sí | sí | `conversation_members.user_id` (≠ actor, `left_at is null`) |
| `public.create_system_notification` | `CALLED_BUT_MISSING` · `CLIENT_CALLER` | **no** | — | — |
| `public.admin_broadcast_system_notification` | `CALLED_BUT_MISSING` · `CLIENT_CALLER` | **no** | — | — |
| `dispatchUserNotification` (`functions/index.js`) | `LEGACY_ONLY` | Firebase | Firestore | — |
| `userNotificationDispatchService.js` | `LEGACY_ONLY` | sí (desactivado) | no | — |

`public.is_conversation_member` **no fue inspeccionada** (regla de colisión R2_2). Sólo se cita como precondición declarada por `send_private_message` en el cuerpo capturado.

---

## 2. Propiedades comunes de los tres productores

| Propiedad | Valor | Evidencia |
|---|---|---|
| Lenguaje | `plpgsql` | `target_functions[*].language` |
| `SECURITY DEFINER` | **sí** | `prosecdef = true` |
| Owner | `postgres` | `pg_get_userbyid(proowner)` |
| `search_path` fijado | `public, auth, pg_temp` | `proconfig` |
| `EXECUTE` para `anon` | sí | `has_function_privilege` |
| `EXECUTE` para `authenticated` | sí | idem |
| Guarda de sesión | `actor_id := auth.uid(); if actor_id is null then raise 'NOT_AUTHENTICATED'` | cuerpo |
| Columnas insertadas | `user_id, actor_id, type, title, message, resource_type, resource_id, is_read` | cuerpo |
| `read` / `body` / `notification_type` | **nunca escritas** | cuerpo |
| Inserto dentro de la transacción del RPC | sí | cuerpo |

**Consecuencia de la firma `SECURITY DEFINER`:** los productores escriben como `postgres`. La revocación de `INSERT` de R2_1 a `anon`/`authenticated` **no los afecta** y no debe "arreglarse" concediendo INSERT de vuelta. Es el modelo correcto: el cliente no inserta, el productor sí.

**Consecuencia del FK:** al ejecutarse como `postgres`, el FK `notifications_user_id_fkey → public.users(id)` se evalúa igual. Como `public.users` tiene 0 filas, **todo INSERT viola el FK y aborta el RPC completo**. No es un fallo silencioso: la operación de negocio entera (crear solicitud, aceptar solicitud, enviar mensaje privado) falla.

---

## 3. Productor por productor

### 3.1 `send_private_request(target_user_id uuid, request_message text)`

- Valida `target_user_id` contra `public.profiles` (`TARGET_USER_NOT_FOUND`) antes de continuar. **La identidad que exige ya es la canónica**, no la legacy.
- Rechaza auto-solicitud y bloqueos.
- Inserta `private_requests` y luego la notificación al destinatario.
- `actor_id = auth.uid()`.
- **FK bloqueado.**

### 3.2 `respond_private_request(target_request_id uuid, accept_request boolean)`

- Exige que la solicitud pertenezca al actor (`r.to_user_id = actor_id`).
- Obtiene/crea conversación directa.
- Notifica a `request_row.from_user_id` con `resource_type='conversation'` y `resource_id = next_conversation_id`.
- **FK bloqueado.**

### 3.3 `send_private_message(...)`

- Exige `is_conversation_member(...)` y ausencia de bloqueo.
- Inserta `private_messages` y `private_message_receipts`.
- Notifica a **todos** los miembros activos excepto el actor.
- **FK bloqueado.**

---

## 4. ¿Algún productor confiable asume que el destinatario existe en `public.users`?

**No.**

Ninguno de los tres lee, escribe ni valida `public.users`. Sus destinatarios son:

1. un UUID validado contra `public.profiles` (`send_private_request`);
2. el emisor de una solicitud almacenada (`respond_private_request`);
3. un miembro de la conversación (`send_private_message`).

Los tres dominios son identidades de `auth.users` proyectadas en `profiles`. El único acoplamiento con `public.users` es la **restricción FK**, que fuerza a esos UUID a pertenecer a una población vacía. Es un acoplamiento de esquema, no una dependencia funcional.

Esto cierra la pregunta del packet: **no hay que repoblar `public.users` para satisfacer a los productores**; hay que re-apuntar la FK.

---

## 5. Compatibilidad tras re-apuntar la FK

Diseño objetivo: `notifications.user_id → public.profiles(id) ON DELETE CASCADE` (ver `R2_3_CONTAINMENT_DESIGN.md`).

| Requisito | Estado | Nota |
|---|---|---|
| Los destinatarios existen en `profiles` | ✅ hoy 4/4 | `auth_users_missing_from_profiles = 0` |
| `profiles` se crea automáticamente | ✅ | trigger `on_auth_user_created_profile` |
| Los productores deben cambiar | ❌ no | su `user_id` ya resuelve en `profiles` |
| Backfill necesario | ❌ no | `notifications` tiene 0 filas |
| Cambio de cliente necesario | ❌ no | los lectores no usan el FK |
| `actor_id` | ⚠️ sin FK | sigue sin integridad referencial; fuera de alcance R2_3 |

### Condición de borde a confirmar con el resultado de R2_2 (Cleaner)

`send_private_message` notifica a `conversation_members.user_id`. Si una membresía pudiera existir para una identidad **ausente de `profiles`**, el nuevo FK abortaría el envío del mensaje. Hoy `profiles` cubre 4/4 cuentas, pero la garantía "todo miembro de conversación tiene perfil" depende del modelo de membresía que Cleaner está certificando.

**Regla de integración:** R2_3 no puede cerrar la validación del FK hasta que R2_2 reporte si `conversation_members.user_id` tiene FK a `auth.users`/`profiles` y si hay membresías huérfanas. Hasta entonces, la re-apuntada queda `DESIGN_ONLY`.

> No se inspeccionaron `conversation_members` ni sus políticas: pertenecen al alcance de Cleaner.

---

## 6. RPCs inexistentes: `create_system_notification` y `admin_broadcast_system_notification`

- `function_existence.create_system_notification = false`
- `function_existence.admin_broadcast_system_notification = false`
- `public.is_admin_user` no existe.
- La migración `supabase/migrations/202608270011_system_notifications.sql` **nunca se aplicó** y no es aplicable tal cual:

| La migración asume | Estado real |
|---|---|
| columna `content` | no existe (el canónico es `message`) |
| columnas `icon`, `link`, `priority`, `created_by`, `expires_at` | no existen |
| `public.is_admin_user(uuid)` | no existe |
| `audit_events(event_type, entity_type, metadata)` | existen `event_name`, `resource_type`, `resource_id`, `metadata` |

Si se aplicara, el `CREATE FUNCTION` tendría éxito (plpgsql no valida nombres de columna al crear) y **fallaría en la primera ejecución**. Es una trampa de compatibilidad: parece un arreglo y no lo es.

**Clasificación:** deuda separada. No se diseña aquí la creación de esos RPC; corresponde a una fase posterior (R2_4/R2_5), fuera de alcance.

---

## 7. Deudas de runtime preservadas (NO corregidas)

| Deuda | Estado en este lane | Instrucción |
|---|---|---|
| `respond_private_request_42702_ambiguous_conversation_id` | preservada | no corregir, no diseñar el fix |
| `send_private_message_42702_ambiguous_client_id` | preservada | no corregir, no diseñar el fix |

Ambas son errores `42702` (referencia ambigua) que abortan el RPC antes o durante el INSERT de la notificación. Se registran como deuda preexistente: **mientras existan, arreglar el FK no basta para que el flujo funcione**, y arreglarlas no forma parte de R2_3. Cualquier certificación de "notificaciones funcionando" debe declarar esta dependencia.

---

## 8. Riesgos del modelo de productores

1. **`EXECUTE` para `anon`:** los tres RPC son ejecutables por `anon`; la guarda `auth.uid() is null` los detiene, pero es una defensa en el cuerpo, no en el privilegio. Retirar `EXECUTE` de `anon` es higiene pendiente (no propuesta como cambio en este lane).
2. **`actor_id` sin FK:** un actor puede ser cualquier UUID. Los productores lo toman de `auth.uid()`, así que hoy es fiable; no hay garantía de esquema.
3. **Notificación al actor excluida:** `send_private_message` filtra `user_id <> actor_id`; correcto.
4. **Doble notificación por múltiples miembros:** comportamiento esperado, no bug.

---

## 9. Limitaciones

- No se invocó ningún RPC; la conclusión de aborto por FK se deriva de la restricción y del orden de sentencias.
- Los `42702` se registran por su identificador de deuda; no se reprodujeron en esta fase.
- No se inspeccionó el modelo de membresía (R2_2).
- Instantánea: si otro agente aplicara DDL mientras tanto, este informe queda obsoleto.
