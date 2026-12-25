# QA_IMPORT_COMMAND_CANDIDATE — comando futuro, con guard de destino

```text
QA_IMPORT_COMMAND_READY = YES_SPEC_GUARDED / NO_REMOTE_EXECUTOR
IMPORT_EXECUTED         = NO
TARGET_REF_PERMITIDO    = lbabocnkvdxjuddbaarn
TARGET_REF_PROHIBIDO    = uvggszuvxdrdbaaedqyr  (PRODUCTION)
```

> **No existe un ejecutor remoto aprobado.** Este documento es una
> especificación del comando futuro, no un comando ejecutable. El runner R2 es
> local-only: incluso su `--execute` sólo escribe un recibo local y no puede
> importar a QA. CIAN no ejecuta este comando.

---

## 1 · Guard obligatorio de destino

Cualquier ejecutor futuro debe empezar con este bloque. Si falla, **aborta**:

```bash
#!/usr/bin/env bash
set -euo pipefail

QA_REF="lbabocnkvdxjuddbaarn"
PRODUCTION_REF="uvggszuvxdrdbaaedqyr"

: "${TARGET_REF:?ABORT: TARGET_REF no definido}"
: "${BATCH_ID:?ABORT: BATCH_ID no definido}"
: "${SUPABASE_URL:?ABORT: SUPABASE_URL no definido}"

if [[ "$TARGET_REF" == "$PRODUCTION_REF" ]]; then
  echo "ABORT: ref de PRODUCTION rechazado explícitamente ($PRODUCTION_REF)"
  exit 78
fi

if [[ "$TARGET_REF" != "$QA_REF" ]]; then
  echo "ABORT: TARGET_REF distinto de QA ($TARGET_REF != $QA_REF)"
  exit 78
fi

if [[ "$SUPABASE_URL" != "https://${QA_REF}.supabase.co" ]]; then
  echo "ABORT: SUPABASE_URL no corresponde a QA"
  exit 78
fi

echo "OK: destino QA verificado ($QA_REF), batch=$BATCH_ID"
```

Reglas duras:

1. `TARGET_REF != lbabocnkvdxjuddbaarn` → **abortar**.
2. `TARGET_REF == uvggszuvxdrdbaaedqyr` → **abortar siempre** (Production).
3. `SUPABASE_URL` debe ser exactamente `https://lbabocnkvdxjuddbaarn.supabase.co`.
4. Nunca aceptar `ref` por default, archivo no verificado o variable vacía.

---

## 2 · Preflight obligatorio (todo debe pasar)

```text
[ ] REMOTE_QA_FOUNDATION == CERTIFIED_CLEAN        (hoy: REMOTE_QA_REPAIR_PENDING → BLOQUEADO)
[ ] RESULTADO_REPARACION entregado por MORADO
[ ] fixtures-r1* = 0, import_ledger vacío, schema reconciliado
[ ] autorización explícita del owner para importar Principal500
[ ] ejecutor remoto aprobado en gate separado
[ ] sha256(CANONICAL_TO_RUNNER_ADAPTER.mjs) == f536bf9c…918d
[ ] sha256(runner-input.chat.principal500.json) == 1ef47991…2368
[ ] sha256(runner-input.opin.empty.json) == 37517e5f…b570
[ ] sha256(scripts/v2-chat-opin-migration-runner.mjs) == c9fc8a3e…ac2
[ ] --validate local: 500 source / 500 import / 0 quarantine / 0 duplicates / 33 replies
[ ] snapshot PRE de conteos por sala, OPIN, ledger y profiles
[ ] batch_id definido y único (recomendado: principal500-qa-r2-YYYYMMDD-HHmm)
[ ] ventana de ejecución y responsable de rollback definidos
```

Si cualquier punto falla → **no ejecutar**.

---

## 3 · Forma del comando candidato (NO ejecutable hoy)

```bash
# NO EXISTE TODAVÍA: scripts/v2-qa-import-executor.mjs
# Este bloque documenta la interfaz esperada. No inventar el ejecutor.

node scripts/v2-qa-import-executor.mjs \
  --target-ref "$TARGET_REF" \
  --batch-id   "$BATCH_ID" \
  --plan       <...>/run1/migration-plan.json \
  --chat-source <...>/final/runner-input.chat.principal500.json \
  --write-mode insert \
  --max-rows 500 \
  --dry-run
```

Comportamiento exigido al ejecutor futuro:

- Leer las 500 operaciones `chat:insert` del plan RUN 1.
- Escribir sólo `messages` con `room_id = principal`.
- `author_id = NULL`; `historical_author` desde `historical_author_snapshot`.
- `legacy_source` no nulo, `is_historical = true`, `legacy_message_id` único.
- `import_batch = $BATCH_ID`, `imported_at` UTC.
- Resolver `reply_to_id` de las 33 respuestas dentro del mismo batch.
- Escribir 500 filas en `import_ledger` con `payload_hash` (64 hex),
  `entity_type`, `legacy_id`, `import_batch`, `status`.
- No tocar `opin_posts` ni `opin_comments`.
- No crear usuarios, perfiles ni UUIDs.
- Idempotencia por `chat:messages:<legacy_message_id>`: segunda pasada con
  `NEW_INSERTS_RUN2 = 0`.
- Abortar ante cualquier guard fallido.

El runner local **no** cumple este rol:

```text
runner --execute  ->  escribe un recibo LOCAL con guards
                      NO abre Supabase, NO importa a QA
```

---

## 4 · Estado actual

```text
QA_IMPORT_COMMAND_READY = YES_SPEC_GUARDED / NO_REMOTE_EXECUTOR
BLOCKED_BY              = REMOTE_QA_FOUNDATION_NOT_CERTIFIED
IMPORT_EXECUTED         = NO
SQL_EXECUTED            = NO
QA_CHANGED              = NO
PRODUCTION_CHANGED      = NO
```

**STOP.** No ejecutar. La precondición remota no está certificada.
