# R2_5 — Perfil, presencia y bloqueo: privacidad

**Owner:** Daniel. **Fecha:** 2026-10-22.
**Modo:** PLAN_ONLY. Ninguna mutación remota. `EXECUTE: false`.
**Proyecto:** `uvggszuvxdrdbaaedqyr`.
**Evidencia:** `R2_EVIDENCE/10_catalog.out.json`, `12_supplement.out.json`, `16_storage_policies.out.json`, `18_private_surface.out.json`.

---

## 1. Perfiles

### Hechos

- `profiles_public_read`: SELECT, roles `{anon, authenticated}`, `USING (is_active = true)`.
- `profiles.profile_visible` existe (default true) y **no** se usa en ninguna policy.
- `anon` tiene SELECT sobre **todas** las columnas, incluidas `last_seen_at`, `city`, `comuna`, `intention`, `availability`, `interests`, `bio`.
- `profiles_update_own` permite `UPDATE` de la fila propia; el trigger `protect_profile_system_fields` protege `role`, `verified`, `is_premium`, pero **no** `verified_state` ni `is_guest`.
- `profiles` tiene 4 filas, todas `is_active=true`, `profile_visible=true`; el riesgo es de diseño, no hay datos ocultos hoy.
- `public.users` (email/username/avatar) es un espejo aparte, 0 filas, lectura pública (R2_3).

### Diseño

1. **R2_5-A (policy mínima):** reemplazar `profiles_public_read` por:
   `USING (is_active = true AND profile_visible = true)`.
   Mantener roles `{anon, authenticated}` mientras el descubrimiento público lo requiera; si el producto exige sesión, retirar `anon` en un packet separado.
2. **R2_5-B (columnas):** `last_seen_at` no debe ser público. Opciones:
   - vista `public_profiles` con columnas seguras y `REVOKE SELECT` de la tabla para anon; o
   - privilegios por columna. Cuidado: un grant de tabla que conceda `SELECT` sigue cubriendo todas las columnas; hay que revocar el privilegio de tabla primero y conceder columnas explícitas. No aplicar ambos a medias.
3. **R2_5-C (trigger):** ampliar `protect_profile_system_fields` para que `verified_state` e `is_guest` solo cambien desde roles de confianza (mismo patrón `current_user not in ('anon','authenticated','authenticator')`). Probar INSERT y UPDATE.
4. **R2_5-D (bloqueo):** añadir un helper `public.is_blocked_between(a uuid, b uuid)` `STABLE SECURITY DEFINER SET search_path=public`, y usarlo en `profiles_public_read`:
   `AND NOT public.is_blocked_between(id, auth.uid())`.
   El helper consulta `blocks` como owner, evitando recursión de RLS y evitando que la policy dependa de la visibilidad de la fila de bloqueo.

---

## 2. Presencia

### Hechos

- `room_presence_select_public`: SELECT, `authenticated`, `USING (auth.uid() IS NOT NULL)`. Es OR con la policy estricta, así que **anula** su filtro.
- `room_presence_public_read`: SELECT, `authenticated`, exige online, `last_seen_at` < 15 min, perfil activo y `user_preferences.show_online_status` coalescido a true.
- La subconsulta a `user_preferences` corre con los permisos del llamador; la única policy es `user_preferences_own_all` (`user_id=auth.uid()`), por lo que **no ve la preferencia de otro usuario**. `COALESCE(..., true)` convierte la ausencia en "visible".
- `room_presence` publica 13 columnas, incluido `in_private_with`, `comuna` y badges.
- El cliente escribe su propia presencia (`user_id=auth.uid()`); las policies `own_write`/`owner` lo permiten. No hay trigger que valide que `in_private_with` sea un partner real.
- 0 filas hoy; `room_presence_in_private_with=0`.

### Diseño

1. **R2_5-E:** `DROP POLICY room_presence_select_public`. Dejar una sola ruta de lectura.
2. **R2_5-F:** helper `public.can_view_presence(target_user_id uuid)` `STABLE SECURITY DEFINER SET search_path=public` que devuelva true solo si:
   - el llamador está autenticado;
   - target tiene `profiles.is_active=true` y `profile_visible=true`;
   - no hay bloqueo en ninguna dirección;
   - `user_preferences.show_online_status` es true, o no existe fila (default true).
   La policy de `room_presence` usa el helper; **no** replica la subconsulta bajo RLS.
3. **R2_5-G:** validar `in_private_with`: trigger `BEFORE INSERT OR UPDATE` que exija que el partner tenga una conversación directa con el actor y ambos estén activos; o revocar la columna del UPDATE directo y asignarla solo por RPC. No confiar en el cliente.
4. **R2_5-H:** limitar la lectura por sala si el producto lo requiere (hoy no hay filtro). Realtime: la publicación incluye `room_presence`; RLS se aplica al suscriptor, pero una policy amplia multiplica los eventos entregados. Verificar RLS con Realtime antes de certificar.

---

## 3. Bloqueo

### Hechos

- `blocks` tiene 2 policies: lectura para cualquiera de las dos partes, escritura solo del blocker con `blocked_id <> blocker_id`.
- `block_consumers` solo encuentra tres funciones: `get_or_create_direct_conversation`, `send_private_message`, `send_private_request`.
- **Ninguna** policy de `profiles`, `room_presence`, `conversations`, `private_messages` SELECT o `private_requests` SELECT consulta `blocks`.
- El cliente filtra bloqueos en algunos flujos, pero no es una barrera.

### Diseño

1. **R2_5-D/F** aplican el helper a perfiles y presencia.
2. Añadir bloqueo a `private_requests_participant_read` y a las policies SELECT de conversaciones/mensajes si el producto exige que un bloqueo oculte el historial. Decisión de producto: bloquear no debe borrar retroactivamente el historial, pero sí impedir nuevas solicitudes, descubrimiento y presencia.
3. El bloqueo debe impedir:
   - descubrimiento de perfil (SELECT),
   - solicitud privada (RPC),
   - conversación nueva (RPC),
   - mensaje nuevo en conversación existente (RPC),
   - presencia visible (policy/helper),
   - acceso a foto privada (Storage, R5).
4. **No** crear un helper que dependa de una policy recursiva de `blocks`; usar `SECURITY DEFINER` con `search_path` fijo y `REVOKE EXECUTE FROM PUBLIC/anon`.

---

## 4. Foto privada y revelado

### Hechos

- Solo existe el bucket `user-media` (`public=false`), sin políticas propias.
- No existe `chat-private`.
- La policy `opin_media_visible_read` referencia el bucket `card-media`, que no existe.
- El revelado en `PrivateChatWindow.jsx` es estado React (`revealedImageIds`); no hay gate de base.
- `PrivateChatWindowV2.jsx` anuncia que el envío de fotos privadas está pausado hasta configurar Storage.
- `send_private_message` valida `media_bucket='chat-private'`, ruta `conversation_id/user_id/...`, MIME y tamaño; pero el bucket no existe.

### Diseño (R5, no R2)

1. Crear bucket privado `chat-private`; sin acceso público.
2. Políticas de `storage.objects` con el helper de dos UUID (B01, ya exige `left_at is null`) y bloqueo.
3. URL firmadas de vida corta; no exponer la ruta permanente.
4. Gate de revelado: el acceso a la foto privada no puede depender de un booleano de React. Si el producto exige "revelar", registrar el consentimiento y emitir la URL firmada desde el servidor.
5. Revocación por versión y limpieza al salir/bloquear.

---

## 5. Pruebas de aceptación (diseño; no ejecutadas)

| ID | Caso | Esperado |
|---|---|---|
| R2-5-T01 | `profiles` con `profile_visible=false`, actor autenticado | 0 filas |
| R2-5-T02 | mismo perfil, anon | 0 filas |
| R2-5-T03 | perfil activo visible, otro autenticado | 1 fila, sin `last_seen_at` si se aplica 5-B |
| R2-5-T04 | bloqueado consulta perfil del blocker | 0 filas |
| R2-5-T05 | `room_presence` de usuario con `show_online_status=false` | 0 filas |
| R2-5-T06 | presencia offline o de otra sala | 0 filas |
| R2-5-T07 | `in_private_with` con partner sin conversación | rechazado |
| R2-5-T08 | usuario se autoasigna `verified_state='moderator'` | rechazado |
| R2-5-T09 | `verified_state`/`is_guest` desde rol de confianza | permitido |
| R2-5-T10 | bloqueado intenta `send_private_request` | `BLOCKED` |
| R2-5-T11 | destinatario de presencia bloqueada | 0 filas |
| R2-5-T12 | storage `chat-private` sin membresía | denegado (R5) |

QA: `tjigzcyoogmvdkivypym`; `production_fixture_creation: false`.

---

## 6. Fuera de alcance

- Retirar `anon` de `profiles` si el producto necesita descubrimiento público.
- Moderación y notas de reportes.
- Push.
- Borrado de `public.users` (R2_3).
