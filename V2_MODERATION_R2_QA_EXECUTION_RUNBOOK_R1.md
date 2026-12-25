# V2 · Moderación `R2` — runbook de ejecución QA

**Archivo:** `V2_MODERATION_R2_QA_EXECUTION_RUNBOOK_R1.md`
**Gate:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1`
**Clase:** `OPERATIONAL_PLAN` · **NO EJECUTADO**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production mutation. NO deploy.**
> Nada de este runbook se ha ejecutado. Su valor es que el día que se ejecute,
> cada paso tenga un criterio de parada escrito de antemano y no una opinión
> posterior.

---

## §0 · Cómo se ejecuta esto (restricción real, no formal)

Desde esta máquina **no hay canal SQL a QA**: el proyecto QA sólo publica IPv6
(sin registro A) y la conexión directa no se establece. Por tanto el operador es
**una persona**:

1. El agente prepara el bloque.
2. **Daniel lo pega** en el SQL Editor del proyecto QA `lbabocnkvdxjuddbaaarn`.
3. Daniel devuelve la salida.
4. El agente la evalúa contra el criterio de parada.

Consecuencias que el runbook asume:

- Cada etapa produce **un solo bloque** autocontenido (copiar, pegar, ejecutar).
- Cada bloque empieza con su precondición y termina con su comprobación.
- Ninguna etapa necesita que el agente «mire» entre dos sentencias.
- Si una etapa se corta a medias, el bloque siguiente lo detecta.

**Project-ref QA:** `lbabocnkvdxjuddbaaarn` — confirmarlo en pantalla antes de
pegar cualquier cosa. Un `select current_database()` no lo dice; el criterio es
la URL del editor, y va a ser el PRIMER dato del Stage 0.

---

## §1 · Reglas del juego

| # | Regla |
|---|---|
| R1 | **Ninguna etapa se ejecuta sin criterio de parada en verde en la anterior.** |
| R2 | Toda etapa **muta** empieza con un fingerprint y termina con otro guardado. |
| R3 | Los fixtures locales (`*_LOCAL_HARNESS_R2.sql`, `*_LOCAL_TEST_R2.sql`) **no se ejecutan nunca en QA**: crean perfiles y sanciones falsas que se mezclarían con datos reales de prueba. |
| R4 | Cualquier `DIFFERENT` del verificador detiene el runbook. No se «continúa y se mira al final». |
| R5 | El rollback **se ensaya** (§7) antes de considerar la ejecución terminada. |
| R6 | Nada de este runbook produce un artefacto de Production. La promoción es otro gate. |

---

## §2 · Stage 0 · PRECHECK (sólo lectura)

### Qué se pega

```sql
-- 0.1 Identidad del proyecto. Debe ser QA, no Production.
select current_setting('request.jwt.claims', true) is null as sin_jwt,
       current_user,
       (select count(*) from auth.users)  as usuarios,
       (select count(*) from public.profiles) as perfiles;

-- 0.2 ¿Está ya el paquete? Debe dar 0.
select count(*) as objetos_r2
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('moderation_apply_sanction','moderation_revoke_action',
                     'moderation_refresh_access','moderation_effective_restriction',
                     'onboarding_open_minor_review');

-- 0.3 Huella de partida de lo que el patch va a tocar.
select p.proname,
       pg_get_function_identity_arguments(p.oid) as argumentos,
       p.provolatile,
       md5(p.prosrc) as cuerpo_md5
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public'
   and p.proname in ('is_eligible','onboarding_requirement_state',
                     'onboarding_accept_policy_age','onboarding_complete')
 order by 1;

-- 0.4 ¿Existe el candidato legal? Debe dar 0.
select count(*) as legal_aceptaciones
  from information_schema.tables
 where table_schema='public' and table_name='legal_acceptances';
```

### Criterio de parada

| Comprobación | GO si | STOP si |
|---|---|---|
| proyecto | es `lbabo…` | es `uvgg…` → **STOP INMEDIATO**, se está en Production |
| `objetos_r2` | `0` | `> 0` → el paquete ya está aplicado; no se reaplica (usa el verificador y salta a §5) |
| `is_eligible` | existe, `provolatile='s'` | no existe → **STOP**: falta el paquete de onboarding (`ART05`) |
| `legal_acceptances` | `0` | `1` → el candidato ya está; ir directo a §4 con el verificador |

**Se guarda** el resultado de 0.3: es la huella contra la que se compara al final.

---

## §3 · Stage 1 · SUBSTRATE_R2

### Qué se pega

`V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql` — completo, en una sola
transacción (el archivo ya trae su `begin/commit`).

### Comprobación

```sql
select count(*) as tablas_r2
  from information_schema.tables
 where table_schema='public'
   and table_name in ('staff_memberships','moderation_cases','moderation_actions',
                      'account_sanctions','moderation_appeals','access_restriction_sources',
                      'moderation_access_prior','account_holds','minor_reviews',
                      'staff_alerts','legal_holds','retention_classes','moderation_audit');
-- esperado: 13

select count(*) as clases_retencion from public.retention_classes;  -- esperado: 7

select count(*) as funciones_sync
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname like 'moderation\_%\_sync';
-- esperado: 3, y las tres SIN EXECUTE para anon

select p.proname, has_function_privilege('anon', p.oid, 'EXECUTE') as anon_puede
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname like 'moderation\_%\_sync';
-- esperado: anon_puede = false en las 3
```

### Criterio de parada

- `tablas_r2 = 13` **y** `clases_retencion = 7` **y** `anon_puede = false` ×3 → GO.
- Cualquier otro valor → **STOP**. No se aplica Stage 2 sobre un sustrato a medias:
  las RPC escribirían en tablas que no existen o sin las revocaciones.

---

## §4 · Stage 2 · RPC_R2

### Qué se pega

`V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_RPC_R2.sql` — completo.

### Comprobación

```sql
-- 4.1 Firma exacta de las RPC públicas (10 argumentos incluidos).
select p.proname,
       pg_get_function_identity_arguments(p.oid) as argumentos,
       pg_get_function_result(p.oid)             as devuelve,
       p.prosecdef                               as security_definer,
       has_function_privilege('anon', p.oid, 'EXECUTE')           as anon_puede,
       has_function_privilege('authenticated', p.oid, 'EXECUTE')  as auth_puede
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public'
   and p.proname in ('moderation_apply_sanction','moderation_revoke_action',
                     'moderation_open_minor_review','moderation_dismiss_minor',
                     'staff_grant_membership','staff_revoke_membership',
                     'moderation_decide_appeal','moderation_access_state',
                     'moderation_expire_due_sanctions')
 order by 1;
-- esperado: anon_puede=false y auth_puede=true en todas

-- 4.2 Ninguna función de confirmación de menor (debe dar 0).
select count(*) as confirm_minor
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname like '%confirm_minor%';
```

### Criterio de parada

- Todas `security_definer = true`, `anon_puede = false`, `auth_puede = true`, y
  `confirm_minor = 0` → GO.
- Si aparece **una** función ejecutable por `anon` → **STOP y rollback del
  Stage 2**, no se sigue con una superficie abierta.

> Nota de la trampa ya conocida: comparar firmas por
> `pg_get_function_identity_arguments` mete los **nombres de parámetro**. Si un
> paquete futuro renombra `p_profile_id` → `p_uid`, la comparación textual dará
> un falso `DIFFERENT`. Comparar tipos, o aceptar el renombrado como cambio
> declarado. `md5(prosrc)` es **sólo el cuerpo**: no detecta cambios de firma.

---

## §5 · Stage 3 · LEGAL_ACCEPTANCE + patch de elegibilidad

Esta etapa tiene **dos pasos** y van en este orden por una razón: la aceptación
legal sólo se puede comprobar a través de `is_eligible()`, y hasta que el patch
no está aplicado ese predicado tiene el defecto de vencimiento abierto.

### 5.1 · Patch de `is_eligible`

`V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql`

```sql
select 'predicado_unico' as check_name,
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace
         where n.nspname='public'
           and p.proname in ('moderation_effective_restriction','eligibility_access_restricted')) as observed,
       '2' as expected
union all
select 'is_eligible_sigue_stable',
       (select case when p.provolatile='s' then 'stable' else p.provolatile::text end
          from pg_proc p join pg_namespace n on n.oid=p.pronamespace
         where n.nspname='public' and p.proname='is_eligible' limit 1),
       'stable'
union all
select 'expire_sigue_existiendo',
       (select count(*)::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace
         where n.nspname='public' and p.proname='moderation_expire_due_sanctions'),
       '1';
```

**Parada:** los tres en el valor esperado → GO. Si `is_eligible` deja de ser
`stable`, **STOP**: algo cambió el término de onboarding, que el patch no debe
tocar.

**Nota:** en QA no se puede avanzar el reloj. La prueba de que el vencimiento
deja de restringir en cuanto pasa `ends_at` se hizo en local (27/27) creando una
sanción con ventana pasada. En QA esa comprobación se sustituye por la de
**coherencia** (`is_eligible` == `moderation_refresh_access` para los mismos
perfiles) y por el caso real si existe una sanción vencida de datos de prueba.

### 5.2 · Candidato legal

`V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql`

```sql
select count(*) as filas_historial from public.legal_acceptances;   -- esperado: >= 0
select count(*) as documentos
  from public.legal_documents;                                       -- ver nota
```

**Nota que decide el resultado:** si `legal_documents` no tiene texto aprobado
para `terms`/`privacy`, el RPC responderá `DOCUMENT_VERSION_NOT_DECLARED`. Eso
**no es un fallo del candidato**: es el estado real del contenido legal. El
runbook lo registra como **PASS-con-declaración**, no como PASS.

### Criterio de parada de la etapa

- Patch: 3/3 en el esperado.
- Legal: el RPC se instala, `legal_acceptances` tiene el trigger de historial y
  el `unique (user_id, document_type, document_version)`, y la aceptación de
  `norms` funciona con una identidad de prueba **autorizada por el owner**.
- Si no hay identidad de prueba autorizada → **STOP aquí**. Sin actor no hay
  comportamiento; y usar un perfil real de QA ajeno no es aceptable.

---

## §6 · Stage 4 · VERIFIER (sólo lectura)

### Qué se pega

`V2_MODERATION_SUPERVISOR_STAFF_VERIFIER_R2.sql` — completo.

### Criterio de parada

| Resultado | Lectura | Acción |
|---|---|---|
| **31 MATCH · 0 DIFFERENT · 1 INFO** | estado esperado (medido en local tras el patch) | GO |
| cualquier `DIFFERENT` | el sustrato/RPC no coincide con lo preparado | **STOP**; no seguir a comportamiento |
| **0 MATCH** masivo | el paquete no está, o se ejecutó el verificador en otro proyecto | **STOP** y volver a Stage 0 |

El `INFO` (C32) cuenta 42 funciones del esquema; es informativo y no decide.

---

## §7 · Stage 5 · BEHAVIOR TESTS (con identidad de prueba autorizada)

Sin fixtures locales. Cada prueba usa una cuenta creada por el owner mediante
`createUser` y borrada al final.

| # | Escenario | Resultado exigido |
|---|---|---|
| B1 | sancionar 10 días a un perfil limpio | `is_eligible=false`, `access_restricted=true`, 1 fuente activa |
| B2 | revocar esa sanción | `is_eligible=true`, 0 fuentes vivas, proyección converge |
| B3 | sancionar 20 días y revocar una suspensión de 10 del mismo tipo | **sólo** la de 10 se revierte (regresión de `AMD-02b`) |
| B4 | abrir revisión de menor sospechado | medida cautelar + revisión + alerta + auditoría, **0 sanciones** |
| B5 | desestimar la revisión con **una** persona | error: hacen falta dos distintas |
| B6 | desestimar con dos personas distintas | cautelar liberada, estado `dismissed` |
| B7 | apelar una sanción y decidir | `outcome` coherente; sanción revertida si procede |
| B8 | intentar abrir una apelación fuera de plazo | `APPEAL_WINDOW_CLOSED` |
| B9 | llamar una RPC interna desde `authenticated` | `42501` |
| B10 | (si hay una sanción vencida real) `is_eligible` | `true` **sin** que nadie toque la fila |

### Criterio de parada

- B1–B9 en verde → GO a la prueba de rollback.
- **Cualquier** B en rojo → **STOP**. No se ejecuta el rollback sobre un sistema
  que no se ha comprendido todavía: primero se diagnostica, porque el rollback
  borraría la evidencia del fallo.
- B10 sólo se marca si existe el dato; si no, se declara `NOT_EXERCISED`, no
  `PASS`.

---

## §8 · Stage 6 · ROLLBACK DRILL

### Orden

1. `V2_MODERATION_SUPERVISOR_STAFF_ROLLBACK_R2.sql`
2. Reverso del patch: `drop function eligibility_access_restricted(uuid);`
   `drop function moderation_effective_restriction(uuid);` y restauración de
   `is_eligible` / `moderation_refresh_access` desde sus fuentes vigentes.
3. Verificador → **esperado 0 MATCH · 31 DIFFERENT** (discriminación probada en
   local).
4. Reaplicar Stage 1 + 2 + 5.1 y volver al verificador → **31 MATCH** otra vez.

### Criterio de parada

| Comprobación | GO si | STOP si |
|---|---|---|
| tablas del paquete tras rollback | 0 de las 13 existen | alguna sobrevive → **STOP** y limpieza manual revisada |
| funciones del paquete | 0 | alguna sobrevive → **STOP** |
| `is_eligible` tras el reverso | misma `md5(prosrc)` que en Stage 0 §0.3 | distinta → **STOP**, el reverso no es exacto |
| verificador tras rollback | 0 MATCH | MATCH residuales → indican objetos no cubiertos por el rollback |
| reaplicación | vuelve a 31 MATCH | no vuelve → **STOP**: el paquete no es reaplicable |

El punto 4 es la prueba que casi nadie hace y la que más importa: **un rollback
que no se puede deshacer deja el sistema peor que antes**. Si la reaplicación no
vuelve al mismo estado, el rollback es unidireccional y hay que saberlo antes,
no durante un incidente.

---

## §9 · Resumen ejecutable

```
Stage 0  PRECHECK            lectura    0 escrituras   STOP: proyecto ≠ QA
Stage 1  SUBSTRATE_R2        13 tablas  7 clases       STOP: revocaciones ausentes
Stage 2  RPC_R2              9 RPC      0 anon         STOP: superficie abierta
Stage 3  LEGAL + PATCH       3/3 + RPC  identidad      STOP: sin actor autorizado
Stage 4  VERIFIER            31/0/1     lectura        STOP: cualquier DIFFERENT
Stage 5  BEHAVIOR            B1–B9      con actores    STOP: cualquier rojo
Stage 6  ROLLBACK DRILL      reverso    reaplicable    STOP: reverso inexacto
```

## §10 · Precondiciones que dependen del owner

| # | Precondición | Estado |
|---|---|---|
| P1 | Confirmar que el proyecto QA es `lbabocnkvdxjuddbaaarn` | pendiente |
| P2 | Autorizar `createUser` con `service_role` para las identidades de prueba | **pendiente** |
| P3 | Disponer del texto legal de `terms`/`privacy` (o aceptar el PASS-con-declaración) | pendiente (`B5` / legales) |
| P4 | Ventana de ejecución sin uso real de QA | pendiente |

Sin P1 y P2 el runbook se detiene en Stage 3 y no hay certificación de
comportamiento posible. Es la misma conclusión de `AUTH_SESSION_QA_CERTIFIABLE = NO`,
por la misma razón: **lo que falta no es código, es acceso autorizado.**

---

## §11 · Veredicto

```
MODERATION_R2_QA_RUNBOOK = READY
REMOTE_SQL_EXECUTED      = NO
```

Listo para ejecutarse cuando P1–P4 estén resueltas. No ejecutado.
