# V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1

**Gate:** `V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_R1`
**Modo:** `LOCAL_ARTIFACT_GENERATION / NO_REMOTE_EXECUTION`
**Fecha:** 2026-10-28
**Entregable:** artefactos SQL locales reproducibles + verificadores de sólo lectura.

```
REMOTE_SQL_EXECUTED     = NO
PRODUCTION_CHANGED      = NO
QA_CHANGED              = NO
NOTIFICATIONS_DOMAIN_MUTATIONS = 0
```

## VERDICT

```
V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_READY
```

Los artefactos existen, se validan localmente sin contactar con ninguna base de
datos y declaran sus huecos. `PRODUCTION_CANDIDATE` **no** significa autorizado
para Production: la aplicación es otro gate y depende de las precondiciones §9.

---

## 1. Entregables

Directorio `v2-integration/preserved/p0-canonical-backend-sql-r1/`:

| Archivo | Contenido |
|---------|-----------|
| `00_APPLY_ORDER.md` | DAG, orden de aplicación, aristas declaradas, precondiciones |
| `V2_P0_ART01_APP_RULES_R1.sql` | `product_rules` + `app_get_rules()` |
| `V2_P0_ART02_SAFETY_R1.sql` | `blocks`, `reports`, `safety.*` |
| `V2_P0_ART03_PHOTO_RULES_R1.sql` | `platform_settings` + `photo_get_rules()` |
| `V2_P0_ART04_PRESENCE_R1.sql` | `presence_leases` + `presence.*` |
| `V2_P0_ART05_ONBOARDING_R1.sql` | recibo de aceptación, proyección de requisitos, `is_eligible` |
| `V2_P0_ART06_PROFILE_PRIVACY_R1.sql` | `profile_privacy`, `person_card()`, `safety.listBlocked` |
| `V2_P0_ART07_REQUESTS_R1.sql` | `private_requests` + `requests.*` + conversación directa |
| `V2_P0_ART08_PRIVATE_CHAT_R1.sql` | recibos compatibles, `reply_to_message_id`, `privateChat.send/getMessages/markDelivered/markRead` |
| `V2_P0_VERIFIER_R1_READ_ONLY.sql` | verificación por artefacto (§01–§08, §12), sólo lectura |
| `V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` | las seis condiciones de fallo (E-1…E-6), sólo lectura |
| `verify-artifacts-static.mjs` | validación estática local; `exit 1` si algo falla |

Ninguno de estos archivos se ha ejecutado contra Production, QA ni ningún
Supabase. No se ha creado ningún proyecto ni se ha ejecutado `db push`,
`migration up` ni `supabase link`.

---

## 2. Cifras que el gate pide

| Campo | Valor |
|-------|-------|
| `CANONICAL_SQL_ARTIFACTS_CREATED` | **8** artefactos + 2 verificadores SQL + 1 verificador estático + 1 manifiesto |
| `TOTAL_OBJECTS_CREATED` | **63** objetos — 10 tablas, 33 funciones, 2 triggers, 5 policies, 13 índices — y **4** semillas |
| `TOTAL_OBJECTS_ALTERED` | **5** tablas, **16** columnas |
| `APP_GETRULES_FIELDS_IMPLEMENTED` | **10** de `ProductRules` en `app.getRules` + **7** de `PhotoRules` en `photo.getRules` = **17** |
| `PRODUCT_RULES_UNRESOLVED_RATE_FIELDS` | **`rates` completo** — ver §6.1 |
| `ONBOARDING_SINGLE_ELIGIBILITY_PREDICATE` | `public.is_eligible(uuid)` — **una** definición, derivada de `onboarding_requirement_state`, sin `profiles.age` |
| `SAFETY_BEFORE_PHOTO_REVEAL` | **SÍ** — `blocks` (ART-02) precede a `photo_invalidate_on_block_trg` (ART-PHOTO-002) |
| `PRIVATE_REQUESTS_ACTOR_PAIR` | **`(from_user_id, to_user_id)`** — nunca `requester_id`/`recipient_id` |
| `PRIVATE_REQUEST_SINGLE_NOTIFICATION_INVARIANT` | **`HOLDS`** — 1 autoridad de emisión; el RPC canónico nunca escribe en Notifications |
| `PRIVATE_MESSAGE_RECEIPTS_REUSE_COMPATIBLE` | **`YES`** — tabla y función vivas reutilizadas por nombre exacto, nunca redefinidas |
| `PRIVATE_MESSAGES_REPLY_TO_DESIGNED` | **`YES`** — `reply_to_message_id uuid` + FK + índice parcial; `reply_to jsonb` intacto |
| `PERSON_VM_SOURCE_IMPLEMENTED` | `public.person_card(uuid)` — 11/11 campos de `PersonVM` |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **0** |
| `REMOTE_SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `QA_CHANGED` | **NO** |

### 2.1 Inventario de lo que de verdad es nuevo en Production

De los 63 objetos, varios son **no-op** porque Production ya los tiene con la
misma forma. La distinción importa para el gate de aplicación:

| Categoría | Objetos |
|-----------|---------|
| Tablas **nuevas** en Production | `product_rules`, `platform_settings`, `presence_leases`, `onboarding_policy_receipts`, `profile_privacy` (5) |
| Tablas **preexistentes** (no-op) | `blocks`, `reports`, `private_requests`, `private_message_receipts`, `onboarding_completions` (5) |
| Columnas **nuevas** en Production | `profiles` 4 · `reports` 3 · `private_requests` 4 · `private_messages` 1 = **12** |
| Columnas **preexistentes** (no-op) | `profiles.bio`, `profiles.city`, `reports.target_user_id`, `conversations.direct_key` = 4 |
| Funciones **que se reemplazan** | `current_policy_version()` (R4), `is_eligible()` (R4, inalcanzable) |
| Funciones **condicionales** (sólo si faltan) | `get_or_create_direct_conversation(uuid)`, `mark_private_message_receipts(uuid,uuid[],boolean)` |

---

## 3. Mandato, punto por punto

| Requisito | Dónde se cumple |
|-----------|-----------------|
| Convertir diseño aceptado + preflight en artefactos reproducibles | §1: 8 archivos, orden fijo, idempotentes |
| DAG `BASE_R4 → AUTH → APP_RULES → SAFETY → PHOTO_PIPELINE → PHOTO_REVEAL → ONBOARDING → PROFILE_PRIVACY → REQUESTS → PRIVATE_CHAT → AHORA` | `00_APPLY_ORDER.md` §2 |
| `rooms`/`presence` donde sus dependencias lo exijan | `rooms` se usa tal cual R4 (sin alterarlo); `presence_leases` es artefacto propio (ART-04) porque R4 no la tiene y `person_card` la necesita |
| `NOTIFICATIONS_REFERENCE_ONLY` | Cero objetos de Notifications en los 8 artefactos; verificado en §12 del verificador |
| `policyVersion = "2026-10-28"`, `ageRuleVersion = "18_PLUS_V1"` conservando nombres contractuales | `platform_settings['community_policy']`, `['age_rule']`; `onboarding.acceptPolicyAge` recibe las versiones como parámetro del contrato, no como campo nuevo |
| `commentBody 1..1000` | `product_rules.comment_body_min/max` + semilla |
| Reacciones `["like","love","laugh","wow","sad"]` | `product_rules.reactions` |
| 7 categorías de reporte | `product_rules.report_categories`; `safety.report` valida contra ellas |
| No inventar `rates` | `rates = {}`; ver §6.1 |
| Prohibido ejecutar SQL, crear QA, mutar Production | Ninguna conexión remota; sólo lectura de archivos locales y `pg_catalog` del propio artefacto |
| Metadatos por artefacto (9 campos) | Cabecera de los 8 archivos; comprobado por el verificador |
| `PRODUCTION_CANDIDATE` ≠ autorizado | Cabecera + §9 |
| Justificar cada columna nueva | §5 |
| Backfill sólo como `FUTURE_PRODUCTION_DIFFERENTIAL` | ART-08 §2 (comentario, no ejecutado) |
| Recibos idempotentes sin ocultar diferencias | §7 |
| `app.getRules` con los 17 campos | §2 + §6 |
| Un solo predicado de elegibilidad | §6.2 |
| SAFETY antes de PHOTO_REVEAL | §6.3 |
| PersonVM materializado | `person_card` |
| Validación estática local | §8 |
| Seis condiciones de fallo del verificador maestro | `V2_P0_MASTER_VERIFIER_R1_READ_ONLY.sql` E-1…E-6 |
| Después detenerse, sin QA | Nadie ha conectado a nada |

---

## 4. C-06 — una sola autoridad de emisión por solicitud

**El mecanismo del doble aviso, medido:** en Production conviven

1. `public.respond_private_request(...)`, `public.send_private_request(...)` y
   `public.send_private_message(...)`, que **insertan directamente** en
   `public.notifications`; y
2. un productor certificado sobre `private_requests` que introspecciona las
   columnas de la tabla y elige el par `(from_user_id, to_user_id)` cuando
   `(requester_id, recipient_id)` no existe.

Si el RPC canónico llamara a `send_private_request`, cada solicitud generaría
**dos** avisos.

**La resolución:** el RPC canónico **no llama** a ninguna de esas tres funciones
y **no escribe** en `notifications`. Insertar en `private_requests` deja al
productor certificado como única autoridad de emisión.

```
PRIVATE_REQUEST_SINGLE_NOTIFICATION_INVARIANT:
  Toda solicitud creada por la ruta canónica produce como máximo UNA notificación,
  y esa notificación la produce exclusivamente el productor certificado sobre
  public.private_requests. Todo el dominio V2 del paquete tiene
  NOTIFICATIONS_DOMAIN_MUTATIONS = 0.
```

Comprobaciones que lo sostienen:

- Estática: `verify-artifacts-static.mjs` §2 (cero `insert/update/delete/create/
  alter/drop/truncate` sobre `public.notifications`) y §3 (ART-07/ART-08 no
  llaman a `send_private_request`, `respond_private_request`, `send_private_message`).
- Runtime: verificador §07 y §12 + maestro E-3 y E-6 (barrido de `prosrc` de las
  33 funciones del paquete y conteo de productores por trigger sobre
  `private_requests`, que debe ser ≤ 1).

**Consecuencia declarada, no disimulada:** si el productor certificado **no**
está adjunto a `private_requests`, una solicitud canónica produce **0** avisos.
Es un fallo visible por ausencia, no un doble aviso invisible. Y como
`privateChat.send` tampoco emite, **los mensajes privados de V2 no notifican**
hasta que el dominio NOTIFICATIONS tenga productor canónico. Ese dominio queda
`REFERENCE_ONLY` en este gate.

**Riesgo preexistente, no causado por estos artefactos:** si el productor
certificado está adjunto a `private_requests`, la propia ruta V1
(`send_private_request`) ya emite dos veces hoy. Este gate no lo arregla porque
tocar `send_private_request` está prohibido; lo deja registrado y medible.

---

## 5. Columnas nuevas: una por una

### 5.1 `private_requests` — 4 columnas (el gate decía «cinco»)

Medido: son **cuatro**. Se declara el número real en lugar de forzar un quinto
campo sin función.

| Columna | Para qué | Default | Compatible con datos legacy |
|---------|----------|---------|-----------------------------|
| `revision integer not null default 1` | Control optimista: `requests.respond` y `requests.cancel` reciben `expectedRevision` | `1` | Sí: las filas existentes quedan en 1 y su primera decisión funciona |
| `expires_at timestamptz` | `PrivateRequestVM.expiresAt` | `NULL` | Sí: `NULL` = «no caduca», que es la verdad hoy; no se inventa TTL |
| `reason_code text` | `PrivateRequestVM.reasonCode` **y** la invalidación por bloqueo | `NULL` | Sí |
| `client_mutation_id text` | Idempotencia del contrato (`Mutation.clientMutationId`) | `NULL` | Sí: índice único parcial excluye `NULL` |

Ninguna se renombra ni sustituye a nada: `from_user_id`, `to_user_id`, `status`,
`message`, `conversation_id`, `created_at`, `updated_at` siguen siendo las vivas.

### 5.2 `private_messages`

| Columna | Para qué | Compatible |
|---------|----------|-----------|
| `reply_to_message_id uuid` + FK `on delete set null` | `MessageVM.reply` con resolución por id | Sí: columna nueva, `NULL` en todo lo anterior. `reply_to jsonb` queda intacto |

### 5.3 `profiles` (6 declaradas, 2 ya existían)

`access_restricted` (con default), `community_policy_accepted_at`,
`community_policy_version`, `age_rule_version` — nuevas; `bio`, `city` — no-op en
Production, imprescindibles para un QA nacido de R4.

### 5.4 `reports` (4 declaradas, 1 ya existía)

`target_type`, `target_id`, `client_mutation_id` — nuevas; `target_user_id` —
espejo legacy conservado para no romper lecturas V1.

---

## 6. Los tres puntos que el gate señaló como delicados

### 6.1 `rates` — sin autoridad, y así se declara

El contrato lo tipa `Record<string, { limit: number; windowSeconds: number }>`.
La **forma de cada entrada** está fijada; el **conjunto de claves** no tiene
autoridad en ninguna fuente aceptada (todos los fixtures usan `{}`).

```
PRODUCT_RULES_UNRESOLVED_RATE_FIELDS = {
  field: "rates",
  shape: "Record<string, { limit: number; windowSeconds: number }>",
  authority: NONE,
  seeded: {},
  status: OWNER_DECISION_REQUIRED
}
```

No se siembra ningún número. Consecuencia declarada: mientras `rates` esté vacío
**no hay límite de tasa declarado**, y el servidor no debe fingir uno. Por eso
`PRODUCT_RULES_FULLY_RESOLVED` **no** se declara.

Los demás campos sí están resueltos y con procedencia:
`opinBody 1..3000` (CHECK de `opin_posts`), `commentBody 1..1000` (owner),
`requestMessageMax 500` (`left(...,500)` vivo), `pageLimitMax 20` (default de las
RPC), 5 reacciones y 7 categorías (owner), `revision 2026-10-28` (owner).

### 6.2 Una sola elegibilidad

`public.is_eligible(uuid)` es la **única** definición. Deriva de
`onboarding_requirement_state(uuid)` (4 claves: `auth_confirmation`, `age`,
`policy`, `photo`) más una fila de cierre vigente. **No** lee `profiles.age`: la
edad se atesta, no se verifica — que es exactamente el defecto que se elimina.

El maestro E-4 falla si `is_eligible` aparece más de una vez, si deriva de
`profiles.age`, o si **otra** función decide elegibilidad por su cuenta.

### 6.3 SAFETY antes de PHOTO_REVEAL

`photo_invalidate_on_block_trg` (ART-PHOTO-002, fuera de este gate) necesita que
`blocks` exista con `blocker_id`/`blocked_id`. El orden pone ART-02 antes, y
`blocks` se crea con la forma exacta que el trigger lee. ART-PHOTO-002 no se
genera aquí: pertenece al gate de PHOTO_REVEAL.

---

## 7. Recibos y `reply_to` — compatibilidad sin esconder diferencias

### Recibos (`PRIVATE_MESSAGE_RECEIPTS_REUSE_COMPATIBLE = YES`)

- Tabla `private_message_receipts`: `create table if not exists` con la forma
  viva (`private_message_id`, `user_id`, `delivered_at`, `read_at`, PK par,
  `CHECK (read_at is null or delivered_at is not null)`). En Production no hace nada.
- Función `mark_private_message_receipts`: **sólo se crea si no existe**
  (`to_regprocedure` nulo). Si existe —que es el caso de Production— **no se
  redefinen ni su firma ni su cuerpo**.
- Semántica **monótona**: `read_at` nunca retrocede; marcar `delivered` después
  de `read` no borra el `read_at`.
- Índice de idempotencia de envío reutilizado **por nombre exacto**
  (`private_messages_conversation_sender_client_uidx`), no recreado.

**Diferencia estructural declarada:** los recibos sólo existen para mensajes
marcados desde que el mecanismo corre. Para un mensaje propio sin recibo, el VM
dice `sent` (verdad: no consta entrega), nunca `read` por defecto. No se rellena
histórico: no hay autoridad para saber si se leyeron.

### `reply_to` (`PRIVATE_MESSAGES_REPLY_TO_DESIGNED = YES`)

- V2 resuelve la respuesta por **id**: `reply_to_message_id uuid` + FK
  `on delete set null` + índice parcial.
- `reply_to jsonb` (creado por CH01, escrito por `send_private_message`) **no se
  toca**: no se migra, no se borra, no se reescribe.
- Backfill del jsonb al id: escrito como `FUTURE_PRODUCTION_DIFFERENTIAL` y **no
  ejecutado**, porque las claves exactas del jsonb vivo no están verificadas y
  una conversión a ciegas aborta el lote entero.
- **Coexistencia V1/V2 declarada:** mientras no se ejecute el backfill (o un
  trigger de compatibilidad cuyo vocabulario no está verificado), las respuestas
  enviadas por V1 no se ven como `reply` en V2 y viceversa. El `MessageVM.reply`
  de un `reply_to_message_id` que apunte a un mensaje inexistente devuelve
  `unavailable: true` en lugar de inventar.

---

## 8. Validación local

`node verify-artifacts-static.mjs` — **129 comprobaciones, 0 fallos**:

```
VERDICT: V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_STATIC_PASS
```

Cubre exactamente la lista pedida: orden de dependencias y referencias faltantes
(15 comprobaciones), funciones duplicadas por firma, `security definer` siempre
con `search_path`, grants (nunca a `anon`/`public`, `revoke` previo a cada
`grant`), idempotencia, cero mutaciones de Notifications, cero Firebase, cero
secretos, cero URLs, cero `db push`/`migration up`/`supabase link`, un
`begin`/`commit` por artefacto, y `PASS` explícito de que los dos verificadores
SQL son de sólo lectura.

**Lo que esta validación no hace:** no analiza sintaxis con un parser de
PostgreSQL. El gate prohíbe ejecutar SQL, y un parseo real exige servidor. La
primera validación de sintaxis ocurrirá en el gate de QA, con los artefactos ya
sellados.

---

## 9. Precondiciones para aplicar en Production (no bloquean este gate)

| # | Precondición | Qué se mide antes |
|---|--------------|-------------------|
| P-1 | Estado de RLS de `private_requests`, `reports`, `blocks` | Los artefactos hacen `enable row level security` y añaden una policy **permisiva** de lectura propia. Si la tabla tenía RLS apagada, encenderla es un cambio de comportamiento que el owner debe aprobar |
| P-2 | `reports` sin CHECK legacy sobre `reported_user_id`/`message_id`/`private_message_id`/`reason` | ART-02 aborta si lo hay (`P0_ABORT[reports]`) |
| P-3 | Ningún par con dos `private_requests` pendientes | ART-07 aborta si lo hay |
| P-4 | Productor certificado adjunto a `private_requests` | Decide 1 aviso (adjunto) vs 0 (no adjunto). Nunca 2 |
| P-5 | Claves exactas de `private_messages.reply_to` | Antes de ejecutar el backfill diferido |
| P-6 | Tope de longitud de mensaje privado | `ProductRules` no lo tiene; ART-08 usa `commentBody.max` como tope prestado y lo declara `OWNER_DECISION_REQUIRED` |

---

## 10. Corrección de un dato del preflight aceptado

`V2_P0_BACKEND_IMPLEMENTATION_PREFLIGHT_READONLY_R1.md` afirma que
`private_requests.requester_id` está PRESENTE. **Es falso.** El JSON de
reconocimiento de ese mismo gate muestra `requester_id` y `recipient_id` como
**AUSENTES** (`42703` en ambos).

El error no cambia ninguna conclusión del preflight —el par real ya era
`(from_user_id, to_user_id)` y así se diseñó—, pero el informe anterior queda
**superado en ese punto** por este documento, que es el que manda. Los artefactos
incluyen además una guarda activa: si alguien reintrodujera `recipient_id`, ART-07
aborta con `P0_ABORT[requests]` en vez de dejar que el productor cambie de par.

---

## 11. Desviaciones declaradas

1. **`safety.listBlocked` vive en ART-06**, no en ART-02: devuelve
   `Page<PersonVM>` y `PersonVM` nace con `person_card`. Se difiere, no se duplica.
2. **`safety.block` no exige `is_eligible`.** Bloquear es una acción protectora
   disponible a mitad de incorporación; además evita una arista SAFETY→ONBOARDING
   que el DAG no tiene.
3. **La invalidación por bloqueo no escribe `status`.** Marca
   `reason_code='blocked'` y la proyección devuelve `'invalidated'`. Motivo: no
   escribir un valor de `status` que la tabla viva pudiera no admitir, y no
   disparar el productor certificado con un estado que su mapeo no conoce.
4. **`privateChat` sin media.** `private_messages` no declara media en este
   contrato y no se inventa columna ni handle: `MessageVM.media` viaja `null`.
5. **`privateChat.list`/`open` fuera de este gate.** `ConversationVM.unreadCount`
   depende de recibos, y los recibos sólo existen desde la instalación: declarar
   «no leídos» para el histórico sería inventar. Necesita backfill propio.
6. **Tope de mensaje privado prestado** de `commentBody.max` (§9, P-6).
7. **Cuatro columnas nuevas en `private_requests`, no cinco** (§5.1).
8. **`person_card` lee `profile_visible` vía `to_jsonb`** en lugar de nombrarla,
   para no romper si la columna no está donde se cree.

---

## 12. Lo que este gate NO ha hecho

- No ha ejecutado una sola sentencia SQL, ni local ni remota.
- No ha creado ni tocado ningún proyecto Supabase (ni QA ni Production).
- No ha ejecutado `db push`, `migration up` ni `supabase link`.
- No ha modificado contratos (`src/contracts/`), frontend, Storage ni notificaciones.
- No ha creado QA. **El siguiente paso (QA) no se inicia hasta que el owner lo abra.**

---

## VERDICT

```
V2_P0_CANONICAL_BACKEND_SQL_ARTIFACTS_READY
```
