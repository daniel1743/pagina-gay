# R2_4 — DML directo y endurecimiento del consentimiento

**Owner:** Daniel. **Fecha:** 2026-10-22.
**Modo:** PLAN_ONLY. Ninguna mutación remota. `EXECUTE: false`.
**Proyecto:** `uvggszuvxdrdbaaedqyr`.
**Evidencia:** `R2_EVIDENCE/10_catalog.out.json`, `12_supplement.out.json`, `14_counts.out.json`, `17_function_probe.out.json`, `18_private_surface.out.json`.

---

## 1. Estado actual (hechos)

### Grants vs. policies

| Tabla | `authenticated` | Policies que permiten DML |
|---|---|---|
| `private_requests` | **ALL** (`arwdDxtm`) | INSERT (solo `from_user_id=auth.uid()`), UPDATE (cualquier participante, cualquier columna), SELECT (participante) |
| `private_messages` | **ALL** | INSERT (sender + membresía), UPDATE/DELETE (propias), SELECT (membresía) |
| `conversations` | SELECT | INSERT policies existen, pero sin grant |
| `conversation_members` | SELECT | INSERT/UPDATE policies existen, pero sin grant |
| `private_message_receipts` | SELECT | sin policy de escritura; solo el RPC escribe |
| `notifications` | ALL | INSERT público (R2_1) |

`anon` conserva `ALL` en casi todas, pero RLS le niega las filas; `TRUNCATE` queda fuera de RLS.

### Defectos del RPC

1. **`get_or_create_direct_conversation(uuid)`** — `SECURITY DEFINER`, owner postgres, `search_path=public,auth,pg_temp`. Solo comprueba: autenticado, target ≠ self, perfil existente, ausencia de bloqueo. **No** exige solicitud aceptada, **no** lee `allow_private_requests`, **no** lee `profile_visible`, **no** comprueba `is_active`. Inserta `conversation_members` para ambos y `ON CONFLICT DO UPDATE SET left_at = null` (reingreso forzado).
2. **`send_private_request(uuid,text)`** — comprueba bloqueo y existencia del perfil; **no** comprueba preferencia ni visibilidad. Normaliza el mensaje a 500 caracteres; el CHECK admite 300 (borde R4). Inserta la notificación al final (hoy falla por FK, R2_3).
3. **`respond_private_request(uuid,boolean)`** — solo el destinatario; exige `status='pending'`. En rechazo escribe `status='rejected'`, que **no está** en el CHECK (`pending/accepted/declined/cancelled/blocked`) → el rechazo siempre falla. En aceptación llama a `get_or_create_direct_conversation` **antes** de marcar `accepted`.
4. **`send_private_message(...)`** — valida membresía con el helper de dos UUID (correcto), bloqueo bilateral, tipo, contenido, media path/bucket/MIME/size y reply. El `INSERT ... ON CONFLICT (conversation_id, sender_id, client_id) DO NOTHING` **no expresa** el predicado del único índice (`... WHERE client_id IS NOT NULL`); PostgreSQL no puede inferirlo (42P10, conclusión estática). No escribe `author_id`.
5. **`mark_private_message_receipts(...)`** — escribe receipts; no comprueba bloqueo, pero los receipts son del propio usuario y el RPC valida membresía. No hay grant de escritura directa.
6. **`mark_private_conversation_read(uuid)`** — actualiza `last_read_at` solo con `user_id=auth.uid()` y `left_at is null`; correcto en su alcance.

### Por qué el DML directo es un bypass

- `private_messages_member_insert` no liga `author_id`; `author_id` es una columna distinta de `sender_id`, y el FK de `author_id` apunta a `auth.users`. Se puede insertar `sender_id=self`, `author_id=victim`, media arbitraria, sin pasar por las validaciones del RPC.
- `private_messages` UPDATE/DELETE directo no consulta bloqueos ni el estado del mensaje.
- `private_requests_sender_insert` permite `status='accepted'` y `conversation_id` de una conversación ajena: se fabrica consentimiento.
- `private_requests_participant_update` permite a cualquiera de los dos reescribir `from_user_id`, `to_user_id`, `status`, `message` y `conversation_id`: el emisor puede auto-aceptar; el receptor puede cambiar la autoría.
- `get_or_create` crea la relación sin solicitud: el consentimiento se salta incluso sin DML directo.

---

## 2. Modelo objetivo

1. **Un solo escritor por dominio:** los RPC `SECURITY DEFINER` son los únicos que mutan conversaciones, membresías, solicitudes, mensajes y receipts.
2. **Consentimiento explícito:** una conversación directa nueva solo nace de una `private_request` aceptada por el destinatario. Una conversación existente con ambos miembros activos puede reutilizarse.
3. **Preferencias efectivas:** `allow_private_requests` (default `true` si no hay fila) y `profile_visible`/`is_active` se evalúan en el servidor.
4. **Bloqueo prevalece:** ambas direcciones, en solicitud, conversación, mensaje, descubrimiento y presencia.
5. **Salida explícita:** `left_at` solo lo fija un RPC de salida; el reingreso exige nueva solicitud aceptada.

---

## 3. Secuencia de implementación (packets separados)

### R2_4-A — Reparaciones funcionales previas (sin revocar aún)

- `respond_private_request`: `rejected` → `declined`.
- `send_private_message`: añadir el predicado al `ON CONFLICT`:
  `on conflict (conversation_id, sender_id, client_id) where client_id is not null do nothing`
  (o crear un unique constraint total; elegir una sola vía y probarla en QA).
- Verificar en QA que ambos RPC funcionan antes de retirar el DML directo. Sin esto, revocar deja el chat sin escritor.

### R2_4-B — Consentimiento en los RPC

`send_private_request` debe fallar cerrado si:

```
target no existe / target = self
target no está is_active o profile_visible = false
existe bloqueo en cualquier dirección
user_preferences.allow_private_requests = false (si hay fila; default true)
```

`get_or_create_direct_conversation` debe:

```
si ya existe conversación directa con ambos miembros activos -> reutilizar
si no existe -> exigir private_request accepted entre el par
NO reingresar a un miembro con left_at no nulo sin nueva solicitud aceptada
```

**Dependencia de orden:** `respond_private_request` debe marcar `accepted` y luego crear/reutilizar la conversación. Si se invierte, el guard de `get_or_create` rechaza la aceptación legítima. Diseñar la transición como una sola transacción.

**Dependencia de cliente:** si la UI abre un privado llamando directamente a `get_or_create` (sin solicitud), el guard romperá ese flujo. Verificar `src/services/supabasePrivateChatService.js` y el flujo de UI antes de habilitar; el cambio de cliente pertenece a R3, no a este packet.

### R2_4-C — Retirada del DML directo

Solo después de A y B:

```sql
revoke insert, update, delete on table public.private_messages from anon, authenticated;
revoke insert, update, delete on table public.private_requests from anon, authenticated;
```

Mantener `SELECT` para `authenticated`. No tocar `conversations`, `conversation_members` ni `receipts` (ya revocados). Eliminar o dejar inertes las policies de DML directo; si se dejan, documentar que son inalcanzables.

**Rollback:** `grant insert, update, delete` + recrear cada policy exacta capturada. Reabre el bypass por diseño; requiere autorización separada.

---

## 4. Pruebas de aceptación (diseño; no ejecutadas)

| ID | Actor | Acción | Esperado post-fix |
|---|---|---|---|
| R2-4-T01 | authenticated A | INSERT directo en `private_messages` | denegado por privilegio |
| R2-4-T02 | authenticated A | UPDATE/DELETE directo de su mensaje | denegado |
| R2-4-T03 | authenticated A | INSERT `private_requests` con `status='accepted'` | denegado |
| R2-4-T04 | authenticated B | UPDATE de una request a `accepted` | denegado |
| R2-4-T05 | authenticated A | `get_or_create` con B sin request aceptada | error de consentimiento, 0 conversaciones |
| R2-4-T06 | authenticated B | `respond(accept=true)` | accepted + conversación + ambos miembros activos |
| R2-4-T07 | authenticated B | `respond(accept=false)` | `declined`, sin conversación, sin notificación de aceptación |
| R2-4-T08 | authenticated A | `send_private_request` a B con `allow_private_requests=false` | error de preferencia |
| R2-4-T09 | authenticated A | `send_private_request` a B con `profile_visible=false` | error de visibilidad |
| R2-4-T10 | blocker/blocked | cualquier solicitud o mensaje | `BLOCKED` |
| R2-4-T11 | authenticated A | `send_private_message` con client_id repetido | idempotente, 1 fila, sin 42P10 |
| R2-4-T12 | departed L | `send_private_message` o `mark_read` | denegado |
| R2-4-T13 | outsider C | SELECT de mensajes/solicitudes | 0 filas |
| R2-4-T14 | anon | cualquier RPC | `NOT_AUTHENTICATED`; sin filas |
| R2-4-T15 | trusted producer | flujo completo request→accept→message | funciona sin DML directo |

Todas usan el proyecto QA `tjigzcyoogmvdkivypym`; `production_fixture_creation: false`.

---

## 5. Fuera de alcance

- `author_id` vs `sender_id` (deuda de esquema; documentar, no unificar en R2).
- Normalización 500 vs 300 y semántica de notificaciones (R4).
- Salida/leave (no hay escritor; R2_2-B).
- Foto/reveal y Storage (R5).
- Push (R7).
