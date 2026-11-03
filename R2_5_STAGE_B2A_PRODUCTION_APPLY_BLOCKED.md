# R2_5 Stage B2A V2 — Production apply: bloqueo por canal de ejecución

> **Resuelto el 2026-10-24.** El owner ejecutó el candidato V2 en el SQL Editor
> de `uvggszuvxdrdbaaedqyr` y el postestado se verificó 36/36. Este documento se
> conserva como registro del bloqueo del agente, no como estado actual. Ver
> `R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json`.

```
autorización:        RECIBIDA (EXPLICIT_BOUNDED_PRODUCTION_APPLY_AUTHORIZATION)
proyecto:            uvggszuvxdrdbaaedqyr (verificado localmente)
artefactos:          SHA-256 COMPLETOS COINCIDEN (ejecutable, rollback, manifiesto, freeze, agregado)
preapply gate:       PASS (todas las precondiciones locales)
ejecución:           NO INICIADA
mutaciones remotas:  0
deploy · commit · push · Stage C: 0
```

**Veredicto:** `B2A_APPLY_BLOCKED_EXECUTION_CHANNEL_MISSING`

---

## 1. Autorización y artefactos

| Elemento | Autorizado | Medido localmente | Resultado |
|---|---|---|---|
| `project_ref` | `uvggszuvxdrdbaaedqyr` | `supabase/.temp/project-ref` y cabecera de captura | ✅ |
| Ejecutable V2 | 17 267 B · `4300051b…8c6a5f` | 17 267 B · `4300051bb365d9a5815251f508416527a73b1842cce2949bb4322f5e3a8c6a5f` | ✅ |
| Rollback V2 (no autorizado a ejecutar) | 4 503 B · `bcc14fcb…6608f70` | 4 503 B · `bcc14fcbaf708b813427642f131c980ec77bfc8a2f615a225cffc26459608f70` | ✅ |
| Manifiesto de guards | `5cd4a317…fe60c8a` | `5cd4a31780832435fba7fa5eff4c065762697a87d71aadd7848da34b0fe60c8a` | ✅ |
| Freeze V2 | `83f33a15…e18de` | `83f33a152b7032c59dc4435292c4deb296a7d7f590e515914bf4e0de930e18de` | ✅ |
| Agregado del freeze | `ec7acb00…c626df5` | `ec7acb003be0be7d007115df71254e378d3092472210a0642d89ae4ffc626df5` (14 archivos, recalculado) | ✅ |

Los guards internos del ejecutable esperan exactamente los fingerprints certificados
de Stage A, R2_4, B01 y el helper R2_2 (`7194f9d7…`, `780fa3f7…`, `39e22f9d…`,
`87ac9fde…`, `955e1e71…`, `10ef68ad…`, `ada4886b…`), y el binding de producción
(`postgres`, `170006`, OIDs 17608/18284/18316/17508) coincide con la captura.
La ausencia de ambas superficies está certificada por la captura fresca de las
17:58Z, y el propio ejecutable la revalida dentro de la transacción
(`R2_5_STAGE_B2A_SURFACE_COLLISION`).

## 2. Causa del bloqueo: no hay canal de ejecución de producción

Comprobado **sin imprimir secretos**:

| Canal | Estado |
|---|---|
| `SUPABASE_DB_URL` / `DATABASE_URL` | unset |
| `SUPABASE_DB_PASSWORD` / `PGPASSWORD` | unset |
| `SUPABASE_ACCESS_TOKEN` | unset |
| `~/.supabase/access-token` (CLI) | ausente |
| `supabase` CLI | presente, **sin sesión** |
| `SUPABASE_SERVICE_ROLE_KEY` (en `.env.local`) | presente, pero PostgREST **no puede** ejecutar DDL ni crear RPC |
| `psql` | presente (`C:\Users\Lenovo\PostgreSQL\17\bin\psql.exe`) |

La clave de servicio no sirve para este apply: crear dos funciones exige una
conexión SQL directa como `postgres`. La regla de credenciales vigente prohíbe
buscar, leer o extraer URLs, contraseñas, PATs o tokens de producción; no se
intentó ningún rodeo y no se inventó host, región ni contraseña. Es el mismo
bloqueo documentado en `CH01_A5_2_STEP2_APPLY_EXECUTION_BLOCKED.md`.

## 3. Lo que NO se hizo

- Sin conexión a `uvggszuvxdrdbaaedqyr` (ni lectura ni escritura).
- Sin `psql` remoto, `db push`, `migration up`, `db reset`, `supabase link`.
- Sin DDL, DML, RPC, ACL, RLS ni policy en producción.
- Sin aplicar V1 (superado; prohibido como fallback).
- Sin ejecutar el rollback.
- Sin deploy, Stage C, retiro de lecturas raw, commit ni push.

## 4. Desbloqueo: ejecución por el owner (recomendada)

### Opción A — Supabase SQL editor (mismo canal que la captura certificada)

1. Abre el proyecto `uvggszuvxdrdbaaedqyr` → SQL Editor.
2. Pega **íntegro** el contenido de
   `R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql` (17 267 B). No edites
   ni una línea: el archivo ya contiene `BEGIN`, todos los guards y `COMMIT`.
3. Ejecuta. Éxito = una sola transacción confirmada, sin mensajes de error.
   Cualquier `RAISE EXCEPTION` aborta sin cambios; no lo repitas a ciegas: copia
   el mensaje.
4. Ejecuta `R2_5_STAGE_B2A_POSTSTATE_VERIFICATION.sql` (solo lectura,
   `REPEATABLE READ READ ONLY`) y pégame su salida JSON completa.

### Opción B — psql en tu propio entorno

```bash
export PGPASSWORD='<password-produccion>'   # efímera, nunca en el repo
psql "postgresql://postgres.uvggszuvxdrdbaaedqyr@<host>:5432/postgres?sslmode=require" \
     -v ON_ERROR_STOP=1 --single-transaction \
     -f "R2_5_STAGE_B2A_SAFE_BACKEND_SURFACES_EXECUTABLE_V2.sql"
psql "$URL" -At -f "R2_5_STAGE_B2A_POSTSTATE_VERIFICATION.sql" > poststate.json
```

O, dentro de esta sesión, con el prefijo `!` para que la salida llegue aquí:
`! psql "$PGURL" -v ON_ERROR_STOP=1 --single-transaction -f ...`

### Qué debe devolver la verificación

```json
"fingerprints": {
  "r25_safe_profile_list(…)": "8cb493f6d2df65c7e4ae20b621cac4ffde11a146b304113fc2d47bb316c74bff",
  "r25_safe_top_participants(…)": "e3174af11521515e97607fda1b839c51f6d5fe3ab5b396cd4ddebcadf362ec96"
},
"security": { "…": { "owner": "postgres", "security_definer": true,
  "search_path": ["search_path=public, pg_temp"], "anon_execute": false,
  "authenticated_execute": true, "service_role_execute": true, "public_denied": true } },
"top_participants_has_is_active_exclusion": true,
"b2a_search_path_exact": true
```

El script se validó en el PostgreSQL aislado: reproduce las nueve firmas y los
fingerprints certificados, por lo que cualquier desviación en producción será
drift real, no un artefacto del script.

## 5. Después de que me devuelvas la salida

Compararé los dos fingerprints y el contrato de seguridad contra los valores
certificados, comprobaré Stage A/R2_4/políticas raw, congelaré el recibo y
emitiré —solo si ambos pasos pasan—

`R2_5_STAGE_B2A_APPLIED` · `R2_5_STAGE_B2A_POSTSTATE_PASS`

y señalaré el siguiente gate de Stage B. Si el commit hubiera ocurrido y la
verificación independiente mostrara cualquier desviación, me detendré sin
ejecutar el rollback y pediré autorización nueva, según el `failure_policy`.

**Estados no emitidos:** `R2_5_STAGE_B_DEPLOYED`, `R2_5_STAGE_B_RUNTIME_PASS`,
`READY_FOR_R2_5_STAGE_C_PREPARATION`, `R2_5_COMPLETE`, `R2_COMPLETE`,
`PRIVATE_CHAT_READY`, `PRODUCTION_READY`.

**Estado actual:** `B2A_APPLY_BLOCKED_EXECUTION_CHANNEL_MISSING` —
candidato verificado y congelado, a la espera de ejecución manual del owner.
