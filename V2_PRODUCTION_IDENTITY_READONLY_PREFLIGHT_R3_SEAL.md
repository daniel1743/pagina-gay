# V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3 — SELLO

```
GATE_ID            = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_R3
FECHA              = 2026-10-30
ROL                = AGENTE 2 MORADO — SUPABASE / PRODUCTION PREFLIGHT GOVERNANCE
MODO               = READ_ONLY ARTIFACT PREPARATION ONLY
TARGET_PROJECT_REF = uvggszuvxdrdbaaedqyr
```

---

## §1 · Cadena de linaje

| revisión | archivo | SHA-256 | estado |
|---|---|---|---|
| R1 | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql` | `86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3` | **`SUPERSEDED_DO_NOT_EXECUTE`** |
| R2 | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2.sql` | `8dc74085392b31ca762b7c6617bfe14d88bc6e50caae3a025bcbc80b829c7513` | **`SUPERSEDED_BY_R3_DO_NOT_EXECUTE`** |
| R3 | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql` | `217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457` | **sello vigente** |

R1 y R2 **no se han modificado**. Sus hashes se recalcularon al cerrar este gate y son los
mismos con los que se sellaron. R3 nació como copia byte a byte de R2 (verificada con el
mismo hash antes de editarla).

---

## §2 · Archivo sellado

| campo | valor |
|---|---|
| `R3_FILE` | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql` |
| `R3_SHA256` | **`217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457`** |
| bytes | 26 244 |
| líneas | 501 (476 no vacías) |
| `R3_HASH_TOOL_1` | `Get-FileHash -Algorithm SHA256` → `217a3071…` |
| `R3_HASH_TOOL_2` | `certutil -hashfile … SHA256` → `217a3071…` |

**Después de ese hash el archivo no se ha vuelto a modificar.**

---

## §3 · Defecto de aceptación que corrige R3

`PREFLIGHT_GUARD_SPLIT_RAISE_R2`. El guard de R2 elevaba `faltantes` **antes** de evaluar
`marcadores`. Un target malo por los dos lados —invariantes de Production ausentes **y**
marcadores de QA presentes— abortaba en el primer `raise` y **no reportaba la segunda
clase**, incumpliendo:

```
MULTIPLE_FAILURES = ALL_RELEVANT_TARGET_FAILURE_REASONS_REPORTED
```

**Prueba empírica, mismo target mixto (falta `user_migration_map`, sobran
`platform_settings` y `product_rules`):**

```
R2 → ERROR: TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr.
             Faltan invariantes: public.user_migration_map
             ← las dos marcas de QA desaparecen del diagnóstico

R3 → ERROR: TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr.
             Clases de fallo: 2.
             Motivos: MISSING_PRODUCTION_INVARIANTS [1]: public.user_migration_map
                   || QA_ONLY_MARKERS_PRESENT [2]: public.platform_settings | public.product_rules
```

---

## §4 · Cambio: un único aborto, después de evaluar las dos clases

```sql
declare
  faltantes  text[] := array[]::text[];
  marcadores text[] := array[]::text[];
  motivos    text[] := array[]::text[];
begin
  -- Clase 1 · MISSING_PRODUCTION_INVARIANTS   (6 comprobaciones, sin cambios)
  -- Clase 2 · QA_ONLY_MARKERS_PRESENT         (3 comprobaciones, sin cambios)

  if array_length(faltantes, 1) is not null then
    motivos := array_append(motivos, format('MISSING_PRODUCTION_INVARIANTS [%s]: %s', …));
  end if;
  if array_length(marcadores, 1) is not null then
    motivos := array_append(motivos, format('QA_ONLY_MARKERS_PRESENT [%s]: %s', …));
  end if;

  if array_length(motivos, 1) is not null then
    raise exception 'TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr. Clases de fallo: %. Motivos: %', …
  end if;

  raise notice 'TARGET_PROOF_OK: …';
end
```

- **Mismo criterio de target:** las mismas 6 invariantes y los mismos 3 marcadores. El aborto
  sigue ocurriendo en cuanto falla cualquiera de las dos clases.
- **Sin nuevas invariantes**, sin eliminadas, sin tocar bloques de medición.
- **Sin información sensible:** sólo nombres de objetos de catálogo, que el artefacto ya
  imprimía en los bloques 0 y 1.
- El `hint` de las dos ramas se unifica en uno; es texto de ayuda, no criterio.

---

## §5 · `FUNCTIONAL_DIFF = TARGET_GUARD_DIAGNOSTIC_AGGREGATION_ONLY`

Dos pruebas independientes:

1. `git diff --no-index -U0 R2 R3` → **11 hunks**, todos por encima de la línea 178:
   5 en la cabecera de identidad/linaje y 6 dentro del bloque 0b (el guard).
   Ningún hunk toca los bloques 1–14.
2. **Prueba fuerte, no de diff textual:** se extrajo de cada archivo todo lo que sigue a la
   línea `$guard$;` y se comparó:

```
cola R2 = 15 488 caracteres   SHA-256 b819a59bef00831a52215d6955ac9904452539bc397a30a4eff0ab03158facec
cola R3 = 15 488 caracteres   SHA-256 b819a59bef00831a52215d6955ac9904452539bc397a30a4eff0ab03158facec
idénticas = True
```

`UNEXPECTED_DIFFS = 0`. La cabecera no es funcional; lo único que cambia de comportamiento
es el bloque 0b.

---

## §6 · Matriz de pruebas · `R3_TESTS = 8/8 PASS`

Clúster PostgreSQL 17.11 desechable (`%TEMP%\pgscan3`, puerto 55435, `trust`, sólo
`localhost`), seis bases con fixtures construidas para cada caso. **Todas las bases incluyen
un índice parcial real** (`create index … where id > 0`) para forzar `indpred` no nulo.

| # | prueba | base | resultado observado | veredicto |
|---|---|---|---|---|
| T1 | `CORRECT_TARGET_SIMULATION` | `t1_ok` | `NOTICE TARGET_PROOF_OK`; 10 filas de bloque 0 todas `SI`; **16 bloques alcanzables**; **0 `ERROR`**; `ROLLBACK` | **PASS** |
| T2 | `MISSING_INVARIANT_ONLY` | `t2_missing` | `Clases de fallo: 1. Motivos: MISSING_PRODUCTION_INVARIANTS [1]: public.user_migration_map` | **PASS** |
| T3 | `QA_MARKER_ONLY` | `t3_marker` | `Clases de fallo: 1. Motivos: QA_ONLY_MARKERS_PRESENT [1]: public.platform_settings` | **PASS** |
| T4 | `MULTIPLE_MISSING_INVARIANTS` | `t4_multi` | `MISSING_PRODUCTION_INVARIANTS [4]: public.user_migration_map \| public.auth_identity_links \| funciones advisor_session_create / r25_safe_top_participants \| bucket user-media` | **PASS** |
| T5 | `MIXED_BAD_TARGET` | `t5_mixed` | `Clases de fallo: 2. Motivos: MISSING_PRODUCTION_INVARIANTS [1]: public.user_migration_map \|\| QA_ONLY_MARKERS_PRESENT [2]: public.platform_settings \| public.product_rules` — **ambas clases en el mismo diagnóstico** | **PASS** |
| T6 | `READ_ONLY_MUTATION_ATTEMPT` | `t1_ok` | el servidor rechaza `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` (`cannot execute … in a read-only transaction`); sin residuo: `prueba_mutacion` no existe, la columna `z` no se creó | **PASS** |
| T7 | `INDEX_PREDICATE_BLOCK` | `t1_ok` | bloque 1 emite el índice parcial con `predicado = (id > 0)` (vía `pg_get_expr`), **no aborta por `pg_node_tree`** y los bloques 2–14 se ejecutan hasta `14_SUMMARY` | **PASS** |
| T8 | `INSTRUMENT_FAILURE` | `t8_instrument` | `ERROR: relation "storage.buckets" does not exist` — **no** se presenta como `TARGET_PROOF_FAILED` | **PASS** |

**Nota de T4/T8 (misma raíz, distinta lectura):** si falta el esquema `storage` entero, el
guard no puede evaluar el bucket y muere como **fallo de instrumento** (T8), no como target
equivocado. Para que «bucket ausente» se reporte como invariante faltante, la tabla
`storage.buckets` tiene que existir (T4). Es el comportamiento correcto —un catálogo
ilegible no se convierte en veredicto— y debe leerse así en la entrega.

---

## §7 · `R3_STATIC_AUDIT`

Sentencias de nivel superior (inicio en columna 0, sin comentarios): **21**

```
begin;  ·  set transaction read only;  ·  select '0_TARGET_PROOF' …  ·  do $guard$ … $guard$;
16 SELECT de medición (1,2,3,4,5,6,7,8,9,10,11a,11b,12a,12b,13,14)  ·  rollback;
```

= 17 `SELECT` + 1 `DO` + 1 `BEGIN` + 1 `SET` + 1 `ROLLBACK`.

Censo sobre el código con los comentarios `--` eliminados:

| palabra | apariciones | lectura |
|---|---|---|
| `INSERT` `UPDATE` `DELETE` `MERGE` | 0 · 0 · 0 · 0 | — |
| `CREATE` `ALTER` `DROP` `TRUNCATE` | 0 · 0 · 0 · 0 | — |
| `GRANT` `REVOKE` `COMMENT` | 0 · 0 · 0 | — |
| `CALL` `COPY` `VACUUM` `ANALYZE` `LOCK` | 0 · 0 · 0 · 0 · 0 | sin RPC ni mantenimiento |
| `NOTIFY` `LISTEN` | 0 · 0 | no publica avisos |
| `SET` | 5 | 1 real (`set transaction read only`) + 4 literales `'SET NULL'`/`'SET DEFAULT'` del `CASE` de FK |
| `BEGIN` `ROLLBACK` `DO` | 2 (transacción + cuerpo) · 1 · 1 | — |
| `SELECT` | 40 | 17 de nivel superior + subconsultas |

`R3_MUTATING_STATEMENTS = 0`. `R3_APPLICATION_RPC_CALLS = 0`: el `DO` usa sólo
`to_regclass` (14), `array_append` (11), `array_length` (6), `array_to_string` (4),
`format` (2) y `raise` (2) — todos built-ins.

- `auth.users` → **0 apariciones** (O-01 `PRESERVE_UNTOUCHED` intacto).
- `prosrc` → 1 aparición en un `SELECT`, dentro de `md5(p.prosrc)` / `length(p.prosrc)` en el
  bloque 10: **huella y tamaño, nunca el cuerpo**.
- Prólogo y cierre: `begin;` → `set transaction read only;` → … → `rollback;`, idéntico a R2.

---

## §8 · Lo que este gate NO hizo

```
PRODUCTION_EXECUTION_AUTHORIZED = NO
PRODUCTION_EXECUTED = NO     QA_EXECUTED = NO     SQL_REMOTE_EXECUTED = NO
PRODUCTION_CHANGED  = NO     VERCEL_CHANGED = NO  SUPABASE_CHANGED = NO
STORAGE_CHANGED     = NO     DEPLOY = NO
```

La única ejecución fue en el clúster desechable local, detenido y eliminado al terminar.

---

## §9 · Autorización pendiente

Frase plantilla para el owner:

> Autorizo ejecutar `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql` con SHA-256
> `217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457` contra Production
> `uvggszuvxdrdbaaedqyr`, como transacción read-only, aceptando que todo conteo distinto de
> 31 tablas / 25 funciones / 1 bucket es una diferencia a explicar y no una aprobación.

---

## OUTPUT

```
R1_STATUS                        = SUPERSEDED_DO_NOT_EXECUTE
R2_STATUS                        = SUPERSEDED_BY_R3_DO_NOT_EXECUTE
R3_FILE                          = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R3.sql
R3_SHA256                        = 217a30712fac3087c77616181717913520f8aba31f687659bed9d61e0d1fb457
R3_HASH_TOOL_1                   = Get-FileHash -Algorithm SHA256
R3_HASH_TOOL_2                   = certutil -hashfile … SHA256
R3_CHECK_BLOCKS                  = 16 (15 grupos 0..14 + guard 0b; 17 SELECT)
R3_TESTS                         = 8/8 PASS
R3_STATIC_AUDIT                  = 21 sentencias = 17 SELECT + 1 DO + BEGIN + SET + ROLLBACK; RPC de aplicación = 0
R3_MUTATING_STATEMENTS           = 0
R3_MIXED_TARGET_FAILURE_DIAGNOSTIC = PASS
R3_INDEX_PREDICATE               = PASS
FUNCTIONAL_DIFF                  = TARGET_GUARD_DIAGNOSTIC_AGGREGATION_ONLY
UNEXPECTED_DIFFS                 = 0
R1_MODIFIED                      = NO
R2_MODIFIED                      = NO
PRODUCTION_EXECUTION_AUTHORIZED  = NO
VERDICT                          = V2_MORADO_PREFLIGHT_R3_SEAL_READY
```
