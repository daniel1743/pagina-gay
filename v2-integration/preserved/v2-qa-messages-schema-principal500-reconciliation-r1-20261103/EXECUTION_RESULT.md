# EXECUTION_RESULT

## Estado

```text
STATE = EXECUTED_BY_OWNER
CHANNEL = QA_SQL_EDITOR
TARGET_REF = lbabocnkvdxjuddbaarn
EXECUTIONS = 1
```

El Owner ejecutó **una sola vez** `QA_SCHEMA_REPAIR_CANDIDATE.sql` en el SQL
Editor del proyecto QA `lbabocnkvdxjuddbaarn`, y después ejecutó
`QA_SCHEMA_REPAIR_VERIFIER.sql`. El agente **no** re-ejecutó ni el candidato ni
el verifier.

## Salida real del candidato

Texto entregado por el Owner:

```text
Éxito. No se devolvió ninguna fila.
```

Interpretación: el candidato termina en bloques `DO $$ ... $$` con
`RAISE NOTICE`; el SQL Editor no devuelve filas de resultado, por lo que
"Éxito. No se devolvió ninguna fila" es la salida esperada de un `COMMIT`
correcto. Los `NOTICE` pueden no mostrarse según el cliente; la prueba real es
el verifier posterior, que pasó completo.

## Salida real del verifier (verbatim del Owner)

```text
1  messages_client_id_column                    PASS   text, nullable=YES
2  messages_edited_at_column                    PASS   timestamp with time zone, nullable=YES
3  messages_is_historical_absent                PASS   absent_as_required
4  messages_client_id_check                     PASS
5  messages_room_author_client_uidx             PASS
6  foundation_messages_columns                  PASS   expected 4/4 legacy columns
7  foundation_opin_columns                      PASS   expected 4/4 opin columns
8  qa_marker_onboarding_completions             PASS   QA marker
9  production_marker_auth_identity_links_absent PASS   must be absent on QA

10 messages_total                               INFO   0
11 messages_principal_total                     INFO   0
12 profiles_total                               INFO   36
13 opin_posts_total                             INFO   0
14 opin_comments_total                          INFO   0
15 client_id_non_null                           INFO   0
16 edited_at_non_null                           INFO   0

17 duplicate_client_keys                        PASS   expected 0
```

## Validación contra el contrato del verifier

Se comparó la salida con `QA_SCHEMA_REPAIR_VERIFIER.sql`
(SHA-256 `3a3b85408961aa04c1ba6b9eefd259644e8a72aacba3254f77bcfef8dbbbe0f1`):

| Check | Esperado | Recibido | Coincide |
|---|---|---|---|
| 1 `messages_client_id_column` | PASS | PASS | SI |
| 2 `messages_edited_at_column` | PASS | PASS | SI |
| 3 `messages_is_historical_absent` | PASS | PASS | SI |
| 4 `messages_client_id_check` | PASS | PASS | SI |
| 5 `messages_room_author_client_uidx` | PASS | PASS | SI |
| 6 `foundation_messages_columns` | PASS | PASS | SI |
| 7 `foundation_opin_columns` | PASS | PASS | SI |
| 8 `qa_marker_onboarding_completions` | PASS | PASS | SI |
| 9 `production_marker_auth_identity_links_absent` | PASS | PASS | SI |
| 10 `messages_total` | INFO | INFO 0 | SI |
| 11 `messages_principal_total` | INFO | INFO 0 | SI |
| 12 `profiles_total` | INFO | INFO 36 | SI |
| 13 `opin_posts_total` | INFO | INFO 0 | SI |
| 14 `opin_comments_total` | INFO | INFO 0 | SI |
| 15 `client_id_non_null` | INFO | INFO 0 | SI |
| 16 `edited_at_non_null` | INFO | INFO 0 | SI |
| 17 `duplicate_client_keys` | PASS | PASS (expected 0) | SI |

```text
FAIL_COUNT = 0
CHECK_COUNT = 17
```

## Corroboración read-only del agente (PostgREST)

Sin ejecutar SQL y sin mutar nada, contra
`https://lbabocnkvdxjuddbaarn.supabase.co`:

```text
OpenAPI messages columns = 19 (contrato canónico completo)
PROBE client_id      -> HTTP 200
PROBE edited_at      -> HTTP 200
PROBE is_historical  -> HTTP 400, PostgreSQL 42703 (absent, correcto)

messages total              = 0
messages room_id='principal'= 0
profiles                    = 36
opin_posts                  = 0
opin_comments               = 0
```

Esto corrobora de forma independiente el PASS del verifier para schema y
conteos. Las constraints e índices (checks 4 y 5) no son visibles por
PostgREST; la evidencia autoritativa es la salida del verifier del Owner.

## Cambios de datos

```text
DATA_ROWS_CHANGED          = 0
PRINCIPAL_MESSAGES_CHANGED = 0
PROFILES_CHANGED           = 0
OPIN_CHANGED               = 0
```

Las dos columnas son nullables, sin default, sin backfill: las 0 filas
existentes no se reescribieron.

## No ejecutado

- `QA_SCHEMA_REPAIR_CANDIDATE.sql`: segunda ejecución = **NO**.
- `QA_SCHEMA_REPAIR_ROLLBACK.sql`: **NO** (no fue necesario).
- `messages.is_historical`: **NO añadida**.
- Ninguna operación en Production, deploy ni push.
