# CH-01 A5.2 — F1: BINDING DE AUTORIZACIÓN A CINCO ARTEFACTOS

```
modo:                 PREPARE_ONLY
ventana ejecutada:    NO
mutaciones remotas:   0
freeze activo:        NO
apply / rollback:     0 / 0
deploy/commit/push:   0 / 0 / 0
```

**Veredicto:** `READY_FOR_REFRESHED_CONTIGUOUS_WINDOW_AUTHORIZATION`

**Evidencia:** `CH01_A52_WINDOW_PREFLIGHT_REPORT.json` (generado por `--preflight-only`)

---

## 1. Hashes de los cinco artefactos (verificados antes de cualquier mutación)

| # | Artefacto | SHA-256 esperado = calculado | OK |
|---|---|---|---|
| HASH-01 | Migración `202608270040_ch01_legacy_schema_reconciliation.sql` | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` | ✅ |
| HASH-02 | Rollback `CH01_A52_ROLLBACK_PREVIEW.sql` | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` | ✅ |
| HASH-03 | Post manifest `CH01_A52_POST_STEP2_MANIFEST.json` | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` | ✅ |
| HASH-04 | Freeze `a52_freeze.sql` | `7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC` | ✅ |
| HASH-05 | Restore `a52_restore.sql` | `EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54` | ✅ |

`partial_match_allowed: false` · `timing: BEFORE_FIRST_REMOTE_MUTATION` · `mismatch_action: STOP`.

Además, el **snapshot ACL certificado** (`a52_freeze_snapshot.json`) se compara en caliente con
`--check`: `identical=true` (912 grants de tabla · 40 de función · 7 de schema). Si cambia, STOP.

---

## 2. Fresh state gate

| Requisito | Observado |
|---|---|
| `pre_state_diff` | **0** (10/10 secciones delta) |
| `freeze_active` | **false** (`--verify` exit 6) |
| `stale_marker_present` | **false** |
| `step2_applied` | **false** (`receipts=false`, `canonical_fn=false`, `deleted_at=false`) |
| `unexpected_active_writers` | **0** en 3 muestras (`active_writers=0`, `long_tx=0`) |

---

## 3. Default ACL fidelity gate (F1)

Comparación exacta contra `pg_default_acl` (owner `postgres`, schema `public`): **48/48**.

| objtype | roles | privilegios |
|---|---|---|
| `r` (tables) | `postgres`, `anon`, `authenticated`, `service_role` | INSERT, SELECT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN |
| `f` (functions) | los 4 | EXECUTE |
| `S` (sequences) | los 4 | USAGE, SELECT, UPDATE |

Cero extras y cero faltantes; cualquier desviación detiene la ventana (`DEFAULT_ACL_MISMATCH`).

---

## 4. Cambios del runner para esta vinculación

| Cambio | Efecto |
|---|---|
| Verificación de **5 hashes** al inicio | aborta antes de la primera mutación |
| Eliminada la regeneración (`--snapshot`) de la ventana | los artefactos certificados no se reescriben; se usa `--check` |
| Gate `--check` contra `a52_freeze_snapshot.json` | detecta drift de ACL desde la certificación |
| Gate `STEP2_ALREADY_APPLIED` | evita doble aplicación |
| Gate `DEFAULT_ACL_MISMATCH` | fija la fidelidad F1 en runtime |
| 3 muestras de writers (9 s) | cumple `writer_sampling.require_at_least: 3` |
| `--preflight-only` | ejecuta todos los gates sin mutar y emite informe |

---

## 5. Estado de la autorización

`authorization_received: false`. La recepción de este YAML **no** autoriza.

Frase requerida (sustituye cualquier anterior):

```
AUTORIZO CH-01 A5.2 — CONTIGUOUS WINDOW A
project_ref=uvggszuvxdrdbaaedqyr
migration_sha256=6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6
rollback_sha256=58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428
post_manifest_sha256=CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C
freeze_sha256=7F057BA0C11C17BCF473C39C78D9369A3EC35AF61D03BE9283FB3E22F87BFFCC
restore_sha256=EE881EFE9E8282D9E8C9DF180CA49093D9AE83E710ED4F67516D8E089B42DC54
mode=full-freeze window=15m deadline=8m single_file_psql=true
```

Con esa frase: `node scripts/ch01-a52-prod-window.mjs` (una sola ejecución).

---

## 6. Contadores de boundary

| Acción | Conteo |
|---|---|
| Mutaciones remotas | **0** |
| Freeze | **0** |
| Apply / rollback | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |
| Escrituras de artefactos tras la certificación | **0** |

Los únicos accesos remotos fueron lecturas: identidad, captura de catálogo, `pg_default_acl`,
`pg_stat_activity`.
