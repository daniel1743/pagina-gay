# EXECUTION RECEIPT — reparación QA de publication

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA ONLY)
**Clasificación final:** `EXECUTED / APPLIED + POST_VERIFIED`

---

## 1. Estado

| Campo | Valor |
|---|---|
| Preflight de publicación | **PASS** |
| Candidate SQL | **EJECUTADO una vez** por el Owner |
| Mutaciones ejecutadas por el agente sobre la publication | **0** |
| Publication modificada | **SÍ** — `+ public.messages` (por el Owner) |
| Canal | SQL Editor de QA, rol `postgres` |
| Precedente | `V2_QA_CHAT_OPIN_FOUNDATION_REMOTE_REPAIR_R1` y `CH01_B01` |

## 2. Artefactos

| Archivo | Rol | Ejecutado |
|---|---|---|
| `QA_MESSAGES_REALTIME_PUBLICATION_REPAIR.sql` | añade `public.messages` a `supabase_realtime` con guards | **SÍ, una vez** |
| `QA_MESSAGES_REALTIME_PUBLICATION_VERIFIER_READONLY.sql` | captura JSON del estado | sí (pre y post) |
| `QA_MESSAGES_REALTIME_PUBLICATION_ROLLBACK.sql` | retira `messages` de la publication | **NO** — `MANUAL_REVIEW_REQUIRED` |
| `DIAGNOSTIC_FILTER_VALIDATION_PRIVILEGES_READONLY.sql` | diagnóstico read-only del defecto de filtros | NO ejecutado |

## 3. Procedimiento seguido (Owner, QA SQL Editor)

1. PRECHECK: verifier read-only → `messages_is_member = false`,
   `members = [public.notifications]`.
2. REPAIR: candidate ejecutado **una sola vez** → `SUCCESS`.
3. POSTCHECK: verifier read-only → `messages_is_member = true`,
   `members = [public.messages, public.notifications]`.
4. Rollback **no** ejecutado.

El Owner confirmó el target QA en la barra del proyecto. Production no fue
contactada.

## 4. Qué hizo el candidate

- Una transacción (`begin … commit`).
- Guards fail-closed, en orden:
  1. `supabase_realtime` existe.
  2. `puballtables = false`.
  3. `public.messages` existe como tabla.
  4. `messages` no es miembro (si lo fuera: `NOOP`, sin re-add).
  5. Marcador QA: batch `principal500-qa-retry-r1-20261103-1210`.
  6. Sala `principal` existe.
- Capturó `PRE_MEMBERS`, ejecutó **sólo**
  `alter publication supabase_realtime add table public.messages`,
  capturó `POST_MEMBERS`.
- Post-verificó: miembro añadido, exactamente +1, ningún miembro previo
  eliminado. Cualquier desviación abortaba la transacción.

## 5. Receipt (completado)

```text
EXECUTED_BY                 = OWNER (QA SQL Editor, rol postgres)
EXECUTED_AT                 = 2026-11-03 (reportado por el Owner)
TARGET_REF_CONFIRMED        = lbabocnkvdxjuddbaarn
PRE_VERIFIER                = PASS  (messages_is_member=false; members=[public.notifications]; count=1)
REPAIR_OUTPUT               = SUCCESS — "Éxito. No se devolvió ninguna fila." — sin errores
POST_VERIFIER               = PASS  (messages_is_member=true; members=[public.messages, public.notifications]; count=2)
PUBLICATION_REPAIR_EXECUTED = YES
PRE_MEMBERS                 = [public.notifications]
POST_MEMBERS                = [public.messages, public.notifications]
MESSAGES_MEMBER_AFTER       = YES
OTHER_MEMBERS_CHANGED       = NO
PUBLICATION_FOR_ALL_TABLES  = false
MESSAGES_HAS_PRIMARY_KEY    = true
MESSAGES_REPLICA_IDENTITY   = DEFAULT
ROLLBACK_EXECUTED           = NO
PRODUCTION_CONTACTED        = NO
DEPLOY / PUSH               = NO / NO
```

Nota: el Owner devolvió un resumen de los tres bloques; los valores de la
tabla proceden de ese reporte. Los `NOTICE` crudos (`PRE_MEMBERS[…]`,
`POST_MEMBERS[…]`, `REPAIR_OK`) no se transcribieron literalmente en el
reporte del Owner, por lo que aquí se registran por su contenido, no como
texto literal.

## 6. Resultado posterior

La recertificación **con filtro** (contrato del producto), con suscriptor
autenticado, pasa INSERT, UPDATE, combinado, reconnect y evento tras reconnect,
con 0 errores asíncronos y limpieza exacta. Veredicto:
`MESSAGES_REALTIME_QA_DELIVERY_CERTIFIED`.

Hallazgo informativo: la misma suscripción filtrada como **anon** (sin JWT) es
rechazada (`invalid column for filter`) por falta de grants; no afecta al
contrato del producto, que es autenticado. Ver `STATUS.json` y `README.md`.
