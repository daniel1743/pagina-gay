# REMOTE QA DEPENDENCIES

Gate: `V2_PRINCIPAL500_OPIN_CONTINUATION_READINESS_R1`

## Estado registrado (exacto)

```
REMOTE_QA_FOUNDATION = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING
```

- **LOCAL_REPAIRED_CLEAN**: la reparacion de chat/OPIN esta probada solo en el cluster local. Paquete: `preserved/qa-chat-opin-migration-foundation-r1-20261031/` (APPLY, FIXTURES, PROOFS, REPAIR_ONEPASTE, ROLLBACK, VERIFIER_READ_ONLY y 32 evidencias `00`–`31`).
- **REMOTE_QA_REPAIR_PENDING**: la misma reparacion **no** se aplico ni se certifico en el proyecto QA `lbabocnkvdxjuddbaarn`.

Esto **no** equivale a QA certificado. No se declara `QA_CERTIFIED` en ningun punto de este paquete.

## Evidencia remota existente (solo lectura, ya registrada)

`preserved/qa-chat-opin-migration-foundation-r1-20261031/evidence/21_remote_qa_fixture_uuid_preflight.log`:

```
opin_posts       http=200
opin_comments    http=404
import_ledger    http=404
--- messages columns in OpenAPI ---
columns = 11
author_id, content, created_at, deleted_at, id, media_bucket, media_mime, media_path, media_size, message_type, room_id
```

Lectura directa:

| Objeto QA | Estado observado |
|---|---|
| `opin_posts` | existe (HTTP 200) |
| `opin_comments` | **no existe** (HTTP 404) |
| `import_ledger` | **no existe** (HTTP 404) |
| `messages` | existe con 11 columnas; **ninguna columna de idempotencia/legacy** |

`evidence/20_remote_qa_channel_probe.log` solo registra resolucion DNS y hosts de pooler; no prueba estado de esquema.

## Dependencias nombradas antes de cualquier `--execute`

| # | Dependencia | Por que bloquea | Estado |
|---:|---|---|---|
| D1 | `opin_comments` creada en QA | sin tabla destino, los 427 comentarios no tienen donde escribirse | `PENDING` |
| D2 | `import_ledger` creada en QA | las claves `chat:messages:*`, `opin:posts:*`, `opin:comments:*` no tienen ledger remoto; sin el no hay idempotencia ni remapeo tardio | `PENDING` |
| D3 | Columnas de linaje en `messages` (`legacy_message_id`, `legacy_author_uid`) | el `messages` actual (11 columnas) no conserva el ID legacy; sin el, la clave idempotente no puede persistirse | `PENDING` |
| D4 | Reparacion chat/OPIN aplicada y verificada en QA remoto | el estado es `REMOTE_QA_REPAIR_PENDING` | `PENDING` |
| D5 | Mapa de autores Firebase UID → UUID Supabase | sin `--author-map`, 1183/1183 filas quedan `LEGACY_UNOWNED`; los 184 mensajes de autores registrados perderian el vinculo | `MISSING` |
| D6 | Runner capaz de consumir los exports canonicos (o adapter certificado) | ver `RUNNER_READINESS.md`; hoy 0/1183 importables | `PENDING` |
| D7 | Reconciliacion del delta OPIN vivo (3 posts / 14 comentarios) | el corpus migrado seria el baseline del 2026-10-16, no el total vivo | `PENDING` |
| D8 | Ventana QA autorizada por el owner | no hay autorizacion registrada para mutar QA | `PENDING` |

## Lo que este gate NO hizo

- No ejecuto SQL (ni local, ni QA, ni Produccion).
- No aplico `QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql` ni `REPAIR_ONEPASTE`.
- No consulto el proyecto QA.
- No ejecuto `--execute` en ninguna forma.
- No declaro certificacion remota.

## Orden minimo sugerido (futuro, fuera de este gate)

1. Owner autoriza ventana QA.
2. Aplicar foundation en QA (APPLY + reparacion) y correr el verificador read-only; guardar evidencia.
3. Resolver D6 (runner o adapter certificado) y D5 (author map).
4. `--validate` debe dar `quarantined=0` (o solo la fila de estado invalido decidida por owner) **antes** de pensar en `--execute`.
5. `--plan`, revision del plan, y solo entonces la ventana de escritura.

Ningun paso de esta lista se ejecuto.
