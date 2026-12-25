# VALIDATE_PRINCIPAL_ONLY — validación mecánica

```bash
node scripts/v2-chat-opin-migration-runner.mjs --validate \
  --chat <...>/principal_only_runbook_r2/final/runner-input.chat.principal500.json \
  --opin <...>/principal_only_runbook_r2/final/runner-input.opin.empty.json
```

Salida guardada (fuera de Git): `principal_only_runbook_r2/validate.json`
SHA-256 `abeddb4cf96bc3a7f1443a66ee2bbbe919a936b67e075664635a590790625bf4`.

---

## 1 · Conteos

```json
{
  "source_rows": 500,
  "rows_to_insert": 500,
  "rows_to_update": 0,
  "linkage_updates": 0,
  "duplicates": 0,
  "quarantined": 0,
  "deferred": 0,
  "unmapped_authors": 500,
  "invalid_rows": 0
}
```

## 2 · Chat

```json
{
  "source_messages": 500,
  "importable": 500,
  "mapped_registered_authors": 0,
  "legacy_unowned_authors": 201,
  "replies": 33,
  "unresolved_replies": 0,
  "media_references": 0,
  "quarantined": 0,
  "duplicates": 0,
  "deferred": 0,
  "principal_only": true
}
```

## 3 · OPIN (vacío, no importado)

```json
{
  "posts": 0,
  "comments": 0,
  "mapped_registered_authors": 0,
  "legacy_unowned_authors": 0,
  "pii_findings": 0,
  "orphans": 0,
  "quarantined": 0,
  "duplicates": 0
}
```

## 4 · PII y autoría

```text
pii.enforced                = true
pii.passed                  = true
pii.findings_count          = 0
author.supplied_entries     = 0
author.creates_user         = false
author.preserves_snapshot   = true
author.mapped_registered_rows = 0
author.legacy_unowned_rows  = 500
```

## 5 · Inputs leídos

| Label | SHA-256 | Filas |
|---|---|---:|
| chat | `1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368` | 500 |
| opin | `37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570` | 0 |

---

## 6 · Contraste con lo esperado

| Comprobación | Esperado | Observado | Veredicto |
|---|---:|---:|---|
| `SOURCE_ROWS` | 500 | 500 | PASS |
| `IMPORTABLE_ROWS` | 500 | 500 | PASS |
| `QUARANTINED_ROWS` | 0 | 0 | PASS |
| `DUPLICATES` | 0 | 0 | PASS |
| `REPLIES` | 33 | 33 | PASS |
| `REPLIES_UNRESOLVED` | 0 | 0 | PASS |
| `ROOM` | principal | principal | PASS |
| `MAPPED_REGISTERED_AUTHORS` | 0 | 0 | PASS |
| `LEGACY_UNOWNED_ROWS` | 500 | 500 | PASS |
| `PII_FINDINGS` | 0 | 0 | PASS |
| `INVALID_ROWS` | 0 | 0 | PASS |
| `OPIN_POSTS` | 0 | 0 | PASS |
| `OPIN_COMMENTS` | 0 | 0 | PASS |

---

## 7 · Nota sobre el primer intento (501 / 1)

El primer `--validate` usó `{"posts": [], "comments": []}` como OPIN y devolvió
`source_rows = 501`, `quarantined = 1`. Causa: la fila fantasma de
`collectRows` descrita en `TRANSFORM_PRINCIPAL_ONLY.md` §3. Se cambió la entrada
a `[]` y el resultado pasó a `500 / 0`. El runner no se modificó.

**Ninguna de estas corridas escribió en QA ni en Production.**
