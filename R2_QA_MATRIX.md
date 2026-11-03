# R2 — Matriz de QA de privacidad e integridad

**Owner:** Daniel. **Fecha:** 2026-10-22.
**Modo:** DISEÑO_ONLY. Ninguna prueba ejecutada. `production_fixture_creation: false`.
**Proyecto QA propuesto:** `tjigzcyoogmvdkivypym` (no productivo) — verificar el ref de `VITE_SUPABASE_URL` antes de cualquier alta.
**Proyecto auditado:** `uvggszuvxdrdbaaedqyr` (solo lectura).

---

## 1. Actores

| Actor | Descripción | Identidad |
|---|---|---|
| `AUTH_OWNER` | Usuario autenticado dueño del recurso | `auth.users` + `profiles` |
| `AUTH_OTHER` | Otro usuario autenticado, sin relación | `auth.users` + `profiles` |
| `OUTSIDER` | Autenticado sin membresía ni solicitud | `auth.users` + `profiles` |
| `DEPARTED` | Miembro con `conversation_members.left_at` no nulo | `auth.users` + `profiles` |
| `BLOCKED` | Par bloqueado en cualquier dirección | `blocks` |
| `ANON` | Cliente con clave anon, sin JWT | rol `anon` |
| `SERVICE` | `service_role` | servidor |
| `PRODUCER` | Función `SECURITY DEFINER` legítima | owner `postgres` |

Reglas de evidencia:
- Un error **no** es "vacío" ni "false": distinguir `permission denied` (42501), `0 filas`, `constraint violation`, `42P10`, `NOT_AUTHENTICATED`.
- Un `UPDATE` sin error no confirma que cambió una fila: leer el conteo/estado después.
- Un test con `service_role` no acredita permisos de miembro.
- No usar datos reales como identidad de prueba.

---

## 2. Matriz

### R2_1 — Notificaciones

| ID | Actor | Precondición | Acción | Esperado pre-fix | Esperado post-fix |
|---|---|---|---|---|---|
| N-01 | ANON | — | INSERT `notifications` con `user_id` de `AUTH_OTHER` | **PERMITIDO (CRITICAL)** | 42501 |
| N-02 | AUTH_OTHER | — | INSERT `notifications` con `user_id` de `AUTH_OWNER` | **PERMITIDO (CRITICAL)** | 42501 |
| N-03 | AUTH_OWNER | notificación propia existente | SELECT propias | 1 fila | 1 fila |
| N-04 | AUTH_OWNER | notificación propia existente | UPDATE `is_read=true` | 1 fila | 1 fila |
| N-05 | AUTH_OTHER | notificación de `AUTH_OWNER` | SELECT/UPDATE `user_id` ajeno | 0 filas / 0 filas | 0 filas / 0 filas |
| N-06 | ANON | — | SELECT `notifications` | 0 filas | 0 filas |
| N-07 | PRODUCER | destinatario canónico | `send_private_request` | **falla por FK** (R2_3) | inserta notificación |
| N-08 | SERVICE | — | INSERT `notifications` | permitido | permitido |
| N-09 | AUTH_OWNER | notificación propia | DELETE propia | 1 fila | 1 fila (sin cambio) |
| N-10 | ANON | — | INSERT en `public.users` con UUID de `AUTH_OWNER` | **PERMITIDO** | 42501 (R2_3) |

### R2_2 — Membresía y `left_at`

| ID | Actor | Precondición | Acción | Esperado pre-fix | Esperado post-fix |
|---|---|---|---|---|---|
| M-01 | DEPARTED | `left_at` no nulo | SELECT conversación | **1 fila (fuga)** | 0 filas |
| M-02 | DEPARTED | `left_at` no nulo | SELECT `private_messages` | **filas (fuga)** | 0 filas |
| M-03 | DEPARTED | `left_at` no nulo | UPDATE mensaje propio | **permitido por CHECK** | 0 filas |
| M-04 | AUTH_OWNER (creator) | sin membresía activa | SELECT conversación | **1 fila por `OR created_by`** | 1 fila (residual R2_2-B) |
| M-05 | OUTSIDER | sin fila | SELECT conversación/mensajes | 0 filas | 0 filas |
| M-06 | ANON | — | `is_conversation_member(uuid)` | false | false |
| M-07 | AUTH_OWNER | miembro activo | SELECT conversación/mensajes | 1 fila | 1 fila |
| M-08 | DEPARTED | fila con `left_at` | `is_conversation_member(uuid)` | **true** | false |
| M-09 | AUTH_OWNER | miembro activo | `is_conversation_member(uuid)` | true | true |
| M-10 | cualquiera | — | B01 dos UUID con `left_at` | false | false (sin cambio) |

### R2_3 — Identidad

| ID | Actor | Precondición | Acción | Esperado pre-fix | Esperado post-fix |
|---|---|---|---|---|---|
| I-01 | PRODUCER | destinatario solo en `auth.users`/`profiles` | INSERT notificación | **falla por FK** | funciona |
| I-02 | ANON | — | SELECT `public.users` | **filas (si hubiera)** | 42501 |
| I-03 | ANON | — | INSERT `public.users` | **permitido** | 42501 |
| I-04 | AUTH_OWNER | fila propia en `public.users` | UPDATE `email` | permitido | 42501 |
| I-05 | catálogo | — | FK de `notifications.user_id` | `public.users` | `public.profiles` |
| I-06 | catálogo | — | columnas `read/body/notification_type` | existen sin escritor | documentadas/retiradas |
| I-07 | AUTH_OWNER | — | RPC `create_system_notification` | **no existe** | decisión R4 |

### R2_4 — DML directo y consentimiento

| ID | Actor | Precondición | Acción | Esperado pre-fix | Esperado post-fix |
|---|---|---|---|---|---|
| C-01 | AUTH_OWNER | miembro activo | INSERT directo `private_messages` con `author_id=AUTH_OTHER` | **permitido** | 42501 |
| C-02 | AUTH_OWNER | mensaje propio | UPDATE directo `conversation_id` | **permitido** | 42501 |
| C-03 | AUTH_OWNER | mensaje propio | DELETE directo | **permitido** | 42501 |
| C-04 | AUTH_OWNER | — | INSERT `private_requests` con `status='accepted'` | **permitido** | 42501 |
| C-05 | AUTH_OTHER | request pending | UPDATE `status='accepted'` | **permitido** | 42501 |
| C-06 | AUTH_OWNER | sin request | `get_or_create` con `AUTH_OTHER` | **crea conversación** | error de consentimiento |
| C-07 | AUTH_OTHER | request pending | `respond(accept=false)` | **falla por CHECK 'rejected'** | `declined`, sin conversación |
| C-08 | AUTH_OTHER | request pending | `respond(accept=true)` | accepted + conversación | accepted + conversación |
| C-09 | AUTH_OWNER | `allow_private_requests=false` del target | `send_private_request` | **ignora preferencia** | error |
| C-10 | AUTH_OWNER | target `profile_visible=false` | `send_private_request` | **ignora visibilidad** | error |
| C-11 | BLOCKED | bloqueo bilateral | request/message | `BLOCKED` | `BLOCKED` |
| C-12 | AUTH_OWNER | miembro activo, `client_id` repetido | `send_private_message` | **42P10** | 1 fila, idempotente |
| C-13 | DEPARTED | `left_at` no nulo | `send_private_message` | **denegado por B01** | denegado |
| C-14 | OUTSIDER | sin membresía | SELECT mensajes/requests | 0 filas | 0 filas |
| C-15 | ANON | — | cualquier RPC | `NOT_AUTHENTICATED` | `NOT_AUTHENTICATED` |
| C-16 | SERVICE/PRODUCER | flujo completo | request→accept→message | falla por FK/42P10 | funciona |

### R2_5 — Perfil, presencia, bloqueo

| ID | Actor | Precondición | Acción | Esperado pre-fix | Esperado post-fix |
|---|---|---|---|---|---|
| P-01 | ANON | perfil `profile_visible=false`, activo | SELECT perfil | **1 fila (fuga)** | 0 filas |
| P-02 | AUTH_OTHER | mismo perfil | SELECT perfil | **1 fila** | 0 filas |
| P-03 | ANON | perfil activo visible | SELECT `last_seen_at` | **visible** | denegado/oculto |
| P-04 | AUTH_OTHER | perfil con `show_online_status=false` | SELECT `room_presence` | **1 fila (fuga)** | 0 filas |
| P-05 | AUTH_OTHER | presencia offline | SELECT `room_presence` | **1 fila por policy amplia** | 0 filas |
| P-06 | AUTH_OTHER | `in_private_with` de otro | SELECT `room_presence` | **visible** | 0 filas o redactado |
| P-07 | AUTH_OWNER | — | UPDATE `in_private_with` a partner sin conversación | **permitido** | rechazado |
| P-08 | AUTH_OWNER | — | UPDATE `verified_state='moderator'` | **permitido** | rechazado |
| P-09 | AUTH_OWNER | — | UPDATE `is_guest=false` | **permitido** | rechazado (o política de producto) |
| P-10 | BLOCKED | bloqueo | SELECT perfil del blocker | **1 fila** | 0 filas |
| P-11 | BLOCKED | bloqueo | `send_private_request` | `BLOCKED` | `BLOCKED` |
| P-12 | ANON | — | SELECT `public.users.email` | **permitido (latente)** | 42501 |
| P-13 | AUTH_OWNER | bucket `chat-private` | descargar foto sin membresía | **no existe bucket** | denegado (R5) |
| P-14 | AUTH_OWNER | foto privada | revelar sin consentimiento | **cliente** | gate servidor (R5) |

---

## 3. Pruebas de contrato (no funcionales)

- **RLS no recursiva:** las policies con helpers no provocan `infinite recursion detected in policy`.
- **Hashes:** B01 `is_conversation_member(uuid,uuid)` md5 `ca446fb529e6221b8ab4aff3abecf1a7` sin cambio en todos los packets.
- **ACL:** `service_role` conserva INSERT en notifications; `authenticated` conserva SELECT/UPDATE propios.
- **Realtime:** un suscriptor de `room_presence`/`notifications` no recibe filas que su policy SELECT no permite.
- **Columnas:** si se revoca SELECT de tabla, las columnas no quedan accesibles por un grant residual.
- **Idempotencia:** repetir `send_private_message` con el mismo `client_id` no duplica.

---

## 4. Orden de ejecución y limpieza

1. R2_1 (contención) → N-01..N-10.
2. R2_2 helper → M-01..M-10.
3. R2_3 FK/identidad → I-01..I-07 (requiere preflight de datos).
4. R2_4-A/B/C → C-01..C-16 (A y B antes de C).
5. R2_5 → P-01..P-14.

- Cada corrida usa un tenant/espacio QA limpio y actores creados para la prueba; no se reutilizan cuentas reales.
- Al terminar: borrar los actores/fixtures QA, verificar 0 residuos y registrar hashes.
- No ejecutar contra `uvggszuvxdrdbaaedqyr`.
- `production_fixture_creation: false` en todas las fases.

---

## 5. Estado

Todas las pruebas: **NOT_EXECUTED**. Esta matriz es diseño; no certifica ninguna corrección.
