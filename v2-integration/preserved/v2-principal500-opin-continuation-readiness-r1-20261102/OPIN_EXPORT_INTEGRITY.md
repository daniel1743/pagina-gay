# OPIN EXPORT INTEGRITY

Gate: `V2_PRINCIPAL500_OPIN_CONTINUATION_READINESS_R1`

Archivo: `chactivo_legacy_exports_R1/opin_historical_export_sanitized.json`
Tamanio: 462.535 B · mtime 2026-10-31 17:32:10 (sin cambios durante el gate)

## Integridad

| Comprobacion | Esperado | Obtenido | Resultado |
|---|---|---|---|
| SHA-256 | `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a` | idem | **MATCH** |
| JSON parseable | si | si | PASS |
| Claves raiz | `posts`,`comments`,`meta`,`stats`,`quarantine` | idem | PASS |
| Forma de items | 1 sola forma por coleccion | 1 sola forma en cada una | PASS |

`OPIN_EXPORT_INTEGRITY = OK`. No hubo `OPIN_EXPORT_INTEGRITY_MISMATCH`. El archivo **no fue modificado** (mismo SHA y mismo mtime antes y despues de la validacion).

## Conteos

| Metrica | Esperado (brief) | Obtenido | Resultado |
|---|---:|---:|---|
| Posts | 256 | **256** | PASS |
| Comments | 427 | **427** | PASS |
| PII redactada (items) | 28 | **28** | PASS |
| En cuarentena (total) | 43 | **43** (8 posts + 35 comments) | PASS |

Desglose de `stats`: `posts_total_in_dump=264`, `posts_selected=256`, `posts_quarantined=8`; `comments_total_in_dump=462`, `comments_selected=427`, `comments_quarantined=35`; `pii_redacted_items=28`, `pii_redacted_occurrences=28`; autores distintos 214 (posts) y 160 (comments).

## Integridad referencial y de identidad

| Comprobacion | Resultado |
|---|---|
| `legacy_doc_id` unicos en posts | 256/256 |
| `legacy_doc_id` unicos en comments | 427/427 |
| `legacy_post_id` de comments que resuelve a un post seleccionado | 427/427 (0 huerfanos) |
| Items con `legacy_author_uid` | 256/256 posts · 427/427 comments |
| `author_snapshot_only` | 256/256 posts |
| `profile_clickable=true` | 0 (correcto: ningun autor anonimo es clickeable) |
| `contact_value` no vacio | 0 |
| `contact_method` no vacio | 12 (etiqueta de metodo, no dato de contacto) |
| `avatar_snapshot` no vacio | 0 en posts (el campo `avatar_data_uri_dropped` documenta el descarte) |

## PII

- 28 items con `pii_redactions > 0`; suma de ocurrencias = 28. Coincide con `stats.pii_redacted_items`.
- `[REDACTED_PHONE]` aparece 29 veces en el archivo: 28 en contenido redactado + 1 en `meta.sanitization.replacement` (la definicion del propio marcador). Consistente.
- Patrones residuales de telefono chileno (`+56 9 XXXX XXXX` y variantes): **0**.
- Patrones residuales de email: **0**.
- Campos con listas de UID (`likedBy`, `reactions`) y `contactValue`: eliminados por sanitizacion. Se conservan solo agregados (`like_count`, `comment_count`, `reaction_counts`).

## Secretos

Escaneo del texto completo (conteo de coincidencias, sin imprimir valores):

| Patron | Coincidencias |
|---|---:|
| JWT con forma `eyJ…` | 0 |
| Bloque `-----BEGIN … PRIVATE KEY-----` | 0 |
| API key Firebase `AIza…` | 0 |
| Literal `service_role` | 0 |
| Token Supabase `sbp_…` | 0 |
| Cabecera `Bearer …` | 0 |
| Identificador de proyecto `chat-gay-3016f` | 1 (`meta.source_project`, identificador publico de proyecto, no credencial) |

`SECRETS_IN_EXPORT = NONE_FOUND`.

## Delta vivo pendiente (no resuelto en este gate)

`meta.source_mode = REPO_DUMP_BASELINE`, `source_dump_date = 2026-10-16`, `firestore_reads_used = 0`.

`meta.live_delta_pending` declara: ultimo censo vivo 267 posts / 476 comments contra baseline 264 / 462 → **3 posts y 14 comentarios sin reconciliar**. La causa registrada es el 429 del 2026-10-31. Este gate **no** intento medir ni cerrar ese delta.

Las cifras 256/427 son del **baseline sanitizado**, no del total vivo. Cualquier afirmacion de "corpus OPIN completo" debe esperar la reconciliacion del delta.
