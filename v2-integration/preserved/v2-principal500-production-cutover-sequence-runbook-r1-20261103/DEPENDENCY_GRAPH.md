# DEPENDENCY GRAPH

**Gate:** `V2_PRINCIPAL500_PRODUCTION_CUTOVER_SEQUENCE_RUNBOOK_R1`
**Mode:** documentation only.

## 1. Import graph

```text
[Frozen corpus hashes]
  adapter f536...918d
  chat   1ef4...2368
  opin   3751...b570
  plan   8a8a...5aa2
        |
        v
[Read-only precheck] --> [RUN1: FIRST_AUTHORIZED_RUN]
        |                        |
        |                        v
        |                 [Verifier 31/31]
        |                        |
        |                        v
        |                 [RUN2: AUTHORIZED_IDEMPOTENCY_RERUN]
        |                        |
        |                        v
        |                 [Final verifier 31/31]
        |                        |
        v                        v
[Owner authorization]     [APPLICATION_SMOKE]
[Technical certificates]        ^
                                |
                     [Application repair + certification]
                     [Realtime filtered contract]
```

Solid ordering rule:

```text
precheck -> RUN1 -> verifier -> RUN2 -> final verifier -> application smoke
```

## 2. Schema graph

```text
[Catalog capture]
   |
   +--> [M01 rooms.is_public] --> [Principal room visibility]
   |
   +--> [M02 legacy_source + historical_author]
   |          |
   |          +--> NAMED GAP: legacy_message_id
   |          +--> NAMED GAP: import_batch
   |          +--> NAMED GAP: imported_at
   |
   +--> NAMED GAP: public.import_ledger
   |
   v
[MESSAGES_SCHEMA_COMPATIBLE = COMPATIBLE]
[PRODUCTION_SCHEMA_CERTIFIED = CERTIFIED]
   |
   v
[Import precheck]
```

The schema step is not closed. `M02` explicitly does not add the three columns
that the Production contract requires. No existing Production artifact creates
`public.import_ledger`.

## 3. Security graph

```text
[Catalog capture]
   |
   v
[PRODUCTION_RLS_GRANTS_CANDIDATE.sql]
   |
   v
[PRODUCTION_RLS_GRANTS_VERIFIER_READONLY.sql]
   |
   v
[PRODUCTION_RLS_GRANTS_CERTIFIED]
   |
   v
[Principal room operational]
   |
   v
[Import precheck]
```

Security is a contractual precondition of the import even though the executor
uses a service-role transport. The certificate is required by
`PRODUCTION_DEPENDENCIES.md`.

## 4. Realtime graph

```text
[M01 rooms.is_public] --> [P04 RLS/grants] --> [P05 publication adds messages]
                                                    |
                                                    v
                                       [Realtime filtered contract]
                                                    |
                                                    v
                                        [APPLICATION_SMOKE / DEPLOY]

[Principal500 import]  -. no dependency .->  [Realtime publication]
```

Realtime is **not** a predecessor of the import. It is a predecessor of
application smoke and deploy. See `REALTIME_ORDERING.md`.

## 5. Application graph

```text
[ANTI GRAVITY repair report]
   |
   v
[CIAN independent certification]
   |
   +--> 4/4 verifier PASS
   +--> QA read-only traversal 500/500, 33/33
   |
   v
[PRINCIPAL_APPLICATION_CONSUMPTION_CERTIFIED]
   |
   v
[APPLICATION_SMOKE] -> [V2 deploy] -> [public switch]
```

Application certification does **not** invalidate the QA import. It is a
consumer dependency, not a data-import dependency.

## 6. Release / public switch graph

```text
[G0 freeze readiness] --> [release manifest] --> [V2 deploy] --> [DNS] --> [public traffic]

[Principal500 import]  -X->  [V2 deploy]  (no authorization edge)
[Principal500 import]  -X->  [DNS]        (no authorization edge)
[Principal500 import]  -X->  [public traffic] (no authorization edge)
```

G0 blockers currently open: `G0-B1 ACTIVE_WRITERS`, `G0-B2
CANONICAL_TREE_NOT_PROTECTED`, `G0-B3 CAPABILITIES`, `G0-B5
FINAL_SUITE_NOT_MEASURED`. These are release blockers, not import blockers.

## 7. Dependency matrix summary

| Dependency | Import blocker? | App smoke/deploy blocker? | Current state |
|---|---|---|---|
| Frozen source hashes | YES | YES | `MATCH` |
| Owner authorization | YES | YES | `OPEN` (template not authorized) |
| `PRODUCTION_SCHEMA_CERTIFIED` | YES | YES | `OPEN` |
| `MESSAGES_SCHEMA_COMPATIBLE` | YES | YES | `OPEN`; named gaps |
| `public.import_ledger` | YES | YES | `NOT_EXPOSED / NO CANDIDATE` |
| `PRODUCTION_RLS_GRANTS_CERTIFIED` | YES (contract) | YES | `OPEN`; candidate not executed |
| `PRINCIPAL_PRODUCTION_OPERATIONAL_CERTIFIED` | YES | YES | `OPEN`; M01 not applied |
| `PRODUCTION_CATALOG_CAPTURED` | YES | YES | `OPEN` |
| Realtime publication membership | NO | YES | `OPEN`; candidate not executed |
| Realtime filtered subscription | NO | YES | `CERTIFIED` in QA (`rtrecert-20261103-fdbc94`, 35/35); Production publication not executed |
| Application consumption | NO | YES | `PENDING` |
| G0 freeze | NO | YES | `STILL_OPEN` |
| Public switch authorization | NO | YES | `NOT_PART_OF_IMPORT` |
