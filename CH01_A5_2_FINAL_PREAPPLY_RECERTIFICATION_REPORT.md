# CH-01 A5.2 — FINAL PRE-APPLY RECERTIFICATION & READY GATE

```
id:      CHACTIVO_CH01_A52_FINAL_PREAPPLY_RECERT_AND_READY_GATE
modo:    AUTHORIZED_LOCAL_RECERTIFICATION_AND_PREAPPLY_PREPARATION
rama:    integrar-cambios · HEAD 4634076a
remoto:  0 mutaciones · commit 0 · push 0 · deploy 0 · mantenimiento 0
```

**Decisiones del owner:** B3 `OWNER_ACCEPTED` · B4 `OWNER_SELECTED = A (mantenimiento controlado)`.
Ninguna de las dos autoriza activar mantenimiento ni aplicar Step 2.

---

## 1. Project target safety

### 1.1 Antes → después

| Metadato local | Antes | Después |
|---|---|---|
| `supabase/.temp/project-ref` | `tjigzcyoogmvdkivypym` (QA) | **`uvggszuvxdrdbaaedqyr`** ✅ |
| `supabase/.temp/pooler-url` | `postgresql://postgres.tjigzcyoogmvdkivypym@aws-0-us-east-1...` | **eliminado** (cache regenerable con un `link` correcto) |
| `.env` → `VITE_SUPABASE_URL` | `https://uvggszuvxdrdbaaedqyr.supabase.co` | sin cambios ✅ |
| `.env.qa.local` → `VITE_SUPABASE_URL` | `https://tjigzcyoogmvdkivypym.supabase.co` | sin cambios ✅ (QA distinguible) |

**Objetivo cumplido:** eliminado el riesgo de que un futuro apply CLI apunte al proyecto equivocado.
El `pooler-url` era caché de link QA y habría sido usado por operaciones CLI; se retiró en lugar de
inventar host/credenciales del proyecto productivo.

### 1.2 Prueba de identidad productiva

| Evidencia | Valor |
|---|---|
| CLI/local project-ref | `uvggszuvxdrdbaaedqyr` |
| URL de producción (`.env`) | `https://uvggszuvxdrdbaaedqyr.supabase.co` |
| Ref QA (`.env.qa.local`) | `tjigzcyoogmvdkivypym` (distinto y explícito) |
| Comandos capaces de aplicar esquema remoto ejecutados | **0** (`db push`, `migration up`, `db reset` remoto: ninguno) |
| `pooler-url` residual hacia QA | **ausente** |

No se ejecutó ningún comando remoto. Solo lectura de metadatos locales + corrección de caché local.

---

## 2. Integridad D1 / D2 (sin reabrir diseño)

| Ítem | Evidencia |
|---|---|
| Firma canónica sin DEFAULT | `create or replace function public.is_conversation_member(target_conversation_id uuid, target_user_id uuid)` |
| 7 policy call sites con actor explícito | `auth.uid()` en conversations/members/private_messages/receipts |
| Sobrecarga legacy `(uuid)` intacta | `to_regprocedure('public.is_conversation_member(uuid)')` → `true` |
| Llamadas de 1 arg en migración | **0** (12 de 2 args) |
| Dependencias del cliente | **0** |
| `messages` INSERT/UPDATE preservados | `has_table_privilege` → `true` / `true` |
| `private_messages` ACL sin mutar | ACL pre == post |
| Revocaciones solo capturadas | `conversations`, `conversation_members`, `private_message_receipts` |

Ninguna discusión de diseño reabierta; no se descubrió regresión determinista nueva.

---

## 3. Recertificación técnica final

Comando canónico: `node scripts/ch01-a52-step2-run.mjs main` (PostgreSQL 17.11 descartable).

| Gate | Esperado | Observado |
|---|---|---|
| Fidelidad pre-estado | 0 | **0** ✅ |
| Migración | exit 0 | **exit 0** ✅ |
| Post-verify | 18/18 | **18/18** ✅ |
| Privilegios de perfil | 11/11 | **11/11** ✅ |
| Inyección de fallos | 7/7 | **7/7** ✅ |
| Rollback generación | 0 | **0** ✅ |
| Rollback ejecución | 0 | **0** ✅ |
| `schema_diff` forward-fix | 32 | **32** ✅ |
| `schema_diff` inesperados | 0 | **0** ✅ |
| Regresión contratada | 127/127 | **127/127** ✅ |

Fingerprints: `pre 7DD8F387…2361FD` · `post C97E00C3…60D75`.

---

## 4. B3 — Registro final

| Campo | Valor |
|---|---|
| Tipo de backup | `PHYSICAL DAILY` |
| Último backup visible (UTC) | `2026-10-19T06:34:27Z` |
| PITR | `NOT_ENABLED` |
| Restore drill | `NOT_PERFORMED` |
| Aceptación de riesgo | `EXPLICIT_OWNER_ACCEPTANCE` |

**Clasificación:** `OWNER_GATE_SATISFIED_WITH_ACCEPTED_RESTORE_RISK`.

> **No** se representa como disaster recovery probado. Es una postura de recuperación aceptada
> por el owner basada en backups físicos diarios. Cualquier dato escrito después de
> `2026-10-19T06:34:27Z` **no** está cubierto por ese punto de recuperación; durante el apply
> la escritura estará congelada (Opción A), pero el delta previo desde ese backup debe asumirse
> como pérdida potencial ante un restore.

---

## 5. B4 — Opción A: runbook exacto (NO activado)

**Ventana planificada:** 15 min. Migración esperada < 10 s (tablas de negocio vacías).
**Estado actual:** plan-only. La activación exige autorización separada.

### 5.1 Antes del apply (solo con autorización de apply)

1. **Identidad de proyecto**
   ```powershell
   Get-Content supabase/.temp/project-ref          # uvggszuvxdrdbaaedqyr
   (Select-String -Path .env -Pattern 'VITE_SUPABASE_URL').Line
   ```
2. **Activar write-freeze de mantenimiento** (build/host) — *paso separado, no autorizado aún*.
3. **Confirmar flujos de escritura no disponibles**: UI en modo lectura, sin composer de mensajes,
   sin acciones de perfil/reacciones/presencia; monitor de red sin POST/PATCH a PostgREST.
4. **Verificar ausencia de writers activos** (read-only):
   ```sql
   select pid, usename, state, xact_start, left(query, 120)
   from pg_stat_activity
   where datname = current_database()
     and xact_start is not null
     and now() - xact_start > interval '5 seconds';
   ```
   Esperado: 0 filas de escritura de producto.
5. **Registrar timestamp de inicio** (UTC, ISO-8601).

### 5.2 Durante el apply

```bash
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql
```

> ⚠️ **NO usar `supabase db push`**: hay 4 migraciones sin versionar
> (`…036`, `…037`, `…038`, `…040`) y `db push` aplicaría las cuatro. El apply autorizado es
> **un único archivo** `…040` por `psql`.

**Verificación estructural inmediata**:

```sql
select to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null as canonical,
       to_regprocedure('public.is_conversation_member(uuid)')       is not null as legacy,
       pg_get_function_arguments(to_regprocedure('public.is_conversation_member(uuid,uuid)')) as args;
select count(*) from information_schema.columns
 where table_schema='public' and table_name='messages'
   and column_name in ('deleted_at','edited_at','client_id');
select tablename from pg_publication_tables
 where pubname='supabase_realtime' order by 1;
```

Esperado: `canonical=true`, `legacy=true`, `args` **sin** `DEFAULT`, 3 columnas, 6 tablas realtime.

### 5.3 Después del apply

1. Captura `post_step2` con `supabase/preflight/ch01_a52_pre_state_manifest.sql`
   (`capture_phase := 'post_step2'`).
2. Comparar con `CH01_A52_POST_STEP2_MANIFEST.json` (10 secciones delta) → **0 diferencias**.
3. `node scripts/ch01-a52-post-verify.mjs --expected-ref=uvggszuvxdrdbaaedqyr` → exit 0.
4. **Desactivar mantenimiento** y restaurar la app normal.
5. Smoke tests reales: 1 mensaje público, 1 reacción, 1 mensaje privado (RPC), marcar leído,
   actualizar perfil (campo permitido), notificación leída.
6. Confirmar tasa de errores aceptable y ausencia de `permission denied` /
   `PROFILE_PRIVILEGED_FIELD_READONLY` en flujos legítimos.

### 5.4 Condiciones de rollback

- Fallo de la migración (exit ≠ 0; la transacción revierte sola).
- Fallo de post-verify o `schema_diff` inesperado.
- Fallo crítico de escritura tras restaurar la aplicación.
- Cualquier drift estructural no explicado.

```bash
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f CH01_A52_ROLLBACK_PREVIEW.sql
```

Rollback **guardado**: compara el estado vivo con el snapshot `post_step2` y aborta con
`A52_ROLLBACK_DRIFT` si algo cambió. Solo si Step 2 commiteó y antes de otra mutación de esquema.

### 5.5 Desactivación de mantenimiento

Redeploy del build normal (o retirar la página de mantenimiento) + verificación de una escritura
por superficie + monitorización 15 min.

---

## 6. Artefactos exactos del apply

| Artefacto | Ruta | SHA-256 | Bytes |
|---|---|---|---|
| Migración a aplicar | `supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql` | `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` | 38 430 |
| Rollback exacto | `CH01_A52_ROLLBACK_PREVIEW.sql` | `123CFE190BE35AAB5E99312D20819019F9E0A97FE194A3C65C9328AE1F5DB02B` | 56 808 |
| Pre-estado (owner) | `CH01_A52_PRE_STEP2_MANIFEST.json` | `8032551F136E9C565023488455F0FC9B54F4EB918D6E70006CEEA3CDEB00F75A` | 46 711 |
| Post-estado (clon) | `CH01_A52_POST_STEP2_MANIFEST.json` | `1AC1F2BBFE6EC304D6234B6E71CC755ED6C88D13CE421E90F2833D944395BA69` | 57 373 |
| Resultados recert | `CH01_A52_STEP2_PREFLIGHT_RESULTS.json` | `46C0854A6F04869E4DBABD0DDB11B38D88D513B2341BD40C4437F1DB11A2D591` | 23 762 |

- Produce: tabla `private_message_receipts` + 30 columnas + 6 índices + 3 constraints +
  9 funciones + 21 policies + 6 realtime + trigger de perfil.
- Dependencias: ninguna migración previa adicional; archivo autocontenido y transaccional.

- `PRE_EXISTING`: no se elimina ni sobrescribe nada fuera del delta.

---

## 7. Comandos de verificación (pre / post / rollback)

### 7.1 Pre-apply (local, ya ejecutado; repetible en la ventana)

```powershell
git branch --show-current                          # integrar-cambios
git rev-parse --short HEAD                         # 4634076a
node scripts/ch01-a52-classify-delta.mjs           # 93 objetos · 71/6/16/0
node scripts/ch01-a52-step2-run.mjs main           # 0 / 0 / 18-18 / 11-11 / 7-7 / 0-0 / 32-0
Get-Content supabase/.temp/project-ref             # uvggszuvxdrdbaaedqyr
```

Pre-captura de producción (owner, **read-only**, en la ventana):

```bash
psql "$PROD_DB_URL" -tA -f supabase/preflight/ch01_a52_pre_state_manifest.sql > pre_prod.json
# capture_phase debe ser 'pre_step2'
# diff de las 10 secciones delta contra CH01_A52_PRE_STEP2_MANIFEST.json => 0
```

### 7.2 Post-apply

```bash
psql "$PROD_DB_URL" -tA -f supabase/preflight/ch01_a52_pre_state_manifest.sql > post_prod.json
# capture_phase := 'post_step2'
node scripts/ch01-a52-post-verify.mjs --expected-ref=uvggszuvxdrdbaaedqyr   # exit 0
# diff de secciones delta contra CH01_A52_POST_STEP2_MANIFEST.json => 0
```

### 7.3 Verificación del rollback

```bash
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f CH01_A52_ROLLBACK_PREVIEW.sql    # exit 0
psql "$PROD_DB_URL" -tA -f supabase/preflight/ch01_a52_pre_state_manifest.sql > after_rollback.json
# diff contra CH01_A52_PRE_STEP2_MANIFEST.json => 32 forward-fix · 0 inesperados
```

---

## 8. Frase de autorización requerida (apply remoto)

El owner debe emitir **exactamente** una frase con estos campos (los hashes fijan el artefacto):

```
AUTORIZO CH-01 A5.2 STEP 2 APPLY
project_ref=uvggszuvxdrdbaaedqyr
migration_sha256=6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6
rollback_sha256=123CFE190BE35AAB5E99312D20819019F9E0A97FE194A3C65C9328AE1F5DB02B
window=15m option=A single_file_psql=true
```

Sin esa frase (o si cambia cualquiera de los dos hashes) **no** se ejecuta el apply.
`READY_FOR_EXPLICIT_STEP_2_APPLY_AUTHORIZATION` es permiso para **pedir** esa frase, no para aplicar.

---

## 9. Boundary y concurrencia

| Acción | Conteo |
|---|---|
| Mutaciones remotas (DDL/DML/RPC/RLS/policy/trigger/realtime) | **0** |
| `db push` / `migration up` / `db reset` remoto | **0** |
| Mantenimiento activado / build de mantenimiento desplegado | **0 / 0** |
| Commits / push / deploy | **0 / 0 / 0** |
| Archivos de CHAT2-INTEGRATION modificados | **0** |
| Cambios locales de metadatos CLI | `project-ref` corregido; `pooler-url` QA retirado |

No se ejecutó `reset`, `clean`, `stash`, `checkout`, `revert` ni se sobrescribió trabajo ajeno.
La baseline CH-01 no cambió durante esta fase (mismos hashes de migración/delta/manifiesto).

---

## 10. Veredicto final

```
CH01_A52_FINAL_PREAPPLY_RECERTIFIED
B3_OWNER_GATE_SATISFIED
B4_OPTION_A_SELECTED_AND_PLANNED
READY_FOR_EXPLICIT_STEP_2_APPLY_AUTHORIZATION
```

**Estado:** todos los gates técnicos verdes y ambos gates del owner satisfechos según sus
decisiones. Listo para **solicitar** la autorización explícita de apply remoto.

**No autorizado / no ejecutado:** Step 2 remoto, `db push`, mantenimiento, deploy, commit, push.
Se requiere una **nueva autorización explícita** del owner con la frase de la sección 8.

**Clasificación B3:** `OWNER_GATE_SATISFIED_WITH_ACCEPTED_RESTORE_RISK` — backup físico diario
(`2026-10-19T06:34:27Z`), PITR no habilitado, restore drill no realizado, riesgo aceptado
explícitamente. No es disaster recovery probado.

**B4:** Opción A planificada (ventana 15 min); activación pendiente de autorización separada.


