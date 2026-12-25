# REACTIONS FAIL-SOFT RESULTS

**Gate:** `V2_PRINCIPAL_CANONICAL_RUNTIME_QA_CONSUMPTION_CERTIFICATION_R1`
**Requirement:** the MVP must not depend on `message_reactions`; base messages
must survive without the table; the table must not be created.

## 1. Result

```text
BASE_MESSAGES_PRESERVED_WITHOUT_REACTIONS = YES
ROOM_EMPTY_DUE_TO_REACTIONS               = NO
MESSAGE_REACTIONS_TABLE_CREATED           = NO
RUNTIME_DEPENDS_ON_MESSAGE_REACTIONS      = NO
```

## 2. Runtime audit

`grep -rn message_reactions` over the files that can execute in the V2 path:

```text
v2-integration/approved/src/v2/rooms-ports.ts      0
v2-integration/approved/src/v2/supabase-rest.ts    0
v2-integration/approved/src/v2/runtime.tsx         0
v2-integration/approved/src/contracts/capabilities.json 0
```

`capabilities.json` exposes no reaction operation. `rooms-ports.ts` has no
reaction hydration read: the read path is `rooms`, `is_eligible`, `messages`
and `person_card`. `message_reactions` is never queried.

A single textual occurrence exists in the canonical test suite:

```text
approved/src/test/principal-consumption-nav-repair.test.tsx:167
  GAP-01: Reactions fail-soft preserva mensajes base cuando message_reactions no existe
```

That test asserts the prepared verifier's read-only
`REACTIONS_FAIL_SOFT` check (`BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE`).
It is a test-side assertion about absence of dependency; it is not a runtime
read, import or table access. See `NAV_AND_REACTIONS_SOURCE_AUDIT_RAW.txt`.

## 3. Live QA proof

```text
messages before traversal = 500
messages after traversal  = 500
replies before            = 33
replies after             = 33
```

`rooms.listMessages` returned all 500 rows with no reaction table involved.
The room is not empty; base messages are fully preserved. No table, column,
row or RPC was created or invoked for reactions.

## 4. Safety

```text
table_creations = 0
message_writes  = 0
sql_executed    = NO
remote_writes   = 0
```

Raw evidence: `QA_RUNTIME_TRAVERSAL_RAW.json` (`reactions` block) and
`NAV_AND_REACTIONS_SOURCE_AUDIT_RAW.txt`.
