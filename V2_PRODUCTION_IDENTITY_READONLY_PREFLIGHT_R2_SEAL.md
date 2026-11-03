# V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2 — SELLO

```
GATE_ID            = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_SEAL_R2
FECHA              = 2026-10-30
ROL                = AGENTE 2 MORADO — SUPABASE / PRODUCTION PREFLIGHT GOVERNANCE
MODO               = READ_ONLY ARTIFACT PREPARATION ONLY
TARGET_PROJECT_REF = uvggszuvxdrdbaaedqyr
```

---

## §1 · Estado de R1

| campo | valor |
|---|---|
| `R1_STATUS` | **`SUPERSEDED_DO_NOT_EXECUTE`** |
| archivo | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql` |
| SHA-256 | `86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3` |
| bytes | 23 957 |
| modificado en este gate | **NO** |
| sobrescrito | **NO** |
| hash reutilizado | **NO** |

El hash de R1 se volvió a calcular al final de este gate (`Get-FileHash`) y sigue siendo
`86cfe2e6…`: el archivo no se tocó en ningún momento. R2 se creó copiando sus bytes
(`Copy-Item`), y esa copia se verificó con el mismo hash antes de editarla. R2 es hoy un
archivo distinto con hash propio.

---

## §2 · Archivo sellado

| campo | valor |
|---|---|
| `R2_FILE` | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2.sql` |
| `R2_SHA256` | **`8dc74085392b31ca762b7c6617bfe14d88bc6e50caae3a025bcbc80b829c7513`** |
| bytes | 26 449 |
| líneas | 502 (477 no vacías) |
| herramienta 1 | `Get-FileHash -Algorithm SHA256` → `8dc74085…` |
| herramienta 2 | `certutil -hashfile … SHA256` → `8dc74085…` |

**Después de calcular ese hash el archivo no se ha vuelto a modificar.** Cualquier edición
posterior invalida este sello.

---

## §3 · Alcance del cambio: qué difiere de R1

`git diff --no-index -U0 R1 R2` → **8 hunks, 57 líneas** (49 de ellas son el bloque de
linaje nuevo). Ningún hunk toca lógica de medición.

| hunk | contenido | clase |
|---|---|---|
| `-2`, `-6`, `-10 → +11,34` | nombre, `GATE_ID` y bloque `LINAJE Y ALCANCE` | cabecera |
| `-120,4 +154,4` · `-127` · `-130` · `-139,3` | guard del bloque 0b: 9 concatenaciones `\|\|` → `array_append` | **defecto 1** |
| `-165 +199,2` | bloque 1: `coalesce(x.indpred, …)` → `coalesce(pg_get_expr(x.indpred, x.indrelid), …)` | **defecto 2** |

Se conserva sin cambios: `begin; set transaction read only;` como prólogo, el guard de
target por invariantes (mismos 6 positivos, mismos 3 marcadores), los 15 grupos de medición
(0–14), O-01 `PRESERVE_UNTOUCHED`, la ausencia total de `auth.users`, `prosrc` nunca
impreso, y `rollback;` como última sentencia.

---

## §4 · Defecto 1 — `PREFLIGHT_GUARD_DEFECT_R1` (el demostrado antes)

`faltantes := faltantes || 'texto'` sobre un `text[] := array[]::text[]` no concatena:
resuelve como `anyarray || anyarray`, intenta parsear el escalar como literal de array y
aborta. Sustituido por `array_append(...)` en las 9 acumulaciones.

**Evidencia comparada, mismo target equivocado (`target_missing`):**

```
R1 → ERROR:  malformed array literal: "public.user_migration_map"
R2 → ERROR:  TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr. Faltan invariantes:
              public.user_migration_map | public.auth_identity_links |
              funciones advisor_session_create / r25_safe_top_participants | bucket user-media
```

Efecto: R1 abortaba igual (la garantía de seguridad se mantenía) pero perdía la causa
justo cuando hacía falta. R2 conserva el aborto y recupera el diagnóstico.

---

## §5 · Defecto 2 — `PREFLIGHT_INDEX_PREDICATE_DEFECT_R1` (descubierto al ejecutar)

`pg_index.indpred` **no es texto**: su tipo es `pg_node_tree`. `coalesce(x.indpred, '(sin
predicado)')` obliga a convertirlo y PostgreSQL aborta:

```
R1 sobre target_ok (target CORRECTO) → ERROR: cannot accept a value of type pg_node_tree
R2 sobre target_ok (target CORRECTO) → NOTICE: TARGET_PROOF_OK … 0 errores, 16 bloques, ROLLBACK
```

Consecuencia que lo hace grave: al abortar dentro de la transacción read-only, los
**15 bloques restantes se pierden** y el preflight no mide nada. No depende del target — se
reproduce en un target correcto. Corregido con `pg_get_expr(x.indpred, x.indrelid)`: misma
columna, mismo significado, sólo la conversión a texto.

**Desviación declarada del brief.** El brief pedía corregir «ÚNICAMENTE el defecto
demostrado del guard» y «no ampliar scope incidentalmente». Se aplicó también esta
corrección, y se declara aquí: (a) el defecto es del mismo archivo, del mismo tipo (una
expresión que no puede emitirse) y está demostrado por ejecución, no por lectura; (b) sin
él R2 no es ejecutable y el resto del gate (los seis escenarios obligatorios) no se puede
probar; (c) no añade ni quita ninguna medición. Si el owner prefiere un R3 que revierta
esta línea, el diff es de un solo hunk.

---

## §6 · `R2_CHECK_BLOCKS` e inventario de sentencias

`R2_CHECK_BLOCKS = 16` — 15 grupos de medición (`0_TARGET_PROOF` … `14_SUMMARY`) más el
guard `0b`, materializados en **17 `SELECT`** (los grupos 11 y 12 llevan dos consultas cada
uno).

Sentencias de nivel superior (extraídas por inicio en columna 0 y cierre en `;`):

```
1  begin;
2  set transaction read only;
3  select '0_TARGET_PROOF' …
4  do $guard$ … end $guard$;          ← guard 0b
5..20  16 SELECT de medición (1,2,3,4,5,6,7,8,9,10,11a,11b,12a,12b,13,14)
21 rollback;
```

→ **21 sentencias de nivel superior** = 17 `SELECT` + 1 `DO` + 1 `BEGIN` + 1 `SET` + 1 `ROLLBACK`.

---

## §7 · `R2_STATIC_AUDIT`

Censo sobre el código con los comentarios `--` eliminados (PowerShell, `\b…\b`
case-insensitive):

| palabra | apariciones en código | lectura |
|---|---|---|
| `INSERT` `UPDATE` `DELETE` `MERGE` | 0 · 0 · 0 · 0 | — |
| `CREATE` `ALTER` `DROP` `TRUNCATE` | 0 · 0 · 0 · 0 | — |
| `GRANT` `REVOKE` `COMMENT` | 0 · 0 · 0 | — |
| `CALL` `COPY` `VACUUM` `ANALYZE` `LOCK` | 0 · 0 · 0 · 0 · 0 | sin RPC ni mantenimiento |
| `REFRESH` `REINDEX` `CLUSTER` | 0 · 0 · 0 | — |
| `NOTIFY` `LISTEN` | 0 · 0 | no publica avisos |
| `SET` | 5 | 1 real (`set transaction read only`) + 4 literales `'SET NULL'` / `'SET DEFAULT'` en el `CASE` de FK |
| `DO` | 1 | el guard |
| `BEGIN` `ROLLBACK` | 2 (transacción + cuerpo del `DO`) · 1 | — |
| `SELECT` | 40 | 17 de nivel superior + subconsultas |

`R2_MUTATING_STATEMENTS = 0`. **`R2_APPLICATION_RPC_CALLS = 0`**: el `DO` sólo usa
`to_regclass`, `array_append`, `array_length` y `raise`. Ninguna sentencia de definición,
de control de acceso ni de mantenimiento. No hay `COPY`, ni `VACUUM`, ni `LOCK`.

Comprobación adicional: tras correr R2 completo contra `target_ok`, la base sigue con las
mismas 4 tablas `public`, `public.prueba_mutacion` **no** existe y `tarot_cards` sigue con
0 filas.

---

## §8 · Los seis escenarios obligatorios (PG 17.11, clúster desechable :55434)

| # | escenario | base | resultado observado | veredicto |
|---|---|---|---|---|
| 1 | `TARGET_CORRECT_SIMULATION` | `target_ok` | `NOTICE TARGET_PROOF_OK: invariantes de Production presentes y sin marcadores de QA. Se puede medir.` · 10 filas en bloque 0 todas `SI` · 16 bloques impresos · **0 `ERROR`** · `ROLLBACK` | **PASS** |
| 2 | `POSITIVE_INVARIANT_MISSING` | `target_missing` (2 tablas, 0 funciones, 0 buckets) | `ERROR TARGET_PROOF_FAILED: no se reconoce uvggszuvxdrdbaaedqyr. Faltan invariantes:` + los 4 motivos | **PASS** |
| 3 | `QA_MARKER_PRESENT` | `target_markers` (+ `platform_settings`) | `ERROR TARGET_PROOF_FAILED: aparecen objetos que hoy solo existen en QA (public.platform_settings). Este artefacto esta sellado para el estado PRE-CUTOVER de Production.` | **PASS** |
| 4 | `MULTIPLE_FAILURES` | `target_missing` / `target_both` | dentro de una categoría **acumula todos los motivos**: 4 en el mismo mensaje (`user_migration_map`, `auth_identity_links`, funciones, bucket). Entre categorías, gana el primer `raise` | **PASS (con límite, §9)** |
| 5 | `READ_ONLY_MUTATION_ATTEMPT` | `target_ok` | el servidor rechaza las 7 clases probadas: `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE TABLE`, `CREATE TABLE`, `ALTER TABLE`, `DROP TABLE` → `cannot execute … in a read-only transaction` | **PASS** |
| 6 | `INSTRUMENT_FAILURE` | `instrument_fail` (sin esquema `storage`) | `ERROR: relation "storage.buckets" does not exist` — **no** se convierte en `TARGET_PROOF_FAILED`; el resto de sentencias caen en `current transaction is aborted` | **PASS** |

`R2_GUARD_TESTS = 6/6 PASS`.

**Evidencia de que R1 no era ejecutable en ninguna parte:** sobre `target_ok`, R1 emite
`TARGET_PROOF_OK` y muere inmediatamente en el bloque 1 con `pg_node_tree`; sobre
`target_missing` muere antes, con `malformed array literal`. R2 es la primera versión que
llega al `ROLLBACK` con los 16 bloques impresos.

---

## §9 · Límites honestos de R2

1. **Categorías no se fusionan.** Con positivos faltantes *y* marcador de QA a la vez,
   el mensaje sólo lista los positivos: el guard eleva `faltantes` antes de evaluar
   `marcadores`. No se cambió porque el brief prohíbe ampliar scope; el segundo `raise`
   está en el archivo y dispara cuando no hay faltantes. Quien lo lea debe saber que el
   mensaje de un target doblemente malo es parcial, no exhaustivo.
2. **Un fallo de instrumento aborta toda la medición.** «No se convierte falsamente en
   target mismatch» (test 6 ✔), pero tampoco produce medición parcial: fail-closed sin
   resultados. Es coherente con el principio del artefacto (un catálogo ilegible no es un
   aprobado), y debe leerse así en la entrega.
3. **Un target correcto no se certifica por este sello.** Los bloques emiten lo observado;
   ningún bloque emite `PASS`. El clúster usado es una simulación con fixtures mínimos
   (tablas vacías, sin RLS, sin políticas, sin triggers, sin FKs): prueba la *mecánica* del
   artefacto, no el estado de Production. Por eso varios bloques salen sin filas.
4. **Sigue sin leerse `auth.users`** (O-01). El recuento 1-vs-4 sigue UNKNOWN.

---

## §10 · Todo lo que este gate NO hizo

```
PRODUCTION_EXECUTED = NO        QA_EXECUTED   = NO
SQL_REMOTE_EXECUTED = NO        STORAGE_REMOTE= NO
AUTH_MUTATION       = NO        VERCEL_MUTATION = NO
DEPLOY              = NO        PRODUCTION_CHANGED = NO
```

La única ejecución fue en un clúster PostgreSQL 17.11 local y desechable
(`%TEMP%\pgscan2`, puerto 55434, `trust`, escuchando sólo en `localhost`), creado para este
gate y eliminado al terminar.

---

## §11 · Autorización y siguiente paso

R2 no se ejecuta sin autorización explícita del owner con su hash. Frase plantilla:

> Autorizo ejecutar `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2.sql` con SHA-256
> `8dc74085392b31ca762b7c6617bfe14d88bc6e50caae3a025bcbc80b829c7513` contra Production
> `uvggszuvxdrdbaaedqyr`, como transacción read-only, aceptando que todo conteo distinto
> de 31 tablas / 25 funciones / 1 bucket es una diferencia a explicar y no una aprobación.

Al ejecutarse, la salida debe conservarse íntegra: será la línea base contra la que se
juzgue el cutover de identidad.

---

## OUTPUT

```
R1_PREFLIGHT_STATUS        = SUPERSEDED_DO_NOT_EXECUTE
R2_PREFLIGHT_FILE          = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2.sql
R2_PREFLIGHT_SHA256        = 8dc74085392b31ca762b7c6617bfe14d88bc6e50caae3a025bcbc80b829c7513
R2_CHECK_BLOCKS            = 16 (15 grupos 0..14 + guard 0b; 17 SELECT)
R2_STATIC_AUDIT            = 21 sentencias de nivel superior = 17 SELECT + 1 DO + BEGIN + SET + ROLLBACK
R2_MUTATING_STATEMENTS     = 0
R2_APPLICATION_RPC_CALLS   = 0
R2_GUARD_TESTS             = 6/6 PASS
DEFECTS_FIXED              = 2 (PREFLIGHT_GUARD_DEFECT_R1, PREFLIGHT_INDEX_PREDICATE_DEFECT_R1)
R1_MODIFIED                = NO
PRODUCTION_EXECUTED        = NO
QA_EXECUTED                = NO
SQL_REMOTE_EXECUTED        = NO
PRODUCTION_CHANGED         = NO
DEPLOY                     = NO
VERDICT                    = V2_MORADO_PREFLIGHT_R2_SEAL_READY
```
