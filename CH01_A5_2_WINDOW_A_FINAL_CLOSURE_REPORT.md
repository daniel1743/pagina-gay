# CH-01 A5.2 — CIERRE FINAL WINDOW A

```
VEREDICTO: CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT
```

**Fecha de cierre:** 2026-10-20 · **Proyecto:** `uvggszuvxdrdbaaedqyr`
**Alcance:** una única ejecución de Window A (sin segunda ventana, sin reapply, sin rollback).

---

## 1. Aceptación del owner

| Decisión | Estado |
|---|---|
| Estado remoto de Step 2 aceptado | **SÍ** |
| Rollback autorizado | **NO** |
| Re-ejecutar Step 2 | **NO** |
| Segunda Window A | **NO** |

---

## 2. Estado final verificado (comprobaciones de cierre)

| Comprobación | Resultado |
|---|---|
| `freeze_active` | **false** (`--verify` exit 6) |
| `marker_present` | **false** (marker STOP eliminado) |
| Post-state vs `CH01_A52_POST_STEP2_MANIFEST.json` | **0 diferencias** (10/10 secciones) |
| `post-verify` (API) | **PASS** (`exit 0`, `VERIFIED_READ_ONLY`, `failed: []`) |
| Guard de freeze (`a52_freeze_block_profile_insert`) | **ausente** (trigger y función) |
| Guard de perfiles (`profiles_protect_system_fields`) | **presente** |
| Tabla `private_message_receipts` | presente |
| `is_conversation_member(uuid,uuid)` / legacy `(uuid)` | presente / presente |
| `USAGE` de `public` para `authenticated` | `true` |
| `messages` INSERT/UPDATE (`authenticated`) | `true` / `true` |
| `conversations` INSERT (`authenticated`) | `false` (revoke Stage F) |
| `receipts` INSERT (`authenticated`) | `false` (revoke Stage F) |
| Rollback ejecutado | **NO** |

Evidencia: `CH01_A52_WINDOW_A_CLOSURE.json` · `_post_close.json` · `_postverify_close.log`.

---

## 3. Incidentes registrados y causa raíz

| ID | Incidente | Causa raíz | Efecto | Estado |
|---|---|---|---|---|
| **C1** | Post-diff con freeze activo | El full-freeze revoca DML en las 29 tablas; la captura post incluía esas ACLs congeladas | 3 falsos drift en `tableGrants` (`messages`, `conversations`, `conversation_members`) | Documentado · fix pendiente en runner |
| **C2** | `aclIdentical=false` | Comparaba todo el esquema vivo (incluye tabla/funciones nuevas) contra el snapshot pre (29 tablas/8 funciones) | Falso negativo del restore | Documentado · fix pendiente |
| **C3** | `writesRestored=false` | El probe insertaba un `profiles.id` aleatorio → `profiles_id_fkey` a `users(id)` | Falso negativo del restore | Documentado · fix pendiente |
| **C4** | 2 drift reales en `tableGrants` | El restore re-concedió la ACL **pre-Step2** en `conversations` y `conversation_members`, deshaciendo los `REVOKE` de la migración | ACL post distinta de la certificada | **CORREGIDO** |

### Corrección C4 (aplicada)

```sql
revoke insert, update, delete on table public.conversations from authenticated;
revoke insert, update, delete on table public.conversation_members from authenticated;
revoke insert, update, delete on table public.private_message_receipts from authenticated;
```

Ejecutada en una transacción (`exit 0`), dentro del alcance del restore autorizado.

**Resultado:** el post-manifest quedó en **0 diferencias** y el `post-verify` en **PASS**.

---

## 4. Cronología resumida

| UTC | Evento |
|---|---|
| 15:58:54 | 5/5 hashes MATCH · pre-diff 0 · writers 0 |
| 15:59:14 | freeze activo |
| 15:59:37 | apply exit 0 |
| 15:59:40 | post-diff 3 (C1) → drift |
| 15:59:48 | restore con verificación falsa (C2/C3) → STOP |
| 16:03 | corrección C4 · post-diff **0** |
| 16:04 | post-verify **PASS** · freeze inactivo |
| 16:54 | verify exit 6 · marker eliminado |
| 16:55 | cierre final |

**Freeze elapsed:** 34.6 s (límite 8 min).

---

## 5. Boundary final

| Acción | Conteo |
|---|---|
| DDL de Step 2 (autorizado) | 1 transacción |
| REVOKE de finalización (C4) | 1 transacción |
| Rollback | **0** |
| `db push` | **0** |
| Otras migraciones | **0** |
| Deploy / commit / push | **0 / 0 / 0** |

---

## 6. Artefactos

| Artefacto | SHA-256 |
|---|---|
| Migración aplicada | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` |
| Rollback (no ejecutado) | `58935F160ACA5C0B2E9B7ED174A36A829E98E60AC7E7C919E252B76FA8641428` |
| Post manifest certificado | `CBFB8E48FB912CD596A25B6B6A7EE7074BE47C37EAA3BA20FA93E2C6047DBC0C` |

Informes: `CH01_A5_2_WINDOW_A_STOP_REPORT.md` · `CH01_A52_WINDOW_A_STOP.json` ·
`CH01_A52_WINDOW_A_CLOSURE.json` · `CH01_A5_2_WINDOW_A_FINAL_CLOSURE_REPORT.md`.

---

## 7. Notas de continuidad

- Step 2 está aplicado y verificado contra el manifiesto certificado; **no** se requiere rollback.
- No se autoriza ninguna segunda ventana ni reaplicación.
- Los fixes C1–C3 del runner quedan documentados para cualquier futura ventana; **no** se ejecutan
  ahora (fuera de alcance) y regenerar artefactos exigiría nueva certificación y autorización.

---

## 8. Re-verificación de cierre (idempotente, solo lectura)

Ejecutada a las **2026-10-20T17:11Z** sin ninguna mutación:

| Comprobación | Resultado |
|---|---|
| `--verify` (freeze) | exit **6** → `freeze_active=false` |
| `marker_present` | **false** |
| Post-state diff vs manifiesto | **0** (10/10 secciones) |
| `post-verify` | **exit 0** · `VERIFIED_READ_ONLY` · `failed: []` |
| Guard de freeze (trigger/función) | `false` / `false` |
| `receipts` / canonical / schema usage | `true` / `true` / `true` |
| Rollback | **0** (objetos de Step 2 presentes) |
| Nuevas migraciones / `db push` / deploy / commit / push | **0** |

El veredicto se mantiene:

```
CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT
```

