# CH-01 A5.2 — WINDOW A: INFORME DE STOP Y ESTADO FINAL VERIFICADO

```
resultado del proceso:  CH01_A52_WINDOW_A_STOP
step2 aplicado:         SÍ (DDL autorizado, exit 0)
post-estado vs manifiesto certificado: 0 diferencias (10/10)
post-verify (API):      PASS (exit 0)
freeze activo:          NO (verify exit 6)
marker:                 RETENIDO como evidencia (protocolo STOP)
rollback ejecutado:     NO
```

**Decisión pendiente del owner:** aceptar el apply (estado final verificado) o autorizar rollback.
No se declara `CH01_A52_WINDOW_A_PASS` unilateralmente.

---

## 1. Cronología (UTC)

| Hora | Evento |
|---|---|
| 15:58:54 | 5/5 hashes MATCH · identidad `postgres` |
| 15:58:57 | pre-diff **0** |
| 15:59:07 | 3 muestras de writers: `0/0` |
| 15:59:10 | Step 2 no aplicado · default ACL **48/48** · ACL certificada idéntica |
| 15:59:14 | **freeze activo** (guard + USAGE + ACL) |
| 15:59:21 | freeze verificado |
| 15:59:37 | **apply exit 0** (single-file psql) |
| 15:59:38 | estructura OK (canonical, legacy, receipts) |
| 15:59:40 | post-captura: diff 3 (solo `tableGrants`) → `POST_STATE_DRIFT` |
| 15:59:48 | restore ejecutado; verificación falla (`aclIdentical=false`, `writesRestored=false`) → **STOP** |
| 16:02 | diagnóstico + corrección del restore incompleto |
| 16:03 | post-captura vs manifiesto: **0 diferencias** |
| 16:04 | post-verify API **PASS**; freeze verificado como inactivo |

**Freeze elapsed:** 34.6 s (límite 8 min).

---

## 2. Causa raíz (cuatro defectos, ninguno del SQL de Step 2)

| # | Defecto | Efecto | Corrección |
|---|---|---|---|
| C1 | El post-diff se ejecutó **con el freeze activo**, que revoca DML en las 29 tablas | 3 falsos drift en `tableGrants` (`messages`, `conversations`, `conversation_members`) | El diff estructural debe excluir ACL durante el freeze; el diff completo se hace **después** del restore |
| C2 | `aclIdentical` comparaba **todo** el esquema vivo (incluye tabla/funciones nuevas) contra el snapshot pre (29 tablas/8 funciones) | `false` por construcción tras el apply | Comparar solo objetos del snapshot, o comparar contra el **manifiesto post** |
| C3 | `writesRestored` probaba `insert profiles` con un `id` aleatorio | `profiles_id_fkey` → `users(id)` ⇒ falso negativo | Probar con un `id` existente (o solo `has_table_privilege` + smoke API) |
| C4 | El restore re-concedía la ACL **pre-Step2** en `conversations`/`conversation_members`, deshaciendo los REVOKE de la migración | 2 drift reales en `tableGrants` | Completar el restore con los 3 `revoke … from authenticated` de Stage F |

**C4 fue el único efecto real** y ya está corregido: `post diff = 0`.

---

## 3. Estado final verificado (16:03–16:04 UTC)

| Comprobación | Resultado |
|---|---|
| `CH01_A52_POST_STEP2_MANIFEST.json` (10 secciones) | **0 diferencias** |
| `post-verify` API | **PASS** (`VERIFIED_READ_ONLY`, `failed: []`) |
| `schema_usage` (authenticated) | `true` |
| `messages` INSERT/UPDATE | `true` / `true` (cliente preservado) |
| `conversations`/`members`/`receipts` INSERT | `false` (revokes de Step 2) |
| Guard `a52_freeze_block_profile_insert` | ausente |
| `is_conversation_member(uuid,uuid)` | presente |
| Freeze activo | **NO** (`--verify` exit 6) |
| Marker | **retenido** (evidencia STOP) |

---

## 4. Corrección aplicada al restore (C4)

```sql
revoke insert, update, delete on table public.conversations from authenticated;
revoke insert, update, delete on table public.conversation_members from authenticated;
revoke insert, update, delete on table public.private_message_receipts from authenticated;
```

Ejecutado en una transacción (`exit 0`). Con esto el ACL vivo coincide exactamente con el
manifiesto post certificado.

---

## 5. Boundary

| Acción | Conteo |
|---|---|
| DDL de Step 2 (autorizado) | **1** (transacción única) |
| REVOKE de finalización del restore | **3** (en una transacción) |
| Rollback | **0** |
| `db push` / otras migraciones | **0 / 0** |
| Deploy / commit / push | **0 / 0 / 0** |

---

## 6. Correcciones pendientes del runner (para futuras ventanas)

1. Post-diff estructural **sin** secciones ACL mientras el freeze esté activo.
2. Diff completo **después** del restore contra el manifiesto post.
3. `aclIdentical` limitado a objetos del snapshot (o sustituido por el diff post).
4. `writesRestored` con `id` existente (FK-safe).
5. `a52_restore.sql` debe incluir los 3 REVOKE de Stage F.

> Regenerar `a52_restore.sql` cambia su hash (`EE88…DC54`); cualquier ventana futura exigiría
> re-certificación y nueva autorización. Step 2 ya está aplicado; no hay segunda ventana prevista.

---

## 7. Opciones del owner

**A. Aceptar el resultado** (recomendada si el diff 0 + post-verify PASS es el criterio):
- Estado = manifiesto post certificado exacto.
- Autorizar limpieza del marker como evidencia cerrada.
- Veredicto a registrar: `CH01_A52_WINDOW_A_PASS_WITH_VERIFICATION_INCIDENT`.

**B. Rollback** (artefacto `58935…8641428`):
- Ejecutable como `postgres` sin freeze (guards comparan el estado post; hoy coincidiría).
- Requiere autorización explícita; ningún gate lo exige actualmente porque el estado final es correcto.
