# CH-01 · B01-FINAL — CERTIFICACIÓN END-TO-END DEL BACKEND REMOTO POST-STEP 2

```
id:      CHACTIVO-CH01-B01-FINAL-END_TO_END-CERTIFICATION
front:   CH-01 (Chatactivo Firebase -> Supabase)
phase:   B01-FINAL · POST-STEP2 REMOTE END-TO-END BACKEND CERTIFICATION
mode:    AUDIT_CERTIFY_POST_STEP2 (READ_ONLY + controlled mutation policy)
fecha:   2026-10-20 · 17:20–17:45 UTC
target:  uvggszuvxdrdbaaedqyr (Supabase)
repo:    branch integrar-cambios · HEAD 4634076a
```

## VEREDICTO

```
CH01_B01_FAIL_RLS
CH01_B01_PARTIAL
CH01_B01_FAIL_STORAGE
CH01_B01_FAIL_AUTH
B01_READY_FOR_CONTROLLED_REMOTE_RUNTIME_AUTHORIZATION
```

**En una frase:** Step 2 sigue íntegro en el remoto (post-verify 45/45, diff 0/10 secciones, freeze
inactivo), pero B01 **encuentra un defecto P0 confirmado**: las policies de membresía invocan
`is_conversation_member(uuid,uuid)` declarada **`SECURITY INVOKER`**, que consulta la misma tabla
que la policy ⇒ **recursión infinita**. Reproducido en PostgreSQL 17.11 local con el DDL exacto:
todo `SELECT` de un usuario autenticado (y hasta la llamada directa al RPC) falla con
`stack depth limit exceeded`. Además: (a) la identidad canónica Supabase **no está seleccionada**
(`VITE_AUTH_PROVIDER` ausente ⇒ `firebase`); (b) los **4 buckets de Storage** del contrato **no
existen** (solo `user-media`); (c) las pruebas con actores reales requieren escrituras remotas y
quedan bloqueadas hasta autorización. **No se emite PASS.**


---

## 1. Estado heredado de A5.2 (inmutable)

| Elemento | Valor heredado | Re-verificado en B01 |
|---|---|---|
| `verdict` A5.2 | `CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT` | aceptado (no se reabre) |
| Step 2 aplicado | `true` (1 transacción) | objetos presentes (OpenAPI + post-verify) |
| Rollback autorizado / ejecutado | `false` / `false` | no ejecutado en B01 |
| Segunda Window A / reapply | `false` / `false` | no ejecutados en B01 |
| Freeze activo | `false` (verify exit 6) | **no re-verificable read-only** (ver §2.4) |
| Marker STOP | ausente | ausente (sin evidencia de recreación) |
| Post manifest | `CBFB8E48…C0C` · 10/10 secciones · 0 diff | `0` diff vs `_post_close2.json` |
| Migración Step 2 | `6A9B6439…48B6` | sin cambios en repo |
| C1–C3 (deuda del runner) | documentados | **fuera de alcance B01** (no tratados) |
| C4 | corregido y cerrado | no tocado |

**Regla cumplida:** no se reaplicó Step 2, no se ejecutó rollback, no se abrió otra ventana, no se
regeneró ningún artefacto A5.2, no se creó ni tocó ninguna migración.

---

## 2. Preflight remoto (read-only)

### 2.1 Identidad y alcanzabilidad

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `project_ref` | **`uvggszuvxdrdbaaedqyr`** ✔ | `VITE_SUPABASE_URL` + `supabase/.temp/project-ref` |
| Anon key | rol `anon`, `ref` correcto ✔ | payload JWT decodificado |
| Service key | rol `service_role`, `ref` correcto ✔ | payload JWT decodificado |
| PostgREST `/rest/v1/` (service) | **200** · 30 tablas · 9 RPC | OpenAPI capturado 17:26Z |
| PostgREST `/rest/v1/` (anon) | **401** `Invalid API key` (solo service_role puede leer OpenAPI) | comportamiento esperado del proyecto |
| Storage API | **200** (service) | inventario §9 |

### 2.2 Post-verify certificado (script A5.2, sólo lectura)

```
node scripts/ch01-a52-post-verify.mjs --expected-ref=uvggszuvxdrdbaaedqyr
=> exit 0 · status VERIFIED_READ_ONLY · failed: [] · 45/45 checks
```

Cubre: 9 tablas del contrato, columnas reconciliadas (`media_*`, `client_id`, `reply_to`,
`kind/direct_key`, `last_message_*`, `delivered_at/read_at`, contrato `notifications`
`message/is_read/resource_*`, `private_requests`), probes por columna, FK `sender_id→profiles`,
0 huérfanos de `conversation_members`/`private_messages` y presente la tabla de receipts.

### 2.3 Post-state vs manifiesto certificado

```
node scripts/ch01-a52-compare-manifest.mjs --expected=CH01_A52_POST_STEP2_MANIFEST.json --actual=_post_close2.json
=> total 0 · tables 0 · columns 0 · constraints 0 · indexes 0 · functions 0
   policies 0 · rls 0 · realtime 0 · tableGrants 0 · triggers 0
```

`_post_close2.json` es la captura `post_step2` tomada a las **17:11Z** (misma sesión de cierre).
**No hay drift detectable** entre el remoto certificado y este preflight.

### 2.4 Límites del preflight read-only (declarados, no disimulados)

| Limitación | Consecuencia |
|---|---|
| Sin canal SQL/PAT hacia el remoto (`psql` a `db.<ref>.supabase.co` no resuelve; no hay `SUPABASE_ACCESS_TOKEN`) | `pg_policies`, `pg_proc`, `pg_publication_tables`, `storage.objects` policies **no se pueden leer en vivo**; se usan la captura certificada 17:11Z + OpenAPI 17:26Z |
| El `--verify` del freeze necesita conexión SQL | `freeze_active` no se re-mide; se acepta el cierre 17:11Z (exit 6) |
| `supabase_migrations.schema_migrations` no está expuesto por PostgREST | **no se puede certificar el historial de migraciones**; no hay evidencia de migración nueva (repo sin cambios, post manifest 0 diff) |

**No se declara `CH01_B01_BLOCKED_REMOTE_STATE_DRIFT`**: no hay señal de drift (0 diff, post-verify
PASS, objetos Step 2 presentes, marker ausente).

---

## 3. Autenticación e identidad

### 3.1 Configuración real del selector (hallazgo P0)

| Elemento | Valor observado | Efecto |
|---|---|---|
| `VITE_AUTH_PROVIDER` | **no declarado** en `.env` ni en `.env.local` | `describeAuthProvider()` ⇒ `provider = 'firebase'` (default contractual) |
| `VITE_ENABLE_SUPABASE` | `true` | crea el cliente, **no** elige identidad |
| `VITE_SUPABASE_AUTH_BRIDGE_ENABLED` | `true` (`.env`) / `false` (`.env.local`) | bandera legacy, **no** es el selector |
| `VITE_CHACTIVO_IDENTITY_SOURCE` | `firebase` (`.env.local`) | **sin uso en `src/`** (grep 0 resultados) |
| `isSupabaseAuthEnabled()` | **false** | `AuthProvider` monta `FirebaseAuthProvider` |
| `useSupabasePrivateChat()` | `isSupabaseAuthEnabled()` | **todo el chat privado cae a la rama Firestore** |

Evidencia: `src/config/authProvider.js` (contrato A4, default `firebase`), `src/config/supabase.js:29,121`,
`src/contexts/AuthContext.jsx:1487-1495`, `src/services/socialService.js:40`.

**Conclusión:** el backend Supabase está implementado y expuesto, pero **la identidad canónica no
está activada** en la configuración versionada. Con este entorno, el flujo real de CH-01 usa
Firebase Auth + Firestore. `AUTH_CANONICAL = FAIL (configuración)`.
No es un defecto de Step 2: es la acción #1 del cutover B02.

### 3.2 Comportamiento remoto medido sin sesión

| Caso | Medición | Lectura correcta |
|---|---|---|
| `GET /rest/v1/private_messages` (anon) | 200 · `content-range: */0` | grant existe, RLS filtra ⇒ **no** es prueba de autorización por sí sola |
| `GET /rest/v1/conversations` (anon) | 200 · `*/0` | idem |
| `GET /rest/v1/conversation_members` (anon) | 200 · `*/0` | idem |
| `GET /rest/v1/private_message_receipts` (anon) | 200 · `*/0` | idem |
| `GET /rest/v1/profiles` (anon) | 206 · `0-2/4` | perfiles públicos legibles (diseño) |
| `POST /rpc/is_conversation_member` (anon, 2 args) | **200 `false`** | ejecutable por anon; sin sesión ⇒ `false` |
| `POST /rpc/is_conversation_member` (anon, `p_conversation_id`) | **200 `false`** | **la firma legacy de 1 argumento existe** |
| `auth.admin/users` | 200 · **1 usuario** (email confirmado, provider `email`) | no hay credenciales disponibles |

**Evitado deliberadamente:** no se concluye "sin acceso" desde resultados vacíos ni PASS de RLS desde un 200.

### 3.3 Identidad / anti-suplantación (estático)

| Control | Implementación | Estado |
|---|---|---|
| `profiles.id = auth.uid()` | `ensureSupabaseProfile` / `mapSupabaseProfileToAppUser` | PASS estructural |
| `assertActor()` | rechaza `requestedId !== user.id` en cada mutación privada | PASS estructural |
| `sender_id` | lo fija `send_private_message` desde `auth.uid()` (no acepta `userId`) | PASS estructural |
| `service_role` en cliente | no se usa en `src/`; clave sin prefijo `VITE_` ⇒ no se bundlea | PASS |
| Mapeo Firebase-UID → UUID Supabase | tablas remotas `users`, `auth_identity_links`, `user_migration_map`; **0 referencias en `src/`** | `MIGRATION_PENDING` |
| Grants anon en tablas de identidad | `users` y `user_migration_map` responden **200** a anon; `auth_identity_links` **401** | hallazgo de mínimo privilegio (§11-F9) |

`IDENTITY_UNSPOOFABLE = PARTIAL` (estático sólido, runtime no ejecutado).


---

## 4. Matriz RLS (5 tablas del contrato)

Fuente: captura remota certificada `post_step2` (17:11Z), 0 diff contra el manifiesto.

| Tabla | RLS | Policies (rol) | `USING` / `WITH CHECK` | Veredicto |
|---|---|---|---|---|
| `profiles` | fuera del delta Step 2 | no capturadas | — | **NOT_VERIFIED** |
| `conversations` | enabled, no forced | `conversations_member_select` (auth, SELECT) · `conversations_create_self` (auth, INSERT) · `conversations_owner_update` (auth, UPDATE) | `is_conversation_member(id, auth.uid())` / `created_by = auth.uid()` | **FAIL** (§4.1) |
| `conversation_members` | enabled | `_member_select` · `_self_insert` · `_self_update` (auth) | `is_conversation_member(conversation_id, auth.uid())` / `user_id = auth.uid() AND (owner OR member)` | **FAIL** (§4.1) |
| `private_messages` | enabled | `_member_select` · `_member_insert` · `_sender_update` · `_sender_delete` (auth) | `is_conversation_member(conversation_id, auth.uid()) AND deleted_at IS NULL` · `sender_id = auth.uid() AND member` | **FAIL** (§4.1) |
| `private_message_receipts` | enabled | `_member_select` (auth, SELECT) | `user_id = auth.uid() OR EXISTS(pm … is_conversation_member …)` | **FAIL** (§4.1) |
| `messages` (público) | enabled | `messages_select_public` (anon+auth) · `_insert_self` · `_update_self` · `_delete_self` | `deleted_at IS NULL` · `author_id = auth.uid()` | PASS estructural (chat público por diseño) |

### 4.1 Defecto P0 **CONFIRMADO** — recursión de policy por función `SECURITY INVOKER`

```
public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
  LANGUAGE sql STABLE **SECURITY INVOKER** SET search_path TO 'public'
  -> select exists(... from public.conversation_members cm ...)
```

| Evidencia | Valor |
|---|---|
| Réplica local | PostgreSQL **17.11** · clúster descartable · mismo DDL (función + policy + `auth.uid()` + rol `authenticated` + grants) |
| PROBE 1 · `SELECT` de **miembro** en `conversation_members` | **`ERROR: stack depth limit exceeded`** |
| PROBE 2 · `SELECT is_conversation_member(W1, A)` de **miembro** (RPC) | **`ERROR: stack depth limit exceeded`** |
| PROBE 4 · `SELECT` de **miembro** en `conversations` | **`ERROR: stack depth limit exceeded`** |
| PROBE 5 · `SELECT` de **miembro** en `private_messages` | **`ERROR: stack depth limit exceeded`** |
| CONTEXTO del error | `función SQL «is_conversation_member» en la sentencia 1` repetida hasta agotar pila |
| Control | como `postgres` (bypass RLS) devuelve **2 filas** ⇒ los datos y el DDL están bien |

**Causa:** una policy que invoca una función `SECURITY INVOKER` que lee la **misma** tabla vuelve a
expandir la policy al ejecutar la función ⇒ recursión. El patrón correcto es **`SECURITY DEFINER`**
con `search_path` fijo (o una función auxiliar definer separada).

**Impacto en producto:** `fetchMembers`, `fetchMessages`, `getPrivateChatConversation`, el inbox y
cualquier lectura autenticada de esas 4 tablas **fallan**; el RPC de membresía **también** falla al
ser invocado por un usuario. El chat privado es **inoperable** para usuarios autenticados.

**Agravante:** la migración 040 reescribió las policies a la firma de 2 argumentos (invoker) y dejó
sin uso la firma legacy de 1 argumento (`is_conversation_member(p_conversation_id)`, probada
existente).

**Estado:** `CONFIRMED_P0` ⇒ gate `RLS_PRIVATE_CONVERSATIONS` = **FAIL**, `RLS_PRIVATE_MESSAGES` =
**FAIL**, `CANONICAL_MEMBERSHIP_RPC` = **FAIL**. La confirmación en el remoto (paridad de despliegue)
es el escenario S2 de la ventana controlada; el fix es DDL y requiere autorización propia.


### 4.2 Casos negativos/positivos obligatorios

| Caso | Método disponible | Estado |
|---|---|---|
| anon lee datos privados | probe anon §3.2 | **NOT_VERIFIED** (200 `*/0` no es prueba) |
| auth no-miembro lee conversación | requiere JWT B | **FAIL** (la consulta autenticada falla por recursión: no se puede demostrar denegación limpia) |
| auth no-miembro lee mensaje privado | requiere JWT B | **FAIL** (idem) |
| auth no-miembro inserta receipt | requiere JWT B | **BLOCKED** (el grant lo impide antes de RLS) |
| auth inserta `conversations` directo | grant `authenticated = SELECT` únicamente | PASS estructural (Stage F) |
| auth inserta `conversation_members` directo | grant `authenticated = SELECT` únicamente | PASS estructural (Stage F) |
| auth actualiza campos protegidos de otro perfil | trigger `profiles_protect_system_fields` presente | PASS estructural; runtime **BLOCKED** |
| miembro lee conversación/mensajes | requiere JWT A | **FAIL** (`stack depth limit exceeded`, probado localmente) |
| acceso autorizado a `profiles` | anon 206 con 4 filas; auth propio | **PARTIAL** |

**Grants por tabla (captura remota):**

```
conversations           : anon=[D,I,S,U]  authenticated=[S]        service_role=[D,I,S,U]
conversation_members    : anon=[D,I,S,U]  authenticated=[S]        service_role=[D,I,S,U]
messages                : anon=[D,I,S,U]  authenticated=[D,I,S,U]  service_role=[D,I,S,U]
private_message_receipts: anon=[D,I,S,U]  authenticated=[S]        service_role=[D,I,S,U]
```

El `REVOKE` de Stage F (corrección C4) está intacto: `authenticated` **no** puede INSERT/UPDATE/DELETE
en `conversations`, `conversation_members` ni `private_message_receipts`.
Mínimo privilegio pendiente: **`anon` conserva DML** en esas tres tablas (sin policies para anon ⇒
denegado por RLS, pero sobra grant). Ver F9.


---

## 5. Matriz RPC / funciones

| Función | Firma | Modo | `search_path` | EXECUTE | Semántica observada | Estado |
|---|---|---|---|---|---|---|
| `is_conversation_member` | `(uuid, uuid)` | **invoker** | `public` | PUBLIC, anon, authenticated | `exists(cm … user_id = coalesce(target, auth.uid()) AND left_at IS NULL)` | **FAIL (P0 confirmado)** (§4.1) |
| `is_conversation_member` | `(p_conversation_id uuid)` | **no capturada** | desconocido | anon/authenticated (probado 200) | legacy; usada por policies de 004 y Storage | **NOT_VERIFIED** (definición no observable) |
| `get_or_create_direct_conversation` | `(uuid)` | definer | `public,auth,pg_temp` | PUBLIC + roles | `auth.uid()`; valida target + blocks; `direct_key`; inserta 2 miembros | PASS estructural |
| `send_private_message` | `(uuid,text,text,text,text,text,text,int,jsonb)` | definer | `public,auth,pg_temp` | PUBLIC + roles | `auth.uid()`; membership; blocks; `client_id` idempotente; valida media (`chat-private`) | PASS estructural |
| `mark_private_message_receipts` | `(uuid,uuid[],boolean)` | definer | `public,auth,pg_temp` | PUBLIC + roles | membership; sólo mensajes de otros; `on conflict` preserva timestamps | PASS estructural |
| `mark_private_conversation_read` | `(uuid)` | definer | `public,auth,pg_temp` | PUBLIC + roles | membership; actualiza **sólo** su fila | PASS estructural |
| `send_private_request` | `(uuid,text)` | definer | `public,auth,pg_temp` | PUBLIC + roles | valida target/blocks; reutiliza pending | PASS estructural |
| `respond_private_request` | `(uuid,boolean)` | definer | `public,auth,pg_temp` | PUBLIC + roles | sólo el destinatario; crea conversación | PASS estructural |
| `send_private_message` (8 args) | `(uuid,text×6,int)` | — | — | — | **`exists=false`** (eliminada por Step 2, como se certificó) | PASS |
| `get_private_contact_state`, `request_private_contact_share`, `respond_private_contact_share`, `revoke_private_contact_share`, `get_private_chat_shared_contacts` | — | — | — | — | **no expuestas por el remoto** (404/PGRST202) | **FAIL de call-site** (F4) |

**Pruebas ejecutadas (read-only):**

* `is_conversation_member(a,b)` como **anon** ⇒ `200 false` (no filtra, no rompe, no requiere sesión).
* `is_conversation_member(p_conversation_id=<uuid>)` como **anon** ⇒ `200 false` ⇒ la sobrecarga legacy existe.
* `is_conversation_member()` con nombres de parámetro incorrectos ⇒ `404 PGRST202` (la resolución es estricta).

**Riesgos declarados:**

1. `EXECUTE` a `PUBLIC`/`anon` en funciones `SECURITY DEFINER`: no hay bypass porque cada cuerpo
   aborta con `NOT_AUTHENTICATED` si `auth.uid()` es nulo, pero **sobra superficie** (endurecer en B02).
2. La firma legacy de 1 argumento no puede auditarse sin catálogo: si fuera `SECURITY DEFINER` y no
   validara `auth.uid()`, un tercero podría usarla para inferir membresía. **Debe certificarse** (§15-G2).

`CANONICAL_MEMBERSHIP_RPC = PARTIAL`.

---

## 6. Conversaciones y membresía

| Contrato | Evidencia | Estado |
|---|---|---|
| INSERT directo del navegador en `conversations` denegado | grant `authenticated = SELECT` (post-C4) | PASS estructural |
| UPDATE/DELETE directo denegado donde Stage F lo exige | mismo grant | PASS estructural |
| Membresía no fabricable por cliente | grant `conversation_members` = SELECT; el alta sólo ocurre dentro de RPC definer | PASS estructural |
| Identidad del miembro derivada de la sesión canónica | `auth.uid()` en RPC; `assertActor` en servicio | PASS estructural |
| No-miembro no enumera conversaciones privadas | policy `is_conversation_member` | **FAIL** (§4.1) |
| Membresía no inferible desde la UI | la UI consume `conversation_members` + `private_inbox` server-side | **PARTIAL** |
| Mecanismo canónico de creación | `rpc('get_or_create_direct_conversation')` desde `supabasePrivateChatService.getOrCreatePrivateChat` (única ruta; no hay INSERT directo en `src/`) | PASS |
| Prerrequisito de solicitud aceptada | **no exigido** por el RPC (sólo target válido y no bloqueado) | **B03 ABIERTO** (no se cierra en B01) |

`conversations.direct_key` único + índice parcial; `private_messages_conversation_sender_client_uidx`
garantiza idempotencia por `client_id`.


---

## 7. Mensajes privados

| Contrato | Evidencia | Estado |
|---|---|---|
| INSERT de cliente autorizado sigue funcionando por contrato | grant `authenticated` INSERT en `private_messages` + policy `sender_id = auth.uid() AND member` | PASS estructural |
| UPDATE autorizado sigue funcionando | grant UPDATE + policy sender/member | PASS estructural |
| No-miembro no lee mensajes | policy SELECT member-only | **FAIL** (§4.1) |
| No-miembro no escribe | policy INSERT member-only | **FAIL** (§4.1) |
| Autor no puede falsificar emisor | policy `sender_id = auth.uid()`; el RPC ignora cualquier id enviado por el cliente | PASS estructural |
| `conversation_id` debe pertenecer a membresía | `is_conversation_member(conversation_id, auth.uid())` en INSERT | **FAIL** (§4.1) |
| `client_id` / idempotencia | índice único parcial + `on conflict do nothing` + relectura; el servicio conserva `clientId` | PASS (estructural + test local) |
| Ruta de envío real | `sendRichPrivateChatMessage` → `rpc('send_private_message')` (no INSERT directo) | PASS |
| Ruta de lectura real | `fetchMessages` → `private_messages` + `profiles` + receipts | PASS estructural |

**Nota crítica:** aunque `authenticated` conserva INSERT/UPDATE en `private_messages`, toda lectura y
escritura pasa por `is_conversation_member(..., auth.uid())`. Si se confirma la recursión de §4.1,
**también el envío** falla (el `WITH CHECK` de INSERT se evalúa con la misma función).

---

## 8. Receipts (`private_message_receipts`)

| Contrato | Evidencia | Estado |
|---|---|---|
| Tabla existe | manifest + post-verify + OpenAPI | PASS |
| INSERT directo `authenticated` = **false** | grant `authenticated = SELECT` (Stage F / C4) | PASS estructural |
| Ruta autorizada identificada | `rpc('mark_private_message_receipts(conversation_id, message_ids[], mark_read)')` y `mark_private_conversation_read`; ambas `SECURITY DEFINER` | PASS |
| No-miembro no crea/lee receipts | RPC valida membership; policy SELECT member/owner | **FAIL** (§4.1) |
| Actor no falsificable | el RPC escribe `user_id := auth.uid()`; no acepta actor | PASS estructural |
| Receipt referencia mensaje/membresía válidos | `select pm.id … where pm.conversation_id = target AND pm.sender_id <> actor` | PASS estructural |
| `sent` / `delivered` / `read` distinguidos | `status = read si read_at; delivered si delivered_at; si no sent` (cliente) | PASS (estructural + test) |
| Semántica no generada por timers | `delivered_at/read_at` se escriben **sólo** por llamada del receptor (`markIncomingMessagesStatus` con foco/visibilidad); no hay timer que persista estado | PASS |
| Legacy no puede saltar la membresía | la escritura directa está revocada; la única vía es el RPC definer | PASS estructural |

`RECEIPTS_AUTHORIZATION = PARTIAL` (falta prueba con actores reales).

---

## 9. Storage

### 9.1 Inventario remoto (service role, read-only)

```
GET /storage/v1/bucket  ->  [ user-media (private, sin límites) ]
GET /storage/v1/bucket/avatars      -> 404 NoSuchBucket
GET /storage/v1/bucket/card-media   -> 404 NoSuchBucket
GET /storage/v1/bucket/chat-public  -> 404 NoSuchBucket
GET /storage/v1/bucket/chat-private -> 404 NoSuchBucket
POST /object/list/user-media        -> [] (0 objetos)
```

### 9.2 Contraste con el contrato del cliente

| Bucket requerido | Uso en producto | Estado remoto |
|---|---|---|
| `avatars` | `uploadProfilePhotoToSupabase` | **AUSENTE** |
| `chat-private` | `uploadPrivateChatPhotoToSupabase` + `send_private_message` (valida `'chat-private'`) | **AUSENTE** |
| `chat-public` | `uploadPublicChatPhotoToSupabase`, `supabaseChatService` | **AUSENTE** |
| `card-media` | OPIN / Baúl | **AUSENTE** |
| `user-media` | **ningún uso en `src/`** (0 referencias) | presente |

La migración `202608270004_rls_storage_realtime.sql` crea los 4 buckets y sus policies
(`avatars_owner_*`, `card_media_owner_write`, `chat_public_owner_write`, `chat_private_member_read`,
`chat_private_owner_insert/update/delete` con `is_conversation_member(foldername[1])` y
`foldername[2] = auth.uid()`), pero **ese bloque nunca llegó al remoto**.

**Consecuencia verificada:** cualquier envío de imagen privada fallará en `upload()` con
`NoSuchBucket`; `createSignedUrl` no puede resolver rutas. La autorización de Storage **no es
certificable** porque el objeto de Storage no existe.

`STORAGE_AUTHORIZATION = FAIL (contrato no desplegado)`.

---

## 10. Realtime

| Contrato | Evidencia | Estado |
|---|---|---|
| Publicación `supabase_realtime` | manifest: `messages`, `message_reactions`, `notifications`, `private_messages`, `private_message_receipts`, `room_presence` | PASS (estructura) |
| Tablas expuestas coherentes con el producto | sí (chat público, privado, receipts, presencia, notificaciones) | PASS |
| Filtros de suscripción | `conversation_id=eq.<chatId>` en privado; `user_id=eq.<uid>` en notificaciones; `room_id=eq.<room>` en público | PASS (código) |
| Autorización por RLS del stream | Realtime evalúa RLS con el JWT del suscriptor | **BLOCKED** (no se puede probar sin dos sesiones) |
| No-miembro no recibe filas privadas | idem | **BLOCKED** |
| Cambio de sesión no conserva suscripción privada | canal `private-chat:<chatId>:messages` se destruye en `unsubscribe`; registro de notificaciones indexado por `userId` y liberado al desmontar | PASS (código + test `realtime-notification-registry`, 10/10) |
| Logout invalida el scope privado | `releaseNotificationSubscriptions` + `removeChannel`; el bridge CHAT2 invalida `scope` al cambiar la identidad | PASS (código + tests chat2) |
| Infraestructura duplicada de listeners | **un** canal por `userId` (`notifications:<uid>`) con N listeners locales | PASS (test) |

`REALTIME_PRIVATE_SCOPE = BLOCKED` (estructura PASS, fuga cross-user no probada).


---

## 11. Dependencias legacy / Firebase

| Superficie | Clasificación | Nota |
|---|---|---|
| `src/contexts/AuthContext.jsx` (FirebaseAuthProvider) | `REQUIRED_TEMPORARY_LEGACY` | activo **hoy** porque `VITE_AUTH_PROVIDER` no está declarado |
| `PrivateChatWindowV2.jsx` ramas Firestore (`private_chats/*/messages`, `public_user_profiles`, `tarjetas`, `guests`) | `REQUIRED_TEMPORARY_LEGACY` | todas detrás de `if (isSupabaseAuthEnabled())` ⇒ no se ejecutan en modo Supabase |
| `socialService.js` rutas Firestore de privados | `REQUIRED_TEMPORARY_LEGACY` | `useSupabasePrivateChat()` enruta a Supabase; `signalPrivateChatOpen` ya tiene guard (A5.1H) |
| `messageDeliveryService.js` (`message_receipts` Supabase + Firestore `rooms/*/messages`) | `MIGRATION_PENDING` | la rama Firestore sólo corre sin Supabase auth |
| `chatService.js`, `presenceService.js`, `userService.js`, `tarjetaService.js`, `opinService.js` y ~30 servicios más | `MIGRATION_PENDING` | importan `firebase/firestore`; fuera del alcance B01 salvo el chat |
| `src/adapters|controllers|viewmodels|contracts|integration|bridges/chat2` | **0 imports de Firebase** (grep) | PASS: CHAT2 no introduce dependencia nueva |
| `auth_identity_links` / `user_migration_map` / `users` | `MIGRATION_PENDING` | existen en el remoto, **sin uso en el cliente**; el mapeo histórico no tiene ruta de aplicación |
| `photoUploadService.BACKUP.js`, `photoUploadService.OPTIMIZADO.js`, `presenceService.js.backup`, `botCoordinator.js.backup` | `DEAD_PATH` | no importados por el bundle |

**Fallos prohibidos:** no se introdujo ninguna dependencia Firebase nueva; ningún path CHAT2 escribe en
Firebase; no hay `try/catch` que caiga a Firebase ante un error de Supabase (el fallback es **por
configuración**, no por excepción).

Hallazgos de mínimo privilegio (F9):

| Objeto | Observación | Riesgo |
|---|---|---|
| `conversations`, `conversation_members`, `private_message_receipts` | `anon` conserva INSERT/UPDATE/DELETE a nivel de tabla; sin policy para anon ⇒ RLS deniega | defensa en profundidad: revocar DML de `anon` |
| `users`, `user_migration_map` | `anon` tiene SELECT (200 en REST); con datos serían enumerables | **P1**: restringir a `authenticated`/`service_role` |
| `auth_identity_links` | 401 para anon (sin grant) | correcto |


---

## 12. Inventario de call-sites de producción (B01)

| # | Archivo · función | Backend | Identidad | Objeto | RLS esperada | Tipo | Impacto B01 |
|---|---|---|---|---|---|---|---|
| 1 | `ChatPage.jsx` · `openOrCreatePrivateChatWithTarget` | Supabase | `getUser()` | `rpc get_or_create_direct_conversation` | definer + `auth.uid()` | canónico | creación ✔ |
| 2 | `supabasePrivateChatService.getOrCreatePrivateChat` | Supabase | `assertActor` | rpc anterior | — | canónico | ✔ |
| 3 | `PrivateChatWindowV2` · `subscribeToPrivateChatMessages` | Supabase | sesión | `private_messages` + `profiles` + receipts + Storage sign | member-only | canónico | **FAIL §4.1** |
| 4 | `PrivateChatWindowV2` · envío texto | Supabase | `assertActor` | `rpc send_private_message` | definer + member | canónico | **FAIL §4.1** |
| 5 | `PrivateChatWindowV2` · envío imagen | Supabase | sesión | `storage chat-private` + rpc | member + `foldername[2]=uid` | canónico | **FAIL** (bucket ausente) |
| 6 | `PrivateChatWindowV2` · `markIncomingMessagesStatus` | Supabase | sesión | `rpc mark_private_message_receipts` | definer + member | canónico | **FAIL §4.1** |
| 7 | `PrivateChatWindowV2` · `markPrivateInboxConversationRead` | Supabase | sesión | `rpc mark_private_conversation_read` | definer + member | canónico | **FAIL §4.1** |
| 8 | `PrivateChatWindowV2` · typing | Supabase | `assertActor` | `private_typing` (upsert/delete) + Realtime | **tabla ausente** | canónico roto | **FAIL silencioso** |
| 9 | `PrivateChatWindowV2` · `getPrivateContactState` | Supabase | sesión | `rpc get_private_contact_state` | **RPC ausente** | canónico roto | **FAIL** |
| 10 | `socialService.requestPrivateChatContactShare` | Supabase | sesión | `rpc request_private_contact_share` | **RPC ausente** | canónico roto | **FAIL** |
| 11 | `messageDeliveryService.markAsDelivered` | Supabase | `isSupabaseAuthEnabled()` | `message_receipts` (upsert directo) | `user_id = auth.uid()` (004) — policy **no capturada** | híbrido | **NOT_VERIFIED** |
| 12 | `supabaseChatService` (chat público) | Supabase | sesión | `messages`, `message_reactions` | público (`deleted_at IS NULL`) | canónico | PASS estructural |
| 13 | `socialService.signalPrivateChatOpen` | guard provider-aware | — | Firestore sólo si no-Supabase | — | legacy guardado | ✔ |
| 14 | `PrivateChatWindowV2` ramas Firestore (6 sitios) | Firestore | Firebase Auth | `private_chats/*` | Firestore rules | legacy | inactivo en modo Supabase |
| 15 | `SupabaseAuthProvider` | Supabase | `supabase.auth` | `profiles`, `user_preferences` | owner | canónico | **no montado hoy** (F1) |

**Gate de call-sites:** no quedan llamadores *desconocidos* de objetos B01; los llamadores conocidos
con objeto remoto inexistente (#8, #9, #10) y con bucket inexistente (#5) quedan registrados como
deuda bloqueante para CHAT2.

---

## 13. Tests locales

| Suite | Archivos | Tests | Resultado | Entorno | Remoto |
|---|---|---|---|---|---|
| Contrato privado Supabase | `private-chat-supabase-contract` | 4 | **PASS** | vitest | no |
| Contrato de esquema | `supabase-schema-contract` | 5 | **PASS** | vitest | no |
| Contrato de migraciones | `supabase-migration-contract` | 17 | **PASS** | vitest | no |
| Registro Realtime notificaciones | `realtime-notification-registry` | 10 | **PASS** | vitest | no |
| Rutas protegidas | `protected-route-contract` | 10 | **PASS** | vitest | no |
| Configuración de backend | `backend-configuration-contract` | 9 | **PASS** | vitest | no |
| A5.2 reconciliación estática | `ch01-a52-reconciliation-migration` | 14 | **PASS** | vitest | no |
| A5.2 verdad transaccional | `ch01-a52-transactional-truth` | 6 | **PASS** | vitest | no |
| A5.2 compatibilidad remota | `ch01-a52-remote-compat` | 6 | **PASS** | vitest | no |
| A5.2 seguridad del rollback | `ch01-a52-rollback-delta-safety` | 20 | **PASS** | vitest | no |
| A5.2 privilegios de perfil (**PostgreSQL 17 real**) | `ch01-a52-profile-privilege` | 15 | **PASS** (28,3 s) | clúster descartable `initdb/pg_ctl` | no |
| CHAT2 contratos + integración | `tests/chat2/**/*.test.js` | **279** | **PASS** | `node --test` | no |

**Total: 395 tests · 395 PASS · 0 FAIL · 0 skipped.**
No se debilitó ninguna aserción, no se sustituyeron fallos por mocks, no se omitió ningún fallo.
Método: `tests/chat2/**` usa `node:test`; ejecutarlo con vitest devuelve `No test suite found`
(error de invocación, **no** de código).


---

## 14. Evidencia runtime remota (ejecutada)

Todo lo siguiente se ejecutó contra `https://uvggszuvxdrdbaaedqyr.supabase.co` **sin una sola
escritura de producto** (sólo `GET` y un `POST` a RPC de lectura pura).

| # | Prueba | Resultado literal |
|---|---|---|
| R1 | `GET /rest/v1/` (service) | `200` · 30 tablas · 9 rutas `/rpc/` |
| R2 | `scripts/ch01-a52-post-verify.mjs` | `exit 0` · `VERIFIED_READ_ONLY` · `failed: []` · 45 checks |
| R3 | `compare-manifest` (certificado vs captura 17:11Z) | `total 0` en 10 secciones |
| R4 | `GET private_messages` (anon) | `200` · `*/0` |
| R5 | `GET conversations` (anon) | `200` · `*/0` |
| R6 | `GET conversation_members` (anon) | `200` · `*/0` |
| R7 | `GET private_message_receipts` (anon) | `200` · `*/0` |
| R8 | `GET profiles` (anon) | `206` · `0-2/4` (4 perfiles) |
| R9 | `POST rpc/is_conversation_member {target_conversation_id,target_user_id}` (anon) | `200 false` |
| R10 | `POST rpc/is_conversation_member {p_conversation_id}` (anon) | `200 false` ⇒ sobrecarga legacy presente |
| R11 | `POST rpc/is_conversation_member {conversation_id}` (anon) | `404 PGRST202` (nombre de parámetro no existe) |
| R12 | `GET /storage/v1/bucket` (service) | `200` · sólo `user-media` (private) |
| R13 | `GET /storage/v1/bucket/{avatars,card-media,chat-public,chat-private}` | `404 NoSuchBucket` (4/4) |
| R14 | `POST /storage/v1/object/list/user-media` | `200 []` (0 objetos) |
| R15 | `POST /storage/v1/object/sign/*` (anon) | `400 NoSuchKey` (no hay objeto; sin bucket no hay policy aplicable) |
| R16 | `GET /auth/v1/admin/users` | `200` · **1** usuario (sin exponer credenciales) |
| R17 | `GET message_receipts` (anon) | `200 []` ⇒ grant presente, tabla vacía |
| R18 | `GET users` (anon) | `200 []` ⇒ **grant SELECT para anon** |
| R19 | `GET user_migration_map` (anon) | `200 []` ⇒ **grant SELECT para anon** |
| R20 | `GET auth_identity_links` (anon) | `401 42501` ⇒ sin grant (correcto) |
| R21 | `GET private_typing` (anon) | `404 PGRST205` ⇒ **tabla inexistente** |
| R22 | `GET /rest/v1/private_messages` (service, `count=exact`) | `200` · `*/0` ⇒ **0 mensajes privados** |
| R23 | `GET /rest/v1/messages` (service) | `200 []` ⇒ **0 mensajes públicos** |
| R24 | `GET /rest/v1/conversations` (service) | `0` filas |

**Dato decisivo:** el remoto **no contiene ninguna conversación ni mensaje**. No existe fixture
certificado utilizable para la matriz de actores ⇒ cualquier prueba A/B requiere crear datos.

### 14.1 Prueba local del defecto P0 de RLS (PostgreSQL 17.11)

No se pudo obtener JWT de usuario para el remoto, así que el defecto se reprodujo en un clúster
descartable local con el **DDL exacto** del manifiesto (función `SECURITY INVOKER`, policies,
`auth.uid()`, roles `anon`/`authenticated`, grants):

| Probe | Consulta | Resultado |
|---|---|---|
| CONTROL | `SELECT` como `postgres` (bypass RLS) | **2 filas** |
| PROBE 1 | `SELECT conversation_members` como `authenticated` **miembro** | **ERROR `stack depth limit exceeded`** |
| PROBE 2 | `SELECT is_conversation_member(conv, uid)` como **miembro** | **ERROR `stack depth limit exceeded`** |
| PROBE 3 | `SELECT conversation_members` como **no-miembro** | **ERROR `stack depth limit exceeded`** |
| PROBE 4 | `SELECT conversations` como **miembro** | **ERROR `stack depth limit exceeded`** |
| PROBE 5 | `SELECT private_messages` como **miembro** | **ERROR `stack depth limit exceeded`** |

Contexto del error: `función SQL «is_conversation_member» en la sentencia 1` repetida hasta agotar
la pila. El clúster se destruyó al terminar; no se tocó el remoto ni el repositorio.


---

## 15. Pruebas runtime faltantes (y por qué)

| ID | Prueba | Bloqueo | Requiere |
|---|---|---|---|
| G1 | A (miembro) lee su conversación/mensajes; B (no-miembro) y anon son denegados | no hay sesión de usuario (1 usuario sin credenciales) | JWT A y B |
| G2 | Semántica de la firma legacy `is_conversation_member(uuid)` (¿definer? ¿valida `auth.uid()`?) | definición no observable sin catálogo | lectura de `pg_proc` |
| G3 | **P0**: `SELECT` como miembro sobre `conversation_members`/`conversations`/`private_messages`/receipts | **ya confirmado localmente** (`stack depth limit exceeded`, §14.1); falta **paridad con el remoto** | JWT A + 1 conversación |
| G4 | A no puede INSERT directo en `conversations` / `conversation_members` (doble prueba grant+RLS) | idem | JWT A |
| G5 | No-miembro no puede INSERT en `private_messages` ni en receipts | idem | JWT B |
| G6 | `sender_id` no falsificable (intento con otro UUID en el body) | idem | JWT A |
| G7 | Receipts: `sent→delivered→read` server-authoritative, sin timer; no-miembro denegado | idem | JWT A/B + 1 mensaje |
| G8 | Storage: upload en `chat-private/<conv>/<uid>` OK; otro uid/path denegado; bucket `avatars` público vs privado | **buckets inexistentes** | creación de buckets + policies + JWT |
| G9 | Realtime: B suscrito a `conversation_id` de A **no** recibe eventos; A sí | idem G1 | 2 sesiones WS |
| G10 | `profiles`: update de `role`/`verified`/`is_premium` por el propio usuario es rechazado por el trigger | idem | JWT |
| G11 | `message_receipts` (chat público): policy `user_id = auth.uid()` realmente activa (no capturada) | RLS fuera del delta | catálogo + JWT |
| G12 | `private_typing` / contact-share: decidir desplegar objeto o retirar llamadores | objeto ausente | decisión B02 |

El bloque de autorización exacto para G1–G10 está en
`CH01_B01_CONTROLLED_RUNTIME_AUTHORIZATION_REQUEST.md`.

---

## 16. Matriz de gates B01

| Gate | Requerido | Estado | Base |
|---|---|---|---|
| `AUTH_CANONICAL` | PASS | **FAIL** (configuración) | `VITE_AUTH_PROVIDER` ausente ⇒ identidad `firebase`; `SupabaseAuthProvider` no montado |
| `IDENTITY_UNSPOOFABLE` | PASS | **PARTIAL** | `auth.uid()` + `assertActor` + RPC sin `userId`; runtime no ejecutado |
| `RLS_PRIVATE_CONVERSATIONS` | PASS | **FAIL** | **P0 confirmado** en réplica PostgreSQL 17: `SELECT` autenticado ⇒ `stack depth limit exceeded` (§4.1) |
| `RLS_PRIVATE_MESSAGES` | PASS | **FAIL** | **P0 confirmado** (§4.1); el RPC de membresía también falla al invocarse como usuario |
| `CANONICAL_MEMBERSHIP_RPC` | PASS | **FAIL** | firma canónica existe y responde `200 false` a anon, pero **falla** para un usuario autenticado (recursión); legacy no auditable |
| `RECEIPTS_AUTHORIZATION` | PASS | **PARTIAL** | escritura directa revocada + RPC server-authoritative; runtime no probado |
| `STORAGE_AUTHORIZATION` | PASS | **FAIL** | 4 buckets del contrato **inexistentes**; 0 objetos; sin policies aplicables |
| `REALTIME_PRIVATE_SCOPE` | PASS | **BLOCKED** | publicación correcta; filtrado RLS por suscriptor no probado |
| `NO_NEW_FIREBASE_DEPENDENCY` | PASS | **PASS** | 0 imports Firebase en capas CHAT2; legacy sólo en rutas guardadas |
| `POST_STEP2_STATE_STABLE` | PASS | **PASS** | post-verify 45/45; diff 0/10; objetos Step 2 presentes; marker ausente |


---

## 17. Veredicto final

```
CH01_B01_FAIL_RLS
CH01_B01_PARTIAL
CH01_B01_FAIL_STORAGE
CH01_B01_FAIL_AUTH
B01_READY_FOR_CONTROLLED_REMOTE_RUNTIME_AUTHORIZATION
```

### Hallazgo bloqueante (resumen ejecutivo)

**`is_conversation_member(uuid,uuid)` es `SECURITY INVOKER` y las policies RLS la invocan sobre la
misma tabla que la función lee ⇒ recursión.** Probado en PostgreSQL 17.11 local con el DDL exacto
del remoto: `conversation_members`, `conversations`, `private_messages` y la propia llamada al RPC
fallan con `stack depth limit exceeded` para un usuario autenticado. **El chat privado no funciona
hoy para ningún usuario Supabase.** El fix es DDL (`SECURITY DEFINER` + `search_path` fijo) y
requiere autorización propia; no se aplicó en B01.


### Lo que SÍ queda certificado

1. **Step 2 sigue íntegro y sin drift**: post-verify 45/45 (`exit 0`), diff 0 en las 10 secciones
   contra el manifiesto certificado, objetos de Step 2 presentes, tabla de receipts, función
   canónica y legacy, `REVOKE` de Stage F intacto.
2. **Grants de escritura privada correctos a nivel de tabla**: `authenticated` no puede INSERT/UPDATE/
   DELETE en `conversations`, `conversation_members` ni `private_message_receipts`; conserva DML en
   `private_messages` (el `WITH CHECK` de INSERT sí evalúa la función de membresía ⇒ **falla por el
   P0 de §4.1**).
3. **Receipts server-authoritative**: sin INSERT directo, sin timers, actor = `auth.uid()`.
4. **Ningún path CHAT2 depende de Firebase**; las ramas Firestore del chat privado están guardadas
   por proveedor.
5. **395/395 tests locales PASS**, incluido un test real en PostgreSQL 17 de la guarda de privilegios.

### Lo que NO se certifica (y no se declara PASS)

| Afirmación | Motivo |
|---|---|
| "Las policies RLS funcionan en producción" | **DEFECTO P0 CONFIRMADO**: toda lectura autenticada falla con `stack depth limit exceeded` (§4.1) |
| "Un no-miembro no puede leer/escribir" | no se ejecutó con un segundo actor; además el defecto P0 impide la lectura legítima |
| "Storage respeta ownership/path/policy" | **los buckets no existen** en el remoto |
| "Realtime no filtra filas privadas" | no se ejecutó con dos sesiones |
| "La identidad canónica Supabase está operativa" | el selector no está activado en la configuración |

### Boundary de esta fase

| Acción | Conteo |
|---|---|
| Escrituras remotas de producto | **0** |
| Creación de usuarios remotos | **0** |
| Inserciones de conversaciones/miembros/mensajes/receipts | **0** |
| Uploads a Storage | **0** |
| Cambios de policies/grants/functions/buckets | **0** |
| Migraciones ejecutadas | **0** |
| Rollback | **0** |
| Reapply Step 2 / segunda Window A | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Artefactos A5.2 regenerados | **0** |
| `public/version.json` | restaurado byte a byte (`F6F8A1B8…`) |

---

## 18. Siguiente fase exacta

### Paso 18.1 — Hotfix DDL de RLS (BLOQUEANTE, autorización propia)

> Sin este paso, ningún runtime puede certificar RLS: el defecto está **confirmado**.

```sql
-- PROPUESTA (no autorizada, no ejecutada)
create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = target_conversation_id
      and cm.user_id = coalesce(target_user_id, auth.uid())
      and cm.left_at is null
  )
  and (
    target_user_id is null
    or target_user_id = auth.uid()
    -- consultar a OTRO usuario sólo si el llamante pertenece a la conversación
    or exists (
      select 1 from public.conversation_members self_m
      where self_m.conversation_id = target_conversation_id
        and self_m.user_id = auth.uid()
        and self_m.left_at is null
    )
  );
$$;
revoke all on function public.is_conversation_member(uuid, uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid, uuid) to authenticated, service_role;
```

La guarda del final evita convertir el helper en un oráculo de membresía cross-user: con `DEFINER`,
sin ella cualquier autenticado podría preguntar por pares `(conversación, usuario)` arbitrarios.


Requisitos del hotfix: hash del SQL, ventana propia, re-ejecución del probe local (4/4 deben pasar),
`compare-manifest` con el delta esperado, y recertificación. **No** se aplicó en B01.

### Paso 18.2 — Ventana controlada de runtime (después del hotfix)

Ejecutar `CH01_B01_CONTROLLED_RUNTIME_AUTHORIZATION_REQUEST.md`: 3 actores (A miembro, B
no-miembro/segundo emisor, C no-miembro, anon), 1 conversación, 2 membresías, 3 mensajes, 3 receipts,
0 uploads hasta crear buckets. **Máximo 12 escrituras + limpieza.**

Salida esperada: RLS PASS ⇒ `CH01_B01_PARTIAL` pasa a `PASS` sólo si además se resuelven AUTH y
STORAGE.

### Paso 18.3 — Remediaciones obligatorias antes del corte

| Orden | Acción | Motivo | Evidencia B01 |
|---|---|---|---|
| 1 | Hotfix `SECURITY DEFINER` + recertificación RLS | **recursión P0 confirmada** | §4.1 |
| 2 | Crear los 4 buckets (`avatars`, `card-media`, `chat-public`, `chat-private`) + policies de 004 y verificar ownership por path | Storage FAIL | §9 |
| 3 | Declarar `VITE_AUTH_PROVIDER=supabase` en el entorno de build y validar el bridge de identidad histórica | AUTH FAIL | §3.1 |
| 4 | Resolver `private_typing` y los RPC de contact-share: desplegarlos **o** retirar los llamadores | call-sites rotos | §12 (#8,#9,#10) |
| 5 | Revocar DML de `anon` en `conversations`/`conversation_members`/`private_message_receipts` y SELECT de `anon` en `users`/`user_migration_map` | mínimo privilegio | §11-F9 |
| 6 | Alinear `profiles`: el cliente envía `age`/`email`, el remoto expone `age_range` (sin `email`) | contrato de perfil | `supabaseProfileService` |
| 7 | Auditar/capturar RLS de tablas fuera del delta (`message_receipts`, `profiles`, `notifications`) | no certificables hoy | G11 |

### Paso 18.4 — Después de 18.1 + 18.2 + 18.3

```
READY_FOR_CH01_B02_OPIN_SUPABASE_CUTOVER
```

**B03 (flujo de solicitud aceptada) permanece independiente y abierto:** el RPC
`get_or_create_direct_conversation` no exige una `private_request` aceptada. B01 no lo cierra.


---

## Anexo A — Registro de hallazgos

| ID | Severidad | Hallazgo | Evidencia | Acción |
|---|---|---|---|---|
| F1 | **P0** | Identidad canónica no seleccionada (`VITE_AUTH_PROVIDER` ausente ⇒ `firebase`) | §3.1 | §18.3 #3 |
| F2 | **P0** | Recursión de RLS por helper `SECURITY INVOKER` en policies de membresía — **CONFIRMADO** en réplica PostgreSQL 17.11 (`stack depth limit exceeded` en 5/5 probes) | §4.1 | hotfix §18.1 |
| F3 | **P0** | Buckets `avatars`/`chat-private`/`chat-public`/`card-media` ausentes | §9 | §18.3 #2 |
| F4 | P1 | `private_typing` y 5 RPC de contact-share inexistentes en el remoto, con llamadores activos | §12 | B02 #4 |
| F5 | P1 | `message_receipts` (chat público) escribible por cliente con `user_id` propio; policy no capturada | §12 #11 | G11 |
| F6 | P1 | `anon` con SELECT en `users` y `user_migration_map` | R18/R19 | B02 #5 |
| F7 | P1 | `anon` conserva DML en 3 tablas privadas (sin policy ⇒ denegado) | §4.2 | B02 #5 |
| F8 | P2 | `EXECUTE` a `PUBLIC`/`anon` en RPC `SECURITY DEFINER` (cuerpos protegidos) | §5 | endurecer |
| F9 | P2 | Mapeo Firebase-UID → UUID sin ruta de aplicación | §3.3 | B02 #3 |
| F10 | P2 | Desalineación `profiles.age`/`email` vs `age_range` | §18.3 #6 | B02 #6 |
| F11 | INFO | El remoto no tiene datos de chat (0 conversaciones/mensajes) | §14 | fixtures en 18.1 |

## Anexo B — Artefactos de esta certificación

| Artefacto | Contenido |
|---|---|
| `CH01_B01_FINAL_END_TO_END_CERTIFICATION_REPORT.md` | este informe (18 secciones) |
| `CH01_B01_FINAL_END_TO_END_CERTIFICATION.json` | evidencia estructurada (gates, probes, tests, hallazgos) |
| `CH01_B01_CONTROLLED_RUNTIME_AUTHORIZATION_REQUEST.md` | bloque exacto de autorización de escritura |
| `_post_close2.json` (heredado) | captura `post_step2` 17:11Z usada como verdad de catálogo |
| `CH01_A52_POST_STEP2_MANIFEST.json` (heredado) | manifiesto certificado (0 diff) |

