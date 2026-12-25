# DEPENDENCY MATRIX — Principal Production

Cada objeto medido, su estado en QA y Production, y la clasificación de la
acción futura. **Ninguna acción se ejecuta en este gate.**

## 1. Matriz principal

| OBJETO | QA_CERTIFIED_STATE | PRODUCTION_STATE | MATCH | MISSING | DIFFERENT | REQUIRED_FOR_PRINCIPAL | PRODUCTION_ACTION_LATER | CLASE |
|---|---|---|---|---|---|---|---|---|
| `rooms` | existe | existe | SÍ | — | — | SÍ | ninguna | `ALREADY_PRESENT` |
| `rooms.is_active` | existe | existe | SÍ | — | 10 activas vs 1 | SÍ | decidir visibilidad | `ALREADY_PRESENT` |
| `rooms.is_public` | existe | **ausente** | NO | columna | — | **SÍ** | nueva migración + backfill | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `rooms.principal` | activa/pública | activa; publicidad no medible | PARCIAL | `is_public` | nombre | SÍ | backfill `true` | `NEEDS_PROMOTION` |
| otras 9 salas | 6 fixtures inactivas | 9 legacy activas | NO | — | 9 activas | NO (no listar) | `is_public=false` o decisión | `DO_NOT_TOUCH` / `NEEDS_PROMOTION` |
| `messages` | 20 filas | 0 filas | esquema parcial | columnas | legacy | SÍ | migración aditiva | `ALREADY_PRESENT` + `NEEDS_NEW_CANONICAL_MIGRATION` |
| `messages.legacy_source` | existe | ausente | NO | columna | — | SÍ (lectura) | añadir | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `messages.historical_author` | existe | ausente | NO | columna | — | SÍ (lectura) | añadir | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `messages.username` | no existe | required | NO | — | legacy NOT NULL | indirecto | relajar/dar default | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `messages.reply_to_id` | FK + trigger | columna | parcial | FK/trigger no leídos | — | SÍ | verificar; añadir si falta | `NEEDS_PROMOTION` |
| `messages.id` PK | UUID PK | UUID PK (artefacto) | SÍ | — | catálogo no leído | SÍ | verificar PK | `ALREADY_PRESENT` |
| FK `messages.room_id` | sí | sí (embed 200) | SÍ | — | — | SÍ | verificar catálogo | `ALREADY_PRESENT` |
| FK `messages.author_id` | sí | sí (embed 200) | SÍ | — | — | SÍ | verificar catálogo | `ALREADY_PRESENT` |
| `profiles` | 38 filas | 4 filas | tabla sí | — | población | SÍ | ninguna | `ALREADY_PRESENT` / `DO_NOT_TOUCH` |
| `profiles.access_restricted` | existe | **ausente** | NO | columna | — | **SÍ** (elegibilidad) | nueva migración | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `profiles.email` | existe | **ausente** | NO | columna | — | NO directo (auth/ledger) | nueva migración | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `profiles.age` | existe | ausente | NO | columna | — | SÍ (elegibilidad) | promoción onboarding | `BLOCKED_BY_DEPENDENCY` |
| `profiles.community_policy_*` | existen | ausentes | NO | columnas | — | SÍ (elegibilidad) | promoción onboarding | `BLOCKED_BY_DEPENDENCY` |
| `profiles.age_rule_version` | existe | ausente | NO | columna | — | SÍ (elegibilidad) | promoción onboarding | `BLOCKED_BY_DEPENDENCY` |
| `platform_settings` | existe | **ausente** | NO | tabla | — | SÍ (versiones) | promoción | `BLOCKED_BY_DEPENDENCY` |
| `product_rules` | existe + seed | **ausente** | NO | tabla | — | SÍ (reglas runtime) | promoción QA | `BLOCKED_BY_DEPENDENCY` |
| `onboarding_policy_receipts` | existe | **ausente** | NO | tabla | — | SÍ (elegibilidad) | promoción | `BLOCKED_BY_DEPENDENCY` |
| `onboarding_completions` | existe | **ausente** | NO | tabla | — | SÍ (elegibilidad) | promoción | `BLOCKED_BY_DEPENDENCY` |
| `profile_photo_versions` | existe | **ausente** | NO | tabla/RPC | — | SÍ (elegibilidad) | promoción foto | `BLOCKED_BY_DEPENDENCY` |
| `is_eligible(uuid)` | existe, certificado | **ausente** RPC | NO | función | — | **SÍ** | promoción | `BLOCKED_BY_DEPENDENCY` |
| `onboarding_*` RPC | existen | **ausentes** | NO | RPC | — | SÍ (onboarding) | promoción | `BLOCKED_BY_DEPENDENCY` |
| `person_card(uuid)` | existe, certificado | **ausente** | NO | RPC | — | **SÍ** (autor) | promoción Profile/People | `BLOCKED_BY_DEPENDENCY` |
| `app_get_rules` | existe | ausente | NO | RPC | — | SÍ (bootstrap) | promoción ProductRules | `BLOCKED_BY_DEPENDENCY` |
| RLS `rooms/services` | certificado | no legible | NO/UNPROVEN | policies | — | SÍ | promoción + verificación | `NEEDS_PROMOTION` |
| grants authenticated | certificado | no legible | UNKNOWN | — | — | SÍ | promoción + verificación | `NEEDS_PROMOTION` |
| `reports.target_*` | `target_type/target_id` | columnas legacy | NO | columnas nuevas | esquema V1 | NO (fuera de Principal) | ledger | `BLOCKED_BY_DEPENDENCY` (ledger) |
| Norms | **no existe** | **no existe** | N/A | versión/recibo | — | NO para Principal hoy | no aplicar | `BLOCKED_OWNER_DECISION` |
| `advisor_sessions` | no existe en QA | existe | N/A | — | objeto ajeno | NO | no tocar | `DO_NOT_TOUCH` |
| `tarot_cards` | no existe en QA | existe | N/A | — | objeto ajeno | NO | no tocar | `DO_NOT_TOUCH` |

## 2. Dependencias de `is_eligible` (QA)

La versión QA certificada consulta, como mínimo:

- `profiles.is_guest = false`
- `profiles.access_restricted = false`
- `profiles.username` y `display_name` con longitud mínima
- `profiles.age`
- `profiles.community_policy_accepted_at`
- `profiles.community_policy_version = current_policy_version()`
- `profile_photo_versions` con `state = 'ready'`
- `onboarding_completions` con la política vigente

Por tanto, promover sólo la función `is_eligible` **no basta**: faltan columnas,
tablas, RPC de versiones y sustrato de foto. La promoción debe ser un paquete
canónico coherente, no una función aislada.

## 3. Dependencias de `person_card` (autor canónico)

El adaptador `rooms-ports` llama `person_card(p_profile_id)` para construir el
autor de cada mensaje. Production no expone esa RPC. Sin ella:

- `rooms.listMessages` devuelve `NOT_CONFIRMED` al no poder mapear autores;
- `rooms.send` inserta pero no puede confirmar la respuesta.

La dependencia pertenece al gate Profile/People, ya certificado en QA. No se
reabre; se promueve su sustrato como precondición de Principal.

## 4. Norms

```
NORMS = SEPARATE_PENDING_OWNER_DECISION
OWNER_DECISION_REQUIRED = NORMS_VERSION_APPROVAL
```

No existe `platform_settings.norms`, ni tabla de recibos, ni RPC de aceptación
en QA ni en Production. **No se aplica ni se asume resuelto.** El Principal QA
certificado funciona con la elegibilidad actual (age/policy/photo), sin Norms.
Si el owner exige Norms antes de la promoción de Principal, la secuencia se
detiene en ese punto; hoy no es un bloqueo del contrato Principal, pero sí una
decisión pendiente que no se puede omitir en el onboarding futuro.

## 5. Reconciliación con `V2_PRODUCTION_PROMOTION_LEDGER_R1`

Comparación contra el ledger (2026-11-02T19:18Z de baseline). No se corrige el
ledger.

| Dependencia ledger | Estado ledger | Medición actual | ¿Cambió? |
|---|---|---|---|
| `product_rules` | ausente | **ausente** | NO |
| `reports` target columns | legacy | **legacy** (`target_message_id`, etc.) | NO |
| `profiles.access_restricted` | ausente | **ausente** | NO |
| `profiles.email` | ausente | **ausente** | NO |
| `rooms.is_public` | ausente | **ausente** (confirmado 42703) | NO |
| `rooms` filas | 10 | **10**, todas activas | NO |
| `profiles` filas | 4 | **4** | NO |
| `messages` | presente | **presente, 0 filas** | NO |
| Principal | `NOT CERTIFIED` / sin candidate | **QA certificado 63/63; sin promoción** | **SÍ (sólo QA)** |

**Delta de ledger, no de Production:** la fila «Principal: NOT CERTIFIED / no
candidate» quedó superada por `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1`. El
sustrato de Production no cambió. El ledger debe actualizarse en una
reconciliación documental posterior; este gate no lo edita.

## 6. Contaminación de Production

Objetos ajenos observados en OpenAPI/RPC:

```
advisor_sessions
tarot_cards
advisor_session_count/create/read/sweep/write/delete
```

Clasificación: `UNRELATED_PRODUCTION_OBJECT / DO_NOT_TOUCH`.

No se limpian, no se borran, no se renombran. No se usan como dependencia ni se
incluyen en migraciones canónicas de Chactivo.

## 7. Conjuntos finales

```
ALREADY_PRESENT =
  public.rooms + id/name/is_active; fila principal; public.messages + columnas
  base; PK id (artefacto); FKs room/author (embed); 4 perfiles; reports legacy;
  denegación anon; service_role lectura.

NEEDS_PROMOTION =
  sustrato de elegibilidad QA (platform_settings, product_rules, onboarding_*,
  is_eligible, columnas de profiles), photo substrate, person_card,
  policies/grants de rooms/messages, visibilidad de las 9 salas legacy,
  verificación de FK/trigger de reply.

NEEDS_NEW_CANONICAL_MIGRATION =
  rooms.is_public (+ backfill sólo principal),
  messages.legacy_source, messages.historical_author,
  compatibilidad de messages.username legacy,
  profiles.email, profiles.access_restricted (nuevas, no hay ALTER aplicable).

BLOCKED_BY_DEPENDENCY =
  Profile/People (person_card), Onboarding/Eligibility (is_eligible,
  receipts, photo), ProductRules (product_rules), ledger reports target.

DO_NOT_TOUCH =
  9 salas legacy y sus columnas V1, 4 perfiles, 0 mensajes existentes,
  columnas snapshot/client_id legacy, advisor_sessions, tarot_cards,
  policies/grants actuales no leídos.
```
