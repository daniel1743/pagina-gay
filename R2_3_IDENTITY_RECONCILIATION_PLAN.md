# R2_3 — Reconciliación de identidad de notificaciones

**Owner:** Daniel. **Fecha:** 2026-10-22 (America/Santiago).
**Modo:** PLAN_ONLY. Ningún DDL/DML remoto ejecutado. `EXECUTE: false`.
**Proyecto:** `uvggszuvxdrdbaaedqyr`.
**Evidencia:** captura read-only `2026-10-22T20:01:00.971511Z` (`R2_EVIDENCE/10_catalog.out.json`, `14_counts.out.json`, `15_function_hashes.out.json`, `17_function_probe.out.json`, `18_private_surface.out.json`).

---

## 1. Estado físico actual

| Hecho | Evidencia |
|---|---|
| `notifications.user_id` es `uuid NULL` | `10_catalog.out.json → tables[notifications].columns` |
| FK `notifications_user_id_fkey`: `REFERENCES public.users(id) ON DELETE CASCADE` | `10_catalog.out.json → tables[notifications].foreign_keys_out` |
| `public.users` tiene **0 filas** | `14_counts.out.json → public_users = 0` |
| `auth.users` tiene 4; `public.profiles` tiene 4 | `14_counts.out.json` |
| Las 4 cuentas de `auth.users` **no** existen en `public.users` | `auth_users_missing_from_public_users = 4` |
| Ninguna función ni trigger escribe `public.users` | `17_function_probe` (cero funciones); `10_catalog` (cero triggers) |
| Los 3 productores escriben `user_id` con IDs canónicos de participantes | `send_private_request` → `target_user_id`; `respond_private_request` → `request_row.from_user_id`; `send_private_message` → `cm.user_id` |
| `public.create_system_notification` **no existe** | `17_function_probe.create_system_notification = null` |
| Segundo consumidor del espejo: `messages.user_id → public.users(id) ON DELETE SET NULL` | `10_catalog.out.json → all_fk_to_identity_tables`; `messages` tiene 0 filas |

**Consecuencia funcional:** con `public.users` vacía, todo `INSERT` en `notifications` viola el FK. Los tres productores insertan una notificación al final de su transacción, por lo que la operación completa aborta. No se ejecutó ningún RPC; la conclusión se deriva del cuerpo y del catálogo.

**Consecuencia de seguridad:** el FK no acredita identidad. `public.users` permite `INSERT` a `public` con `WITH CHECK (true)` y `SELECT` público. Un cliente anon puede crear la fila legacy de la víctima y luego insertar la notificación (mientras R2_1 no esté aplicado).

---

## 2. Modelo canónico

- Identidad canónica: `auth.users.id`.
- Proyección de aplicación: `public.profiles.id`, que ya tiene `REFERENCES auth.users(id) ON DELETE CASCADE`.
- `notifications.user_id` debe referenciar `public.profiles(id)` (o `auth.users(id)`), nunca un espejo paralelo.
- **Prohibido:** crear un nuevo `public.users`, repoblarlo, o duplicar identidad para satisfacer el FK.
- `actor_id` no tiene FK. Un recipient válido no prueba que el actor sea legítimo ni que el evento esté autorizado; eso se resuelve en el productor y en R4.

---

## 3. Preflight obligatorio antes de cualquier DDL (fase separada, no autorizada)

1. **Congelar writers** durante la ventana: identificar todos los productores desplegados, no solo los del workspace. Hoy se conocen tres funciones; el cliente también invoca `create_system_notification`, que no existe.
2. **Lectura mínima de datos:** contar `notifications` (hoy 0), `notifications.user_id IS NULL` (hoy 0), y `notifications.user_id` sin fila en `profiles` (hoy 0). No se necesitan valores personales; usar agregados.
3. **Backup del preestado:** `pg_get_constraintdef` de `notifications_user_id_fkey`, `relacl`, políticas, y un dump lógico de `notifications` si deja de estar vacía.
4. **Comprobar `messages`:** 0 filas hoy; su FK a `public.users` impide un `DROP TABLE users` y debe resolverse en un packet propio (reapuntar a `auth.users` o `profiles`).
5. **Verificar que `profiles` cubre a todos los destinatarios** que vayan a existir. `handle_new_user_profile()` crea el perfil en signup con `ON CONFLICT (id) DO NOTHING`; es la garantía estructural, no una suposición.

---

## 4. Secuencia propuesta (cada paso con autorización propia)

1. **Contener** R2_1 (INSERT cliente de notifications). No requiere este packet.
2. **Repuntar el FK** de `notifications.user_id` a `public.profiles(id)` con el preflight en cero filas o con corpus reconciliado.
3. **Aislar `public.users`:** `REVOKE ALL` de `anon`/`authenticated`, eliminar las tres políticas (`Anyone can create user`, `Users can read all profiles`, `Users can update own profile`), y dejar la tabla sin rutas cliente. No borrarla todavía: `messages.user_id` la referencia.
4. **Repuntar `messages.user_id`** en un packet separado y verificar 0 filas.
5. **Solo entonces** evaluar `DROP TABLE public.users` (fuera de R2; requiere inventario de dependencias y autorización explícita).
6. **Alinear el esquema de notifications** (R2_3-B): `read`/`body`/`notification_type` son columnas sin escritor. El par canónico vivo es `message` + `is_read`. No borrar columnas hasta clasificar writers y datos.

### Boceto del paso 2 (no ejecutable, `EXECUTE: false`)

```sql
-- DRAFT ONLY — not authorized, not runnable
begin;
do $$
begin
  if (select count(*) from public.notifications) <> 0 then
    raise exception 'NOT_ZERO_ROWS: requiere reconciliación de datos';
  end if;
  if exists (
    select 1 from public.notifications n
    where n.user_id is not null
      and not exists (select 1 from public.profiles p where p.id = n.user_id)
  ) then
    raise exception 'RECIPIENT_NOT_IN_PROFILES';
  end if;
end $$;

alter table public.notifications
  drop constraint notifications_user_id_fkey;

alter table public.notifications
  add constraint notifications_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete cascade;

commit;
```

**Rollback del paso 2:** volver a `public.users(id)` solo es posible mientras no existan notificaciones nuevas (el FK validaría contra una tabla vacía). Una vez que los productores escriban, el rollback es **forward-only**; no repoblar el espejo. Documentarlo antes de aplicar.

---

## 5. Lo que este plan no decide

- No elige `profiles(id)` frente a `auth.users(id)` por razones de rendimiento; la elección es de modelo: `profiles` es la proyección 1:1 verificada y ya se usa en FKs hermanas (`private_messages.sender_id`, `private_message_receipts.user_id`).
- No autoriza ningún `UPDATE` de datos ni backfill.
- No crea `notification_preferences` (no existe; las preferencias de email/push están en `profile_private_settings`).
- No corrige la semántica de productores ni los límites de mensaje (R4).
- No toca B01.

---

## 6. Criterio de cierre de R2_3 (futuro)

- `notifications_user_id_fkey` referencia `public.profiles(id)` y valida.
- Un `INSERT` de notificación desde cada productor legítimo funciona con un destinatario que solo existe en `auth.users`/`profiles`.
- `anon`/`authenticated` no pueden leer ni escribir `public.users`.
- `messages.user_id` ya no depende de `public.users` (o se documenta como bloqueo explícito).
- Cero filas huérfanas; cero espejos nuevos.
- Evidencia post-apply capturada en read-only y hashes registrados.
