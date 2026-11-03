# V2_NOTIFICATIONS_P0_VERIFIER_42P01_ROOT_CAUSE_R3

**Gate:** `V2_NOTIFICATIONS_P0_VERIFIER_42P01_ROOT_CAUSE_R3`
**Modo:** `READ_ONLY / DIAGNOSTIC_DESIGN_ONLY / NO_EXECUTION`
**Fecha:** 2026-10-27 · **Destino de la medición:** QA `lbabocnkvdxjuddbaarn` · **NO PRODUCTION**
**Estado de partida:** normalización **ya ejecutada y commiteada** en QA (`ba9ed1e0…`) — no se reejecuta, no se revierte.
**Veredicto:** `V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_READY`

---

## 0. Registro de corrección

`R2 = FAIL`. Aceptado sin matices. La hipótesis de R2 —«eliminando la clase de resolución de nombres el 42P01 desaparece»— **no está demostrada** y no se vuelve a afirmar. En este gate **no se ha reescrito el verifier**, tal como se pidió.

Lo que sigue no es otra hipótesis sobre una línea: es la medición de **qué expresiones pueden producir ese mensaje** y la comprobación de si R2 contiene alguna.

---

## 1. Qué se ha ejecutado en este gate

Todo fuera de QA y de Producción, en un cluster PostgreSQL 17.11 desechable (`initdb` en directorio temporal, borrado al terminar):

| # | Acción | Resultado |
|---|---|---|
| 1 | Auditoría byte a byte de R2 | 1 sola sentencia, **1** `;`, LF, UTF-8 sin BOM, sin CR suelto, 32.089 B, `374f204a…` |
| 2 | `grep` de la clase reg completa | 0 `::regclass`, 0 `::regtype`, 0 `::regnamespace`, 0 `to_reg*`, 0 `information_schema`, 0 `FROM`+literal |
| 3 | Firmas reales de la familia `has_*_privilege` desde `pg_proc` | 30 formas (tabla en §3) |
| 4 | Reproducción de **cada** productor del mensaje | 4 productores confirmados (§2) |
| 5 | R2 íntegro sobre un fixture fiel a QA | **limpio, 75 filas**, `failures = 5` (huecos del fixture, no errores) |
| 6 | R2 íntegro sobre base vacía | limpio, 75 filas |
| 7 | Casos degenerados de privilegios (`NULL::oid`, `0::oid`, rol ausente) | medidos (§3) |

---

## 2. Los productores exactos del mensaje (medidos, no deducidos)

`ERROR: 42P01: relation "public" does not exist` aparece **solo** cuando PostgreSQL resuelve el nombre desnudo `public` como relación. Las cuatro formas que lo producen, ejecutadas una por una:

| probeta | resultado |
|---|---|
| `select 'public'::regclass;` | `ERROR: relation "public" does not exist` ✔ |
| `select 1 from public;` | `ERROR: relation "public" does not exist` ✔ |
| `select pg_relation_size('public');` | `ERROR: relation "public" does not exist` ✔ |
| **`select has_table_privilege('public','SELECT');`** | **`ERROR: relation "public" does not exist`** ✔ |

Y las que **no** lo producen, también medidas:

| probeta | resultado real |
|---|---|
| `select 'public'::regnamespace;` | `public` (sin error) |
| `select 'public'::regtype;` | `ERROR: type "public" does not exist` |
| `has_table_privilege('anon'::name, oid, 'SELECT')` con rol ausente | `ERROR: role "anon" does not exist` |
| `to_regclass(…)`, `to_regprocedure(…)` | `NULL` (nunca lanzan) |
| `has_function_privilege('public','EXECUTE');` | `ERROR: expected a left parenthesis` |

**Consecuencia dura:** el mensaje exige un literal `public` en posición de nombre de relación, o un valor `'public'` entregado a una sobrecarga que resuelve nombres en tiempo de ejecución. No hay una quinta vía.

---

## 3. Firmas reales de `has_*_privilege` (desde `pg_proc`, PG 17.11)

```
has_table_privilege(name,  oid, text)     has_function_privilege(name,  oid, text)
has_table_privilege(name,  text, text)    has_function_privilege(name,  text, text)
has_table_privilege(oid,   oid, text)     has_function_privilege(oid,   oid, text)
has_table_privilege(oid,   text)          has_function_privilege(oid,   text)
has_table_privilege(oid,   text, text)    has_function_privilege(oid,   text, text)
has_table_privilege(text,  text)          has_function_privilege(text,  text)
```

La advertencia del owner es correcta y queda confirmada: **estas funciones tienen sobrecargas cuyo segundo argumento es un nombre en `text`, y esas sobrecargas sí resuelven el nombre en tiempo de ejecución**. `has_table_privilege('public','SELECT')` es exactamente ese caso, y por eso produce el mensaje buscado.

Medido además (casos degenerados, para descartar el fallo silencioso):

| llamada | resultado |
|---|---|
| `has_table_privilege('anon'::name, (…oid…), 'SELECT')` | `true` — firma exacta, sin resolución de nombre |
| `has_table_privilege('anon'::name, NULL::oid, 'SELECT')` | `NULL` (no error) |
| `has_table_privilege('anon'::name, 0::oid, 'SELECT')` | `NULL` (no error) |
| `has_table_privilege('anon'::name, 'public.notifications', 'SELECT')` | `true` — aquí **sí** hay resolución de nombre, y funciona |
| `has_function_privilege('authenticated'::name, NULL::oid, 'EXECUTE')` | `NULL` (no error) |

---

## 4. Auditoría de R2 contra esa superficie

**17 apariciones del token `public` en líneas de código**, clasificadas:

| forma | nº | ¿puede resolver un nombre? |
|---|---|---|
| `nspname = 'public'` y `schemaname = 'public'` (comparación con columna `name`) | 10 | No |
| `proconfig like '%search_path=public, pg_temp%'` | 2 | No |
| literales de presentación (`'public, pg_temp'`, `'schema public'`, `'publicación…'`) | 3 | No |
| regex/like sobre `prosrc` (`public\.notifications`, `public.blocks`) | 2 | No |

**17 llamadas a `has_table_privilege` / `has_function_privilege`**: todas son `(name, oid, text)`, el segundo argumento es siempre `oid` de catálogo o `NULL::oid`. Firma exacta ⇒ nunca caen en las sobrecargas `(…, text, text)`. Verificado también de forma ejecutiva: R2 corre limpio, y en el bloque 19/22 del diagnóstico se mide que `NULL::oid` devuelve `NULL` sin error.

**No hay ninguna expresión en R2 que sea capaz de producir el mensaje.** Eso no es una opinión: son las cuatro probetas de §2 contra las 17 apariciones de §4, más la ejecución íntegra del fichero.

---

## 5. El dato que cambia el caso

El verificador **B-14** (`V2_NOTIFICATIONS_QA_SUBSTRATE_READONLY_VERIFIER_R1.sql`) **ya se ejecutó con éxito en QA** y contiene:

```sql
to_regclass('public.profiles')                                  -- línea 79
'pg_class'::regclass      'pg_proc'::regclass                   -- líneas 197-207
has_table_privilege(r.role_name::name, t.relid, p.priv::text)    -- línea 156
```

Es decir: en **ese mismo proyecto de QA**, la resolución de nombres con `regclass`, la tolerante con `to_regclass` y la familia `has_table_privilege` con OID **funcionan normalmente**. El entorno no es la causa, y el `search_path` tampoco puede serlo: `pg_catalog` se resuelve primero de forma implícita.

---

## 6. Causas restantes (ordenadas) y cómo las separa el diagnóstico

**C1 — el texto ejecutado no era el texto entregado.** Es la única explicación que cubre el hecho bruto: **el mismo mensaje, byte a byte, con dos ficheros estructuralmente distintos**, y ninguno de los dos capaz de emitirlo. Mecanismo concreto y único: una llamada que cae en `has_table_privilege(…, text, text)` con el valor `'public'` — que es el productor número 4 de §2 y **no exige ningún cast**. Sub-escenarios: pestaña con contenido previo, selección parcial, o versión anterior en el mismo buffer.

**C2 — el editor asoció al verifier un error de otra sentencia del buffer.** Mismo síntoma, causa distinta, misma medición.

**C3 — una función de usuario en `public` sombrea una del sistema.** Solo posible si el `search_path` nombra `pg_catalog` **después** de `public`. El bloque `S1` lo mide; `ENV` imprime el `search_path` real.

**C4 — descartable.** Ninguna función de usuario se ejecuta desde el verifier, así que no hay resolución de nombres dentro de un `SECURITY DEFINER`.

---

## 7. El diagnóstico (un solo SQL)

`V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_R3.sql` — 253 líneas, SHA-256 `fd106dad2c23ec4a2d4e0b3c7d5d85196e00ac3e46ac3c2de433d7ce57533c58`.

Ejecuta **cada construcción de R2 por separado**, con el error capturado, y devuelve `ord | block | status | detail`. 36 bloques, mapeados a la lista del encargo:

| grupo | bloques | construcciones de R2 que prueba |
|---|---|---|
| A | 2–3 | `pg_namespace`, esquema `public` |
| B | 4–6 | `pg_class`, `notifications`, CTE `rels` |
| C | 7–9 | `pg_attribute`, `format_type`, columnas generadas |
| D | 10–12 | `pg_proc`, `distinct on (proname, pronargs)`, `notification_emit(…10)` |
| E | 13 | `pg_trigger` |
| F | 14–15 | `pg_policies`, `qual like '%auth.uid()%'` |
| G | 16–20 | `pg_roles` y **las 4 formas** de `has_table_privilege`, incluida la de nombre en `text` |
| H | 21–22 | `has_function_privilege`, incluido `NULL::oid` |
| I | 23–24 | `pg_publication_tables` |
| J | 25–29 | `substring(text,text)`, `~ '\m…\M'`, `~*`, `proconfig`, `like` |
| K | 30–31 | **composición**: `WITH` + `UNION ALL` + subconsulta escalar sobre la CTE + `filter` + `string_agg` + `order by` |
| S | 32 | sombreado de funciones del sistema (C3) |
| **Z1-Z2** | 33–34 | **calibración deliberada**: las dos probetas que DEBEN fallar con el mensaje exacto |
| Z3 | 35 | regresión de las formas de B-14 que ya funcionaron en QA |
| ENV | 36 | `pg_stat_statements`: si existe, puede mostrar el texto realmente ejecutado |

**Nota de escritura:** la única escritura es una tabla **temporal de sesión** (`pg_temp`). No toca `public`, ni filas, ni permisos, ni la normalización. Se usa porque PL/pgSQL es la única forma de capturar el error de cada bloque sin abortar el resto.

**Nota de lectura previa:** `Z1` y `Z2` **deben** salir `ERR 42P01`. Si salen, el mensaje del owner queda calibrado. `OPT_STAT` puede salir `ERR 42P01` con el mensaje `relation "pg_stat_statements" does not exist` — es esperado y **no** es el fallo buscado.

---

## 8. Árbol de decisión

1. **`CANARY` = `CHACTIVO_R3_CANARY_7f3a`** y `Z1`/`Z2` = `ERR 42P01` con el texto exacto
   → calibración correcta, sigue.
2. **Algún bloque de A–K sale `ERR`** → **esa** es la expresión responsable; el número de bloque identifica la línea de R2. Se diseña R3 sin ella. *(Es el resultado que buscamos.)*
3. **A–K todos `OK`, `S1 = NONE`** → ninguna construcción de R2 puede producir ese mensaje **en esta base**. Por eliminación: C1 o C2. Entonces, y solo entonces, R3 se entrega como el **mismo** verifier con un canario de integridad: la primera fila imprime el SHA-256 esperado del fichero, de modo que el texto ejecutado quede demostrado y no supuesto.
4. **`S1 ≠ NONE`** → hay sombreado en `public`; se documenta la función y se cualifica cada llamada con `pg_catalog.` en R3.
5. **`CANARY` distinto o ausente** → el texto no llegó íntegro; se para y se repite el pegado.

---

## 9. Lo que NO se ha hecho

- No se ha vuelto a ejecutar la normalización (sigue commiteada, `ba9ed1e0…`).
- No se ha hecho rollback.
- No se ha tocado Producción `uvggszuvxdrdbaaedqyr`.
- No se ha ejecutado nada en QA.
- No se ha reescrito el verifier: no hay R3 hasta que la causa esté medida.
- No se declara PASS en ningún punto de este documento.

**Veredicto: `V2_NOTIFICATIONS_P0_VERIFIER_42P01_DIAGNOSTIC_READY`**
