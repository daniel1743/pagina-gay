# CHACTIVO V2 — Fabricación de identidad desde cliente en `public.users`

Lane `CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT_PREFLIGHT` · SECURITY_P0 · **2026-10-22** · lectura de producción, sin mutaciones.

**Regla de datos:** no se incluyen emails, nombres ni UUID reales. Las pruebas usan identidades sintéticas (`1111…`, `2222…`, `5555…`) en un clúster local desechable.

## 1. Veredicto

**Sí: cualquier portador de la clave anónima puede inventar una identidad en `public.users`.**

| Control esperado | Estado observado |
| --- | --- |
| ¿`anon` puede insertar? | **Sí** — política `Anyone can create user`, `FOR INSERT`, `WITH CHECK (true)`, rol `PUBLIC` |
| ¿La política exige que `id = auth.uid()`? | **No** — no hay predicado; `anon` tiene `auth.uid()` nulo y aun así pasa |
| ¿`authenticated` puede insertar con un `id` ajeno? | **Sí** — `insert_forged_identity` → `ALLOWED` (id elegido ≠ `auth.uid()`) |
| ¿Puede duplicar? | No por `id` ni por `email` — las restricciones `users_pkey` y `users_email_key` lo impiden (`23505`) |
| ¿Puede actualizar filas ajenas? | No — `Users can update own profile` usa `((auth.uid())::text = (id)::text)` y afecta 0 filas |
| ¿Puede borrar? | No — no hay política de DELETE; `deleted=0` |
| ¿El registro real depende de este INSERT? | **No** — 0 llamadas en código; `handle_new_user_profile` escribe en `profiles`, nunca en `public.users` |
| ¿Hay filas fabricadas hoy? | **0** filas en la tabla |

La capacidad está viva y sin uso. Es el perfil exacto de un P0: no ha habido incidente de datos, pero el camino está abierto.

## 2. Prueba de comportamiento (antes / después)

Clúster local con el modelo replicado (9 columnas, RLS activa, mismas 3 políticas, mismas FKs). Logs: `R2_PUBLIC_USERS_EVIDENCE/33_before.out.log` y `35_after.out.log`.

| Caso | Antes | Después |
| --- | --- | --- |
| anon · `select_all` | `ALLOWED:rows=2,email_nonnull=2` | `DENIED:42501` |
| anon · `insert_arbitrary_id` | **`ALLOWED`** | `DENIED:42501` |
| anon · `insert_duplicate_email` | `DENIED:23505` | `DENIED:42501` |
| anon · `update_registered_row` | `ALLOWED:updated=0` | `DENIED:42501` |
| anon · `delete_registered_row` | `ALLOWED:deleted=0` | `DENIED:42501` |
| authenticated · `select_all_incl_other_email` | `ALLOWED:rows=4,email_nonnull=4` | `DENIED:42501` |
| authenticated · `insert_self` | `DENIED:23505` (ya existía) | `DENIED:42501` |
| authenticated · `insert_forged_identity` | **`ALLOWED`** | `DENIED:42501` |
| authenticated · `update_own` | `ALLOWED:updated=1` | `DENIED:42501` |
| authenticated · `update_other` | `ALLOWED:updated=0` | `DENIED:42501` |
| authenticated · `delete_other` | `ALLOWED:deleted=0` | `DENIED:42501` |
| anon · `trusted_bootstrap` (SECURITY DEFINER) | `ALLOWED` | **`ALLOWED`** |
| authenticated · `trusted_notify_producer` (SECURITY DEFINER) | `ALLOWED` | **`ALLOWED`** |
| service_role · `select_all` / `insert` / `trusted_notify` | `ALLOWED` | **`ALLOWED`** |
| postgres · FK `ON DELETE` (CASCADE en notifications, SET NULL en messages) | correcto | **correcto** |
| service_role · `fk_orphan_rejected` | — | `DENIED:23503` (integridad intacta) |

Lectura: `update_registered_row → ALLOWED:updated=0` y `delete_registered_row → ALLOWED:deleted=0` no son «permitido»; RLS filtra las filas y el cliente recibe éxito sobre 0 filas. La distinción importa: el riesgo real no está en UPDATE/DELETE, está en **SELECT masivo** y **INSERT libre**.

## 3. Por qué el INSERT libre es el problema mayor

1. **Rompe el vínculo identidad ↔ sesión.** `public.users.id` no tiene FK a `auth.users`; nada garantiza que un `id` corresponda a una cuenta real. Cualquiera puede crear una fila con el UUID de otra persona, o con uno inventado, y `role`, `is_premium` y `verified` tienen valores por defecto y son escribibles.
2. **`role` e `is_premium` son columnas del mismo INSERT.** Un cliente podría sembrar `is_premium = true`. Hoy ninguna lógica lee `public.users`, así que no hay escalada efectiva — pero el día que una migración R2 conecte esta tabla a una funcionalidad, la fila fabricada ya estaría allí.
3. **`UNIQUE(email)` es un oráculo.** Intentar insertar un email y recibir `23505` confirma que ese email ya existe en la tabla. Es una fuga de pertenencia aunque no se devuelva la fila.
4. **Habilita la exposición de email de forma diferida.** La política de lectura es `USING (true)`; en cuanto exista una fila, todos sus campos son públicos. INSERT libre + SELECT libre = el cliente decide qué se publica y sobre quién.

## 4. Modelo objetivo

```
client_direct_public_users_insert: false
client_direct_public_users_select: false
client_direct_public_users_update: false
client_direct_public_users_delete: false
trusted_security_definer_access:   true   (sin cambios)
service_role_access:               true   (sin cambios)
foreign_keys_preserved:            true   (2)
```

El objetivo **no** es eliminar la tabla ni sus FKs: es retirar la superficie de cliente y dejar la tabla disponible para `service_role` y funciones `SECURITY DEFINER`, que es el único camino que puede garantizar la identidad.

## 5. Lo que la contención no hace

- No modifica la estructura: 9 columnas, `users_pkey`, `users_email_key`, `idx_users_email` y las 2 FKs siguen exactamente igual.
- No toca `notifications` (R2_1, `DO_NOT_REEXECUTE`/`DO_NOT_ROLLBACK`) ni `messages` (R2_4).
- No emite ningún juicio sobre `profiles`; la identidad canónica no se modifica.
- No borra ni migra datos: no hay datos que migrar.
- No cierra la colección Firestore `users`, que es otro almacén y otro régimen de reglas.
