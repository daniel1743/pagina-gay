# V2 · Notificaciones · Cierre del 42P01 externo y preparación de certificación QA · R1

**Gate:** `V2_NOTIFICATIONS_R6_EXTERNAL_42P01_CLOSEOUT_AND_QA_CERTIFICATION_PREP_R1`
**Modo:** `READ_ONLY_ANALYSIS + QA_CERTIFICATION_PREP`
**Fecha:** 2026-10-28
**Proyecto:** QA `lbabocnkvdxjuddbaarn` · Production `uvggszuvxdrdbaaedqyr` **no tocada**
**Ejecuciones en este gate:** 0 · **Mutaciones:** 0 · **R7:** no creado · **R6:** no modificado

**Estados registrados en este gate**

```
PINPOINT_DIAGNOSTIC_EXECUTED
R6_CANONICAL_TEXT_VERIFIED_CLEAN
PREVIOUS_42P01_EXTERNAL_TO_CANONICAL_R6_TEXT
QA_SUBSTRATE_APPLIED · QA_RECONCILIATION_EXECUTED · QA_NOT_CERTIFIED
```

---

## 0. Registro de la ejecución del pinchazo (dato del owner, no reinterpretado)

Salida literal, en QA `lbabocnkvdxjuddbaarn`:

```
ERROR: P0001: PINPOINT_REPORT | classification=R6_TEXT_CLEAN__PRODUCTOR_FUERA_DEL_TEXTO_R6
| probes=38 | calibrators_42P01=7/7 | r6_families_err=0/13
| r6_full_text=OK rows=79 | anomalies=[NINGUNA]

CONTEXT: PL/pgSQL function inline_code_block line 867 at RAISE
```

### 0.1 Cinco lecturas directas

| # | dato | lectura |
|---|---|---|
| 1 | `P0001` | es el `SQLSTATE` por defecto de `RAISE EXCEPTION`. **No es un fallo del diagnóstico**: es el canal de salida diseñado (l. 907). |
| 2 | `probes=38` | las **38** probetas de la lista `values` llegaron y se ejecutaron. Ninguna se perdió por el camino. |
| 3 | `calibrators_42P01=7/7` | en **esta** base de QA, los siete constructos de `CAL-1…7` producen `relation "public" does not exist`. El mensaje que investigamos **es reproducible en QA** — por esas siete formas, y por ninguna otra conocida. |
| 4 | `r6_families_err=0/13` | **ninguna** de las 13 familias de expresión del R6 falla contra el catálogo real de QA. |
| 5 | `r6_full_text=OK rows=79` | el texto canónico completo (38.301 bytes, SHA `9ebc20b7…`) se ejecutó contra QA **sin error** y devolvió **79 filas**. |

### 0.2 El `CONTEXT` es un testigo de transporte que no estaba previsto

La línea reportada por PL/pgSQL (`line 867 at RAISE`) sólo cuadra con un desplazamiento:

| | |
|---|---|
| líneas del fichero antes del `do $pinpoint$` | 40 |
| `do $pinpoint$` está en la línea | 41 |
| línea de fichero del único `RAISE EXCEPTION` | **907** |
| línea reportada por el bloque anónimo | **867** |
| desplazamiento | **40** = exactamente las líneas de cabecera |

Es decir: la numeración interna del bloque coincide con la del fichero, línea por línea, **hasta el
final**. Si el texto transportado hubiera perdido o ganado cualquier línea por el camino, el número
reportado habría cambiado en esa misma cantidad. Es corroboración —no prueba— de que el buffer
ejecutado era el fichero íntegro; se suma a `probes=38` y `rows=79`, que ya lo indicaban.

**Efecto lateral importante:** el pinchazo (51.486 B) atravesó el mismo editor sin truncarse. El
tamaño deja de ser una explicación plausible del fallo anterior (R6: 38.301 B).

---

## 1. Objetivo 1 · Registro formal: el 42P01 anterior **no** provino del R6 canónico

Queda registrado con esta cadena, que no depende de ninguna suposición:

| # | evidencia | alcance |
|---|---|---|
| **E1** | El fichero es el registrado: 699 líneas, 38.301 B, SHA-256 `9ebc20b7…`, `ARTIFACT_ID …NAMELESS_5C1D8A42`, sin cambios desde su entrega. | identifica el objeto |
| **E2** | Censo: 22 apariciones de `public` (22 líneas), **ninguna** en posición de relación ni como argumento de una función que resuelva nombres. | cierra el texto |
| **E3** | Código: 0 `::reg*`, 0 `to_reg*`, 0 `has_*_privilege`, 0 `pg_relation_size`, 0 `nextval`, 0 `format`, 0 `quote_ident`, 0 `information_schema`, 0 SQL dinámico. | cierra la clase de productores |
| **E4** | Conjunto cerrado de productores medido: sólo siete constructos emiten ese mensaje; **ninguno** existe en R6. | cierra el mecanismo |
| **E5** | En QA, las 13 familias de expresión del R6 se evalúan **sin error** (`0/13`), y los siete productores **sí** fallan (`7/7`). El instrumento está calibrado en la base real. | cierra la duda de réplica |
| **E6** | En QA, el texto canónico completo se ejecutó y devolvió 79 filas sin error (`r6_full_text=OK`). | ejecución real, no simulada |

Conclusión registrada:

> El `ERROR: 42P01: relation "public" does not exist` que detuvo R6 **no fue emitido por el texto
> canónico del verificador**. No es una hipótesis pendiente: es el resultado de que el mismo texto,
> en la misma base, acaba de ejecutarse completo y sin error.

**Lo que esto NO dice:** qué texto sí lo emitió. Eso es el objeto de §2 y no tiene evidencia
disponible hoy.

---

## 2. Objetivo 2 · Clasificación de las causas externas restantes

Las cinco categorías del gate, ordenadas por lo que la evidencia nueva hace con ellas. Ninguna se
declara "la causa": se declara su estado epistémico.

| id | categoría | mecanismo concreto | huella esperada | estado tras E1–E6 |
|---|---|---|---|---|
| **X1** | **Texto distinto pegado en el editor** | el buffer contenía otro SQL (una versión antigua, un fragmento de diagnóstico, texto de otra herramienta) | el error aparece con línea/puntero si el productor es de parseo; sin ellos si es `has_*` | **VIVA.** Irreducible sin el log: el contenido del buffer anterior no se conservó en ningún sitio consultable |
| **X2** | **Sentencia residual en el buffer** | al pulsar Run, el editor ejecutó una selección o un resto de consulta anterior junto con/en lugar de R6 | ídem; típicamente **sin** `LÍNEA` si el resto era `has_table_privilege('public', …)` | **VIVA y la más económica**: explica el mensaje exacto y la ausencia de filas sin que R6 tenga papel alguno |
| **X3** | **Ejecución parcial** | sólo se envió una parte del texto | si el corte deja una sentencia incompleta → `42601`, **no** 42P01; si el fragmento es una sentencia completa con productor → mismo aspecto que X1/X2 | **POSIBLE, pero no explica por sí sola el 42P01**: un corte de R6 produce error de sintaxis, no resolución de nombre |
| **X4** | **Error asociado a otra sesión/statement** | el editor muestra el último error del proyecto, no necesariamente el de tu Run | sin `LÍNEA`; horas de `pg_stat_activity` distintas | **VIVA**, no verificable sin el log Postgres de esa marca de tiempo |
| **X5** | **Limitación o bug del editor** | pérdida/mezcla de texto en el cliente | impredecible | **DEBILITADA**: el mismo editor transportó 51.486 B intactos minutos después (0.2) |

**Lo que la evidencia nueva sí hace:** elimina la hipótesis «el R6 canónico contiene el productor» y
degrada X5. **Lo que no hace:** distinguir X1, X2 y X4.

**Discriminador único y barato que sigue abierto:** la traza original.

- ¿Mostró `LÍNEA n:` y un puntero `^`? → el productor era de **parseo** (`'public'::regclass`,
  `FROM public`, `pg_*_size`, `nextval`). Ninguno está en R6 ⇒ X1 o X2 con otro texto.
- ¿No los mostró? → el productor era de **runtime** (`has_table_privilege('public', …)`).
  Ninguno está en R6 ⇒ X1 o X2 con otro texto.

En ambos desenlaces la conclusión sobre R6 es la misma — y ya está registrada. La traza sólo
identificaría **cuál** texto ajeno fue; no cambia el veredicto de certificación.

---

## 3. Objetivo 3 · ¿Basta `r6_full_text=OK rows=79` para decir que R6 «puede ejecutarse»?

Hay que separar dos afirmaciones que no son la misma:

| afirmación | ¿probada? | por qué |
|---|---|---|
| **Ejecutabilidad** — el texto canónico, contra el estado actual de QA, se parsea, se ejecuta y llega al final | **SÍ, probado** | `r6_full_text=OK`: ejecutado dentro del diagnóstico contra el catálogo real de QA, 79 filas, sin error. Es ejecución real, no una réplica |
| **Conformidad** — el sustrato de QA satisface las 72 invariantes | **NO** | el pinchazo **cuenta** filas y guarda sólo la primera y la última (recortadas a 120 caracteres, y la última a 90 en el `NOTICE`). Los `status` de las 72 comprobaciones **no se conservan** |

Además, `rows=79` **no** distingue un sustrato conforme de uno incompleto: una base sin
`notifications` también devuelve 79 filas — con `failures = 47`. El número de filas es estructural,
no un indicador de salud.

---

## 4. Objetivo 4 · Las 79 filas frente al contrato de R6

### 4.1 Composición exacta (derivada del texto, no estimada)

R6 no devuelve filas de negocio: devuelve un informe de forma fija. Fuente: `checks` (l. 216–654),
`report` (l. 659–681) y el `select` final (l. 688–699).

| bloque | filas | contenido |
|---|---|---|
| `0_INTEGRITY` | **4** | `artifact_id` · `checks_expected` · `checks_emitted` · `complete` |
| `1_CONTEXT` | 3 | `database` · `schema public` · `substrate_present` |
| `2_COLUMNS` | 17 | columnas del contrato, NOT NULL, generadas, tipos |
| `3_READ_STATE` | 2 | estado de lectura (`read_at` / `is_read`) |
| `4_POLICIES` | 5 | `notifications_owner_select`, ausencia de escritura, duplicados, total, RLS |
| `5_GRANTS` | 7 | `anon` / `authenticated` / `service_role` por operación |
| `6_EMITTER` | 13 | firma, `search_path`, ejecutabilidad, columnas, idempotencia, blocks |
| `7_READ_API` | 6 | funciones de lectura y su `search_path` |
| `8_PRODUCERS` | 12 | un productor por evento; **única sección que puede quedar `BLOCKED`** |
| `9_PREFERENCES` | 5 | funciones de preferencias y su marcador P0 |
| `10_REALTIME` | 2 | publicación `supabase_realtime` y lectura own-only |
| **subtotal `checks`** | **72** | son las 72 invariantes |
| `99_OVERALL` | **3** | `failures` · `blocked` · `bloqueos fuera de productores` |
| **TOTAL** | **4 + 72 + 3 = 79** | coincide con `rows=79` |

### 4.2 Lo que `rows=79` demuestra por aritmética

El `select` final une **4** filas de integridad + `report` (72 checks + 3 resúmenes). Luego:

```
rows = 4 + count(checks) + 3   ⇒   79 = 4 + N + 3   ⇒   N = 72
```

Y `0_INTEGRITY | complete` vale `PASS` **si y sólo si** `count(checks) = 72`. Por tanto, en esa
ejecución:

| fila | valor | cómo se sabe |
|---|---|---|
| `0_INTEGRITY checks_emitted` | **72** | aritmética de `rows=79` |
| `0_INTEGRITY complete` | **YES · PASS** | idem |
| `0_INTEGRITY artifact_id` | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` | es literal en el texto ejecutado |

⇒ **La integridad del verificador está probada**: el texto ejecutado era el artefacto canónico y
emitió sus 72 comprobaciones.

### 4.3 Lo que `rows=79` NO demuestra

| fila | por qué no se puede inferir |
|---|---|
| `99_OVERALL failures` | depende de los `status`, que el pinchazo no conserva. Puede ser 0, 4, 47 o cualquier otro valor |
| `99_OVERALL blocked` | ídem: es el `string_agg` de los `item` con `status='BLOCKED'` |
| `99_OVERALL bloqueos fuera de productores` | ídem |
| los 72 `status` individuales | descartados al iterar; sólo la primera y la última fila se retuvieron |

### 4.4 `BLOCKED` esperados — regla del contrato

Sólo `8_PRODUCERS` puede quedar `BLOCKED`; y sólo cuando falta un sustrato fuente. Verificado en el
texto: las 7 comprobaciones capaces de emitir `BLOCKED` (l. 520, 538, 546, 554, 562, 573, 593, 599)
pertenecen **todas** a `8_PRODUCERS`, y sus condiciones son la ausencia de `private_messages`,
`private_requests`, `opin_comments`, `opin_reactions`.

Reglas de lectura para la ejecución final:

- `BLOCKED` dentro de `8_PRODUCERS` **no** cuenta como fallo;
- `BLOCKED` en cualquier otra sección **sí** cuenta como fallo;
- por eso la fila decisiva es `99_OVERALL | failures`, no `blocked`;
- y `99_OVERALL | bloqueos fuera de productores` debe ser **0**.

En QA, el recon previo a A/B encontró presente `private_messages` y ausentes `private_requests`,
`opin_comments`, `opin_reactions`: **es esperable un `8_PRODUCERS` parcialmente `BLOCKED`, y es
legítimo.**

### 4.5 ¿Preservó el pinchazo la semántica del R6?

| aspecto | respuesta |
|---|---|
| texto ejecutado | **byte a byte** el canónico (SHA `9ebc20b7…`, 38.301 B) |
| vía de ejecución | `for r6r in execute v_r6 loop` — como **dato**, sin envoltorio en subconsulta (envolverlo rompería por los `;` de sus comentarios en l. 42 y 46) |
| semántica de evaluación | **idéntica**: mismo parser, mismo catálogo, misma sesión |
| semántica de **resultado** | **no preservada**: se contaron las filas y se descartó el contenido salvo primera/última |

⇒ El pinchazo respondió exactamente la pregunta que se le hizo (¿el texto contiene el productor?) y
**no** responde la pregunta de certificación (¿el sustrato cumple?).

---

## 5. Objetivo 6 · Por qué **no** puede declararse `QA_CERTIFIED` con esta evidencia

La regla del proyecto (manifiesto §7, paso 4) exige, en el destino:

```
0_INTEGRITY | complete | YES | PASS
99_OVERALL  | failures | 0   | PASS
```

Con lo que hay:

| requisito | estado |
|---|---|
| `0_INTEGRITY complete = YES · PASS` | **cumplido** (inferido de forma exacta, §4.2) |
| `99_OVERALL failures = 0 · PASS` | **DESCONOCIDO** — el único número que falta |
| enumeración de objetos verificados | no producida por el pinchazo |
| registro de la ejecución del verificador | no existe como ejecución de R6; existe del pinchazo |

`anomalies=[NINGUNA]` **no** sustituye a `failures = 0`: `anomalies` cuenta calibradores que no
calibraron y familias que fallaron. Un `failures = 47` habría producido exactamente el mismo
`anomalies=[NINGUNA]`.

Declarar `QA_CERTIFIED` aquí exigiría **suponer** que los 72 `status` son `PASS`. Eso es
precisamente la clase de inferencia por hipótesis que este proyecto prohíbe — y la razón por la que
existen A, B y R6 separados. **La evidencia es suficiente para ejecutabilidad e integridad; no para
conformidad.**

---

## 6. Objetivo 5 · Ejecución final mínima del R6 canónico, con transporte controlado

Un solo Run. Sin modificar R6, sin crear artefactos nuevos, sin tocar QA salvo la lectura.

### 6.1 Paso 1 · verificar el hash del fichero

```powershell
$p = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql'
(Get-FileHash -Algorithm SHA256 -LiteralPath $p).Hash.ToLower()
```

Debe imprimir exactamente:

```
9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c
```

Si no coincide, **detenerse**: el fichero no es el certificable.

### 6.2 Paso 2 · copiar y comprobar el portapapeles

```powershell
$p = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql'
$t = [System.IO.File]::ReadAllText($p)
Set-Clipboard -Value $t
"caracteres copiados: $($t.Length)"
(Get-Clipboard -Raw) -eq $t
```

Esperado: `caracteres copiados: 38301` y `True`. Si no es `True`, repetir; no pegar a ciegas.

### 6.3 Paso 3 · control del buffer (neutraliza X2)

1. Proyecto **QA** `lbabocnkvdxjuddbaarn` en el selector.
2. **Pestaña de consulta nueva** (no reutilizar la del pinchazo: ahí queda texto).
3. `Ctrl+A`, `Ctrl+V`.
4. Comprobaciones visuales antes de Run:
   - **primera línea**: `-- =====================================================================`
   - **última línea**: `order by 1, 2, 3;`
   - entre ambas, `with recursive` … `from report` … `) s`
   - **no hay selección parcial** (clic en una zona sin seleccionar; si hay selección, el editor
     ejecuta sólo eso).
5. `Run`.

### 6.4 Paso 4 · qué capturar (79 filas)

Capturar la rejilla completa. Las cinco filas que deciden:

| sección | item | valor que certifica |
|---|---|---|
| `0_INTEGRITY` | `artifact_id` | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` |
| `0_INTEGRITY` | `checks_emitted` | `72` |
| `0_INTEGRITY` | `complete` | `YES` · `PASS` |
| `99_OVERALL` | `failures` | **`0`** · `PASS` |
| `99_OVERALL` | `bloqueos fuera de productores` | **`0`** |

`99_OVERALL | blocked` puede ser no vacío y no invalida la certificación (sólo `8_PRODUCERS`).

### 6.5 Paso 5 · tabla de decisión

| resultado del Run | lectura | siguiente estado |
|---|---|---|
| 79 filas · `complete YES` · `failures 0` · `bloqueos fuera 0` | sustrato conforme | **`QA_CERTIFIED`** (con registro) |
| 79 filas · `failures > 0` | el sustrato **no** cumple: la fila `99_OVERALL blocked` y los `FAIL` dicen qué falta | `QA_NOT_CERTIFIED` + hallazgos concretos |
| 79 filas · `complete NO` | se emitieron menos de 72 checks: se ejecutó otra cosa | reinvestigar texto/versionado |
| **42P01 otra vez** | **se confirma X1/X2**: los mismos bytes acaban de ejecutarse limpios dentro del pinchazo. Capturar la traza con `LÍNEA`/`^` y el `CONTEXT`; eso identifica el texto ajeno | `EXTERNAL_CONFIRMED` + cierre por log |
| otro error | se registra `SQLSTATE` y `CONTEXT` | nuevo análisis |

**Nota:** si reaparece el 42P01, el valor probatorio es alto: demuestra que el problema está en el
transporte/buffer del cliente y **no** en el artefacto, porque éste ya se ejecutó íntegro en la misma
base horas antes.

### 6.6 Coste y límites de esta ejecución

- Una sola sentencia, `READ_ONLY`, sin escrituras, sin objetos: el mismo régimen ya auditado.
- No depende de A ni de B; no los repite.
- Si el editor oculta resultados por error de red, se repite el Run: no muta nada, repetirlo es
  inocuo (a diferencia de A/B).

---

## 7. Lo que se cierra y lo que queda abierto

| asunto | estado |
|---|---|
| ¿el 42P01 lo emitió el R6 canónico? | **NO** — cerrado (E1–E6) |
| ¿el texto canónico se ejecuta contra QA y emite 72 checks? | **SÍ** — cerrado (§4.2) |
| ¿cuál de X1/X2/X4 fue? | **ABIERTO** — sin log, indistinguible; no bloquea la certificación |
| ¿el sustrato de QA satisface las 72 invariantes? | **ABIERTO** — falta `failures` |
| ¿puede declararse `QA_CERTIFIED`? | **NO todavía** (§5) |

---

## 8. Veredicto

```
V2_NOTIFICATIONS_FINAL_R6_OWNER_RUN_REQUIRED
```

**Por qué B y no A:** el pinchazo prueba que el texto canónico **se ejecuta** en QA y que **emite
sus 72 comprobaciones**, pero descarta todos los `status` al iterar. La certificación depende de un
único número —`99_OVERALL failures`— que no está en la salida capturada, y ni `rows=79` ni
`anomalies=[NINGUNA]` permiten inferirlo. Declarar `QA_CERTIFIED` sin ese número sería una
suposición, no una verificación.

**Ejecución requerida:** una sola, la del R6 canónico con el transporte controlado de §6. No se
crea R7, no se modifica R6, no se toca QA salvo la lectura de esas 79 filas.

Me detengo aquí y espero la rejilla de resultados de esa ejecución.
