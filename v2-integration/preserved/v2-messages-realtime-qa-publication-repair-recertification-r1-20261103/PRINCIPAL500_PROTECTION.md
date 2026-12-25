# PRINCIPAL500 PROTECTION — antes / después

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Batch canónico:** `principal500-qa-retry-r1-20261103-1210`
**Sala:** `principal`

---

## 1. Invariantes exigidos

```text
PRINCIPAL500_ROWS         = 500
PRINCIPAL500_DUPLICATES   = 0
PRINCIPAL500_REPLIES      = 33
```

## 2. Verificación en cuatro puntos

| Punto | Filas | Replies | Duplicados legacy | Fuente |
|---|---:|---:|---:|---|
| Snapshot BEFORE (pre-gate) | 500 | 33 | 0 | `SNAPSHOT_BEFORE.json` |
| Verifier PRE (Owner) | 500 | 33 | 0 | reporte del Owner |
| Verifier POST-repair (Owner) | 500 | 33 | 0 | reporte del Owner |
| Snapshot AFTER (post-corridas) | 500 | 33 | 0 | `SNAPSHOT_AFTER.json` |

## 3. Prueba de identidad de filas

No basta el conteo: se compararon los **500 ids** de mensajes antes y después.

```text
before_ids                = 500
after_ids                 = 500
identical_order_and_ids   = true
```

Los 500 registros del batch son exactamente los mismos, en el mismo orden, con
los mismos ids. Ningún `UPDATE` del harness tocó una fila histórica: las
escrituras de actualización se aplicaron a los fixtures sintéticos
`45ff77dd-5be1-433f-ad3c-7a4d916068ba` y
`56184ce1-cd8e-425a-a5a5-93473c3584cd` (corrida certificada), ambas eliminadas;
la corrida diagnóstica sin filtro usó
`b9680a7d-2785-4911-bcdd-e46e36f056a8` y
`41a27e40-68db-4f4e-b3fe-1c8c9dce6df8`, también eliminadas.

## 4. Integridad global (snapshot before → after)

| Tabla | Before | After | Delta |
|---|---:|---:|---:|
| `messages` | 500 | 500 | 0 |
| `profiles` | 36 | 36 | 0 |
| `rooms` | 7 | 7 | 0 |
| `opin_posts` | 0 | 0 | 0 |
| `opin_comments` | 0 | 0 | 0 |
| `import_ledger` | 500 | 500 | 0 |
| `onboarding_completions` | 30 | 30 | 0 |
| `profile_photo_versions` | 66 | 66 | 0 |
| `reports` | 2 | 2 | 0 |
| `private_messages` | 11 | 11 | 0 |
| `notifications` | 23 | 23 | 0 |

Delta total: **0** en todas las tablas observadas.

## 5. Resultado

```text
PRINCIPAL500_PROTECTED = PASS
```

La reparación de publicación y las corridas de recertificación no alteraron la
historia importada ni el resto de los datos QA.
