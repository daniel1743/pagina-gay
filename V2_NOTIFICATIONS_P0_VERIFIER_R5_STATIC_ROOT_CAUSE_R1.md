# V2_NOTIFICATIONS_P0_VERIFIER_R5_STATIC_ROOT_CAUSE_R1

**Gate:** `V2_NOTIFICATIONS_P0_VERIFIER_R5_STATIC_ROOT_CAUSE_R1`
**Modo:** `STATIC_ANALYSIS_ONLY / NO_EXECUTION`
**Fecha:** 2026-10-27 · **Destino:** ninguno — este gate no ejecuta nada
**Estado de partida:** el owner ejecutó R5 en QA `lbabocnkvdxjuddbaarn` → `ERROR: 42P01: relation "public" does not exist`. **R5 = FAIL.**
**Veredicto:** `V2_NOTIFICATIONS_P0_VERIFIER_R5_STATIC_ROOT_CAUSE_READY`

---

## 0. Registro y disciplina de este gate

R5 = `FAIL`. Aceptado. No se entrega otro verifier, no se pide otra ejecución, no hay normalización, no hay rollback, Producción no se toca.

**En este gate no se ha ejecutado SQL en ningún sitio.** Ni QA, ni Producción, ni un cluster local desechable. En R3 y R4 validé localmente; aquí la restricción es `NO_EXECUTION` y la respeto literalmente. Todo lo que sigue es análisis del texto.

Consecuencia que asumo por adelantado: **no puedo refutar una expresión ejecutándola.** Lo que sí puedo hacer —y hago— es enumerar la superficie completa del fichero y contrastarla contra el conjunto cerrado de construcciones que producen ese mensaje exacto. El resultado es más fuerte que una ejecución: una ejecución demuestra que *una* expresión no falla, la enumeración demuestra que *ninguna* puede.

Aviso de honestidad: **no tengo la causa y no voy a fabricarla.** Lo que este documento sí establece es una contradicción demostrable entre «R5 emitió 42P01» y «R5 contiene una expresión capaz de emitirlo», y reduce el espacio de causas a dos, con la evidencia exacta que las separa.

---

## 1. El hallazgo que ordena todo: R5 no tocó las 72 comprobaciones

Comparación mecánica del bloque `checks`:

| | archivo | líneas del bloque | SHA-256 del fichero |
|---|---|---|---|
| R2 | `…_VERIFIER_R1.sql` | 108–537 (430 líneas) | `374f204a…929a28c` |
| R5 | `…_VERIFIER_R5.sql` | 134–563 (430 líneas) | `04a0282f…aca7b38` |

Resultado del diff línea a línea: **una sola diferencia** — la última línea del bloque, `)` en R2, `),` en R5 (la coma que cierra el CTE).

> **Las 72 comprobaciones de R5 son byte a byte las de R2.** Toda la diferencia entre R2 y R5 está en la capa de salida, que empieza en R5:563.

Esto importa por dos razones:

1. Cuando el owner dice «R5 introdujo material nuevo», tiene razón — pero el material nuevo es **exactamente** el de §2 y nada más. No hay una línea cambiada dentro de las comprobaciones que pueda ser la culpable.
2. R4 midió `V1_verifier_shape` = `OK` en QA. Esa probeta replicaba la forma de R2. **Esa forma no ha cambiado.** Lo único sin medir es §2.

---

## 2. Diff exacto R2 → R5: todas las expresiones nuevas

Once elementos. Los agoto.

| # | R5 líneas | expresión nueva | tipos implicados | ¿puede resolver un nombre de relación? |
|---|---|---|---|---|
| N1 | 563–590 | filas de resumen movidas a un CTE llamado `report` | — | No: `report` es un nombre de CTE, se resuelve en el namespace de CTEs, nunca como relación de catálogo |
| N2 | 569, 577, 578, 584, 588, 605, 607×2, 613 | `checks` pasa de 5 a **9** referencias | — | No: CTE |
| N3 | 597 | `select * from ( … ) s` — envoltorio de subconsulta con alias `s` | — | No: alias de subconsulta |
| N4 | 599 | literal `'V2_NOTIFICATIONS_P0_VERIFIER_R5_7F4A2C9E'::text` | `unknown → text` | No |
| N5 | 600, 601, 603 | literales `'5.0'`, `'READ_ONLY / SINGLE_STATEMENT / NO_MUTATION'`, `'72'` | `unknown → text` | No |
| N6 | 602 | `current_database()::text` | `→ name`, cast a text | No — ya existía en R2 (línea 109), no es nuevo |
| N7 | 604–605 | `(select count(*)::text from checks)` | `bigint → text` | No — `count(*)` ya existía en R2 |
| N8 | 606–608 | `case when (select count(*) from checks) = 72 …` | `bigint`, `int` | No |
| N9 | 610 | **`sha256(bytea)`** | `bytea → bytea` | **No — función nueva en R5.** Si faltara daría `42883: function sha256(bytea) does not exist` |
| N10 | 610 | **`convert_to(text, name)`** | arg1 `text`, arg2 `unknown → name` | **No — nueva.** El `name` de `'UTF8'` es una codificación, no un objeto de catálogo. Si fallara: `42883` o `22023 invalid_parameter_value` |
| N11 | 610 | **`encode(bytea, text)`** | `bytea, text → text` | **No — nueva.** Error posible: `42883` |
| N12 | 611–613 | `string_agg(text, text ORDER BY …)` con delimitador **`E'\n'`** | `text` | No — `string_agg` ya existía en R2 (584). Lo nuevo es el `E''` y el `ORDER BY` interno |

**Las tres únicas funciones nuevas de R5 son `sha256`, `convert_to` y `encode`.** Ninguna de las tres recibe ni resuelve un nombre de relación. Y ninguna puede producir `42P01`: sus modos de fallo son `42883` (no existe) o errores de valor, que llevan otro SQLSTATE y otro mensaje.

**Conteos verificados sobre el fichero** (`grep` sobre R5, 617 líneas / 35.285 B):

| métrica | R5 |
|---|---|
| `regclass` · `regproc` · `regprocedure` · `regnamespace` · `regtype` · `to_reg*` | **0** |
| `pg_relation_size` / `pg_table_size` / `pg_indexes_size` / `pg_relation_filenode` | **0** |
| `nextval` / `currval` / `setval` | **0** |
| `::reg*` de cualquier tipo | **0** |
| `information_schema` | **0** |
| `FROM` + identificador desnudo `public` | **0** |
| `has_table_privilege` / `has_function_privilege` | **17** (§4) |
| apariciones del token `public` | **18** (§3) |
| sentencias de nivel superior · `;` de nivel superior | **1 · 1** |
| DDL / DML / `CREATE TEMP` | **0** (el único match de un `grep` de DML es el literal de regex de la línea 331: `'insert into public\.notifications…'`, que es un patrón de texto sobre `prosrc`, no una escritura) |

---

## 3. Las 18 apariciones del token `public` en R5

Primero el dato forense que estrecha el problema. El mensaje es:

```
relation "public" does not exist
```

El nombre citado es **`public`, de un solo componente, sin cualificar**. Si el texto que falló hubiera escrito `public.notifications` en posición de relación, el mensaje habría sido `relation "public.notifications" does not exist`. Por tanto lo que falló no fue una referencia cualificada: fue **un valor `'public'` desnudo entregado a una resolución de nombre de relación**. Eso ya excluye una familia entera de candidatos.

Las 18 apariciones, clasificadas:

| LINE | EXPRESSION | ARGUMENT TYPES | OVERLOAD RESOLVED | CAN PRODUCE 42P01? |
|---|---|---|---|---|
| 18 | `-- … relation "public" does not exist` | — | — | **No** — dentro de un comentario `--`, no forma parte de la sentencia |
| 77 | `n.nspname = 'public'` | `name = unknown→name` | operador `name = name` | **No** — comparación con una columna de `pg_namespace` |
| 136 | `'1_CONTEXT','schema public'` | `text` | — | **No** — literal de presentación; su valor nunca se usa como nombre |
| 223 | `schemaname = 'public'` | `name/text = unknown` | `=` sobre columna de `pg_policies` | **No** |
| 229 | `schemaname = 'public'` | idem | idem | **No** |
| 234 | `schemaname = 'public'` | idem | idem | **No** |
| 238 | `schemaname = 'public'` | idem | idem | **No** |
| 299 | `'public, pg_temp'` (valor esperado) | `text` | — | **No** — literal de presentación |
| 302 | `like '%search_path=public, pg_temp%'` | `text LIKE unknown` | operador `~~` | **No** — patrón sobre `proconfig` |
| 331 | `'insert into public\.notifications\s*\(([^)]*)\)'` | `text` (patrón de `substring`) | `substring(text,text)` | **No** — patrón sobre `prosrc` |
| 356 | `like '%public.blocks%'` | `text LIKE unknown` | `~~` | **No** — patrón sobre `prosrc` |
| 416 | `like '%search_path=public, pg_temp%'` | `text LIKE unknown` | `~~` | **No** — patrón sobre `proconfig` |
| 496 | `~* 'insert\s+into\s+public\.notifications'` | `text ~* unknown` | `~*` | **No** — regex sobre `prosrc` |
| 548 | `'10_REALTIME','publicación supabase_realtime'` | `text` | — | **No** — el token aparece **dentro de la palabra «publicación»**, no es el identificador |
| 550 | `pg_publication_tables` | — | — | **No** — el token aparece **dentro del nombre de una vista de catálogo** |
| 552 | `schemaname = 'public'` | `name/text = unknown` | `=` | **No** |
| 557 | `schemaname = 'public'` | `name/text = unknown` | `=` | **No** |
| 560 | `schemaname = 'public'` | `name/text = unknown` | `=` | **No** |

Resumen: **8 comparaciones de columna · 4 literales de presentación · 5 patrones de texto · 1 identificador de vista · = 18.** Ninguna está en posición de nombre de relación, y **ninguna se resuelve contra el catálogo**.

Dos matices que he comprobado a mano en vez de suponer:
- Las líneas 548 y 550 son coincidencias de subcadena, no del identificador `public`. El censo real de `'public'` es de **16**.
- Las líneas 302 y 416 comparan contra `array_to_string(proconfig, ',')`. `proconfig` es `text[]`; `array_to_string` no resuelve nada.

---

## 4. Las 17 llamadas `has_*_privilege`

9 × `has_table_privilege` (248, 255, 256, 257, 262, 268, 274, 280, 284) y 8 × `has_function_privilege` (307, 314, 321, 375, 382, 389, 524, 531).

**Todas tienen la misma forma:** `(name, oid, text)`. Primer argumento `'anon'::name` / `'authenticated'::name` / `'service_role'::name` — con cast explícito a `name`. Segundo argumento `(select oid from n_oid)` o `(select oid from fns …)` — **tipo `oid` deducido en tiempo de análisis**. Tercero `'SELECT'` / `'INSERT'` / `'UPDATE'` / `'DELETE'` / `'EXECUTE'` — `unknown→text`.

Por qué la sobrecarga peligrosa es **inalcanzable**, no improbable: la resolución de sobrecarga ocurre en análisis semántico y usa los tipos **declarados**. Un segundo argumento `oid` no puede casar con un parámetro `text` sin una conversión implícita, y `oid → text` no es una conversión implícita en PostgreSQL. Por tanto estas 17 llamadas **no pueden** caer en `has_table_privilege(name, text, text)` ni en `has_function_privilege(name, text, text)` — precisamente la forma que en R4 (probeta `Z2`) produjo el mensaje buscado.

Lo que sí ocurre en runtime, ya medido en R4: si `(select oid from n_oid)` es NULL (tabla ausente), `has_table_privilege` devuelve **NULL sin error**.

Y el dato que cierra esta puerta del todo: **B-14 ya ejecutó `has_table_privilege(r.role_name::name, t.relid, p.priv::text)` con éxito en QA.** La firma existe en ese proyecto y funciona.

---

## 5. El conjunto cerrado de productores del mensaje, contra R5

Clases que pueden emitir `relation "public" does not exist` (nombre de un componente, valor `'public'`):

| clase | ejemplos | ¿en R5? |
|---|---|---|
| A. Cast a tipo de relación | `'public'::regclass` | **No** — 0 casts `reg*` |
| B. Referencia en posición de tabla | `FROM public`, `TABLE public`, `UPDATE public`, `LOCK/TRUNCATE/ANALYZE/VACUUM public` | **No** — 0 apariciones de `public` desnudo |
| C. Función que acepta **nombre** de relación/objeto | `pg_relation_size`, `pg_table_size`, `pg_indexes_size`, `pg_relation_filenode`, `has_(table\|sequence)_privilege(…, text, …)`, `nextval/currval/setval` | **No** — 0 llamadas de esta forma; las 17 `has_*` usan `oid` |
| D. Helper que resuelve y devuelve | `to_regclass`, `to_regprocedure` | **No** — 0, y además devuelven NULL sin lanzar |

No producen ese mensaje (medido en R3, para no reabrir falso positivo): `'public'::regnamespace` (devuelve `public`), `'public'::regtype` (`type "public" does not exist`), `to_regclass` (NULL), rol inexistente (`role "anon" does not exist`).

**R5: 0 de 0 construcciones de las clases A, B, C y D, y 18 apariciones del token `public`, las 18 en posición no-nombre (§3).**

---

## 6. Conclusión estática y conjunto mínimo de candidatos

**Lo que queda demostrado:** el texto entregado como R5 — con SHA-256 `04a0282fbf4a4b8bf6fcae33f0135fe9dd82de8336dd4d424432dd8ffaca7b38`, 617 líneas, una sola sentencia — **no contiene ninguna expresión capaz de emitir `relation "public" does not exist`**. No es una opinión: son las cuatro clases de §5 cruzadas con las 18 apariciones de §3 y las 17 llamadas de §4, con las 72 comprobaciones además idénticas a las de R2 (§1), cuya forma ya corrió limpia en QA dentro de R4.

**Lo que NO queda demostrado, y por eso no lo afirmo:** por qué salió el mensaje.

Porque las premisas no pueden ser todas verdaderas a la vez:

- P1: el texto ejecutado era el de SHA `04a0282f…`.
- P2: ese texto puede emitir `relation "public" does not exist`.
- P3: la ejecución emitió el mensaje.

P3 es un hecho (lo reporta el owner). P2 es falso (§1–§5). **Luego P1 es falsa**, o bien el mensaje no viene de ese texto.

Candidatos, ahora sí, en su conjunto mínimo:

| id | candidato | estado |
|---|---|---|
| **C1** | El texto que llegó al servidor no era R5 íntegro (buffer con contenido previo, pegado parcial, o selección parcial). | **abierto** |
| **C2** | El error mostrado pertenece a otra sentencia del mismo buffer y el editor lo presenta junto al verifier. | **abierto** |
| ~~C3~~ | Una función de usuario en `public` sombrea una del sistema (`search_path` con `public` antes de `pg_catalog`). | **cerrado por medición**: la probeta `S1` de R4 salió `OK` (34 OK, 0 anomalías), y `pg_catalog` se antepone por defecto |
| ~~C4~~ | Resolución de nombres dentro de un `SECURITY DEFINER` de usuario. | **cerrado**: el verifier no llama funciones de usuario |

**Sobre C1, un dato concreto y no una hipótesis:** dentro de todo lo que hemos escrito para este gate, **los únicos textos que contienen un `'public'` en posición de nombre de relación son R3 y R4**, en sus calibradores deliberados:

```
R4:313   $q$select 'public'::regclass::text$q$                     (Z1)
R4:315   $q$select has_table_privilege('public','SELECT')::text$q$ (Z2)
```

Es decir: el mensaje que el owner ve es **la firma exacta de un texto de R3/R4**, y de nada más que hayamos producido. R1, R2 y R5 no pueden emitirlo. Cuando digo «el buffer era otro» no me refiero a un buffer cualquiera: me refiero a que **la única materia de este proyecto capaz de escribir esa cadena es la de los diagnosticadores**, que es justo la que estaba en el editor inmediatamente antes.

Esto sigue siendo un candidato, no una conclusión. **No lo doy por bueno sin la evidencia de §7**, tal como se pidió.

---

## 7. La evidencia que separa C1 de C2 — ya está en la pantalla

No hace falta otra ejecución para obtenerla:

1. **¿El error trae `LINE n: …` y el puntero `^`?** Es el discriminador más limpio:
   - **Con posición** ⇒ el fallo ocurrió en análisis semántico, es decir, en una referencia de la forma `FROM public`. **R5 no tiene ninguna.** Luego el texto ejecutado contenía algo más.
   - **Sin posición** ⇒ el fallo ocurrió en runtime, un cast o una función con el valor `'public'`. Clase A o C de §5. **R5 no tiene ninguna.** Misma conclusión.
   - En ambos casos el `LINE`/`position` **localiza la línea exacta**, y su número no puede coincidir con una línea de R5 que no contenga esa construcción.
2. **¿Apareció alguna fila de resultado antes del error?** Un `SELECT` es atómico: si falló, no devuelve filas. Si el editor mostró resultados de *algo* y además el error, son dos sentencias.
3. **¿El editor mostró `Success` dos veces, o una sola?** El editor ejecuta cada sentencia del buffer por separado (eso es lo que demostró R3 al no compartir sesión). El número de sentencias ejecutadas es visible.
4. **¿Cuántas filas devolvió?** Si devolvió 83, no falló. Si devolvió 0, es la primera vez que R5 llega al servidor — y entonces el error es de otra cosa.

Con eso, C1 y C2 se excluyen mutuamente y se cierra el caso. **Si el error no trae ni `LINE` ni `position` ni número de sentencias, dímelo explícitamente**: eso también es información, porque descarta una familia entera de productores.

---

## 8. Estrategia de eliminación completa (lo que hará R6)

Las tres instrucciones del encargo no son tres parches: son la misma decisión — **que el verifier no contenga ni una sola expresión capaz de resolver un nombre**, de modo que si vuelve a fallar, la causa no pueda ser él.

### 8.1 Fuera `has_*_privilege`: privilegios por lectura directa de ACL

Se sustituyen las 17 llamadas por lectura de `pg_class.relacl` / `pg_proc.proacl` con `aclexplode()`. `aclexplode(aclitem[])` devuelve `(grantor oid, grantee oid, privilege_type text, is_grantable bool)` y **no recibe ningún nombre**: sólo el array de ACL ya asociado al objeto. Es resolución de nombres cero por construcción.

La semántica que hay que reproducir para no degradar el verifier (esto es lo que no es trivial):

| caso | `has_*_privilege` | lectura de ACL equivalente |
|---|---|---|
| objeto ausente | `NULL` | no hay fila ⇒ tratar aparte (R5 ya lo hace con `case when not exists (select 1 from n_oid)`) |
| `relacl IS NULL` | owner todo · `PUBLIC` **nada** · demás nada | igual |
| `proacl IS NULL` | owner todo · **`PUBLIC` tiene `EXECUTE`** | **ojo: el defecto de funciones es el opuesto al de tablas.** «authenticated no puede ejecutar» exige `proacl IS NOT NULL` y ausencia de entrada para el rol **y** para `PUBLIC` |
| `grantee = 0` | `PUBLIC` | `PUBLIC` |
| herencia de roles | `has_*` recorre la pertenencia | hay que recorrer `pg_auth_members` transitivamente desde el rol (CTE recursivo), respetando `pg_roles.rolinherit` |
| privilegios de columna (`pg_attribute.attacl`) | `has_table_privilege` a nivel tabla **los ignora** | ignorarlos también: la paridad se mantiene |
| privilegio otorgado por el owner | implícito | el owner aparece en la ACL cuando es explícita; si `relacl` es NULL, se modela como «sólo owner» |

Bosquejo de la forma resultante (no entregable; sirve para mostrar que la sustitución es real):

```
exists (select 1 from aclexplode(c.relacl) a
         where a.grantee = any(<cierre de roles de 'authenticated'>)
           and a.privilege_type = 'SELECT')
```

Con el cierre de roles construido por CTE recursivo sobre `pg_auth_members(roleid, member)` y con `0::oid` (= `PUBLIC`) incluido siempre en el conjunto cuando se consulta el defecto.

### 8.2 Fuera `reg*` y toda resolución de nombre

Lista negra que R6 no puede contener, verificable con `grep` antes de entregar:
`::regclass` · `::regproc` · `::regprocedure` · `::regnamespace` · `::regtype` · `to_regclass` · `to_regprocedure` · `pg_relation_size` · `pg_total_relation_size` · `pg_table_size` · `pg_indexes_size` · `pg_relation_filenode` · `nextval` · `currval` · `setval` · `has_table_privilege` · `has_function_privilege` · `has_sequence_privilege`.

`public` sólo podrá aparecer como: `pg_namespace.nspname = 'public'` · `pg_policies.schemaname = 'public'` · `pg_publication_tables.schemaname = 'public'` · comparación textual sobre `prosrc`/`proconfig`. R5 ya cumple esto (§3); R6 lo mantendrá y lo **verificará con un censo adjunto al informe de entrega**, no con una afirmación.

### 8.3 Integridad mínima

Fuera `spec_digest`, `sha256`, `convert_to`, `encode`, `string_agg` en la capa de integridad y el `complete` con dos subconsultas. Queda:

- `ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R6_<token>` como literal textual en **la cabecera** y en **la primera fila**.
- `checks_emitted` — `count(*)` sobre las comprobaciones.

Un apunte, señalado para que el owner pueda vetarlo: propongo emitir también `checks_expected` (el literal `72`). `checks_emitted` solo obliga al lector a recordar el número; con la pareja, la comparación es inmediata. Es una fila de texto, no un mecanismo. Si se prefiere el mínimo literal de dos elementos, se quita sin más.

### 8.4 Y entonces R6 será demostrativo, no otra apuesta

Este es el punto. R6 contendrá:

- las 72 comprobaciones de R2 (§1, sin tocar),
- sin `has_*_privilege` (§8.1),
- sin `reg*` ni resolución de nombre de ningún tipo (§8.2),
- sin criptografía (§8.3),
- dos o tres filas de identidad.

**Su superficie de expresiones será un subconjunto estricto de la de R2**, y la de R2 es la que las 36 probetas de R4 ejecutaron sin una sola anomalía en QA. No habrá una sola construcción en R6 que no haya corrido ya en ese proyecto.

Por tanto, si R6 vuelve a dar `42P01`:

- no puede ser por una expresión de R6, porque todas ya corrieron limpias allí;
- no puede ser el entorno, porque B-14 y R4 corrieron limpias en ese mismo proyecto;
- no puede ser el `search_path`, porque `S1` lo midió y `pg_catalog` se antepone.

Queda la causa por eliminación, y esta vez **observada y no supuesta**: el texto ejecutado no era R6. La fila `0_INTEGRITY | artifact_id` en la salida lo confirma en positivo cuando hay salida; cuando no la hay, el propio fracaso queda acotado a esa única explicación.

Si se quiere un testigo independiente, R6 puede entregarse en dos sentencias **sin dependencia entre ellas** —un centinela de dos líneas con el mismo `ARTIFACT_ID`, y el verifier—, que es exactamente lo que la limitación descubierta en R3 permite: como no hay estado compartido, dos sentencias son dos testigos independientes. Ese centinela se decide al construir R6, no ahora.

---

## 9. Lo que NO se ha hecho en este gate

- No se ha ejecutado SQL: ni en QA `lbabocnkvdxjuddbaarn`, ni en Producción `uvggszuvxdrdbaaedqyr`, ni localmente.
- No se ha modificado R1, R2 ni R5. R5 sigue en `04a0282f…`.
- No se ha reejecutado la normalización (sigue commiteada, `ba9ed1e0…`) ni se ha hecho rollback.
- No se ha creado R6 ni ningún SQL ejecutable.
- No se declara causa única: se declaran dos candidatos abiertos, con la evidencia que los separa.

**Veredicto: `V2_NOTIFICATIONS_P0_VERIFIER_R5_STATIC_ROOT_CAUSE_READY`**
