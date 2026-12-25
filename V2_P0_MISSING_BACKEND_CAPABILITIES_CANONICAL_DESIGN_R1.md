# V2 P0 — MISSING BACKEND CAPABILITIES — CANONICAL DESIGN — R1

**Gate:** `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1`
**Modo:** `CANONICAL_BACKEND_DESIGN / NO_REMOTE_MUTATION / NO_QA_CREATION`
**Owner:** Daniel
**Fecha:** 2026-10-28
**Base aceptada:** `V2_CANONICAL_BACKEND_SUBSTRATE_HAS_MISSING_SOURCE` (2026-10-28)
**Decisiones aplicadas:** `X-1 app.getRules = P0_REQUIRED` · `X-2 CURRENT_V2_CONTRACT_FIRST` · `X-4 safety.* y requests.* = P0_REQUIRED`

---

## 0. Prueba de no-mutación

| Afirmación | Evidencia |
| --- | --- |
| Proyecto Supabase creado | **0** |
| SQL ejecutado (remoto o local) | **0** — ningún motor arrancado |
| Contacto con Production / QA | **0** |
| `db push` / `migration up` / deploy | **0 / 0 / 0** |
| Archivos de artefacto existentes modificados | **0** (sólo lectura) |
| Archivo creado | **1** — este documento |

Todo el diseño se apoya en dos fuentes locales: el contrato
(`v2-integration/approved/src/contracts/{models,ports}.ts`, `2.0.0-design.2`) y los artefactos
preservados ya inventariados. **No se cambia el contrato en ningún punto** (§AGENTS.md: los
contratos son de ingeniería). Donde el diseño choca con un artefacto previo, se declara
`SUPERSEDED` y se justifica.

---

## PARTE A — Las 8 capacidades sin fuente

`MISSING_CAPABILITIES_IDENTIFIED = 8` · **18 operaciones de contrato** en total.

| # | CAPABILITY_ID | CONTRACT_OPERATION | P0_BLOCKER | CURRENT_FRONTEND_CONSUMER | CURRENT_SOURCE_STATUS | DEPENDENCIES | NEW_CANONICAL_SOURCE_REQUIRED |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **C-1** | `CAP-APP-RULES` | `app.getRules` (1 op) | **SÍ** — `WithRules` no renderiza hijos sin reglas; envuelve ahora, personas, salas, privados, notificaciones, ajustes, ChatShell, RevealRequests y los diálogos de denuncia | `components/v2/views.tsx:32` · `ChatShell.tsx` · `RevealRequests.tsx` · `SafetyActions.tsx` · `routes/_app/{ahora,personas,notificaciones}.tsx` · `ajustes/$section.tsx` · `chat/{salas,privados}/$threadId.tsx` | `TEST_FIXTURE` únicamente (`src/qa/fixtures.ts:161`, `src/review/fixtures.ts:147`); `platform_settings` sólo guarda `community_policy.version` | ninguna | **SÍ** — `product_rules` + `app_get_rules()` |
| **C-2** | `CAP-PHOTO-RULES` | `photo.getRules` (1 op) | **SÍ** — sin reglas de foto el pipeline no se pinta (`ResourceView` vacío) | `components/v2/PhotoPipeline.tsx:36` | `CANONICAL_SOURCE_MISSING`; los límites existen **sólo** como config de bucket (`R4 §16`) | C-1 (nada), buckets de foto | **SÍ** — `photo_rules` versionado + `photo_get_rules()` |
| **C-3** | `CAP-REQUESTS` | `requests.list` · `requests.send` · `requests.respond` · `requests.cancel` (4 ops) | **SÍ** — sin esto no hay consentimiento previo al chat privado | `ChatShell.tsx:233` · `routes/_app/ahora.tsx:199` · `personas.tsx:94` · `u/$personId.tsx:31` · `RequestActions.tsx:10` · `v2/streams.ts:15` | **no existe tabla ni RPC V2**; Production tiene `private_requests` legacy de forma desconocida; el único documento es `P0_PRIVATE_REQUESTS_SUBSTRATE_DESIGN_R1.md` | C-1, C-4, C-9 (proyección de persona) | **SÍ** — `private_requests` + 4 RPC |
| **C-4** | `CAP-SAFETY` | `safety.block` · `safety.unblock` · `safety.listBlocked` · `safety.report` · `safety.listOwnReports` (5 ops) | **SÍ** — B9; además es **dependencia dura del revelado de foto** | `components/v2/SafetyActions.tsx:16,33` · `routes/_app/ajustes/$section.tsx:47` · `u/$personId.tsx` | sólo `supabase/migrations/202608270002_chat_private_moderation.sql:202,213` (legacy, nunca aplicado como V2) | C-1 (`reportCategories`), C-9 | **SÍ** — `blocks` + `reports` + 6 funciones |
| **C-5** | `CAP-PRIVATE-OPEN` | `privateChat.open` (1 op) | **SÍ** — la ruta `/chat/privados/$threadId` no abre sin `ConversationVM` | `routes/_app/chat/privados/$threadId.tsx:57` · `RequestActions.tsx:9` · `personas.tsx:90` · `u/$personId.tsx:23` | `CANONICAL_SOURCE_MISSING`; R4 tiene `conversations`/`conversation_members`/`private_messages` pero **ninguna RPC** | C-3, C-4, C-9 | **SÍ** — `private_chat_open()` |
| **C-6** | `CAP-PRIVATE-RECEIPTS` | `privateChat.markDelivered` · `privateChat.markRead` (2 ops) | **SÍ** — `MessageVM.receipt` no se puede calcular | `components/v2/MessageReceipts.tsx:10,11` | `CANONICAL_SOURCE_MISSING`; R4 `private_messages` no tiene recibos ni `client_id` | C-5 | **SÍ** — `private_message_receipts` + 2 RPC |
| **C-7** | `CAP-ONBOARDING-STATE` | `onboarding.getState` (1 op) | **SÍ** — `/incorporacion` y `/incorporacion/foto` no renderizan; `PhotoPipeline` depende de `photoVersion` | `routes/incorporacion/index.tsx:29` · `PhotoPipeline.tsx:37` · `presentation-rules.ts:11,16` | `CANONICAL_SOURCE_MISSING`; existe `onboarding_snapshot()` en `ART-ONB-003`, escrito contra un `profiles` que no es el de R4 | C-8 (foto), C-3? no; C-1 no | **SÍ** — `onboarding_get_state()` |
| **C-8** | `CAP-PRESENCE` | `presence.join` · `presence.heartbeat` · `presence.leave` (3 ops) | **SÍ** — sin presencia «Disponibles ahora» nunca se puebla y `PersonVM.presence` es `unknown` | `components/v2/PresenceControls.tsx:12,13,14` · `routes/_app/ahora.tsx:196` | `CANONICAL_SOURCE_MISSING`; el modelo de datos está vetado por `chactivo-presencia-no-es-participacion` | C-0 (auth/base), rooms | **SÍ** — `presence_leases` + 3 RPC |

**Correcciones al inventario previo, registradas:**

- `requests.*` son **4 operaciones**, no 5. No existe `requests.get`: el estado viaja dentro de
  `PrivateRequestVM`, que devuelven `list`, `respond` y `cancel`. "Consultar estado" del
  encargo queda cubierto por esas tres, sin operación nueva.
- `privateChat.open` y los recibos son **dos** capacidades, no una: `open` construye la
  conversación; los recibos escriben estado por mensaje. Comparten tabla pero no causa.
- `presence.*` **es** una de las ocho: no aparece como `CANONICAL_SOURCE_MISSING` en el gap map
  porque el gap map la marca `NOT_IMPLEMENTED_YET`, que es la misma carencia con otro nombre.

---

## PARTE B — `app.getRules`

### B.1 Decisión de forma

**Tabla de configuración versionada + función de proyección.** No una función constante.

Razón: `revision` debe cambiar cuando cambie cualquier valor, y `safety.report` tiene que
validar contra la misma fila que el cliente recibió. Una función constante obligaría a un
`deploy` para cambiar un límite y rompería la trazabilidad `revision → contenido`. Una tabla
con historial deja la verificación en una consulta y no en un `diff` de código.

### B.2 Objeto canónico

```sql
create table public.product_rules (
  revision          text primary key check (revision ~ '^[a-z0-9._-]{1,64}$'),
  opin_body_min     integer not null check (opin_body_min >= 1),
  opin_body_max     integer not null check (opin_body_max >= opin_body_min),
  comment_body_min  integer not null check (comment_body_min >= 1),
  comment_body_max  integer not null check (comment_body_max >= comment_body_min),
  request_message_max integer not null check (request_message_max between 0 and 2000),
  page_limit_max    integer not null check (page_limit_max between 1 and 100),
  reactions         text[]  not null check (cardinality(reactions) between 0 and 12),
  report_categories text[]  not null check (cardinality(report_categories) between 1 and 20),
  rates             jsonb   not null,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now()
);
create unique index product_rules_one_active on public.product_rules (is_active) where is_active;
```

+ `public.app_get_rules()` — `security definer`, `stable`, devuelve **exactamente** el objeto
`ProductRules`, con los nueve campos y **ningún otro**. Si no hay fila activa, lanza
`BACKEND_NOT_READY`; nunca inventa valores.

### B.3 Los nueve campos, uno por uno

| FIELD | TYPE | CURRENT_FRONTEND_USE | SOURCE_OF_TRUTH | DEFAULT_ALLOWED | SERVER_VALIDATED |
| --- | --- | --- | --- | --- | --- |
| `revision` | `string` | **ninguno directo** (`Resource.scopeRevision` es otra cosa); sirve para invalidar caché y auditar | `product_rules.revision` | **NO** | no aplica (es la llave) |
| `opinBody.min` | `{min:number}` | `OpinActions.tsx:52` deshabilita guardar por debajo | fila activa **y** `opin_posts.content` (`char_length >= 1`) | **NO** | **SÍ** — RPC de OPIN rechaza fuera de rango |
| `opinBody.max` | `{max:number}` | `OpinActions.tsx:52` `maxLength` | ídem (R4 CHECK: 3000) | **NO** | **SÍ** |
| `commentBody.min` | `{min:number}` | `OpinActions.tsx:69` | fila activa; **sin CHECK de BD** (no hay `opin_comments` en R4) | **NO** | **SÍ** — RPC de comentario |
| `commentBody.max` | `{max:number}` | `OpinActions.tsx:69` `maxLength` | ídem | **NO** | **SÍ** |
| `requestMessageMax` | `number` | **ninguno** — los dos consumidores envían `message: ''` | fila activa | **NO** | **SÍ** — `requests_send` es la autoridad |
| `pageLimitMax` | `number` | `ahora.tsx:192` · `ajustes/$section.tsx:43` · `chat/privados/$threadId.tsx:32` · `chat/salas/$threadId.tsx:33,35` · `ChatShell.tsx:233` · `RevealRequests.tsx:14` | fila activa **y** el `p_limit` máximo que acepta cada RPC de lista | **NO** | **SÍ** — toda RPC de lista recorta a `least(p_limit, page_limit_max)` |
| `reactions` | `string[]` | `OpinActions.tsx:48` pinta un botón por reacción | fila activa | **NO** | **SÍ** — RPC rechaza reacción fuera de la lista |
| `reportCategories` | `string[]` | `SafetyActions.tsx:19,22` pinta el select y bloquea el envío | fila activa | **NO** | **SÍ** — `safety_report` valida `category = any(report_categories)` (arista C-1 → C-4) |
| `rates` | `Record<string,{limit,windowSeconds}>` | **ninguno** — el cliente no lo lee | fila activa; las RPC lo aplican | **NO** | **SÍ** — única autoridad es el servidor |

**Nota de honestidad:** `requestMessageMax`, `rates` y `revision` **no tienen consumidor de
cliente**. Se publican porque el contrato los declara; inventarles un uso en la UI sería salirse
del contrato. Su valor es operativo (servidor) y su presencia es contractual.

### B.4 Invariantes verificables

1. La proyección tiene las **9 claves**, ni una más ni una menos.
2. `opinBody` coincide con el `CHECK` de `opin_posts.content`; si divergen, el verificador falla.
3. `reportCategories` no está vacío (si lo estuviera, nadie podría denunciar).
4. `pageLimitMax` ≥ el `p_limit` por defecto de toda RPC paginada.
5. Hay **exactamente una** fila con `is_active`.

**No se inventan valores numéricos aquí.** La fila semilla se propone con los valores ya fijados
por el esquema (`opinBody = 1..3000`) y el resto queda como `OWNER_VALUE_CONFIRMATION` en el
paquete de ejecución. Lo que este gate fija es el **mecanismo y las invariantes**, no los
números de producto.

---

## PARTE C — Onboarding canónico: una sola autoridad

### C.1 Qué está roto hoy (no es una preferencia de estilo)

`is_eligible()` de `ART-BASE-R4:320` exige `p.age is not null`. El contrato
`onboarding.acceptPolicyAge` recibe `{ policyVersion, ageRuleVersion, ageAttestation }` — **no
recibe edad numérica**, y `profile.updateOwn` sólo admite `displayName`, `bio`, `city`. Por
tanto **ningún cliente V2 puede satisfacer `is_eligible` de R4**: el predicado es
estructuralmente inalcanzable. Esto no es un defecto de datos; es una incompatibilidad de
diseño, y explica por qué el `F12` del paquete R4 se quedó corto: guardaba contra una regresión
de forma, no contra esta.

Ambos artefactos históricos intentan arreglarlo con dos modelos distintos:

| Artefacto | Modelo | Incompatibilidad |
| --- | --- | --- |
| `ART-ONB-003` | `onboarding_accept_policy(p_policy_version, p_age_rule_version, p_age_attested, p_age)` — **pide edad numérica** | el contrato no la tiene |
| `ART-ONB-RPC2` | `p0_onboarding_accept_policy_age` + tabla `age_attestations` | usa otro vocabulario y otra `is_eligible` |

### C.2 Autoridad única

**Un recibo. Dos proyecciones. Un predicado.**

```sql
create table public.onboarding_policy_receipts (
  user_id             uuid primary key references public.profiles(id) on delete cascade,
  policy_version      text not null,
  age_rule_version    text not null,
  age_attestation     boolean not null check (age_attestation),
  accepted_at         timestamptz not null default now(),   -- reloj del servidor, no del cliente
  client_mutation_id  text not null,
  unique (user_id, client_mutation_id)
);
```

`onboarding_accept_policy_age(p_policy_version, p_age_rule_version, p_age_attestation, p_client_mutation_id)`:

1. `auth.uid()` obligatorio.
2. Rechaza si `p_policy_version <> current_policy_version()` o
   `p_age_rule_version <> current_age_rule_version()` → `POLICY_REQUIRED`.
3. Rechaza si `p_age_attestation is not true` → `CONSENT_REQUIRED`.
4. Inserta el recibo (idempotente por `client_mutation_id`) **y** actualiza
   `profiles.community_policy_accepted_at = now()`, `community_policy_version`, `age_rule_version`
   — en la misma transacción, con `now()` del servidor.
5. Devuelve `onboarding_get_state()`.

La aceptación de **normas** es el mismo recibo: `policy_version` **es** la versión de las normas.
El contrato no tiene un campo aparte y no se le añade uno (X-2: contrato primero). El checkbox
de normas de `incorporacion/index.tsx:88` hoy es sólo visual (`T-B-07`); con este diseño el
requisito `policy` pasa a tener recibo real y la marca de la lista se vuelve verdadera.

### C.3 El predicado, en un solo lugar

```sql
-- ÚNICA definición de los requisitos de incorporación.
create function public.onboarding_requirement_state(p_uid uuid)
returns table (key text, satisfied boolean, required_version text)
-- filas: 'auth_confirmation', 'age', 'policy', 'photo'

-- is_eligible NO reimplementa: deriva.
create or replace function public.is_eligible(p_uid uuid) returns boolean
-- cuenta: no invitado, no restringido, nombre y username válidos,
--   y NOT EXISTS (select 1 from onboarding_requirement_state(p_uid) where not satisfied)
```

`ELIGIBILITY_PREDICATE` canónico, escrito una vez:

```
is_eligible(u) =
    u no es invitado
  ∧ u no está restringido
  ∧ username(u) ≥ 2 caracteres
  ∧ display_name(u) ≥ 2 caracteres
  ∧ confirmado(u.email)
  ∧ ∃ recibo r(u) : r.policy_version = current_policy_version()
  ∧ ∃ recibo r(u) : r.age_rule_version = current_age_rule_version() ∧ r.age_attestation
  ∧ ∃ foto v(u) : v.state = 'ready'
  ∧ ∃ cierre c(u) : c.policy_version = current_policy_version()
```

Toda RLS, toda RPC y `person_card` llaman a `is_eligible`; **ninguna recalcula**. El
verificador comprueba que no exista una segunda expresión de elegibilidad en `pg_proc`
(búsqueda de `community_policy_accepted_at` fuera de las funciones canónicas).

`profiles.age` **permanece** (R4 está sellado) pero **sale del predicado**: la edad se atesta,
no se verifica — coherente con `LIVE_AGE_MODEL = DIFFERS_FROM_REPO` y con el brief legal.

### C.4 Etapas → `OnboardingState.stage`

| Condición (en orden) | `stage` |
| --- | --- |
| `email` sin confirmar | `auth_confirmation` |
| restringido | `blocked` |
| sin recibo vigente | `age_policy` |
| foto en `processing` | `processing` |
| sin foto `ready` | `photo` |
| `is_eligible` | `complete` |

`requirements[].key` = `auth_confirmation`, `age`, `policy`, `photo` — **exactamente** las que
`presentation-rules.ts:11-19` busca. `requiredVersion` no nulo en `age` y `policy` para que
`agePolicyComplete()` sea verdadero sólo cuando ambas versiones existen.

### C.5 Clasificación de lo antiguo

| Artefacto | Clasificación | Motivo |
| --- | --- | --- |
| `ART-ONB-003` (`003_onboarding_receipts_and_eligibility.sql`) | **SUPERSEDED** | pide edad numérica; `onboarding_*` y `is_eligible` quedan reemplazados por el canónico |
| `ART-ONB-RPC2` (`P0_ONBOARDING_RPC_R2_CANDIDATE_DESIGN_ONLY.sql`) | **SUPERSEDED** | segundo sistema de elegibilidad; X-2 prohíbe dos |
| `ART-ONB-RPC1` | **SUPERSEDED** | ya lo estaba |
| `ART-BASE-R4` §11 `is_eligible` | **reemplazado por `CREATE OR REPLACE`** | R4 **no se reescribe** (sellado); precedente: parche G04 sobre R3 |
| `ART-BASE-R4` `current_policy_version()` y `onboarding_completions` | **se conservan** | siguen siendo correctos |
| `profile_card()` y `photo_blurred_path()` de `ART-ONB-003` | **se re-hospedan corregidos** | ver §E.2 y §F.3 |

---

## PARTE D — Safety / block / report (P0 mínimo)

### D.1 Forma de `blocks` — no es libre

`ART-PHOTO-002` ya fija el contrato: tres puntos leen `blocker_id` / `blocked_id`
(`002:136-139` trigger, `002:153`, `002:240`). La tabla canónica **debe** usar esos nombres o el
dominio de revelado no compila.

```sql
create table public.blocks (
  blocker_id         uuid not null references public.profiles(id) on delete cascade,
  blocked_id         uuid not null references public.profiles(id) on delete cascade,
  created_at         timestamptz not null default now(),
  client_mutation_id text not null,
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);
```

```sql
create table public.reports (
  id                 uuid primary key default gen_random_uuid(),
  reporter_id        uuid not null references public.profiles(id) on delete cascade,
  target_type        text not null check (target_type in ('profile','opin','comment','message')),
  target_id          uuid not null,
  category           text not null,
  details            text not null default '' check (char_length(details) <= 2000),
  status             text not null default 'received' check (status in ('received','reviewing','closed')),
  client_mutation_id text not null,
  created_at         timestamptz not null default now(),
  unique (reporter_id, client_mutation_id)
);
```

`target_id` **sin FK**: `opin_comments` no existe en R4 y una FK a una tabla ausente impediría
crear `reports`. La existencia del objetivo la valida la RPC, no el esquema.

### D.2 Las 6 funciones

| Función | Contrato | Autoridad |
| --- | --- | --- |
| `safety_blocked_between(a, b)` | — (interna) | simétrica; **única** definición de "hay bloqueo" |
| `safety_block(p_profile_id, p_client_mutation_id)` | `safety.block` | idempotente; rechaza auto-bloqueo; exige `is_eligible` |
| `safety_unblock(p_profile_id, ...)` | `safety.unblock` | idempotente (`delete`, 0 filas = éxito) |
| `safety_list_blocked(p_limit, p_cursor)` | `safety.listBlocked` | devuelve `PersonVM` vía `person_card` |
| `safety_report(p_target_type, p_target_id, p_category, p_details, p_client_mutation_id)` | `safety.report` | valida `category ∈ product_rules.report_categories`; devuelve `ReportReceipt` |
| `safety_list_own_reports(p_limit, p_cursor)` | `safety.listOwnReports` | sólo filas propias |

Todas `security definer`, `set search_path = public`, `revoke all from public, anon` y
`grant execute to authenticated`. RLS activa en ambas tablas: lectura propia; `insert` sólo por
RPC (el cliente no tiene `INSERT` directo — así la idempotencia y la validación no se pueden
saltar).

### D.3 "Impedir interacción bloqueada" — los cinco puntos

El bloqueo es una relación **simétrica**: si A bloquea a B, ninguno de los dos puede.

| Punto | Mecanismo |
| --- | --- |
| `requests.send` | rechaza con `BLOCKED` si `safety_blocked_between` |
| `requests.respond` (accept) | rechaza con `BLOCKED` |
| `requests.list` | las solicitudes entre bloqueados quedan `invalidated` y no ofrecen acciones |
| `private_chat_open` / `privateChat.send` | `canSend=false`; la RPC de envío rechaza |
| `photo.requestReveal` | `002:153` ya lo hace — funcionará al existir la tabla |
| `photo_authorize_original` | `002:240` ya lo hace |

Además, un trigger `AFTER INSERT ON public.blocks` en el artefacto de **requests** (no en
safety: ver §H) marca `invalidated` toda `private_requests` pendiente entre el par. No se toca la
política de bloqueo del revelado: ese trigger ya existe en `ART-PHOTO-002` y hace lo suyo.

**Fuera de alcance, declarado:** no hay panel de moderación, ni cola de revisión, ni escalera de
sanciones, ni `moderation_actions`. `reports.status` sólo cambia por servicio. Eso es P0 y nada
más.

---

## PARTE E — Requests / personas (P0 mínimo)

### E.1 El nombre y las columnas están condicionados por notificaciones

Hallazgo decisivo al leer el dominio certificado: los productores de notificaciones **se
adaptan por introspección** a la tabla que encuentren
(`V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:613-621`):

```sql
if columnas('private_requests') ⊇ {requester_id, recipient_id} → usa ese par
elsif ⊇ {from_user_id, to_user_id}                              → usa ese par
else raise exception 'ABORT[P0_SUBSTRATE]'
```

y adjunta los triggers `notifications_private_request_created` (after insert) y
`notifications_private_request_status` (`after update of status`), usando `conversation_id` sólo
si la columna existe (`:628-637`).

Consecuencia, y es una restricción dura del diseño:

- **La tabla canónica se llama `private_requests`.** Otro nombre ⇒ el productor certificado no
  dispara y requests/private-chat quedarían sin notificación, que es justo lo que el gate
  prohíbe resolver mutando el dominio.
- **Las columnas deben ser el mismo par que Production ya tiene.** En Production la tabla legacy
  existe (medido en el gate anterior) y el paquete de notificaciones se ejecutó allí, así que
  **lo más probable es que el productor ya esté adjunto y su cuerpo compilado contra un par
  concreto** — inferido, no medido: no hubo canal SQL para comprobarlo. Si V2 crea
  `private_requests` con el **otro** par, el trigger existente referencia columnas que no
  existen y **todo `insert` falla en runtime**.
- Esto no se resuelve diseñando: se resuelve con una **lectura de columnas en Production antes
  de escribir el artefacto**. Queda como precondición `PP-1` (§H.2). La solución correcta es
  alinear la tabla, **nunca** tocar el dominio de notificaciones.

### E.2 Modelo canónico

```sql
create table public.private_requests (
  id                 uuid primary key default gen_random_uuid(),
  requester_id       uuid not null references public.profiles(id) on delete cascade,  -- PP-1
  recipient_id       uuid not null references public.profiles(id) on delete cascade,  -- PP-1
  message            text not null default '' check (char_length(message) <= 2000),
  status             text not null default 'pending'
                     check (status in ('pending','accepted','rejected','cancelled','invalidated')),
  reason_code        text,
  revision           integer not null default 1,
  conversation_id    uuid references public.conversations(id) on delete set null,
  client_mutation_id text not null,
  created_at         timestamptz not null default now(),
  decided_at         timestamptz,
  expires_at         timestamptz,
  check (requester_id <> recipient_id),
  unique (requester_id, recipient_id, client_mutation_id)
);
create unique index private_requests_one_pending
  on public.private_requests (requester_id, recipient_id) where status = 'pending';
```

Las 4 RPC:

| RPC | Contrato | Reglas |
| --- | --- | --- |
| `requests_list(p_direction, p_limit, p_cursor)` | `requests.list` | `auth.uid()` en uno de los dos lados; `counterparty` = `person_card`; banderas `can_accept/reject/cancel` calculadas **en servidor** |
| `requests_send(p_profile_id, p_message, p_client_mutation_id)` | `requests.send` | exige `is_eligible`; rechaza si `blocked`; rechaza si el destinatario no acepta privados (`profile_privacy.allow_private_requests`); idempotente; `message ≤ requestMessageMax` |
| `requests_respond(p_request_id, p_expected_revision, p_decision, p_client_mutation_id)` | `requests.respond` | sólo el destinatario; `OPTIMISTIC_LOCK` por `revision` (si no coincide → `CONFLICT`); en `accept` crea `conversations(kind='direct')` + 2 `conversation_members` **en la misma transacción** y guarda `conversation_id` |
| `requests_cancel(p_request_id, p_expected_revision, p_client_mutation_id)` | `requests.cancel` | sólo el solicitante, sólo `pending` |

**Idempotencia:** todas por `client_mutation_id`; reintentar devuelve el mismo `PrivateRequestVM`
con la `revision` vigente. **Estado:** no hay `requests.get`; `list`, `respond` y `cancel`
devuelven el DTO completo.

### E.3 La proyección de persona — novena carencia que el diseño cierra

`PrivateRequestVM.counterparty`, `ConversationVM.counterparty` y `safety.listBlocked` necesitan
`PersonVM` (12 campos, con foto, presencia y seis banderas). `profile_card()` de `ART-ONB-003`
es el único intento y **no es reutilizable**: lee `p.bio`, `p.comuna` y
`profile_private_settings`, y **R4 no tiene ninguna de las tres** (tiene `display_name`,
`username`, `city` no existe aún).

Diseño: `public.person_card(p_profile_id uuid)` en el artefacto de profile/privacy, con las
columnas que el contrato pide (`bio`, `city` añadidas a `profiles`) y una tabla mínima
`profile_privacy(user_id, hidden_from_discovery, show_online_status, allow_private_requests)`.
Devuelve una fila con todo lo que `PersonVM` necesita; `presence` se compone de
`presence_leases` (C-8) y se degrada a `'unknown'` si no hay lease.

> Nota de alcance: `profile_privacy` también alimenta `preferences.updatePrivacy`, pero ese
> par de operaciones **no** es una de las ocho y su fuente completa se decidirá en su propio
> gate. Aquí sólo se crea lo que `person_card` exige.

---

## PARTE F — Reparación de la dependencia de foto

### F.1 Qué no compila hoy, exactamente

| Objeto | Archivo:línea | Dependencia |
| --- | --- | --- |
| `public.photo_invalidate_on_block()` | `002_reveal_domain.sql:121` | cuerpo `UPDATE ... FROM blocks` — no compila sin `blocks`, pero **sí** se puede crear (plpgsql difiere la resolución) |
| `create trigger photo_invalidate_on_block_trg` | `002:136-139` | **falla al crear**: `on public.blocks` exige la tabla |
| `public.photo_request_reveal()` | `002:144-153` | `SELECT ... FROM public.blocks` |
| `public.photo_authorize_original()` | `002:221-240` | `NOT EXISTS (... FROM public.blocks b)` |

Resultado: **1 trigger no se puede crear y 2 funciones fallan en ejecución** (no en creación,
porque plpgsql resuelve en runtime). El artefacto `ART-PHOTO-002` aplicado sin safety deja un
dominio que se instala y no funciona — el peor estado posible, porque el verificador de
existencia diría "presente".

### F.2 Dependencia corregida

```
SAFETY/BLOCK  ──hard──▶  PHOTO REVEAL DOMAIN
   blocks(blocker_id uuid, blocked_id uuid)
```

`blocks` no necesita nada de foto. La arista es de un solo sentido.

**No se modifica `ART-PHOTO-001` ni `ART-PHOTO-002` en este gate** (instrucción de F). El orden
de aplicación cambia; los artefactos no.

### F.3 Lo que sí es nuevo en foto (sin tocar los artefactos)

- `photo.getRules` (C-2): fila `platform_settings['photo_rules']` + `photo_get_rules()`.
  Los valores deben **coincidir con los buckets** (`R4 §16`): `maxBytes = 10485760` para el
  original; `mimeTypes = {image/jpeg,image/png,image/webp}`. El verificador compara ambos.
  `minWidth/minHeight/maxPixels/recipeVersion` no tienen fuente previa: son
  `OWNER_VALUE_CONFIRMATION`, no se inventan.
- `photo_blurred_path()`, re-hospedada desde `ART-ONB-003:322` y corregida a las columnas de R4.

---

## PARTE G — DAG de reconstrucción

### G.1 Aristas reales (las que obligan, no las que se sugieren)

| Desde | Hacia | Por qué |
| --- | --- | --- |
| `BASE_R4` | todo | tablas y `is_conversation_member` |
| `AUTH` | `ONBOARDING`, `PROFILE_PRIVACY` | `auth.users` confirmado y fila de `profiles` |
| `APP_RULES` | `SAFETY` | `safety_report` valida `report_categories` |
| `APP_RULES` | **todo render** | `WithRules` no pinta hijos sin reglas |
| `PRESENCE` | `PROFILE_PRIVACY` | `PersonVM.presence` |
| `SAFETY` | `PHOTO_REVEAL` | trigger + 2 funciones sobre `blocks` |
| `SAFETY` | `REQUESTS`, `PRIVATE_CHAT`, `PROFILE_PRIVACY` | banderas `canRequest/canBlock` y rechazo de interacción |
| `PHOTO_PIPELINE` | `ONBOARDING` | `is_eligible` exige foto `ready` |
| `PHOTO_PIPELINE` | `PROFILE_PRIVACY` | presentación de foto |
| `ONBOARDING` | `PROFILE_PRIVACY` | `person_card` exige `is_eligible(viewer)` |
| `PROFILE_PRIVACY` | `REQUESTS`, `PRIVATE_CHAT`, `SAFETY.listBlocked`, `AHORA` | `PersonVM` |
| `REQUESTS` | `PRIVATE_CHAT` | aceptar crea la conversación |
| `ROOMS` | `AHORA` | sección de salas |
| `REQUESTS`, `PRIVATE_CHAT` | `AHORA` | secciones de continuación |
| `NOTIFICATIONS_REFERENCE_ONLY` | — | **sumidero**. No depende de nada nuevo y nada nuevo depende de él |

### G.2 Orden topológico

| # | Nodo | Paralelizable con |
| --- | --- | --- |
| 0 | `BASE_R4` (ya diseñado, se ejecuta) | — |
| 1 | `AUTH` (trigger de alta + bootstrap de `profiles`) | — |
| 2 | `APP_RULES` | — |
| 3 | `ROOMS` · `PRESENCE` | entre sí |
| 4 | `SAFETY` | — |
| 5 | `PHOTO_PIPELINE` (control plane + `photo.getRules` + derivador) | — |
| 6 | `PHOTO_REVEAL` | — |
| 7 | `ONBOARDING` (**incluye `is_eligible` canónica**) | — |
| 8 | `PROFILE_PRIVACY` (`person_card`) | — |
| 9 | `REQUESTS` | — |
| 10 | `PRIVATE_CHAT` | — |
| 11 | `AHORA` (sólo lectura compuesta) | — |
| 12 | `NOTIFICATIONS_REFERENCE_ONLY` (sin artefacto) | cualquier momento |

**Ajuste respecto del gate:** `SAFETY` va en 4, no después de foto (lo exige `ART-PHOTO-002`), y
`ONBOARDING` va en 7, después de foto, porque la elegibilidad exige foto `ready`. `PRESENCE`
sube a 3 porque `PersonVM.presence` es consumido por `PROFILE_PRIVACY`.

**Corrección al encargo:** el encargo pone `APP_RULES` antes de `SAFETY`; el DAG lo confirma,
pero añade una arista que el encargo no menciona (`SAFETY → PROFILE_PRIVACY` por las banderas
`canBlock`/`canReport`), y otra que sí estaba implícita y conviene hacer explícita
(`APP_RULES → todo render`, no sólo a los paginados).

---

## PARTE H — Artefactos propuestos (locales, sin ejecutar)

Todos `DESIGN_ONLY_NOT_EXECUTED`, `PRODUCTION_CANDIDATE`, con verificador obligatorio.
Ninguno existe todavía en disco: este gate produce **el diseño**, no el SQL.

### H.1 Los ocho + el verificador

| # | ARCHIVO PROPUESTO | OBJECTS_CREATED_OR_REPLACED | DEPENDENCIES | MUTATION_SCOPE | QA_ONLY_OR_PRODUCTION_CANDIDATE | POSTRUN_VERIFIER_REQUIRED |
| --- | --- | --- | --- | --- | --- | --- |
| **A-1** | `V2_P0_APP_RULES_CANONICAL_R1.sql` | `product_rules` (tabla), `product_rules_one_active` (índice), `app_get_rules()` (f.), 1 fila semilla | `AUTH` (grants a `authenticated`) | `CREATE TABLE` ×1 · `CREATE UNIQUE INDEX` ×1 · `CREATE FUNCTION` ×1 · `INSERT` ×1 · `GRANT/REVOKE` | `PRODUCTION_CANDIDATE` | sí — 9 claves exactas, 1 fila activa, `opinBody` == CHECK de `opin_posts` |
| **A-2** | `V2_P0_SAFETY_BLOCK_REPORT_CANONICAL_R1.sql` | `blocks`, `reports` (tablas), `blocks_blocked_idx`, `reports_reporter_idx`, `reports_target_idx`, 6 funciones, RLS + 4 policies | `AUTH`, `A-1` (categorías), `A-5` (`person_card` para `listBlocked`) | `CREATE TABLE` ×2 · `CREATE INDEX` ×3 · `CREATE FUNCTION` ×6 · RLS/policies · grants | `PRODUCTION_CANDIDATE` | sí — columnas `blocker_id`/`blocked_id` exactas, simetría, categoría no válida rechazada |
| **A-3** | `V2_P0_ONBOARDING_CANONICAL_R1.sql` | `onboarding_policy_receipts` (tabla), `current_age_rule_version()`, `onboarding_requirement_state()`, `onboarding_accept_policy_age()`, `onboarding_complete()`, `onboarding_get_state()`, **`is_eligible()` CREATE OR REPLACE**, semilla `platform_settings['age_rule']` | `BASE_R4` (`profiles`, `onboarding_completions`, `current_policy_version`), `PHOTO_PIPELINE` (`profile_photo_versions`) | `CREATE TABLE` ×1 · `CREATE FUNCTION` ×5 · `CREATE OR REPLACE FUNCTION` ×1 · `INSERT` ×1 · grants | `PRODUCTION_CANDIDATE` | sí — predicado único, 4 claves de requisito, `acceptPolicyAge` sin edad numérica, `complete` con `expectedPhotoVersion` |
| **A-4** | `V2_P0_PROFILE_PRIVACY_CANONICAL_R1.sql` | `ALTER profiles ADD bio, city`; `profile_privacy` (tabla); `person_card()` | `A-3` (`is_eligible`), `A-2` (bloqueos), `A-8` (presencia), `PHOTO_PIPELINE` | `ALTER TABLE` ×1 (2 columnas) · `CREATE TABLE` ×1 · `CREATE FUNCTION` ×1 · grants | `PRODUCTION_CANDIDATE` | sí — `person_card` cubre los 12 campos de `PersonVM` |
| **A-5** | `V2_P0_REQUESTS_CANONICAL_R1.sql` | `private_requests` (tabla), `private_requests_one_pending` (índice), `requests_list/send/respond/cancel`, trigger `requests_invalidate_on_block_trg` | `A-1`, `A-2`, `A-4`, `BASE_R4` (`conversations`) · **PP-1** | `CREATE TABLE` ×1 · `CREATE UNIQUE INDEX` ×1 · `CREATE FUNCTION` ×4 · `CREATE TRIGGER` ×1 · grants | `PRODUCTION_CANDIDATE` | sí — idempotencia, `CONFLICT` por revisión, aceptar crea conversación + 2 miembros, bloqueo invalida |
| **A-6** | `V2_P0_PRIVATE_CHAT_CANONICAL_R1.sql` | `ALTER private_messages ADD client_id, reply_to_message_id`; `private_message_receipts` (tabla); `private_chat_open()`, `private_chat_mark_delivered()`, `private_chat_mark_read()` | `A-5`, `A-4`, `A-2`, `BASE_R4` · **PP-2** | `ALTER TABLE` ×1 (2 columnas) · `CREATE TABLE` ×1 · `CREATE FUNCTION` ×3 · `CREATE UNIQUE INDEX` ×1 · grants | `PRODUCTION_CANDIDATE` | sí — `ConversationVM` completo, recibos sólo ascendentes, `canSend=false` si bloqueado |
| **A-7** | `V2_P0_PRESENCE_CANONICAL_R1.sql` | `presence_leases` (tabla), `presence_join/heartbeat/leave`, índice | `BASE_R4` (`rooms`) | `CREATE TABLE` ×1 · `CREATE INDEX` ×1 · `CREATE FUNCTION` ×3 · grants | `PRODUCTION_CANDIDATE` | sí — lease expira, no autoriza participación ni elegibilidad |
| **A-8** | `V2_P0_PHOTO_RULES_CANONICAL_R1.sql` | semilla `platform_settings['photo_rules']`, `photo_get_rules()`, `photo_blurred_path()` (corregida) | `BASE_R4` §16 (buckets) | `INSERT` ×1 · `CREATE FUNCTION` ×2 · grants | `PRODUCTION_CANDIDATE` | sí — `maxBytes`/`mimeTypes` == configuración de buckets |
| **V** | `V2_P0_MISSING_CAPABILITIES_VERIFIER_R1.sql` | 0 objetos — sólo `SELECT` | A-1…A-8 | **READ ONLY** | `READ_ONLY_VERIFIER` | es el verificador |

Totales: **8 tablas nuevas**, **2 `ALTER TABLE`** (2 columnas cada uno), **7 índices**, **1 trigger**,
**25 funciones nuevas + 1 redefinición**, **0 buckets**.

### H.2 Precondiciones de promoción (no de diseño)

| ID | Precondición | Por qué no se puede resolver aquí |
| --- | --- | --- |
| **PP-1** | Leer en Production las columnas reales de `private_requests` **antes** de escribir A-5 | el productor certificado de notificaciones ya está compilado contra un par concreto (§E.1); equivocarlo rompe los `insert` |
| **PP-2** | Leer la forma real de `private_message_receipts` en Production | la tabla ya existe en Production desde V1; el diferencial decide `ALTER` vs nombre nuevo |
| **PP-3** | Confirmar el par de columnas de identidad que el trigger de notificaciones eligió | se puede deducir de PP-1, pero conviene verificarlo en `pg_get_functiondef` |
| **PP-4** | Valores de producto: `commentBody`, `requestMessageMax`, `pageLimitMax`, `reactions`, `reportCategories`, `rates`, `photo minWidth/minHeight/maxPixels/recipeVersion` | son decisiones de producto; el diseño no inventa números |
| **PP-5** | Nombre y versión del documento de normas que se acepta | lo fija el brief legal, no el backend |

**Ninguna de las cinco es una capacidad sin diseño.** Las cinco son datos que el diseño ya sabe
dónde poner.

---

## PARTE I — Notificaciones: cero mutaciones

```
NOTIFICATIONS_DOMAIN_MUTATIONS = 0
```

Lo que **ningún** artefacto de esta familia hace:

- no crea ni recrea `notifications`, `user_preferences`, `notification_emit`, `notifications_writer_guard`;
- no altera grants, índices ni RLS del dominio;
- no crea, borra ni reemplaza productores (`notifications_produce_*`) ni sus triggers;
- no cambia `dedupe_key`, categorías ni eventos.

Cómo se emiten las notificaciones de requests y chat privado **sin tocar el dominio**:

1. `private_requests` se llama **igual** que la tabla que los productores certificados ya
   introspeccionan, y usa el par de columnas que ellos esperan (PP-1/PP-3). Al insertar, el
   trigger **existente** `notifications_private_request_created` emite
   `private_request_received`; al cambiar `status` a `accepted`, el trigger de estado emite
   `private_request_accepted` y usa `conversation_id` si existe — y existirá (A-5).
2. `private_messages` conserva `sender_id`, `conversation_id` y `conversation_members.user_id`,
   que es exactamente lo que el guard de `:719-728` comprueba para adjuntar
   `notifications_private_message`.
3. Si por cualquier motivo un productor no estuviera adjunto, el resultado es **una notificación
   que no se emite**, nunca un error de negocio: el dominio sigue funcionando. Eso es preferible
   a mutar un dominio certificado.

**Prueba de no mutación:** el verificador rechaza el paquete si cualquier artefacto menciona
`notifications`, `notification_emit` o `user_preferences` fuera de un `COMMENT ON` o de una
llamada de lectura.

---

## 10. Descubrimientos fuera de las ocho (declarados, no silenciados)

| ID | Hallazgo | Efecto |
| --- | --- | --- |
| **X-8** | `is_eligible` de R4 exige `profiles.age`, que el contrato **nunca** envía → predicado inalcanzable | cerrado por A-3 |
| **X-9** | `PersonVM` no tiene fuente: `profile_card` de 003 lee `bio`/`comuna`/`profile_private_settings`, ninguna en R4 | cerrado por A-4 (y es dependencia de C-3/C-5/C-4) |
| **X-10** | `private_messages` de R4 no tiene `client_id` ni `reply_to_message_id` → `MessageVM.clientId/reply` irrealizables | cerrado por A-6 (alcance aditivo, declarado) |
| **X-11** | El productor certificado de notificaciones **ya está compilado** contra las columnas de `private_requests` en Production | restricción dura sobre A-5 + PP-1/PP-3 |
| **X-12** | `preferences.*` (no una de las ocho) comparte tabla con `person_card` | se crea sólo lo mínimo; el resto queda para su gate |

---

## 11. Entregable

```
MISSING_CAPABILITIES_IDENTIFIED        = 8  (18 operaciones de contrato)
APP_GETRULES_DESIGN_COMPLETE           = YES
ONBOARDING_SINGLE_AUTHORITY_DESIGNED   = YES
SAFETY_P0_DESIGNED                     = YES
REQUESTS_P0_DESIGNED                   = YES
PHOTO_DEPENDENCY_REPAIRED_IN_DESIGN    = YES
DEPENDENCY_DAG_COMPLETE                = YES
CANONICAL_SOURCE_MISSING_AFTER_DESIGN  = 0
NOTIFICATIONS_DOMAIN_MUTATIONS         = 0
PRODUCTION_CHANGED                     = NO
QA_CHANGED                             = NO
```

Cifras de diseño: **8 artefactos + 1 verificador**, **8 tablas**, **2 `ALTER TABLE`**,
**7 índices**, **1 trigger**, **25 funciones nuevas + 1 redefinición**, **0 buckets nuevos**.
Precondiciones de promoción: **5** (todas de datos, ninguna de diseño).

## 12. Veredicto

```
V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_READY
```

Las ocho capacidades tienen ahora una fuente reproducible: tabla, función, autoridad y
verificador. No queda ninguna con `CANONICAL_SOURCE_MISSING`.

**Lo que este gate ha cambiado de verdad, más allá de rellenar huecos:**

1. **R4 nunca habría dejado entrar a nadie.** Su `is_eligible` pedía una edad numérica que el
   contrato no envía. No era un hueco de capacidad: era un predicado inalcanzable escondido en
   un esquema que pasó 55 verificadores porque el verificador comprobaba la **forma**, no que
   alguien pudiera satisfacerla.
2. **El nombre y las columnas de `private_requests` no son libres.** El dominio de
   notificaciones ya está certificado y ya se adaptó a la tabla que encontró en Production.
   Diseñar una tabla V2 "más limpia" rompería los `insert` en runtime, y el gate prohíbe
   arreglarlo por el otro lado. De ahí PP-1: hay que medir antes de escribir.
3. **`safety` no es sólo un blocker de producto: es un requisito de compilación de foto.**
   `ART-PHOTO-002` se instala y no funciona sin `blocks`. Un verificador de existencia habría
   declarado el dominio "presente".

**Antes de escribir SQL:** PP-1 y PP-3 (columnas reales de `private_requests` en Production) y
las decisiones de producto PP-4. Las tres son lecturas, no mutaciones.

**No se crea QA. No se escribe SQL de ejecución. Detención.**
