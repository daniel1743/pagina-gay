# V2 · Notificaciones · R6 · `42P01 relation "public" does not exist` · Causa raíz exacta · R1

**Gate:** `V2_NOTIFICATIONS_R6_42P01_EXACT_ROOT_CAUSE_R1`
**Modo:** `STATIC_FORENSIC + READ_ONLY_DIAGNOSTIC_DESIGN`
**Fecha:** 2026-10-28
**Proyecto afectado:** QA `lbabocnkvdxjuddbaarn`
**Production `uvggszuvxdrdbaaedqyr`:** no tocado, no leído, no mencionado en ningún SQL de este gate.

**Estado registrado del incidente (dado por el owner, no reinterpretado):**

| objeto | estado |
|---|---|
| A · `public.user_preferences` en QA | ejecutado con éxito por el owner |
| B · reconciliador QA | ejecutado y `COMMIT` con éxito por el owner |
| R6 `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `READ_ONLY_VERIFIER / FAILED_42P01 / ROOT_CAUSE_REQUIRED` |
| QA | `SUBSTRATE_APPLIED / RECONCILED / NOT_CERTIFIED` |

No se pone en duda A ni B. No se reejecuta ninguna mutación. No se ha ejecutado nada
contra QA ni contra Production en este gate: **cero mutaciones, cero ejecuciones remotas**.

---

## 0. Resumen ejecutivo

El gate pedía demostrar **qué expresión del R6 realmente ejecutado** puede emitir
`relation "public" does not exist`. La respuesta, sostenida por tres pruebas independientes:

1. **El fichero es el registrado** (§1): SHA-256 `9ebc20b7…`, 699 líneas, 38.301 bytes,
   `ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42`. No cambió después de su
   entrega.
2. **El conjunto cerrado de productores del mensaje está medido, no citado** (§3): siete
   constructos lo producen y cinco candidatos parecidos **no** lo producen, recalibrados aquí en
   un clúster desechable. Y uno solo de esos siete es compatible con que el nombre tenga **un
   componente**: la resolución de un nombre desnudo `public` en posición de relación.
3. **En el fichero no existe ninguna de esas siete** (§4, §5). Las 22 apariciones de `public` son
   comparaciones textuales, literales de presentación o patrones; **ninguna** está en posición de
   relación ni es argumento de una función que resuelva nombres. El código de R6 no contiene
   `::reg*`, ni `to_reg*`, ni `has_*_privilege`, ni `pg_relation_size`, ni `nextval`, ni `format`,
   ni `quote_ident`, ni `information_schema`, ni SQL dinámico.

Conclusión **enunciada con su alcance exacto**:

> **El texto de R6, tal como está en disco, no contiene ninguna expresión capaz de emitir ese
> mensaje.** Eso no es todavía una causa raíz del fallo de QA: es la demostración de que la causa
> **no está en el texto del fichero**. El fallo observado sólo puede venir de (a) un texto
> ejecutado distinto del fichero, (b) un error atribuido a R6 pero emitido por otra sentencia del
> mismo buffer, o (c) un error de otra consulta/sesión que el editor mostró asociado a R6.

`V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql` está preparado para distinguir (a), (b) y
(c) en **una sola ejecución** en QA, sin mutar nada (§8), y se entrega **sin ejecutar**.

**Veredicto:** `V2_NOTIFICATIONS_R6_42P01_PINPOINT_READY`.

---

## 1. Identidad exacta del R6 físico

El gate exige demostrarla, no asumirla.

| comprobación | valor medido en este gate | ¿coincide con el registro? |
|---|---|---|
| fichero | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | — |
| SHA-256 | `9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c` | **sí** — es el hash registrado `9ebc20b7…` |
| líneas | **699** | sí (registro en el manifiesto y en el paquete de R6) |
| bytes | **38.301** | sí |
| `ARTIFACT_ID` (línea 3) | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` | sí |
| versión declarada (línea 4) | `6.0` | sí |
| modo declarado (línea 6) | `READ_ONLY / SINGLE_STATEMENT / STATELESS / NAME_RESOLUTION_FREE` | es la afirmación que este gate re-deriva, no la prueba (§2) |
| destino declarado (línea 7) | `QA lbabocnkvdxjuddbaarn · NO PRODUCTION` | coherente con dónde falló |
| sentencias de nivel superior | **1** (`with recursive … select … order by 1,2,3;` línea 688–699) | coherente con `SINGLE_STATEMENT` |

No hay evidencia de que el fichero se haya modificado después de su entrega: el hash es el
registrado y no hay otra versión de R6 en el repositorio.

**Esto fija el objeto de análisis**, pero no prueba qué texto llegó al motor. Esa distinción es el
eje de todo el gate, y se mantiene hasta el final.

---

## 2. Por qué aquí no se cita el análisis anterior

Los informes previos (`…_VERIFIER_42P01_ROOT_CAUSE_R3`, `…_VERIFIER_R5_STATIC_ROOT_CAUSE_R1`)
concluyeron que R6 era `NAME_RESOLUTION_FREE`. QA los contradijo al fallar. Por tanto, en este
documento **esa conclusión no se usa como premisa en ningún punto**.

Todo lo que sigue se deriva de:

- el fichero actual (§1), leído íntegro y censado con herramientas, no de memoria;
- una medición nueva del conjunto de productores, hecha en este gate (§3);
- una ejecución nueva del texto completo contra una réplica local del estado de QA (§6).

El resultado vuelve a caer en el mismo sitio que el análisis anterior. Eso es un hecho que se
reporta **después** de la demostración, no el argumento. Y hay una diferencia sustantiva con la
situación previa: ahora está medido **por qué** el mensaje no puede salir del texto, cuáles son
las expresiones concretas descartadas, y qué clase de evidencia falta para señalar la causa real.

---

## 3. Conjunto cerrado de productores del mensaje — medido en este gate

### 3.1 Cómo se midió

Clúster PostgreSQL **17.11** desechable, `initdb` en un directorio temporal, `listen` en
`127.0.0.1:55461`, dos bases de datos con dos estados de catálogo (§6.1), roles `anon` /
`authenticated` / `service_role` creados para reproducir la forma de Supabase. Cada expresión se
ejecutó por separado y se capturaron `SQLSTATE` y `MESSAGE_TEXT` con `GET STACKED DIAGNOSTICS`.
Los siete calibradores y los cinco contraejemplos se volvieron a ejecutar **en el propio
diagnóstico** (§8, `CAL-*` y `NPR-*`) para que QA no dependa de esta tabla.

Obligatorio decirlo: **esto no es QA.** Es una réplica del *texto* y de la *forma* del catálogo. No
demuestra qué hay en el catálogo de QA; demuestra qué hace cada expresión.

### 3.2 Expresiones que SÍ producen exactamente `relation "public" does not exist` (42P01)

| # | expresión | resultado | ¿medido? |
|---|---|---|---|
| P1 | `select 'public'::regclass::text` | 42P01 `relation "public" does not exist` | sí |
| P2 | `select 1 from public limit 0` | 42P01 · idéntico | sí |
| P3 | `select pg_relation_size('public')::text` | 42P01 · idéntico | sí |
| P4 | `select pg_total_relation_size('public')::text` | 42P01 · idéntico | sí |
| P5 | `select has_table_privilege('public','SELECT')::text` | 42P01 · idéntico | sí |
| P6 | `select has_table_privilege('anon','public','SELECT')::text` | 42P01 · idéntico | sí |
| P7 | `select nextval('public')::text` | 42P01 · idéntico | sí |

### 3.3 Expresiones parecidas que NO lo producen

| # | expresión | resultado real | por qué no |
|---|---|---|---|
| N1 | `to_regclass('public')` | `NULL` (00000) | no lanza; devuelve NULL |
| N2 | `'public'::regnamespace` | `public` (00000) | el *schema* `public` existe |
| N3 | `'public'::regtype` | 42704 `type "public" does not exist` | otro SQLSTATE, otro texto |
| N4 | `has_schema_privilege('public','USAGE')` | `true` | resuelve como schema, no como relación |
| N5 | `has_function_privilege('public','EXECUTE')` | 22P02 `expected a left parenthesis` | el 2.º argumento debe ser una firma |

### 3.4 Discriminador de origen: línea y puntero

Dentro de `P1–P7` hay dos familias, y se distinguen **sin instrumentación**, leyendo el error que
el owner ya vio:

| familia | productores | forma del error |
|---|---|---|
| resolución en **parseo** | P1, P2, P3, P4, P7 | acompaña `LÍNEA n: …` y un puntero `^` bajo el token |
| resolución en **ejecución** | P5, P6 | **no** lleva línea ni puntero: `ERROR: 42P01: relation "public" does not exist` a secas |

Esto convierte una sola observación en evidencia: si el error original mostró `LÍNEA` + `^`, el
productor era un nombre desnudo en posición de relación (P1–P4, P7); si no la mostró, fue una
llamada `has_*_privilege` con un argumento de texto `'public'` (P5, P6). **Ninguna de las dos
cosas existe en el fichero** (§4, §5) — pero el caso queda cerrado en una línea si esa traza se
aporta (§10).

### 3.5 Condición necesaria, y por qué el nombre tiene un solo componente

El mensaje dice `relation "public"`. PostgreSQL cita siempre el nombre **tal como se escribió**: una
referencia cualificada mal formada imprime `relation "public.notifications" does not exist`. Que el
nombre citado sea `public` obliga a que el nombre resuelto haya sido **el identificador desnudo
`public`**. Es decir:

- una referencia `FROM`/`JOIN`/`INTO` a `public` a secas (P2);
- un `::regclass` / `pg_*_size` / `nextval` con la cadena `'public'` (P1, P3, P4, P7);
- una `has_*_privilege` cuyo argumento de relación sea la cadena `'public'` (P5, P6).

Nota de exhaustividad: 42P01 con nombre de un componente también aparece cuando falta una **CTE o
un alias** (`relation "rels" does not exist`). R6 define 19 CTE — `ns, rels, atts, cols, n_oid, nrel,
natts, fns0, fns, trgs, pgr, aroles, role_closure, tacl, facl, tpriv, fpriv, checks, report` — y
ninguna se llama `public`. Esta clase se cierra por censo, no por suposición.

---

## 4. Censo exhaustivo de `public` en R6

Medición: 22 apariciones de la **palabra** `public` (case-insensitive, con límite de palabra) en
**22 líneas distintas**. El conteo ingenuo de subcadena da **25**: las 3 restantes son dos
`pg_publication_tables` (líneas 61 y 641) y un fragmento de `publicación` (línea 639). No son el
token.

Clasificación por función sintáctica: **7 en comentario · 8 en comparación contra columna de texto
de catálogo · 2 en literal de presentación · 5 en patrón textual sobre `prosrc`/`proconfig`**.
**0 en posición de relación. 0 como argumento de función que resuelva nombres.**

| # | línea | contexto | expresión completa (recortada) | resolución que hace PG | ¿42P01? |
|---|---|---|---|---|---|
| 1 | 30 | comentario | `(ningún otro rol, y PUBLIC nada)` | ninguna | no |
| 2 | 31 | comentario | `grantee = 0 es PUBLIC.` | ninguna | no |
| 3 | 38 | comentario | `PUBLIC EXECUTE**.` | ninguna | no |
| 4 | 42 | comentario | `grantee = 0 es PUBLIC.` | ninguna | no |
| 5 | 59 | comentario | ``El token `public` aparece únicamente…`` | ninguna | no |
| 6 | **83** | código · CTE `ns` | `where n.nspname = 'public'` | `nspname` es `name`; la cadena es `unknown` → `name`; **comparación texto =** | no |
| 7 | 164 | comentario | `grantee = 0 es PUBLIC.` | ninguna | no |
| 8 | 202 | comentario | `-- defecto: PUBLIC EXECUTE` | ninguna | no |
| 9 | **221** | código · `1_CONTEXT` | `union all select 1,'1_CONTEXT','schema public',` | literal de presentación en la columna `item` | no |
| 10 | **308** | código · `4_POLICIES` | `where schemaname = 'public' and tablename = 'notifications'` | `pg_policies.schemaname` es `name`; comparación texto = | no |
| 11 | **314** | código · `4_POLICIES` | ídem | ídem | no |
| 12 | **319** | código · `4_POLICIES` | ídem | ídem | no |
| 13 | **323** | código · `4_POLICIES` | ídem | ídem | no |
| 14 | **390** | código · `6_EMITTER` | `'public, pg_temp',` | literal de presentación (valor esperado) | no |
| 15 | **393** | código · `6_EMITTER` | `like '%search_path=public, pg_temp%'` | `LIKE` sobre `text` (`array_to_string(proconfig,',')`) | no |
| 16 | **422** | código · `6_EMITTER` | `'insert into public\.notifications\s*\(([^)]*)\)'` | patrón de `substring(text,text)` sobre `prosrc`; el `\.` está escapado: **regex**, no SQL | no |
| 17 | **447** | código · `6_EMITTER` | `like '%public.blocks%'` | `LIKE` sobre `prosrc` | no |
| 18 | **507** | código · `7_READ_FUNCTIONS` | `like '%search_path=public, pg_temp%'` | `LIKE` sobre `array_to_string(proconfig,',')` | no |
| 19 | **587** | código · `8_PRODUCERS` | `prosrc ~* 'insert\s+into\s+public\.notifications'` | regex `~*` sobre `prosrc` | no |
| 20 | **643** | código · `10_REALTIME` | `where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'` | `pg_publication_tables.schemaname` es `name`; comparación texto = | no |
| 21 | **648** | código · `10_REALTIME` | `where schemaname = 'public' and tablename = 'notifications'` | `pg_policies.schemaname`; comparación texto = | no |
| 22 | **651** | código · `10_REALTIME` | ídem | ídem | no |

Contraste con lo que R6 declara de sí mismo (líneas 59–62): «El token `public` aparece únicamente
como comparación textual en `pg_namespace.nspname`, `pg_policies.schemaname` y
`pg_publication_tables.schemaname`, como patrón sobre `prosrc`/`proconfig`, o como cadena de
presentación. Nunca como nombre de objeto.» **El censo independiente confirma esa frase
ocurrencia por ocurrencia.**

---

## 5. Constructos de clase productora en el código de R6: cero ejecutables

Sobre las **572 líneas de código** de R6 (comentarios `--` eliminados):

| constructo | apariciones en código | lectura |
|---|---|---|
| `::regclass` `::regproc` `::regtype` `::regnamespace` `::regprocedure` | **0** | ningún cast que resuelva nombres |
| `to_regclass` `to_regproc` `to_regprocedure` `to_regnamespace` | **0** | ninguna variante silenciosa |
| `has_table_privilege` `has_function_privilege` `has_schema_privilege` `has_column_privilege` | **0** | ninguna de las 17 llamadas que tenía R5 sobrevive |
| `pg_relation_size` `pg_total_relation_size` `pg_table_size` `pg_indexes_size` | **0** | — |
| `nextval` `setval` `currval` | **0** | — |
| `format(` `quote_ident` | **0** | no hay construcción dinámica de nombres |
| `information_schema` | **0** | no hay resolución implícita por vista |
| `execute` de SQL dinámico | **0** | las 11 coincidencias del texto `execute` son la columna `can_execute` |
| `set search_path` | **0** | — |
| casts presentes en código | `::text`, `::int`, `::boolean` | ninguno resuelve nombres |

Todas las coincidencias textuales de `regclass`, `has_table_privilege`, `pg_relation_size`,
`nextval` y similares están **en comentarios** (líneas 16–19, 49, 177) y describen precisamente lo
que se eliminó.

**Funciones invocadas desde el código** (censo completo, frecuencia): `exists`(81) `coalesce`(25)
`count`(9) `bool_and`(2) `array_to_string`(2) `aclexplode`(2) `to_jsonb`(1) `substring`(1)
`string_agg`(1) `format_type`(1) `current_database`(1). Ninguna acepta un **nombre de relación como
texto**: `aclexplode` toma `aclitem[]`, `format_type` toma `oid`, `to_jsonb` toma `anyelement`,
`substring` toma `text`. No hay función de usuario llamada desde R6 (R6 no ejecuta SQL dinámico), así
que no existe camino por el que un cuerpo de función almacenado introduzca el fallo.

**Resolución de sobrecargas** — el punto que el gate pedía revisar expresamente: ni
`has_table_privilege` ni `has_function_privilege` se invocan, de modo que no hay ninguna llamada con
un único argumento `text` donde PostgreSQL pudiera elegir un overload y luego resolver el nombre en
runtime. Una llamada así fallaría además en resolución de función (`42883`), no en 42P01.

**Conclusión de §4 + §5:** la condición necesaria de §3.5 no se da en el fichero. Ninguna expresión
de R6 puede emitir `relation "public" does not exist`.

---

## 6. Ejecución del texto completo contra una réplica local del estado de QA

Una demostración estática se refuta con una sola ejecución que falle. Se hizo la ejecución.

### 6.1 Réplica

Dos bases en el clúster desechable: `qa_pre_b` (estado tras A, antes de B) y `qa_post_b` (estado
tras A y B), construidas con fixtures sintéticos que reproducen la forma del catálogo — tablas
fuente `conversations`, `conversation_members`, `private_messages`, `opin_posts`, `profiles`,
`user_preferences` con la forma canónica V2, y en `qa_post_b` además `notifications` normalizada,
funciones, triggers, policies y realtime de la forma canónica. Sin datos de negocio: **0 filas**
salvo catálogo.

### 6.2 Resultado

| estado | filas devueltas | `0_INTEGRITY complete` | `99_OVERALL failures` | error |
|---|---|---|---|---|
| `qa_pre_b` | **79** | `YES` | **47** | ninguno |
| `qa_post_b` | **79** | `YES` | **4** | ninguno |

79 filas = 72 comprobaciones + 4 de integridad + 3 de `99_OVERALL`. El texto corre hasta el final en
los dos estados; no aborta, no emite 42P01. (`failures = 4` en `post_b` es el resultado esperado de
la réplica sintética y **no** es un veredicto sobre QA: aquí no se certifica nada.)

### 6.3 Qué prueba y qué no

- **Prueba:** el texto, tal cual, es ejecutable y no contiene productor del mensaje en dos estados
  de catálogo distintos. Es una corroboración dinámica de §4–§5.
- **No prueba:** que QA recibiera este texto. Una réplica sintética no puede demostrar el contenido
  del catálogo real de QA ni la integridad del transporte hasta el editor.

---

## 7. Espacio causal restante, con lo que lo distinguiría

Descartado «una expresión del fichero» (§4–§6), quedan tres familias. Ninguna se elige por
preferencia: cada una tiene su evidencia discriminante, y el diagnóstico de §8 produce esa evidencia
en una sola ejecución.

| id | hipótesis | por qué sigue viva | evidencia que la distingue |
|---|---|---|---|
| **C-A** | **El texto ejecutado ≠ el fichero.** Recorte, pegado parcial, sustitución del editor, un fragmento de otro script en el buffer. | Es la única forma de que un productor de §3.2 esté en el motor sin estar en el fichero. | `INF-6`/`INF-7`: longitud + `md5` del texto que el motor tiene registrado para la propia sesión, y su cabecera. |
| **C-B** | **El error pertenece a otra sentencia del mismo buffer.** El editor resaltó R6 pero ejecutó varias sentencias; una anterior/fragmento emitió el error y no se mostraron filas porque el pipeline se cortó. | Explica exactamente «no produjo filas» sin que R6 tenga culpa. | `INF-10`: horas de las 3 entradas de `pg_stat_activity`; `R6-FULL` reproduciendo 0 o 79 filas en el mismo motor. |
| **C-C** | **El error es de otra consulta/sesión** y el editor lo presentó junto a R6. | Compatible con que R6 nunca llegara a ejecutarse. | `INF-8`: barrido de `pg_stat_activity` buscando otro backend con `%VERIFIER_R6%`, `%VERIFIER_R5%`, `%DIAGNOSTIC_R3%`, `%DIAGNOSTIC_R4%`, `%PINPOINT%`, `%with recursive%`. |

Estado de los candidatos:

- **Descartadas con prueba:** todas las expresiones del fichero (§4, §5) y toda la clase
  «función invocada que resuelva nombres» (§5).
- **Vivas:** C-A, C-B, C-C. No son variantes de la misma cosa y no se pueden colapsar: C-A implica
  que hay que reenviar el texto correcto; C-B que el verificador nunca se ejecutó; C-C que el
  verificador se ejecutó o no, y su resultado no se ha visto.

**R7 no se crea en este gate.** Primero la causa (§11).

---

## 8. El diagnóstico: `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql`

### 8.1 Identidad del artefacto

| campo | valor |
|---|---|
| SHA-256 | `956c78c0b8d64186afc102e79741be8e97b915deb1f7a97a109701bcfe7c90e8` |
| líneas / bytes | **915** / **51.486** |
| `ARTIFACT_ID` | `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1_9E6B3F27` |
| sentencias de nivel superior | **1** (`do $pinpoint$` l. 41 … `end $pinpoint$;` l. 915) |
| modo | `READ_ONLY / SINGLE_STATEMENT / STATELESS / NO MUTATION` |
| destino | QA `lbabocnkvdxjuddbaarn` — **sólo QA** |
| estado | **PREPARADO · NO EJECUTADO** |
| objetos persistentes | **ninguno**: ni tablas, ni temporales, ni funciones, ni extensiones |
| datos de negocio | **ninguno**: sólo catálogo y `pg_stat_activity` |

No reutiliza R6 a ciegas: **evalúa cada familia por separado** (`R6F-1…13`) y sólo después, como
prueba independiente, ejecuta el texto completo (`R6-FULL`). El texto embebido está verificado
byte a byte contra el fichero en disco: `rstrip(fichero)` SHA-256 =
`15774eccf64b904394d1d502c9902bb940e0f4dc591440d6b7385538acb9d080` = texto embebido; la única
diferencia es el salto de línea final.

### 8.2 Formato de salida

Dos canales, porque un solo canal puede perderse:

1. **`RAISE NOTICE` por sonda** — una línea `probe_id | expression_family | result | error_class`
   por cada evaluación (39 líneas en total). Es la vista legible.
2. **`RAISE EXCEPTION` final** con prefijo `PINPOINT_REPORT` — canal garantizado, con la
   clasificación y el resumen. Si el cliente descarta las NOTICE, este mensaje sigue llegando.

### 8.3 Inventario de sondas

**`INF-1…13` · instrumentación y transporte** (13): canario `CHACTIVO_PINPOINT_c4d7d1`;
`database` / `user`; `server_version`; `search_path`; `track_activity_query_size`; **testigo de
transporte** (`length(query)` + `md5(query)` de la consulta de esta misma sesión); **cabecera del
texto recibido** (`left(replace(query,chr(10),' '),200)`); barrido de otros backends por las seis
marcas; existencia de una *relación* llamada `public`; oid del schema `public`; `relkind` de
`notifications`; `relkind` de `user_preferences` + existencia de la columna `preferences`;
`pg_stat_statements` presente.

**`CAL-1…7` · calibradores** (7): uno por cada productor P1–P7. **Fallan a propósito.** Si no
producen 42P01, el instrumento no es válido y cualquier lectura posterior se descarta
(`INSTRUMENT_ANOMALY`).

**`NPR-1…5` · contraejemplos** (5): N1–N5, «parecidos que no producen el mensaje». Demuestran que
el detector no clasifica por parecido textual.

**`R6F-1…13` · familias del R6, aisladas** (13): una por cada expresión de §4 — comparación
`nspname`; join `pg_class`/`relnamespace`; `format_type`; `aclexplode`; `to_jsonb(pg_auth_members)
->>'inherit_option'`; `pg_policies` (×2 formas); `pg_publication_tables`; `substring(prosrc, regex)`;
`prosrc ~* regex`; `array_to_string(proconfig,',') like …`; `distinct on` sobre `pg_proc`;
`pg_trigger`; y una composición con `count(*) filter` + `UNION ALL` con la forma de `checks`.

**`R6-FULL` · ejecución del texto completo** (1): ejecuta el R6 embebido como dato, cuenta filas,
y devuelve la primera y la última fila. Si error: captura `SQLSTATE`, `MESSAGE_TEXT` y
`PG_EXCEPTION_CONTEXT`.

### 8.4 Cómo se lee (árbol de decisión)

| clasificación final | condiciones observadas | conclusión operativa |
|---|---|---|
| `INSTRUMENT_ANOMALY__calibradores_no_reproducen` | `CAL-*` ≠ 7/7 en 42P01 | el entorno no se comporta como PostgreSQL 17 medido; **no se interpreta nada más** |
| `ROOT_CAUSE_IN_R6_TEXT__42P01_REPRODUCED` | `R6-FULL` da 42P01 | C-A: el texto es el del fichero **y** falla → hay una causa dependiente del catálogo real que la réplica no reprodujo; se señala la fila de contexto en el mensaje |
| `R6_TEXT_FALLA_CON_OTRO_ERROR__NO_ES_EL_42P01_BUSCADO` | `R6-FULL` falla con otro SQLSTATE | el fallo de QA fue otro; el 42P01 vino de fuera de R6 |
| `ROOT_CAUSE_ISOLATED_IN_FAMILY` | `R6F` alguna falla, `R6-FULL` no | se nombra la sonda: `anomalies=[R6F_ERR:R6F-n=…]` |
| `R6_TEXT_CLEAN__PRODUCTOR_FUERA_DEL_TEXTO_R6` | `CAL` 7/7 · `R6F` 0/13 · `R6-FULL` OK | **el texto no contiene el productor** → C-A/C-B/C-C se resuelven con `INF-6/7/8/10` |

Si el texto no llega íntegro (C-A), `INF-6` mostrará una longitud/md5 que no corresponden y `INF-7`
la cabecera real; el diagnóstico sigue produciendo esas filas aunque el resto falle, porque cada
sonda tiene su propio bloque `BEGIN…EXCEPTION` y ninguna depende del resultado de otra.

### 8.5 Validación del instrumento (hecha localmente, no en QA)

| prueba | resultado |
|---|---|
| positiva · `qa_post_b` | `probes=38 · calibrators_42P01=7/7 · r6_families_err=0/13 · r6_full_text=OK rows=79 · classification=R6_TEXT_CLEAN__PRODUCTOR_FUERA_DEL_TEXTO_R6`; primera fila `(0,0_INTEGRITY,artifact_id,…NAMELESS_5C1D8A42,INFO)`, última `(99,99_OVERALL,failures,4,FAIL)` |
| positiva · `qa_pre_b` | ídem con `rows=79` y `failures=47` |
| **control negativo 1** — inyectar `('public'::regclass)::text` dentro del texto embebido | `classification=ROOT_CAUSE_IN_R6_TEXT__42P01_REPRODUCED`, contexto `… FOR over EXECUTE statement` |
| **control negativo 2** — inyectar el mismo productor en la sonda `R6F-7` | `classification=ROOT_CAUSE_ISOLATED_IN_FAMILY`, `anomalies=[R6F_ERR:R6F-7=42P01]` |

Los controles negativos son requisito de validez: un detector que nunca dispara no demuestra nada.
Ambas ramas de clasificación quedaron probadas por inyección.

---

## 9. Límites y riesgos declarados

1. **Tamaño.** El diagnóstico ocupa **51.486 bytes** frente a los **38.301** de R6. Si el fallo de
   QA fuera de transporte por tamaño, el diagnóstico sufriría lo mismo. No se disimula: en ese caso
   el propio fallo sería la respuesta, y `INF-6`/`INF-7` dirían cuánto texto llegó.
2. **`pg_stat_activity.query` está truncada** en `track_activity_query_size` (aquí 1.023 bytes). El
   testigo de transporte identifica la consulta por `md5` y cabecera, no por contenido completo.
3. **`INF-8` (otros backends) depende de la visibilidad del pooler.** En Supabase puede no verse otro
   backend. Un vacío ahí **no** descarta C-C; una coincidencia lo confirma.
4. **Sin NOTICE no hay vista legible.** El canal garantizado es la `RAISE EXCEPTION` final; si el
   entorno suprime las NOTICE, la línea `PINPOINT_REPORT` sigue trayendo clasificación y resumen.
5. **El diagnóstico no certifica nada.** Aunque devuelva 79 filas limpias, no convierte a QA de
   `NOT_CERTIFIED` en certificado: eso exige R6 ejecutado y su `99_OVERALL failures = 0`, lo que es
   otro gate.
6. **Réplica ≠ QA.** Los fixtures son sintéticos. La réplica demuestra comportamiento de
   expresiones; no describe el catálogo de QA.

---

## 10. Lo que cerraría el caso antes incluso de ejecutar el diagnóstico

Con la §3.4, la traza del error original decide entre dos familias de productor en una línea, y con
§4/§5 se sabe que ninguna está en el fichero. Si el owner aporta cualquiera de estos cuatro datos,
el diagnóstico puede incluso no ser necesario:

1. **¿El error mostró `LÍNEA n:` y un puntero `^`?** Sí → productor de parseo (P1–P4/P7); No →
   productor de runtime (P5/P6).
2. **¿Se mostraron filas antes del error?** Sí → C-B (el error es de otra sentencia).
3. **¿Cuántas veces pulsó «Run» y cuántos «Success» aparecieron?** Nº de «Success» < 1 → C-B/C-C.
4. **La entrada del log de PostgreSQL (Supabase → Logs → Postgres) para esa marca de tiempo**, con
   `statement`, `error_severity`, `sql_state_code` y `statement` truncado. Es la evidencia superior:
   contiene el texto que el motor recibió.

---

## 11. Cumplimiento del gate, entregables y cero mutaciones

| requisito del gate | cumplimiento |
|---|---|
| 1 · identidad del R6 | §1: hash, líneas, bytes, `ARTIFACT_ID`, sin cambios |
| 2 · enumerar **todas** las ocurrencias de `public` | §4: 22 ocurrencias, línea, expresión, contexto, resolución, 42P01 sí/no, prueba |
| 3 · no confiar en el análisis anterior | §2: re-derivado del fichero actual; la conclusión previa no se cita como prueba |
| 4 · un único SQL de diagnóstico, `READ_ONLY` | §8: `…PINPOINT_DIAGNOSTIC_R1.sql`, 1 sentencia, 0 objetos, 0 datos de negocio, familias aisladas |
| 5 · no crear R7 | **no se ha creado** |
| 6 · entregables + reporte | este documento + el `.sql`; reporte abajo |

| entregable | SHA-256 | líneas | bytes |
|---|---|---|---|
| `V2_NOTIFICATIONS_R6_42P01_EXACT_ROOT_CAUSE_R1.md` (este archivo) | se registra en el mensaje de entrega: un fichero no puede contener su propio hash (el número cambia al escribirlo) | — | — |
| `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql` | `956c78c0b8d64186afc102e79741be8e97b915deb1f7a97a109701bcfe7c90e8` | 915 | 51.486 |

**Mutaciones:** 0 en QA, 0 en Production. **Ejecuciones en QA:** 0. **Ejecuciones en
Production:** 0. Los únicos motores usados fueron dos bases locales desechables, ya destruidas
junto con sus fixtures.

---

## 12. Veredicto

```
V2_NOTIFICATIONS_R6_42P01_PINPOINT_READY
```

**Estado del gate:** `STATIC_FORENSIC + READ_ONLY_DIAGNOSTIC_DESIGN` completado.
**R6:** `READ_ONLY_VERIFIER / FAILED_42P01 / ROOT_CAUSE_REQUIRED` — sin cambios.
**QA:** `SUBSTRATE_APPLIED / RECONCILED / NOT_CERTIFIED` — sin cambios.
**Siguiente paso:** decisión del owner. El diagnóstico **no se ha ejecutado** y no se ejecutará
sin instrucción explícita.
