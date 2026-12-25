# POST-PUBLICATION STATE — `public.messages` en `supabase_realtime`

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA ONLY)
**Ejecución:** Owner, QA SQL Editor (rol `postgres`)
**Estado:** `APPLIED + POST_VERIFIED`

---

## 1. Antes (verifier pre, reportado por el Owner)

```text
PUBLICATION_EXISTS          = true
PUBLICATION_FOR_ALL_TABLES  = false
MESSAGES_ALREADY_MEMBER     = false
MEMBERS_PRE                 = [public.notifications]
MEMBER_COUNT_PRE            = 1
MESSAGES_HAS_PRIMARY_KEY    = true
MESSAGES_REPLICA_IDENTITY   = DEFAULT
PRINCIPAL500_ROWS           = 500
PRINCIPAL500_REPLIES        = 33
PRINCIPAL500_DUPLICATES     = 0
```

El PRECHECK confirma las condiciones de ejecución: publicación existente, no
`FOR ALL TABLES`, `messages` todavía **no** miembro. `MESSAGES_ALREADY_MEMBER =
false`, por lo que el repair procede.

## 2. Repair ejecutado

```text
Statement   = alter publication supabase_realtime add table public.messages
Resultado   = SUCCESS ("Éxito. No se devolvió ninguna fila.")
Errores     = ninguno
Rollback    = NO ejecutado
```

Los guards fail-closed no abortaron: publicación existente, `puballtables =
false`, `messages` existe como tabla, no era miembro, marcadores QA presentes.

## 3. Después (verifier post, reportado por el Owner)

```text
MEMBERS_POST                = [public.messages, public.notifications]
MEMBER_COUNT_POST           = 2
MESSAGES_IS_MEMBER          = true
MESSAGES_HAS_PRIMARY_KEY    = true
MESSAGES_REPLICA_IDENTITY   = DEFAULT
PUBLICATION_FOR_ALL_TABLES  = false
PRINCIPAL500_ROWS           = 500
PRINCIPAL500_REPLIES        = 33
PRINCIPAL500_DUPLICATES     = 0
```

Delta de miembros: **+1** (`public.messages`). Ningún miembro previo
desapareció (`public.notifications` sigue presente). No se añadió ninguna otra
tabla. `PUBLICATION_FOR_ALL_TABLES` permanece `false`.

## 4. Confirmación independiente (servidor Realtime como oráculo)

Tras el repair, el harness abrió una suscripción `postgres_changes` **sin
filtro** sobre `public.messages` y el servidor respondió:

```text
phx_join            = ok
system (postgres_changes) = "Subscribed to PostgreSQL"
async_system_errors = 0
```

Antes del repair esa misma suscripción era rechazada por no ser miembro de la
publicación. La reparación es efectiva a nivel de publicación.

## 5. Lo que NO se tocó

```text
RLS policies            = sin cambios
Grants                  = sin cambios en este gate
messages schema         = sin cambios
Principal500 rows       = sin cambios (500 / 33 / 0)
OPIN / Photo / Storage  = sin cambios
Norms / profiles / rooms= sin cambios
Otras tablas            = no añadidas
Publication members     = solo + public.messages
Frontend                = sin cambios
Production              = NO CONTACTADA
```

## 6. Consecuencia para la certificación

La publicación ya contiene `public.messages` y el contrato filtrado del
producto quedó **certificado** con suscriptor autenticado:

```text
INSERT filtrado        = PASS
UPDATE filtrado        = PASS
COMBINADO filtrado     = PASS
RECONNECT filtrado     = PASS
ASYNC_SYSTEM_ERRORS    = 0
```

Una suscripción filtrada idéntica hecha **como anon** (sin JWT) es rechazada
con `ERROR P0001 (raise_exception) invalid column for filter …`, porque `anon`
no tiene grants sobre estas tablas. Con JWT `authenticated` —el camino del
producto— se acepta. Detalle: `RECERT_RUN_RESULT.json`,
`FILTER_AUTH_PROBE.json`, `FILTER_CONTROL_PROBE.json`.
