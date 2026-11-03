# CH-01 A5.2 — STEP 2 APPLY: BLOQUEO POR CANAL DE EJECUCIÓN

```
autorización:   RECIBIDA Y VÁLIDA
artefactos:     SHA-256 MATCH (migración + rollback)
proyecto:       uvggszuvxdrdbaaedqyr (verificado localmente)
ejecución:      NO INICIADA
mutaciones remotas: 0
mantenimiento:  0 (no activado)
deploy:         0 · commit: 0 · push: 0
```

**Veredicto:** `STEP2_APPLY_BLOCKED_EXECUTION_CHANNEL_MISSING`

---

## 1. Validación de la autorización

| Campo autorizado | Verificación |
|---|---|
| `project_ref=uvggszuvxdrdbaaedqyr` | `supabase/.temp/project-ref` = `uvggszuvxdrdbaaedqyr` ✅ |
| `migration_sha256=6A9B…48B6` | archivo local = `6A9B64390588BCBE6C67ECEBAD1FE2B7860EC5081F087232CC02CA984FAE48B6` ✅ |
| `rollback_sha256=123C…B02B` | archivo local = `123CFE190BE35AAB5E99312D20819019F9E0A97FE194A3C65C9328AE1F5DB02B` ✅ |
| `window=15m option=A single_file_psql=true` | aceptado; ventana no abierta |

---

## 2. Causa del bloqueo: no hay credencial de base de datos de producción

Comprobado sin imprimir secretos:

| Canal | Estado |
|---|---|
| `SUPABASE_ACCESS_TOKEN` | **unset** |
| `~/.supabase/access-token` (CLI auth) | **ABSENT** |
| `SUPABASE_DB_URL` | **unset** |
| `SUPABASE_DB_PASSWORD` | **unset** en el entorno |
| `.env` / `.env.local` | **sin** `DB_URL`, `DATABASE_URL`, `DB_PASSWORD`, `POSTGRES_*`, `ACCESS_TOKEN` |
| `.env.qa.local` | `SUPABASE_DB_PASSWORD` **solo de QA** (`tjigzcyoogmvdkivypym`) |
| `psql` disponible | sí (`C:\Users\Lenovo\PostgreSQL\17\bin\psql.exe`) |

No se usó la credencial de QA contra producción: sería un proyecto distinto y un uso de
credenciales no autorizado. No se inventó host/región/contraseña.

**Consecuencia:** `single_file_psql=true` no es ejecutable desde este entorno. Activar el
mantenimiento sin poder aplicar habría producido downtime sin beneficio; **no se activó**.

---

## 3. Lo que NO se hizo

- Sin conexión a `uvggszuvxdrdbaaedqyr` (ni lectura ni escritura).
- Sin `psql` remoto, `db push`, `migration up`, `db reset`.
- Sin DDL/DML/RPC/RLS/policy/trigger/realtime.
- Sin activar mantenimiento ni desplegar build.
- Sin commit, push ni deploy.

---

## 4. Opciones para desbloquear (elige una)

### Opción 1 — Tú ejecutas (recomendada; el secreto no sale de tu entorno)

En una shell segura, con la contraseña de **producción** en una variable efímera:

```bash
export PROD_DB_URL='postgresql://postgres.uvggszuvxdrdbaaedqyr@<host-pooler>:5432/postgres?sslmode=require'
# o: export PGPASSWORD='<password-produccion>'
#    export PROD_DB_URL='postgresql://postgres.<ref>@<host>:5432/postgres?sslmode=require'

# 0) Identidad (debe decir uvggszuvxdrdbaaedqyr / postgres)
psql "$PROD_DB_URL" -c "select current_database(), current_user;"

# 1) Pre-captura (read-only) y comparación con el manifiesto del owner
psql "$PROD_DB_URL" -tA -f supabase/preflight/ch01_a52_pre_state_manifest.sql > pre_prod.json
#    exigir: secciones delta == CH01_A52_PRE_STEP2_MANIFEST.json (0 diferencias)

# 2) Write-freeze (Opción A) activo + writers detenidos (tu build/host)
#    psql "$PROD_DB_URL" -c "select pid,usename,state,xact_start from pg_stat_activity where xact_start is not null and now()-xact_start > interval '5 seconds';"

# 3) APPLY — un único archivo, transaccional
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 \
  -f supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql

# 4) Verificación estructural inmediata
psql "$PROD_DB_URL" -c "select to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null as canonical,
                               to_regprocedure('public.is_conversation_member(uuid)')       is not null as legacy,
                               pg_get_function_arguments(to_regprocedure('public.is_conversation_member(uuid,uuid)')) as args;"
psql "$PROD_DB_URL" -c "select count(*) from information_schema.columns where table_schema='public' and table_name='messages' and column_name in ('deleted_at','edited_at','client_id');"

# 5) Post-captura (fase post_step2)
sed "s/'pre_step2'::text/'post_step2'::text/" supabase/preflight/ch01_a52_pre_state_manifest.sql > /tmp/post_step2.sql
psql "$PROD_DB_URL" -tA -f /tmp/post_step2.sql > post_prod.json

# 6) Post-verify read-only
node scripts/ch01-a52-post-verify.mjs --expected-ref=uvggszuvxdrdbaaedqyr

# 7) Restaurar app + smoke tests + monitorizar errores
```

Devuélveme `pre_prod.json`, `post_prod.json` y la salida de (4)/(6). Verifico el diff exacto
contra los manifiestos y emito el cierre.

### Opción 2 — Me habilitas el canal

Proporciona `PROD_DB_URL` (o `SUPABASE_DB_PASSWORD` + host/región del pooler) **en el entorno
efímero**, nunca en el repositorio. Con eso ejecuto exactamente el runbook anterior y entrego
evidencia; el secreto no se escribe en disco ni en el informe.

---

## 5. Rollback (si algo falla tras el apply)

```bash
psql "$PROD_DB_URL" -v ON_ERROR_STOP=1 -f CH01_A52_ROLLBACK_PREVIEW.sql   # SHA-256 123C…B02B
```

Guardado contra `post_step2`: aborta con `A52_ROLLBACK_DRIFT` si el estado vivo difiere.
Condiciones: fallo de migración, fallo de post-verify, drift inesperado o fallo crítico de
escritura tras restaurar la app.
