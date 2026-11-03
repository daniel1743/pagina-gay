
---

## 16. Seguimiento · REPAIR_ONEPASTE_MATERIALIZATION_R1 (2026-10-31)

### 16.1 El defecto que este gate corrige

El informe declaraba construido y certificado
`QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql`. **El archivo no
existía**: una búsqueda recursiva del repo no lo encontraba, porque nunca se
escribió. El bloque que lo declaraba se retiró del informe en cuanto se detectó;
con este gate el artefacto existe de verdad y su certificación es reproducible
desde los logs que se citan.

Nada de lo anterior cambia: el diagnóstico (§14), la reparación de fixtures
(§15) y los archivos certificados siguen siendo los mismos y sus SHA no se
movieron.

### 16.2 Qué se materializó

| campo | valor |
|---|---|
| `REPAIR_ONEPASTE_PATH` | `v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| `REPAIR_ONEPASTE_SHA256` | `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| `REPAIR_ONEPASTE_SIZE` | 77.886 bytes · 1.710 líneas |
| `TEST_PATH` (PowerShell `Test-Path -PathType Leaf`) | `True` |
| `FULL_PATH` (PowerShell `Get-Item`) | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\preserved\qa-chat-opin-migration-foundation-r1-20261031\QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| `Get-FileHash -Algorithm SHA256` | `E9F42067F4897679B959837E9F91C5630F639F63547A3E052893C18E9C11AC22` (idéntico a `sha256sum`) |

Pipeline exacto, en este orden:

```
GUARDA DE DESTINO Y ESTADO
→ FIXTURES REPARADO
→ PROOFS REPARADAS
→ VERIFIER_FINAL
→ FIXTURE CLEANUP
→ POST-CLEANUP VERIFIER
→ RESULTADO
```

Bloques embebidos, byte a byte, con su SHA en el marcador
(`REPAIR_ONEPASTE_EMBEDDED_SHA256.txt`, 3/3 MATCH):

| bloque | archivo fuente | SHA-256 |
|---|---|---|
| FIXTURES | `..._FIXTURES.sql` | `17400a667dbc11dfcfcc3dab3b5597d6ac2d5167ff69f49c18412979ef35cde1` |
| PROOFS | `..._PROOFS.sql` | `ad28f79d2bb1edfb2f00928345cfce78f9060894b734259d7122d25aa51ff2ec` |
| VERIFIER_FINAL | `..._VERIFIER_READ_ONLY.sql` | `fdd0db1a492f33455df7f2bbb11289aed62f04dba6cbafb80ab3d0145ebe5ab5` |

**No incluye APPLY** (la foundation ya está aplicada en QA: 17/15/14/11 columnas
medidas) y **no incluye VERIFIER_PRE** (no describe un estado previo y este
camino no toca esquema). El builder lo verifica y falla si aparece cualquiera de
los dos.

### 16.3 Guarda de estado (fail-closed)

Etapa 0, antes de escribir nada, aborta con `REPAIR_ABORT` si:

- falta `onboarding_completions` (destino que no es QA),
- existe `auth_identity_links` (parece Production),
- falta `onboarding_policy_receipts` (no es el modelo de elegibilidad de QA),
- falta `import_ledger` / `opin_comments` o alguna de las 4+4 columnas de APPLY,
- los conteos no son exactamente **mensajes 20 / posts 10 / comentarios 2 /
  ledger 32 / recibos 0**.

`REPAIR_GUARD_OK` sólo se emite con el estado esperado. No hay improvisación: si
QA cambia de estado, el archivo no hace nada.

### 16.4 Certificación local

Réplica desechable `qa_repair` en el clúster PG 17.11 local `127.0.0.1:55440`.
Estado reconstruido = APPLY + fixtures del gate **antiguo**: 20/10/2/32 filas,
0 recibos y `profiles.age_rule_version = '2026-10-28'` (el fixture viejo escribía
la versión de política en el campo de regla de edad), con U1 y U2 no elegibles.
Es el estado residual real que dejó la corrida del owner en QA.

| # | paso | esperado | medido | evidencia |
|---|---|---|---|---|
| 1 | reconstruir estado residual | 20/10/2/32/0 y U1 no elegible | 20/10/2/32/0, `is_eligible(U1)=f` | `evidence/28` |
| 2 | REPAIR ONEPASTE · guarda | `REPAIR_GUARD_OK` | `REPAIR_GUARD_OK (20/10/2/32/0)` | `evidence/29` |
| 3 | PROOFS | 19 pass / 0 fail | `R1_PROOFS_PASS: 19`, `fail=0` | `evidence/29` |
| 4 | VERIFIER_FINAL | 38 pass / 0 fail | `R1_VERIFY_PASS: 38 (0 SKIP)`, `fail=0` | `evidence/29` |
| 5 | FIXTURE CLEANUP | PASS, todo a cero | `comments=2 posts=10 messages=20 ledger=32 receipts=1 auth_users=2` | `evidence/29` |
| 6 | POST-CLEANUP | 24 pass / 0 fail | `pass=24 fail=0`, `FIXTURE_ROWS_REMAINING=0`, `FIXTURE_RECEIPTS_REMAINING=0` | `evidence/29`, `evidence/31` |
| 7 | `FINAL_VERDICT` | `..._REPAIRED_CLEAN` | `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIRED_CLEAN` | `evidence/29` |
| 8 | segunda ejecución sobre QA limpia | `REPAIR_ABORT` | `ERROR: REPAIR_ABORT: estado inesperado (messages=0, posts=0, comments=0, ledger=0, receipts=0). Se esperaba 20/10/2/32/0.` — exit 3 | `evidence/30` |

Lectura independiente tras la reparación (`evidence/31`): fixtures `0`,
recibos `0`, `principal` activa, 0 salas no-principal activas, 4+4 columnas de
APPLY presentes, 8 políticas RLS. La foundation queda intacta.

Las 17 claves de `RESULTADO_REPARACION` están documentadas con su valor esperado
en `README_RUNBOOK.md` (§ *Camino de REPARACIÓN*).

### 16.5 Archivos tocados en este gate

| archivo | antes | después |
|---|---|---|
| `..._REPAIR_ONEPASTE.sql` | **no existía** | `e9f42067…` · 77.886 B |
| `REPAIR_ONEPASTE_EMBEDDED_SHA256.txt` | no existía | `f0992549…` |
| `SHA256SUMS.txt` | 8 entradas | 10 entradas, `sha256sum -c` OK |
| `README_RUNBOOK.md` | `fecc658d…` | `040ead57…` |
| `evidence/28..31` | no existían | 4 logs |

No se modificó APPLY, FIXTURES, PROOFS, VERIFIER ni ROLLBACK: sus SHA siguen
siendo `8b2e4b3a…`, `17400a66…`, `ad28f79d…`, `fdd0db1a…`, `74005e79…`.

### 16.6 Salida requerida

```
GATE = V2_QA_CHAT_OPIN_REPAIR_ONEPASTE_MATERIALIZATION_R1

REPAIR_ONEPASTE_PATH   = v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql
REPAIR_ONEPASTE_SHA256 = e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22
REPAIR_ONEPASTE_SIZE   = 77886
FILE_EXISTS_TEST_PATH  = True
FILE_EXISTS_FULL_PATH  = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\preserved\qa-chat-opin-migration-foundation-r1-20261031\QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql

PIPELINE = GUARD -> FIXTURES -> PROOFS -> VERIFIER_FINAL -> CLEANUP -> POST_CLEANUP -> RESULT
INCLUDES_APPLY = NO
INCLUDES_VERIFIER_PRE = NO
EMBEDDED_SHA256_MATCH = 3/3

LOCAL_RUN_1        = PROOFS 19/0, VERIFIER_FINAL 38/0, CLEANUP PASS, POST_CLEANUP 24/0, REPAIRED_CLEAN
LOCAL_RUN_2_CLEAN  = REPAIR_ABORT (exit 3, 0 mutaciones)
SHA256SUMS_UPDATED = YES
OWNER_ONEPASTE_SHA256_UNCHANGED = bc6e360b87c35f4aecc73690e691beb5cfef50fd4a1d69da9e353c3b85d2bf72

QA_CHANGED = NO
PRODUCTION_CHANGED = NO
REMOTE_SQL_EXECUTED = NO
ROLLBACK_EXECUTED = NO
APPLY_MODIFIED = NO

FINAL_VERDICT = V2_QA_CHAT_OPIN_REPAIR_ONEPASTE_MATERIALIZED_AND_CERTIFIED
```

**STOP.** No se ejecuta el archivo en QA.
