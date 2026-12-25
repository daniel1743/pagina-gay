# RUNNER READINESS

Gate: `V2_PRINCIPAL500_OPIN_CONTINUATION_READINESS_R1`

Runner: `scripts/v2-chat-opin-migration-runner.mjs` (269 lineas)
SHA-256: `c9fc8a3ec102fb0461a2f122c12e695ed7eac18ad5c350f158e856a212729ac2`
Version declarada: `V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2`

## 1. Offline por construccion

Imports (`:8-10`): `node:fs`, `node:path`, `node:crypto`. **No** importa Firebase, Supabase, cliente HTTP, `child_process` ni ejecutor SQL. `--execute` solo escribe `local-execution-receipt.json` en disco (`:264`). No existe ruta de mutacion remota.

Guardas de `--execute` (`:260`): exige `--allow-local-execute`, `--owner-authorized` y `--environment LOCAL|QA`; `PRODUCTION` esta prohibido por lista blanca.

## 2. Modos ejecutados en este gate

| Modo | Ejecutado | Resultado mecanico | Resultado semantico |
|---|---|---|---|
| `--self-test` | SI | exit 0 · T01–T14 **14/14 PASS** | PASS |
| `--validate` | SI | exit 0 · reporte emitido sin escribir archivos | **FAIL**: 0/1183 importables |
| `--dry-run` | SI | exit 0 · resumen sin escritura | **FAIL**: 0/1183 importables |
| `--plan` | SI | exit 0 · escribio plan en directorio temporal, borrado despues | **FAIL**: 0/1183 importables |
| `--execute` | **NO** | — | `NOT_RUN` |

Entradas usadas: los dos exports canonicos (`principal500_export.json` SHA `4e00e755…1853`; `opin_historical_export_sanitized.json` SHA `2c3de2a8…019a`). Sin `--author-map`, sin `--existing-state`. La salida del plan se escribio solo en `%TEMP%` y se elimino al terminar; **nada se escribio en el directorio canonico ni en QA/Produccion**.

## 3. Resultado con los exports reales

```
source_rows=1183  rows_to_insert=0  quarantined=1183  duplicates=298
chat:     500 mensajes  -> 500 en cuarentena
opin:     256 posts     -> 256 en cuarentena
          427 comments  -> 427 en cuarentena
```

Distribucion exacta de errores (agregada del plan local, sin imprimir contenido):

| Dataset | Filas | Errores |
|---|---:|---|
| `chat` | 500 | `MISSING_ROOM_ID` ×500 |
| `opin_post` | 256 | `MISSING_LEGACY_ID` ×256 · `PII_UNSANITIZED` ×256 · `INVALID_STATUS` ×108 |
| `opin_comment` | 427 | `MISSING_PARENT_POST_ID` ×427 · `INVALID_CONTENT` ×427 · `DUPLICATE_LEGACY_ID` ×298 |

Hallazgo de PII: los 256 posts generan `explicit_field` en `$.contact_value` **aunque el valor esta vacio en los 256** (`contact_value` no vacio = 0). El runner marca por **nombre de clave** (`:17`, `:122`), no por valor.

## 4. Causa raiz: el contrato de campos no coincide

El runner fue escrito contra un esquema distinto del que producen los exports canonicos. Divergencias verificadas:

| # | Dato | Export canonico | Runner espera | Linea | Efecto |
|---:|---|---|---|---|---|
| 1 | Sala del chat | no hay campo `room` (la sala es implicita en `rooms/principal/messages`) | `roomId/room_id/room/chatId/chat_id/channelId` | `:162`, `:167` | 500/500 `MISSING_ROOM_ID` |
| 2 | ID de post | `legacy_doc_id` | lista sin `legacy_doc_id` (`:95`,`:97`) | `:95-99` | 256 `MISSING_LEGACY_ID`; IDs internos pasan a `row-N` |
| 3 | ID de comentario | `legacy_doc_id` + `legacy_post_id` (padre) | `legacy_post_id` se interpreta como **ID propio** | `:97` | 298 colisiones de clave idempotente (`opin:comments:<padre>`) |
| 4 | Padre de comentario | `legacy_post_id` | `legacyParentPostId/legacy_parent_post_id/parentPostId/parent_post_id/postId/post_id` | `:183` | 427 `MISSING_PARENT_POST_ID` |
| 5 | Texto de comentario | `comment` | `body/content/text/message` | `:183` | 427 `INVALID_CONTENT` |
| 6 | Estado de post | valores fuera del enum del runner | enum cerrado | `:176` | 108 `INVALID_STATUS` |
| 7 | Metodo de contacto | `contact_method` + `contact_value` vacio | `PII_KEY` incluye `contact_?value` | `:17`, `:122` | 256 falsos positivos de PII |

Consecuencia: **`RUNNER_VALIDATE`, `RUNNER_DRY_RUN` y `RUNNER_PLAN` funcionan como CLI pero rechazan el 100% del corpus real.** Ningun dato se pierde: todo queda en cuarentena, no se importa nada.

## 5. Adapter observado (artefacto externo, NO ejecutado por este gate)

A las 19:19 locales aparecio en el directorio canonico `canonical_to_runner_adapter.mjs` (2.467 B, SHA `b7bf00d5…d828`) junto con `runner-input.chat.principal500.json` y `runner-input.opin.sanitized.json`, y una carpeta `.migration-runs-r2/`. Fueron producidos por un proceso concurrente, no por este gate. **No se ejecuto ni se certifico ese adapter**; solo se leyeron los resumenes de sus dos corridas ya existentes (sin contenido):

| Corrida | source_rows | insert | update | quarantined | duplicates |
|---|---:|---:|---:|---:|---:|
| `run1` (sin estado previo) | 1183 | 1182 | 0 | 1 | 0 |
| `run2` (con `existing-state.after-run1.json`, 1182 filas) | 1183 | 0 | 1182 | 1 | 0 |

- La unica fila en cuarentena es **1 post OPIN con `INVALID_STATUS`** (valor de estado fuera del enum del runner, `:176`). Es una decision de contenido, no un defecto de parseo.
- `run2` demuestra **idempotencia practica**: las mismas 1182 filas pasan de `insert` a `update` sin duplicarse.
- `mapped_registered_authors = 0` y `legacy_unowned = 1183` en ambas corridas: **no se suministro `--author-map`**. Los 184 mensajes de autores registrados quedarian como `LEGACY_UNOWNED` hasta que exista el mapa Firebase UID → UUID Supabase.

El adapter **no forma parte del paquete de release** y no tiene hash registrado en ningun manifiesto del repositorio. Adoptarlo exige decision de owner y prueba propia.

## 6. Propiedades verificadas en el codigo

| Propiedad | Evidencia | Estado |
|---|---|---|
| Claves idempotentes | `:157` `chat:messages:<id>`, `:174` `opin:posts:<id>`, `:183` `opin:comments:<id>` | PASS |
| Deteccion de duplicados | `:190-192` | PASS |
| Remapeo tardio (linkage) | `:195` `update_linkage` cuando habia `author_id` nulo; T04 | PASS |
| Snapshot historico de autor | `:130-134`, `:157`; solo display name, identidad, avatar determinista | PASS |
| Sin cuentas falsas | `:212` `creates_user:false`; autores anonimos con `author_id:null` | PASS |
| Timestamps | `:100-106` acepta ISO, epoch, `{seconds,nanoseconds}` | PASS |
| Replies | `:163`, `:193`; resueltas solo si el destino existe | PASS |
| Media | `:164-166` referencia conservada, `MEDIA_PENDING_OR_UNAVAILABLE` | PASS |
| Exclusion de cuarentena del export | El runner no lee `quarantine`; solo `posts` y `comments` | PASS |
| Solo sala principal | `:167` `WRONG_ROOM` | PASS |

## 7. Veredicto del runner

`RUNNER_READY = NO`
`RUNNER_SCHEMA_ADAPTER_REQUIRED = YES`

El runner es seguro (no puede tocar remoto), pero **no consume los exports canonicos**. Falta una de dos cosas, y ambas requieren decision de owner:

1. extender el runner para aceptar `legacy_doc_id`, `comment`, `legacy_post_id` como padre, sala implicita `principal`, `contact_method`/`contact_value` vacio y el enum real de estados; o
2. adoptar formalmente un adapter `canonical → runner`, versionado, con hash y pruebas propias.

Ninguna de las dos se implemento en este gate (prohibido modificar codigo).
