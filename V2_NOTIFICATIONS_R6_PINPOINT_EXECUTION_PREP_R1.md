# V2 · Notificaciones · R6 · Preparación de ejecución del pinchazo · R1

**Gate:** `V2_NOTIFICATIONS_R6_PINPOINT_EXECUTION_PREP_R1`
**Modo:** `FINAL_PRE_EXECUTION_AUDIT / NO_MUTATION`
**Fecha:** 2026-10-28
**Destino:** QA `lbabocnkvdxjuddbaarn` — **sólo QA**
**Artefacto auditado:** `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql`
**Estado tras este gate:** `OWNER_RUN_READY · NOT_EXECUTED`

Recuperación previa aceptada: `V2_RECOVERY_COPY_1_VERIFIED` · `V2_RECOVERY_COPY_2_VERIFIED`.
No se repite A (`user_preferences`) ni B (reconciliador). Este gate **no** ejecuta nada, **no**
modifica el diagnóstico, **no** toca R6, **no** crea R7.

---

## 0. Identidad del archivo — verificada, no asumida

| comprobación | valor medido | esperado | resultado |
|---|---|---|---|
| ruta | `…\gay chat\V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql` | la misma | **OK** |
| SHA-256 | `956c78c0b8d64186afc102e79741be8e97b915deb1f7a97a109701bcfe7c90e8` | `956c78c0…` | **COINCIDE** |
| líneas | **915** | 915 | OK |
| bytes | **51.486** | 51.486 | OK |
| `ARTIFACT_ID` (l. 3) | `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1_9E6B3F27` | el registrado | OK |
| BOM | no | no | OK |
| fin de línea | sólo `LF` (0 `CRLF`) | — | OK |

### 0.1 Una sola sentencia — demostrado

Se enmascararon las regiones *dollar-quoted* y los comentarios y se contaron los `;` restantes:

| medición | valor |
|---|---|
| `;` fuera de `$…$` y fuera de comentarios | **1** |
| posición de ese `;` | línea **915**, en `end $pinpoint$;` |
| apertura | línea **41**, `do $pinpoint$` |
| regiones `$r6$` | 1 (líneas 68–768) |
| regiones `$q$` | **38** (líneas 778–821) |

⇒ El editor enviará **una** sentencia. No hay bloques sueltos que puedan ejecutarse por separado ni
`;` ocultos fuera de literales.

### 0.2 Inventario de probetas — 38, sin duplicados

| familia | ids | cantidad |
|---|---|---|
| `INF` | `INF-1 … INF-13` | 13 |
| `CAL` | `CAL-1 … CAL-7` | 7 |
| `NPR` | `NPR-1 … NPR-5` | 5 |
| `R6F` | `R6F-1 … R6F-13` | 13 |
| **total en la lista `values`** | sin ids duplicados | **38** |
| evaluación adicional | `R6-FULL` (l. 862–890) | 1 |

**Discrepancia documental detectada, no corregida:** la cabecera (l. 11) dice «34 probetas»; el
número real es **38** (13+7+5+13). Es un error aritmético del comentario: la propia cabecera enumera
`INF-1..13`, `CAL-1..7`, `NPR-1..5`, `R6F-1..13`. El valor autoritativo es el que imprime la
ejecución: `probes=38`. **No se modifica el archivo**: su SHA está fijado por el gate y el
comentario no afecta a la ejecución.

### 0.3 Texto de R6 embebido — byte a byte el mismo que el fichero canónico

| comprobación | valor |
|---|---|
| bytes embebidos (entre `$r6$…$r6$`) | **38.301** |
| SHA-256 del texto embebido | **`9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c`** |
| SHA-256 de `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` en disco | **el mismo** |
| ¿idénticos byte a byte? | **sí** (incluido el `\n` final) |

⇒ `R6-FULL` ejecutará **exactamente** el verificador canónico, no una paráfrasis. (La comparación
previa que restaba el salto final daba `15774ecc…`; la comparación correcta, sin recortar, es
idéntica al fichero: `9ebc20b7…`.)

---

## 1. Destino exclusivo — QA, y cero referencia a Production

| comprobación | valor |
|---|---|
| ocurrencias de `uvggszuvxdrdbaaedqyr` (ref de Production) | **0** |
| ocurrencias de `production` (case-insensitive) | **2**, ambas en comentario y ambas negativas |
| … línea 5 | `-- DESTINO : QA lbabocnkvdxjuddbaarn · NO PRODUCTION` |
| … línea 75 | `-- Destino: QA lbabocnkvdxjuddbaarn · NO PRODUCTION` (cabecera del R6 embebido) |
| texto ejecutable que nombre Production | **0** |
| detección programática de proyecto dentro del SQL | **no existe**, y no se finge que exista |

La guarda contra el destino equivocado es **documental + observable**: la cabecera, el nombre del
proyecto en la interfaz de Supabase, y la fila `INF-2` (`database | user`) que el diagnóstico
devuelve. No hay ninguna cadena ni lógica capaz de dirigirse a Production: todo el SQL es lectura de
catálogo de la base en la que se ejecuta.

**Antes de pegar:** confirmar en el selector de proyecto de Supabase que dice **`lbabocnkvdxjuddbaarn`
(QA)**. Es el único control que el SQL no puede hacer por ti.

---

## 2. `READ_ONLY` real — auditoría del código ejecutable

Método: se enmascararon (a) el R6 embebido, (b) las 38 cadenas de probeta, (c) todos los comentarios
`--`; se preservó la numeración de líneas; se buscaron patrones de escritura en lo que queda. Se
auditaron por separado las 38 cadenas de probeta y el R6 embebido.

### 2.1 Código externo (envoltorio PL/pgSQL)

| patrón | apariciones |
|---|---|
| `create` · `drop` · `alter` · `comment on` | **0** · **0** · **0** · **0** |
| `create temp` / `create temporary` / `temp table` | **0** |
| `insert` · `update … set` · `delete from` · `truncate` | **0** · **0** · **0** · **0** |
| `grant` · `revoke` | **0** · **0** |
| `select … into` (creación de tabla) | **0** |
| `set` / `reset` de parámetros · `set_config` | **0** · **0** · **0** |
| `notify` · `listen` · `copy` · `vacuum` · `analyze` · `lock` · `discard` | **0** en los siete |
| `refresh materialized` · `security definer` | **0** · **0** |
| `call` de procedimiento · `dblink` · `lo_import` · `lo_export` | **0** en los cuatro |
| `pg_terminate_backend` · `pg_cancel_backend` · `pg_reload_conf` | **0** en los tres |
| `pg_stat_statements_reset` | **0** |
| `commit` · `rollback` · `savepoint` | **0** |

Única coincidencia de `into` — línea **830**:

```sql
      execute r.q into v_val;
```

Es `EXECUTE … INTO` de **PL/pgSQL** (asigna el resultado a una variable de la función anónima), no
`SELECT INTO`. **No crea objeto alguno.**

### 2.2 Las 38 cadenas de probeta

Las 38 empiezan por `select` o `with`. Detector de DML/DDL: dos coincidencias, **ambas falsos
positivos** verificados:

| probeta | línea | contenido | por qué no es DML |
|---|---|---|---|
| `R6F-8` | 816 | `… substring(prosrc, 'insert into public\.notifications\s*\(([^)]*)\)')` | `insert into` está **dentro de un literal** pasado a `substring(text, text)`: es un patrón regex sobre `prosrc`. El `\.` escapado lo delata |
| `R6F-9` | 817 | `… (prosrc ~* 'insert\s+into\s+public\.notifications')` | literal de regex con operador `~*` sobre `prosrc` |

No hay `insert into` fuera de literales en todo el archivo.

### 2.3 El R6 embebido

Es el verificador canónico ya auditado en el gate anterior: **una** sentencia `select`, catálogo del
sistema, 0 `::reg*`, 0 `has_*_privilege`, 0 `nextval`, 0 DDL/DML. Las 26 coincidencias de
`INSERT|UPDATE|DELETE` dentro de su texto son **valores literales de privilegio**
(`('SELECT'),('INSERT'),('UPDATE'),('DELETE')`), cadenas de presentación (`'sin policies
INSERT/UPDATE/DELETE'`) y los dos regex citados en §2.2. No hay ni una sentencia de escritura.

### 2.4 Objetos y datos

| | |
|---|---|
| objetos persistentes creados | **0** |
| objetos temporales creados | **0** |
| filas de negocio leídas | **0** — sólo catálogo (`pg_*`), `pg_stat_activity` y `information_schema`-free |
| funciones de usuario invocadas | **0** |
| `pg_stat_activity` | **sólo lectura** |
| privilegios requeridos | lectura de catálogo; funciona como `anon`, `authenticated` o `postgres` |

### 2.5 Defensa en profundidad

El bloque termina en un `RAISE EXCEPTION` **deliberado** (l. 907). Una excepción PL/pgSQL aborta la
sentencia `DO` completa y, con ella, la transacción implícita. Aunque el código contuviera una
escritura —no la contiene— el resultado neto en la base sería **cero**. El único efecto observable es
el mensaje devuelto al cliente.

---

## 3. Salida esperada

1. **39 líneas `NOTICE`** (38 probetas + `R6-FULL`), con este formato:

```
PINPOINT | INF-6 | expected=OK | status=OK | 1023 bytes | md5=…
PINPOINT | CAL-1 | expected=42P01 | status=42P01 | relation "public" does not exist
PINPOINT | R6F-1 | expected=OK | status=OK | 1
PINPOINT | R6-FULL | expected=OK | status=OK | rows=79 | first=(0,0_INTEGRITY,artifact_id,… | last=(99,99_OVERALL,failures,4… | ctx=-
```

2. **Un `ERROR` final en rojo** — **esperado y correcto**:

```
PINPOINT_REPORT | classification=… | probes=38 | calibrators_42P01=7/7 |
r6_families_err=0/13 | r6_full_text=OK rows=79 | anomalies=[…]
```

Ese `ERROR` **no es un fallo del diagnóstico**: es el canal de salida garantizado (si el editor
oculta los `NOTICE`, este mensaje basta para decidir). La transacción queda abortada, que es
justamente el estado deseado.

3. **Ninguna fila en la rejilla de resultados.** El bloque no devuelve `rows`; comunica por
`NOTICE` + `ERROR`. Que no haya filas **no** es un problema.

4. Duración esperada: segundos (sólo catálogo).

---

## 4. Cómo interpretar cada veredicto

La clasificación está en `PINPOINT_REPORT | classification=…`. Cinco valores posibles:

| # | `classification` | significa | consecuencias |
|---|---|---|---|
| 1 | `INSTRUMENT_ANOMALY__calibradores_no_reproducen` | alguno de `CAL-1…7` **no** dio `42P01` con `relation "public" does not exist` | el entorno no se comporta como el PostgreSQL medido (permisos, versión, rol). **No se interpreta nada más**: antes hay que entender por qué un calibrador no calibra. `anomalies` nombra el `CAL_MISS` |
| 2 | `ROOT_CAUSE_IN_R6_TEXT__42P01_REPRODUCED` | `R6-FULL` falló con **42P01** | **el texto canónico sí produce el mensaje** en el catálogo real de QA → hay una causa dependiente del estado de QA que la réplica no reprodujo. El `ctx` de la línea `R6-FULL` señala la función/línea |
| 3 | `R6_TEXT_FALLA_CON_OTRO_ERROR__NO_ES_EL_42P01_BUSCADO` | `R6-FULL` falló con **otro** SQLSTATE | el verificador falla por otra razón; el 42P01 que viste no venía de él. Se abre otra investigación con ese SQLSTATE |
| 4 | `ROOT_CAUSE_ISOLATED_IN_FAMILY` | `R6-FULL` **OK** pero alguna `R6F-n` falló | el productor está en **esa** familia; `anomalies=[R6F_ERR:R6F-n=…]` la nombra. Es el caso que permite una corrección mínima |
| 5 | `R6_TEXT_CLEAN__PRODUCTOR_FUERA_DEL_TEXTO_R6` | `CAL` 7/7 · `R6F` 0/13 · `R6-FULL` OK | **el texto no contiene el productor**. El 42P01 vino de fuera: texto distinto del fichero (C-A), otra sentencia del buffer (C-B) u otra sesión (C-C). Se resuelve con `INF-6`/`INF-7`/`INF-8`/`INF-10` |

Referencia de los contadores normalizada en una ejecución sana en QA con A+B aplicados:

```
probes=38 · calibrators_42P01=7/7 · r6_families_err=0/13 · r6_full_text=OK
```

`r6_full_text=OK` trae además `rows=79` y la primera y última fila (`0_INTEGRITY` y
`99_OVERALL`). Si esas dos filas aparecen, el verificador **se ejecutó íntegro** dentro del
diagnóstico — un dato que hoy no tenemos.

---

## 5. Límites declarados antes de ejecutar

1. **Los `NOTICE` pueden no mostrarse en el editor de Supabase.** No se ha verificado en tu versión
   de la interfaz. Si no aparecen, el `PINPOINT_REPORT` sigue dando **clasificación, contadores y
   anomalías**, que es lo necesario para decidir. Lo que **no** trae el reporte son los valores de
   `INF-6/7/8/10` (testigo de transporte): si la clasificación es la 5, ese detalle se recupera en un
   gate posterior de sólo lectura, no editando este archivo.
2. **Tamaño:** 51.486 bytes frente a 38.301 de R6. Si el fallo original fuera de transporte por
   tamaño, este diagnóstico lo sufriría también — y eso mismo sería la respuesta.
3. **`pg_stat_activity.query` va truncada** en `track_activity_query_size` (1.023 bytes aquí): el
   testigo identifica por `md5` + cabecera, no por contenido completo.
4. **`INF-8` depende de la visibilidad del pooler**; un vacío no descarta C-C.
5. **Cabecera con «34»** en lugar de 38 (§0.2): documental, no se corrige para no romper el SHA.
6. **No certifica nada.** Aunque devuelva 79 filas limpias, QA sigue `NOT_CERTIFIED`: eso exige R6
   ejecutado aparte con `99_OVERALL failures = 0`.

---

## 6. Comando PowerShell exacto — copiar el fichero al portapapeles

**Paso 1 · verificar el hash antes de copiar**

```powershell
$p = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql'
(Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower()
```

Debe imprimir exactamente:

```
956c78c0b8d64186afc102e79741be8e97b915deb1f7a97a109701bcfe7c90e8
```

**Paso 2 · copiar al portapapeles**

```powershell
$p = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql'
$t = [System.IO.File]::ReadAllText($p)
Set-Clipboard -Value $t
"caracteres copiados: $($t.Length)"
(Get-Clipboard -Raw) -eq $t
```

Salida esperada: `caracteres copiados: 51486` y `True`. Si `True` no aparece, repetir el paso: el
portapapeles no coincide con el archivo y **no** se debe pegar a ciegas.

**Paso 3 · ejecutar en Supabase**

1. Abrir el proyecto **QA** y confirmar en el selector: **`lbabocnkvdxjuddbaarn`**.
2. SQL Editor → pestaña nueva.
3. Clic en el área de texto, `Ctrl+A`, `Ctrl+V` (pegar **sustituyendo** todo, sin editar nada).
4. Comprobar que no hay selección parcial: el editor ejecuta la selección si existe.
5. `Run`. Esperar unos segundos.
6. Capturar **todo** lo que salga: las líneas `PINPOINT | …` si aparecen y, sobre todo, la línea
   `PINPOINT_REPORT | …` del error final. Una captura de pantalla o el texto copiado sirven; lo
   importante es que `classification=` llegue completo, con `anomalies=[…]`.

**No** ejecutes nada más en esa sesión. **No** repitas A ni B.

---

## 7. Veredicto

```
V2_NOTIFICATIONS_R6_PINPOINT_OWNER_RUN_READY
```

| | |
|---|---|
| archivo | `V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql` · SHA-256 `956c78c0…` (verificado) |
| sentencias | **1** (demostrado: un único `;` fuera de literales, l. 915) |
| probetas | 38 (+ `R6-FULL`), sin duplicados |
| R6 embebido | byte a byte igual al canónico `9ebc20b7…` |
| destino | QA `lbabocnkvdxjuddbaarn` · 0 referencias a Production |
| escrituras posibles | **ninguna** (0 DDL, 0 DML, 0 grants, 0 objetos, 0 temporales) |
| ejecuciones hechas en este gate | **0** |
| mutaciones | **0** |
| R7 | **no creado** |
| R6 | **no modificado** |

El diagnóstico queda listo para que **el owner** lo ejecute **una sola vez** en QA. Me detengo aquí y
espero únicamente la salida: la línea `PINPOINT_REPORT | classification=…`.
