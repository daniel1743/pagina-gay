# V2 · Notificaciones · Paquete de ejecución READ_ONLY en Production · R1

**Gate:** `V2_NOTIFICATIONS_PRODUCTION_READONLY_EXECUTION_PACKET_R1`
**Modo:** `READ_ONLY_EXECUTION_PACKET / OWNER_RUN_ONLY`
**Fecha:** 2026-10-28
**Destino de las tres ejecuciones:** **Production `uvggszuvxdrdbaaedqyr`** — y sólo ese proyecto
**Ejecuciones en este gate:** **0** · **Mutaciones:** 0 · **SQL correctivo propuesto:** ninguno

**Estados registrados**

```
V2_NOTIFICATIONS_QA_CERTIFIED                     (QA, 2026-10-28 · R6 failures = 0)
V2_NOTIFICATIONS_PRODUCTION_READONLY_OWNER_RUN_READY
PRODUCTION: NOT_EXECUTED · NOT_READ · NOT_PROMOTED
QUERY B: R1.1  c6d467c5…  (sustituye 075d1e70…, ver §4.2)
```

---

## 0. Resumen en una mirada

| paso | artefacto | SHA-256 (nuevo) | responde | filas esperadas |
|---|---|---|---|---|
| **P1** | `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` | `c5950b6e…` | forma real de `public.user_preferences`; ¿existe `preferences`?; firmas y cuerpos de las dos funciones de preferencias; **PR-6/PR-7 reales** | **21 / 25 / 29** (según cuántas de las 2 funciones existan) |
| **P2** | `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` (**R1.1**) | `c6d467c5…` | **cuáles** de las 13 funciones canónicas existen, con qué firma y `md5(prosrc)` | **13** + 1 fila `98` + N filas `99` |
| **P3** | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `9ebc20b7…` | el **mismo** instrumento que certificó QA, objeto a objeto | **79** (72 checks + 4 integridad + 3 globales) |

Orden: **P1 → P2 → P3**. Es el orden de la §6 del cierre de QA y también el orden de riesgo: los dos
primeros son de alcance mínimo y sirven de **cerradura de destino**; el tercero es el que produce el
diff real.

Los tres son `READ_ONLY`: **0 DDL mutante · 0 DML de negocio · 0 llamadas a las funciones de
preferencias · 0 lecturas de filas de negocio · 0 escrituras · 0 referencias ejecutables a otro
proyecto** (auditoría en §6, con recuentos, no con adjetivos).

---

## 1. Reglas de ejecución — valen para los tres pasos

1. **Selector de proyecto: Production `uvggszuvxdrdbaaedqyr`.** Se comprueba en la consola de
   Supabase, no dentro del SQL (§2).
2. **Limpiar el editor antes de pegar**: `Ctrl+A` → `Supr`, y después pegar. El incidente del
   `42P01` de R6 en QA se atribuyó a una causa **externa** al texto canónico — entre las candidatas,
   una sentencia residual en el buffer. No se repite el patrón: cada paso se pega sobre un editor
   vacío.
3. **Nada de selección parcial.** Se pega el fichero completo y se ejecuta **sin texto seleccionado**
   (si hay selección y el editor ejecuta «lo seleccionado», se ejecuta un fragmento — es una de las
   causas externas registradas).
4. **No añadir nada**: ni `begin;`, ni `commit;`, ni `set`, ni una segunda consulta. Los tres
   artefactos son **una sola sentencia** y se ejecutan tal cual.
5. **Una ejecución por paso.** No se repite un paso «por si acaso»; si algo falla, se para y se
   reporta el error completo (§1.1).
6. **Guardar la salida** de cada paso (copia CSV/TSV de la cuadrícula o captura) y devolverla. Sin la
   salida no hay diff: hay una suposición.
7. **No se ejecuta ninguna función.** `notification_preferences_get` y `notification_preferences_update`
   se miden por catálogo (`prosrc`, firma, ACL). Ejecutarlas sería tocar el proyecto con datos del
   owner.

### 1.1 Si un paso devuelve error

Se detiene la secuencia en ese paso. Se reporta: **paso, proyecto del selector, texto exacto del
error, SQLSTATE y línea** si la hubiera. **No** se reintenta con el texto editado a mano ni
«recortado»: en el caso del `42P01` de QA, el texto editado fue precisamente lo que hizo imposible
distinguir el productor. Un paso que falla es un dato; un paso reescrito es un dato perdido.

---

## 2. Cerradura de destino — cómo se sabe que estás en Production

**No existe comprobación de project ref dentro del SQL, y no se finge que exista.** En el SQL Editor
de Supabase `current_database()` devuelve `postgres` en cualquier proyecto. Cualquier artefacto que
prometa «detectar el proyecto» estaría mintiendo.

La cerradura real tiene dos piezas:

1. **El selector de proyecto de la consola** (la única prueba verificable por el owner).
2. **La forma del resultado**, que distingue los dos proyectos de forma inequívoca **hoy**:

| señal | QA (certificado) | Production (último dato medido) |
|---|---|---|
| `2_COLUMNS · columnas_reales` (P1) | 5 columnas canónicas: `user_id, locale, timezone, preferences, updated_at` | **8 columnas legacy** |
| `2_COLUMNS · column_count` (P1) | `5` | **`8`** |
| `2_COLUMNS · preferences_present` (P1) | `YES` | **`NO`** |
| `4_VERDICT · classification` (P1) | `NO_BREAKAGE_DETECTED` | **`POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED`** |
| `99_OVERALL · failures` (P3) | `0` | **> 0 esperado** (§5.3) |

**Regla de seguridad:** si P1 devuelve `preferences_present = YES` **y** `column_count = 5` **y**
`NO_BREAKAGE_DETECTED`, **no estás en Production**: estás en QA. Se para la secuencia en P1, no se
ejecutan P2 ni P3 y se reporta.

El discriminador antiguo de P2 («casi todo `ABSENT` ⇒ es QA») **ya no vale**: tras aplicar el
sustrato, QA tiene esas funciones. Está corregido en la cabecera de QUERY B R1.1.

---

## 3. PASO P1 · forma real de `user_preferences`

### 3.1 Identidad del artefacto

| | |
|---|---|
| fichero | `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` |
| `ARTIFACT_ID` | `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1_2F9A64B3` |
| bytes / líneas | 10.016 / 223 |
| **SHA-256 esperado** | `c5950b6e2a7ad2a0205b14e5ffbe6b2cdc1c68c68112e5fb2adcc4a44efd24f4` |
| sentencias | **1** (`;` final en la línea 223, ninguno más) |
| modificado en este gate | **no** |

### 3.2 Qué responde, exactamente

- `1_CONTEXT`: base de datos, usuario, existencia de la tabla, existencia de cada una de las dos
  funciones.
- `2_COLUMNS`: las 5 columnas canónicas, una por fila, con tipo / nulabilidad / default; y luego
  `columnas_reales` (las que hay de verdad), `column_count` y `preferences_present`.
- `3_FUNCTIONS`: `funciones_encontradas`, y por cada función encontrada 4 filas — `signature`,
  `definition_id` (`md5(prosrc)` y longitud), `refs_preferences` (cuántas veces aparece el literal
  `preferences` en el cuerpo) y `lines_with_preferences` (las líneas, hasta 700 caracteres). Cierra
  con `esperado` y una `NOTA` sobre el manifiesto.
- `4_VERDICT`: `tabla_presente`, `preferences_column`, `funciones_que_referencian_preferences`,
  `runtime_breakage_expected`, `classification`.

**No ejecuta las funciones** — lee `pg_proc.prosrc`. **No lee filas.** **No usa** `regclass`,
`to_regclass`, `has_*_privilege` ni `information_schema`.

### 3.3 Salida esperada

Filas = **21 + 4·F**, donde F es cuántas funciones existen con los dos nombres
(`notification_preferences_get`, `notification_preferences_update`; las sobrecargas cuentan).

| F | filas | cuándo |
|---|---|---|
| 0 | **21** | ninguna de las dos existe |
| 1 | **25** | sólo una existe |
| 2 | **29** | las dos existen (lo esperado: Production tiene 11 de 13 funciones) |

Desglose fijo: `1_CONTEXT` 5 · `2_COLUMNS` 8 · `4_VERDICT` 5 · `3_FUNCTIONS` 3 + 4·F.

### 3.4 Bloque PowerShell (hash → abortar → portapapeles → confirmación)

Copiar el bloque **tal cual** en PowerShell 7 y ejecutarlo. No pega nada en Supabase; sólo copia.

```powershell
$ErrorActionPreference = 'Stop'
$file     = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql'
$expected = 'c5950b6e2a7ad2a0205b14e5ffbe6b2cdc1c68c68112e5fb2adcc4a44efd24f4'

$sha = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower()
Write-Output "Fichero : $file"
Write-Output "SHA-256 : $sha"
Write-Output "Esperado: $expected"

if ($sha -ne $expected) {
  Write-Output 'ABORTADO: el SHA-256 no coincide. NO PEGAR EN SUPABASE.'
} else {
  $raw = Get-Content -LiteralPath $file -Raw
  Set-Clipboard -Value $raw
  $clip = Get-Clipboard -Raw
  $norm = { param($s) ((($s -replace "`r`n", "`n") -replace "`r", "`n")).TrimEnd("`n") }
  $same = (& $norm $clip) -eq (& $norm $raw)
  Write-Output "Lineas  : $((Get-Content -LiteralPath $file).Count)"
  Write-Output "Clipboard coincide: $same"
  if (-not $same) {
    Write-Output 'ATENCION: el texto del portapapeles difiere del fichero. No pegar: repetir la copia.'
  }
}
```

Salida esperada:

```
Fichero : C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql
SHA-256 : c5950b6e2a7ad2a0205b14e5ffbe6b2cdc1c68c68112e5fb2adcc4a44efd24f4
Esperado: c5950b6e2a7ad2a0205b14e5ffbe6b2cdc1c68c68112e5fb2adcc4a44efd24f4
Lineas  : 223
Clipboard coincide: True
```

Este bloque **está probado en esta máquina** antes de entregarse: dio `Clipboard coincide: True`,
y con un hash falso da `ABORTADO` sin copiar. La comparación normaliza fin de línea a propósito: el
portapapeles de Windows escribe CRLF y R6 tiene finales de línea mixtos; la identidad de bytes
autoritativa es el SHA-256, y la comparación de texto sólo comprueba que no se perdió contenido.

### 3.5 `P1_RESULT → CONSEQUENCE`

| `P1_RESULT` observado | significado | consecuencia |
|---|---|---|
| `preferences_present = NO` · `column_count = 8` · `classification = POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED` | colisión de nombre confirmada y rotura potencial confirmada | **PR-6 y PR-7 quedan CONFIRMADOS** con evidencia de catálogo. No se corrige aquí: es decisión del owner |
| `preferences_present = YES` · `column_count = 5` · `NO_BREAKAGE_DETECTED` | es la forma de QA | **proyecto equivocado**: parar en P1. No ejecutar P2/P3 |
| tabla `ABSENT` | Production no tiene `user_preferences` | PR-6 cambia de naturaleza (no es colisión: es ausencia). Registrar; las funciones de preferencias, si existen, están rotas por otra razón |
| `funciones_que_referencian_preferences = 0` y F = 0 | **las dos funciones no existen en Production** | PR-7 deja de ser «rotura potencial» y pasa a ser «función ausente»; la cubre P2 (fila ABSENT). No es un alivio: es otra carencia |
| `funciones_que_referencian_preferences > 0` con `preferences_column = ABSENT` | las funciones apuntan a una columna que no existe | PR-7 **CONFIRMADO**: cualquier llamada en caliente fallaría. Queda registrado, no se arregla |
| `2_COLUMNS` muestra columnas distintas de las 8 legacy | Production cambió desde el último dato (2026-10-23) | registrar el cambio de forma: el diff D8 se recalcula con estos datos, no con la captura vieja |
| columnas `default` o `NOT NULL` inesperados | detalle de forma no registrado antes | se registra como observación; no altera el veredicto de colisión |

**Lo que P1 no puede decir:** si hay filas, qué contienen, ni si el código de V1 las usa. Eso es
`PR-4`, fuera de alcance.

---

## 4. PASO P2 · cuáles de las 13 funciones canónicas existen

### 4.1 Identidad del artefacto

| | |
|---|---|
| fichero | `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` |
| `ARTIFACT_ID` | `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1_63A0C5D8` (**sin cambios a propósito**: identifica el gate y la pregunta, no los bytes) |
| versión | **R1.1** (2026-10-28) |
| bytes / líneas | 9.138 / 180 |
| **SHA-256 esperado** | `c6d467c5b09d22caf09aee12204c0214a06303e8bc15c7d58f82f0bdfa9b3d65` |
| SHA anterior | `075d1e703fb61d06dd5fa62bc9786fc1b646eebc8c5b6dcf236c426593d22a27` — **SUPERADO, no usar** |
| sentencias | **1** (`;` final en la línea 180) |

**Si en tu copia local el fichero tiene el SHA `075d1e70…`, es la versión con el defecto: no se
ejecuta.** El bloque de §4.4 aborta en ese caso.

### 4.2 Defecto encontrado y corregido en este gate (R1.1)

La comparación de firma era:

```sql
regexp_replace(pg_get_function_identity_arguments(p.oid), '\s+', '', 'g')  vs  'uuid,uuid,text,…'
```

`pg_get_function_identity_arguments()` **incluye los nombres de parámetro**. Lo esperado, en cambio,
sólo contiene tipos. Medido en una réplica PostgreSQL 17.11 desechable, con funciones de tipos
correctos y parámetros nombrados:

| función (fixture, tipos idénticos a los canónicos) | `status` con R1 | `status` con R1.1 |
|---|---|---|
| `notification_emit(p_user_id uuid, …, p_dedupe_key text)` | `PRESENT · SIGNATURE_DIFFERS` ❌ | `PRESENT · SIGNATURE_MATCH` ✅ |
| `notifications_mark_read(p_notification_id uuid)` | `PRESENT · SIGNATURE_DIFFERS` ❌ | `PRESENT · SIGNATURE_MATCH` ✅ |
| `notification_preferences_update(p_patch jsonb)` | `PRESENT · SIGNATURE_DIFFERS` ❌ | `PRESENT · SIGNATURE_MATCH` ✅ |
| `notifications_mark_all_read()` / `notifications_unread_count()` | `SIGNATURE_MATCH` | `SIGNATURE_MATCH` |

Es decir: **toda** función con argumentos y parámetros nombrados — que es como Supabase las crea —
se reportaba como divergente **por el nombre de sus parámetros**. En un diff QA↔Production eso es
exactamente un falso positivo de divergencia: el tipo de error que este manifiesto ya cometió una vez.

**Corrección:** se comparan **sólo tipos**, en orden de declaración, derivados de `proargtypes`, con
`coalesce` a `''` para las funciones sin argumentos (sin el `coalesce`, una función de 0 argumentos
daría `NULL` y volvería a fallar contra la cadena vacía esperada).

**La salida no cambia de forma:** mismas columnas, mismas filas, mismo orden. Sólo cambia el valor de
`status` cuando la diferencia era exclusivamente de nombres. Los nombres se siguen viendo en la
columna `signature`, que imprime la firma real.

**Re-validado en 17.11 desechable después del cambio, con cuatro controles:**

| control | resultado |
|---|---|
| tipos correctos + nombres → MATCH | 5 `SIGNATURE_MATCH`, 0 `DIFFERS` |
| tipo distinto (`update(text)` con esperado `jsonb`) → DIFFERS | `PRESENT · SIGNATURE_DIFFERS` ✅ (sigue detectando lo real) |
| función sin argumentos → MATCH (no `NULL`) | ✅ |
| sobrecarga y función no canónica | filas `98` y `99` siguen emitiéndose ✅ |

**Trampa que conviene tener presente:** `definition_id` es `md5(prosrc)`, es decir el **cuerpo**. En
el control de tipo distinto, `md5(prosrc)` fue **el mismo** para la versión `uuid` y la versión
`text`, porque el cuerpo era idéntico. `definition_id` no es una huella de la firma.

### 4.3 Salida esperada y cómo leerla

- **13 filas** con `ord` `90.001`–`90.013`, una por función canónica.
- Hasta **1 fila `98`** por nombre con más de una firma (`PRESENT · OVERLOAD_IN_PRODUCTION`).
- **N filas `99`** con las funciones `notification%` que existen y **no** están en el canon
  (`PRESENT · NOT_IN_CANONICAL`).

Columnas: `production_present` (`YES`/`NO`) · `signature` (firma real: args con nombres, retorno,
`SECURITY DEFINER/INVOKER`) · `definition_id` (`md5(prosrc)`) · `status`.

| `status` | lectura |
|---|---|
| `ABSENT_IN_PRODUCTION` | no existe. Es el dato que resuelve PR-2 |
| `PRESENT · SIGNATURE_MATCH` | existe y sus **tipos** coinciden |
| `PRESENT · SIGNATURE_DIFFERS` | existe pero los **tipos** difieren. Con R1.1 esto ya no se dispara por nombres |
| `PRESENT · NOT_IN_CANONICAL` (98/99) | función de más, o sobrecarga |

`production_present` es la respuesta a la pregunta de PR-2 («¿cuáles de las 13?»). `status` es
contexto; no cambia la cuenta.

**Límites de P2, visibles:** sólo mira `pg_proc` del esquema `public` con `proname like
'notification%'` y `prokind = 'f'` — no vería una función creada como *procedure*, ni una fuera de
`public`, ni una que se llame distinto del canon. Y no comprueba el **contenido** de las funciones: eso
lo hace R6 (§5) por otras vías y, para las de preferencias, P1.

### 4.4 Bloque PowerShell

```powershell
$ErrorActionPreference = 'Stop'
$file     = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql'
$expected = 'c6d467c5b09d22caf09aee12204c0214a06303e8bc15c7d58f82f0bdfa9b3d65'

$sha = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower()
Write-Output "Fichero : $file"
Write-Output "SHA-256 : $sha"
Write-Output "Esperado: $expected"

if ($sha -ne $expected) {
  Write-Output 'ABORTADO: el SHA-256 no coincide. NO PEGAR EN SUPABASE.'
  Write-Output 'Si empieza por 075d1e70 es la version con el defecto de firma: no se ejecuta.'
} else {
  $raw = Get-Content -LiteralPath $file -Raw
  Set-Clipboard -Value $raw
  $clip = Get-Clipboard -Raw
  $norm = { param($s) ((($s -replace "`r`n", "`n") -replace "`r", "`n")).TrimEnd("`n") }
  $same = (& $norm $clip) -eq (& $norm $raw)
  Write-Output "Lineas  : $((Get-Content -LiteralPath $file).Count)"
  Write-Output "Clipboard coincide: $same"
  if (-not $same) {
    Write-Output 'ATENCION: el texto del portapapeles difiere del fichero. No pegar: repetir la copia.'
  }
}
```

Probado en esta máquina: `Clipboard coincide: True` (180 líneas).

### 4.5 `P2_RESULT → CONSEQUENCE`

| `P2_RESULT` observado | significado | consecuencia |
|---|---|---|
| 11 `YES` + 2 `ABSENT` | coincide con el recon agregado (11 de 13) | PR-2 **resuelto**: se nombran las 2 ausentes. Registrar cuáles; no se crean en este gate |
| 13 `YES` | el recon agregado subcontó | PR-2 se cierra al revés: no falta ninguna función. Registrar la corrección |
| < 11 `YES` | hay más ausencias de las contadas | PR-2 **empeorado**: registrar la lista completa. Cambia el plan de promoción |
| aparece fila `98` | hay sobrecargas | registrar nombre, aridades y `definition_id`; una sobrecarga puede hacer que el código llame a la firma equivocada |
| aparece fila `99` | funciones `notification%` fuera del canon | registrar; no se tocan |
| `SIGNATURE_DIFFERS` en alguna fila | **tipos** distintos de los canónicos | divergencia real de firma: registrar la firma impresa y la esperada |
| 13 filas todas `ABSENT` | o no es Production, o Production perdió las funciones | antes de concluir nada, contrastar con P1 (§2): si P1 dio la forma legacy, es Production y el hallazgo es grave |
| error | — | parar y reportar (§1.1) |

---

## 5. PASO P3 · el mismo instrumento que certificó QA

### 5.1 Identidad del artefacto

| | |
|---|---|
| fichero | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` |
| `ARTIFACT_ID` | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` (lo emite la propia salida: sirve de testigo) |
| bytes / líneas | 38.301 / 699 |
| **SHA-256 esperado** | `9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c` |
| sentencias | **1** (`;` final en la línea 699) |
| modificado | **no**. Es byte a byte el que se ejecutó en QA el 2026-10-28 y dio `failures = 0` |

### 5.2 Conflicto de destino declarado — se declara, no se esconde

La **línea 7** de la cabecera de R6 dice:

```
-- Destino:     QA lbabocnkvdxjuddbaarn      ·  NO PRODUCTION
```

Este paquete pide ejecutarlo en **Production**. Eso es una **reutilización deliberada, fuera de su
destino declarado**, y hay que decirlo con claridad:

- **Por qué se usa igualmente:** para un diff entre dos proyectos, lo que se compara debe ser **el
  mismo instrumento** en ambos lados. Cambiar el texto —aunque fuera sólo la cabecera— cambiaría el
  SHA y con él la identidad del artefacto que certificó QA. No se crea un R7 y no se modifica R6: la
  única forma de comparar es reutilizarlo tal cual.
- **Qué implica:** el artefacto es `READ_ONLY` y no tiene ninguna referencia ejecutable a un proyecto
  concreto (auditoría §6). Lo que cambia es **contra qué catálogo se ejecuta**, no lo que hace.
- **Alternativa si el owner prefiere no reutilizarlo:** ejecutar **sólo P1 y P2** y dejar P3 para un
  gate que produzca un verificador con destino Production declarado y su propio SHA. Coste: sin P3 no
  hay enumeración objeto a objeto (columnas, grants, policies, triggers, realtime, productores) y el
  diff D1–D11 quedaría en lo agregado.
- **Riesgo residual:** ninguno de mutación. El riesgo es de **interpretación**: alguien leyendo la
  salida fuera de contexto puede creer que R6 «pertenece» a QA. Este documento es el contexto.

### 5.3 Contrato de salida — y una recalibración medida

Formato: 5 columnas `ord | section | item | value | status`.
Filas: **4** (`0_INTEGRITY`) + **72** (`checks`) + **3** (`99_OVERALL`) = **79**. Siempre 79, porque
el bloque `checks` es estático.

**Recalibración medida en este gate** (réplica 17.11 desechable, **sin** ningún sustrato de
notificaciones, 0 objetos):

| fila | valor observado |
|---|---|
| filas totales | **79** |
| `0_INTEGRITY · checks_emitted` | 72 |
| `0_INTEGRITY · complete` | **YES · PASS** |
| `99_OVERALL · failures` | **46 · FAIL** |

De ahí una regla de lectura que el certificado de QA no dejaba explícita: **`complete = YES` no
significa «Production está bien»**. Significa «se emitieron las 72 comprobaciones». En una base vacía
también sale `YES`. Lo que distingue el estado es `failures` y la lista de `FAIL`/`BLOCKED` por
sección. En QA, `failures = 0`; en Production **se espera `> 0`** por D2, D3 y D8.

### 5.4 Cómo leer la salida en Production

| `P3_RESULT` | significado | consecuencia |
|---|---|---|
| 79 filas · `artifact_id` = `…_5C1D8A42` · `complete YES` · `failures = 0` | Production coincide con QA en las 72 invariantes | el diff queda reducido a lo que R6 **no** mira: la columna `preferences` (P1), las 4 funciones no nombradas (P2) y la colisión de nombre (P1). D1–D10 mayoritariamente `MATCH` |
| `failures > 0` | divergencias reales, una por `FAIL` | **cada `FAIL` es el diff**: se registra con sección + `item` + `value`. No se «arregla» nada aquí |
| `FAIL` en `2_COLUMNS` | las 2 columnas extra (`read`, `notification_type`) o columnas faltantes | confirma D2/PR-1; la decisión es del owner |
| `FAIL` en `6_EMITTER` / `7_READ_API` | funciones ausentes o con cuerpo distinto | cruza con P2 para saber cuáles |
| `BLOCKED` en `8_PRODUCERS` | falta el sustrato fuente (`private_requests`, `opin_*`, `essence_*`) | legítimo: la regla del contrato dice que un `BLOCKED` ahí no cuenta como fallo |
| `BLOCKED` **fuera** de `8_PRODUCERS` | anomalía | cuenta como fallo (así lo calcula el propio verificador); registrar y no tocar |
| `8_PRODUCERS` con `PASS`/`FAIL` donde QA tenía `BLOCKED` | **información nueva**: en Production esas tablas existen | es el hallazgo más valioso del paso: por primera vez se evalúan esos productores. Registrar uno por uno |
| filas ≠ 79, o `complete ≠ YES` | transporte incompleto (pegado parcial) | parar: es el patrón del incidente `42P01`. No interpretar el resultado |
| error antes de la primera fila | — | parar y reportar el texto exacto (§1.1) |

**Límites de R6 que siguen vigentes y no se tapan:** no comprueba `user_preferences.preferences` (eso
es P1); no nombra directamente 4 de las 13 funciones canónicas (eso es P2); no certifica datos de
negocio (nadie los lee aquí).

### 5.5 Bloque PowerShell

```powershell
$ErrorActionPreference = 'Stop'
$file     = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql'
$expected = '9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c'

$sha = (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower()
Write-Output "Fichero : $file"
Write-Output "SHA-256 : $sha"
Write-Output "Esperado: $expected"

if ($sha -ne $expected) {
  Write-Output 'ABORTADO: el SHA-256 no coincide. NO PEGAR EN SUPABASE.'
} else {
  $raw = Get-Content -LiteralPath $file -Raw
  Set-Clipboard -Value $raw
  $clip = Get-Clipboard -Raw
  $norm = { param($s) ((($s -replace "`r`n", "`n") -replace "`r", "`n")).TrimEnd("`n") }
  $same = (& $norm $clip) -eq (& $norm $raw)
  Write-Output "Lineas  : $((Get-Content -LiteralPath $file).Count)"
  Write-Output "Clipboard coincide: $same"
  if (-not $same) {
    Write-Output 'ATENCION: el texto del portapapeles difiere del fichero. No pegar: repetir la copia.'
  }
}
```

Probado en esta máquina: `Clipboard coincide: True` (699 líneas). Este fichero tiene finales de línea
mixtos; por eso la comprobación normaliza. El SHA-256 —la identidad real— coincide.

Al pegar, comprobar antes de ejecutar que **la tercera línea** del editor dice
`ARTIFACT_ID = V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42`.

### 5.6 `P3_RESULT → CONSEQUENCE`

Resumido en la tabla de §5.4, que es la tabla de este paso. Las dos consecuencias que importan:

1. **`failures` en Production es la medida del diff**, no un veredicto sobre el verificador.
2. **Todo `FAIL` se registra y se deja como está.** Este paquete no contiene ni propondrá SQL
   correctivo.

---

## 6. Auditoría estática de los tres ficheros (READ_ONLY real)

Método: se enmascaran comentarios y literales **conservando los saltos de línea** (para que los
números de línea sigan siendo válidos), y sobre el código resultante se cuentan sentencias y
palabras clave. Sin ese enmascarado, palabras como `update` o `create` que aparecen dentro de
literales (`'updated_at'`, `'CREATE'`) darían falsos positivos.

| criterio | P1 preferencias | P2 QUERY B R1.1 | P3 R6 |
|---|---|---|---|
| terminadores `;` fuera de comentarios/literales | **1** (l. 223) | **1** (l. 180) | **1** (l. 699) |
| DDL/DML mutante (`create`·`alter`·`drop`·`grant`·`revoke`·`insert`·`delete`·`truncate`·`copy`·`set`·`call`·`execute`… ) | **0** | **0** | **0** |
| funciones peligrosas (`regclass`·`to_regclass`·`pg_relation_size`·`has_*_privilege`·`nextval`·`setval`·`dblink`·`pg_read_file`·`lo_import`·`pg_sleep`…) | **0** | **0** | **0** |
| llamadas a `notification_preferences_get/update(` | **0** | **0** | **0** |
| escrituras (implícitas en `for update`, `nextval`, `set_config`) | **0** | **0** | **0** |
| lecturas de tablas de negocio | **0** | **0** | **0** |
| tablas/objetos consultados | sólo catálogo: `pg_namespace`, `pg_class`, `pg_attribute`, `pg_attrdef`, `pg_proc`, `regexp_matches()` | sólo catálogo: `pg_namespace`, `pg_proc`, `unnest()` | sólo catálogo: `pg_namespace`, `pg_class`, `pg_attribute`, `pg_proc`, `pg_policies`, `pg_trigger`, `pg_roles`, `pg_auth_members`, `pg_publication_tables`, `lateral` |
| referencia al proyecto QA `lbabocnkvdxjuddbaarn` | 1, **en comentario**; **0 ejecutable** | 1, **en comentario**; **0 ejecutable** | 1, **en comentario** (l. 7); **0 ejecutable** |
| referencia a Production `uvggszuvxdrdbaaedqyr` | 2, **en comentario**; **0 ejecutable** | 3, **en comentario**; **0 ejecutable** | 0 |
| destino documentado | Production (l. 8) | Production (l. 8) | **QA · NO PRODUCTION (l. 7)** — conflicto declarado en §5.2 |
| ejecución local de verificación | 17.11 desechable: 0 errores, 25 filas con F=1 | 17.11 desechable: 4 controles, todos como se esperaba | 17.11 desechable: 79 filas, 0 errores, sin `42P01` |

Conclusión de la auditoría: **los tres son de lectura.** No crean, no alteran, no borran, no conceden,
no escriben, no invocan funciones del usuario, no leen filas de negocio y no abren conexiones a otro
proyecto. La única objeción documental es la cabecera de R6 (§5.2), y es de destino, no de efecto.

---

## 7. Registro del diff (para rellenar cuando el owner devuelva las salidas)

Tabla del cierre de QA, con la columna de resultado lista para el dato real. **No se rellena con
suposiciones.**

| # | dimensión | QA (certificado) | Production (esperado por el último dato) | observado en P1/P2/P3 | estado |
|---|---|---|---|---|---|
| D1 | tabla `notifications` | presente, forma del contrato | presente | — | — |
| D2 | columnas | las del contrato | **20**, con `read` y `notification_type` extra | — | — |
| D3 | funciones | las que R6 nombra, `PASS` | **11 de 13** | P2 las nombra | — |
| D4 | triggers | 7 | 7 | — | — |
| D5 | policies | 1 SELECT own-only | 1 (+1 en `user_preferences`) | — | — |
| D6 | grants | contrato | **desconocido** | P3 §5 | — |
| D7 | realtime | publica `notifications` | presente | — | — |
| D8 | `public.user_preferences` | canónica (5 columnas) | **8 legacy, sin `preferences`** | **P1** | — |
| D9 | funciones de preferencias | presentes, `PASS` | presentes, referencian `up.preferences` | **P1** | — |
| D10 | sustrato de productores | 3 de 4 familias ausentes | **desconocido** | **P3 `8_PRODUCERS`** | — |
| D11 | filas de negocio | 0 por diseño | no inspeccionadas | — | `NO COMPARABLE` |

Si Production diverge: se registra la fila, con el `item` y el `value` exactos de la salida, y **se
detiene ahí**. No se propone corrección en este gate.

---

## 8. Lo que este paquete NO es

- **No es una promoción.** `QA_CERTIFIED` no se hereda; Production se mide, no se certifica por
  analogía.
- **No es una corrección.** No hay `ALTER`, ni `CREATE`, ni `DROP`, ni `GRANT`, ni `UPDATE` — ni
  siquiera como propuesta.
- **No es un rollback.** La mutación accidental de Production sigue siendo `PM-1`, decisión del owner.
- **No crea R7** ni modifica R6.
- **No lee filas de negocio** ni ejecuta las funciones de preferencias.
- **No promete** que el diff salga exacto: lo exacto será lo medido; lo no medido quedará marcado como
  no medido.

---

## 9. Cambios de registro en este gate

| objeto | cambio |
|---|---|
| `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` | **R1.1**: comparación de firma sólo por tipos (defecto demostrado en §4.2). SHA `c6d467c5…`; `075d1e70…` superado. `ARTIFACT_ID` sin cambios, con nota en el fichero |
| `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` | cabecera (`Actualizado:` R1.1), §6 fila de QUERY B con el SHA nuevo, PM-7 con el SHA nuevo y el puntero a este paquete. `PR-6` y `PR-7` siguen **abiertos** |
| `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` | **sin cambios** (`c5950b6e…`) — no tenía defecto |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | **sin cambios** (`9ebc20b7…`) — no se toca |
| QA | **sin tocar.** No se ejecuta nada en QA en este gate |
| Production | **sin tocar, sin leer, sin ejecutar** |

---

## 10. Veredicto

```
V2_NOTIFICATIONS_PRODUCTION_READONLY_OWNER_RUN_READY
```

| | |
|---|---|
| secuencia | **P1** `c5950b6e…` → **P2** `c6d467c5…` → **P3** `9ebc20b7…` |
| destino | Production `uvggszuvxdrdbaaedqyr`, confirmado por el selector y por la forma de P1 |
| bloques PowerShell | los tres probados en esta máquina: `Clipboard coincide: True`; hash falso ⇒ `ABORTADO` |
| defecto corregido | QUERY B: `SIGNATURE_DIFFERS` por nombres de parámetro (medido 3/3 y corregido) |
| conflicto declarado | R6 línea 7 dice QA · NO PRODUCTION ⇒ reutilización deliberada (§5.2), con alternativa |
| auditoría | 0 DDL mutante · 0 DML · 0 llamadas a preferencias · 0 lecturas de negocio · 0 escrituras · 0 cross-project |
| SQL correctivo | **ninguno** |
| ejecuciones del agente | **0** contra QA y **0** contra Production |

**Me detengo aquí.** No se ejecuta nada en Supabase sin que el owner pegue y ejecute los tres pasos.
Devuélveme la salida de P1 antes de seguir con P2 si quieres que la cerradura de destino se verifique
paso a paso; o las tres de golpe si prefieres la secuencia completa.
