# V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1

**Gate:** `V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1`
**Rol:** AGENTE 2 MORADO — SUPABASE / IDENTITY CUTOVER ANALYSIS
**Modo:** `OFFLINE_DESIGN_ONLY`
**Fecha:** 2026-10-30

**Artefacto sellado de entrada**

| Campo | Valor |
|---|---|
| `FILE` | `V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql` |
| `SHA256` | `86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3` |
| `TARGET` | `uvggszuvxdrdbaaedqyr` |
| `ESTADO` | `READ_ONLY_NOT_EXECUTED` |
| Bytes / líneas | 23 957 / 467 |

Hash verificado contra el archivo en disco en este gate: **coincide**. El SQL sellado **no se ha
tocado**, no se ha re-sellado, no se ha ejecutado. Ningún valor de Production se ha medido.

---

## 0. Reglas de lectura que gobiernan todo el paquete

Este paquete no interpreta resultados: define **cómo** se interpretarán. Tres reglas absolutas:

**R-A · Un bloque mide, no aprueba.** Cada bloque emite filas de catálogo. Un resultado «limpio» es
una observación; la aprobación exige que la observación **iguale una expectativa declarada de
antemano**. Si la expectativa no está escrita aquí, el resultado es `UNKNOWN`, no `PASS`.

**R-B · Ausencia de fila no es PASS, salvo diseño explícito.** En 15 de los 16 bloques, cero filas
significa «no se pudo observar», no «está bien». La lista cerrada de bloques donde la ausencia **sí**
tiene significado está en §1, y fuera de esa lista no se admite la lectura benevolente.

**R-C · Lo que el preflight no puede ver no se rellena.** Hay reglas de producto que viven dentro del
cuerpo de funciones. El artefacto imprime sólo `md5(prosrc)` y longitud, a propósito (no filtra
lógica ni datos). Por tanto **toda semántica implementada dentro de una función permanece `UNKNOWN`
después del preflight**, aunque el bloque salga perfecto. Se resuelve comparando con el repositorio,
no con más SQL.

Una regla derivada, que conviene tener delante: **el preflight mide el sustrato, nunca el
comportamiento.** Ver que `photo_activate` existe y tiene la firma esperada no dice nada sobre si la
foto llega a `ready`: eso depende de que alguien escuche `pg_notify('photo_processing')`, y hoy hay
**0 consumidores** (`R-02`). Existencia ≠ capacidad.

---

## 1. Dónde la ausencia significa algo (lista cerrada)

Sólo estos bloques están diseñados para que «no hay filas» sea una conclusión:

| Bloque | Qué significa la ausencia |
|---|---|
| `B0` — **sólo** las tres filas de marcador de QA | `observado=false` con `esperado=false` ⇒ `coincide=SI`: no hay marcador de QA. Es la única lectura de ausencia buena del bloque. |
| `B7` | `pg_default_acl` vacío ⇒ rigen los defaults de PostgreSQL ⇒ **no hay grants por defecto a `anon`**. Estado determinable, no UNKNOWN. |
| `B11` | Sin publicaciones ⇒ no hay Realtime. Determinable. |
| `B12` (conteo de buckets) | Cero buckets ⇒ no hay sustrato de Storage. Determinable. |
| `B13` | Sin extensiones ⇒ sólo builtins. Determinable. |

Todo lo demás —índices, claves foráneas, RLS, políticas, grants, triggers, firmas, huellas— se lee
como `UNKNOWN` cuando no devuelve filas.

---

## 2. Los 16 bloques, uno por uno

### B0 · `0_TARGET_PROOF` — evidencia de identidad del target

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | Diez invariantes estructurales, una fila cada uno: seis presencias (4 tablas, 2 funciones, 1 bucket) y tres ausencias (marcadores que hoy sólo tiene QA). Devuelve `invariante`, `esperado`, `observado`, `coincide`. No aborta. |
| `EXPECTED_SHAPE` | Exactamente 10 filas; `coincide='SI'` en las 10; `esperado=true` en las 7 primeras, `esperado=false` en las 3 últimas. Cualquier otro número de filas es instrumento roto, no target correcto. |
| `CURRENT_KNOWN_STATE` | Los seis positivos derivan del inventario del recon del 2026-10-30 y **no se han validado en vivo**. Dos de ellos (`auth_identity_links`, `user_migration_map`) sí constan medidos en Production; el bucket se apoya en el conteo `1 bucket` del recon, no en su nombre. Los tres marcadores de QA están documentados como QA-only. |
| `PASS_CONDITION` | 10 filas y 10 veces `coincide='SI'`. Nada más se considera pass. |
| `BLOCKER_CONDITION` | Cualquier `coincide='NO'`. Si el `NO` cae en una fila de presencia ⇒ el target no es el esperado (o cambió de estado). Si cae en una fila de marcador ⇒ **el proyecto leído se parece a QA**: bloqueo duro, no se interpreta nada más. |
| `UNKNOWN_CONDITION` | El bloque no devuelve 10 filas, o la consulta falla (p. ej. `storage.buckets` sin privilegio). Un fallo de instrumento **no** se convierte en «target incorrecto» ni en «target correcto». |
| `RELATED_CUTOVER_ARTIFACT` | Precondición de **A1–A8** en bloque. Sin B0, ningún artefacto del candidato tiene sentido. |
| `RELATED_RISK` | El riesgo estructural de este bloque: la lista de invariantes se eligió a partir del recon y sólo se valida en su primera ejecución. Un nombre mal puesto abortaría un target correcto. |
| `NEXT_ACTION_IF_PASS` | Leer B1–B14 en orden; registrar los 16 resultados sin resumirlos. |
| `NEXT_ACTION_IF_BLOCKED` | `STOP` (§3). No se ejecuta nada más, no se reinterpreta, no se avanza al candidato. |
| `NEXT_ACTION_IF_UNKNOWN` | `STOP`. Un instrumento roto no autoriza a suponer. Se documenta el error exacto y se decide si hace falta un artefacto re-sellado (gate nuevo, hash nuevo). |

### B0b · Guard `DO` — aborto duro

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | Recalcula los mismos invariantes en PL/pgSQL y lanza `RAISE EXCEPTION 'TARGET_PROOF_FAILED: …'` si falta uno o aparece un marcador. Su única salida buena es `NOTICE 'TARGET_PROOF_OK'`. |
| `EXPECTED_SHAPE` | Ninguna excepción; una sola línea `TARGET_PROOF_OK`; y **efecto colateral buscado**: B1–B14 no se ejecutan porque el guard es la segunda sentencia después de `SET TRANSACTION READ ONLY`. |
| `CURRENT_KNOWN_STATE` | Nunca ejecutado. Mismo riesgo de nombres que B0, con una diferencia: aquí el fallo **impide medir**, así que un nombre mal puesto cuesta una ejecución completa. |
| `PASS_CONDITION` | Sin excepción. |
| `BLOCKER_CONDITION` | Excepción cuyo mensaje empieza por `TARGET_PROOF_FAILED`. |
| `UNKNOWN_CONDITION` | Excepción de **otra clase** (privilegio insuficiente, objeto inexistente en `storage`, error de sintaxis en el cliente). Es fallo de instrumento, no veredicto de target: no se lee como bloqueo de Production. |
| `RELATED_CUTOVER_ARTIFACT` | Precondición de **A1–A8**. |
| `RELATED_RISK` | Un guard que aborta por nombre desactualizado produce el mismo síntoma que un guard que aborta por target equivocado. Se distinguen por el mensaje, no por el resultado. |
| `NEXT_ACTION_IF_PASS` | Continuar a B1. |
| `NEXT_ACTION_IF_BLOCKED` | `STOP` (§3) y detenerse con el mensaje literal. |
| `NEXT_ACTION_IF_UNKNOWN` | `STOP`. Reportar el error de instrumento; la salida es un artefacto re-sellado, **jamás** editar el guard en caliente. |

### B1 · `1_INDEXES`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_index` de `public` y `storage`: definición completa, unicidad, validez, disposición, predicado parcial. |
| `EXPECTED_SHAPE` | Una fila por índice; `es_valido`/`esta_listo` booleanos; `predicado='(sin predicado)'` en los totales. |
| `CURRENT_KNOWN_STATE` | Production: `UNMEASURED`. Referencia útil: en QA el índice de `private_requests` tuvo que corregirse (`ART07-R3`); el predicado real de Production es desconocido. |
| `PASS_CONDITION` | Ningún índice con `es_valido=false` o `esta_listo=false`, y ningún índice cuya **definición o predicado encode una regla de negocio** que contradiga el contrato V2 (unicidad sobre columnas que el candidato necesita duplicar, predicado que excluya filas válidas). Los predicados se leen, no se suponen. |
| `BLOCKER_CONDITION` | Índice inválido o no listo sobre una tabla del candidato; índice único cuyo predicado rechazaría el flujo de `profiles_bootstrap` (A2); o colisión de nombre de índice con un objeto de A1–A8. |
| `UNKNOWN_CONDITION` | Cero filas, o índices presentes cuyo predicado depende de una función cuyo cuerpo no se lee (R-C). |
| `RELATED_CUTOVER_ARTIFACT` | **A1** (columnas de `profiles`), **A2** (`profiles_bootstrap`), **A8** (grants/RLS). |
| `RELATED_RISK` | Un único parcial con predicado heredado de V1 puede rechazar filas que V2 considera legítimas; el candidato se aplicaría sin error y fallaría en la primera alta. |
| `NEXT_ACTION_IF_PASS` | Fijar el inventario como baseline del diff (§4) y pasar a B2. |
| `NEXT_ACTION_IF_BLOCKED` | El candidato debe incluir el índice correcto en A1/A8, o declararse `CONFLICTING_DEFINITION`. No se corrige Production en este gate. |
| `NEXT_ACTION_IF_UNKNOWN` | Declarar el índice como no interpretable, y no construir A2 sobre esa tabla hasta resolverlo. |

### B2 · `2_FOREIGN_KEYS` — claves foráneas y acción de borrado

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_constraint` tipo `f`, columna por columna, con `on_delete` y `on_update` traducidos de `confdeltype`/`confupdtype`, más `condeferrable` y definición. |
| `EXPECTED_SHAPE` | Una fila por par (restricción, columna). Debe aparecer `profiles.id → auth.users.id` con `on_delete=CASCADE` (recon de repositorio; **en vivo no verificado**). |
| `CURRENT_KNOWN_STATE` | `profiles.id references auth.users(id) on delete cascade` consta en `202608270001_identity_profiles.sql:8`; `user_migration_map.supabase_user_id → profiles.id` en la misma migración. La forma **viva** en Production es `UNMEASURED` — de eso trata este bloque. |
| `PASS_CONDITION` | Existe la FK `profiles.id → auth.users.id` con `on_delete=CASCADE`; toda FK que toque el sustrato del candidato está catalogada con una acción explícita; se conoce la cadena que hace posible el borrado de cuenta (7 días, `D-PRIV-01`) y la que lo impide. |
| `BLOCKER_CONDITION` | La FK `profiles.id → auth.users` falta o no es `CASCADE`: sin ella no hay fila de perfil al crear la cuenta, y el borrado deja de propagarse. También: FK con `CASCADE` desde `auth.users` hacia `user_migration_map`/`auth_identity_links` (borrar una cuenta destruiría el mapeo legacy que V1 necesita). |
| `UNKNOWN_CONDITION` | Una FK cuya idoneidad depende del comportamiento de una función o trigger (R-C); o una acción que sólo se puede juzgar contra un flujo que no existe todavía (borrado de cuenta). Se marca la **relación** como UNKNOWN, no el bloque entero. |
| `RELATED_CUTOVER_ARTIFACT` | **A1**, **A2**, **A3** (onboarding), **A8**; y el contrato de baja de cuenta (`A-ACC-DEL`, 7 días). |
| `RELATED_RISK` | El borrado duro ya falla por FK en el sustrato V2; si Production repite el patrón, la baja de cuenta no se puede cumplir y el plazo de 7 días es incumplible. |
| `NEXT_ACTION_IF_PASS` | Registrar la cadena de borrado como dato firme del diseño A1–A3. |
| `NEXT_ACTION_IF_BLOCKED` | Clasificar `SECURITY_BLOCKER` o `CONFLICTING_DEFINITION`; el candidato debe declarar la reparación como paso propio y explícito del owner. |
| `NEXT_ACTION_IF_UNKNOWN` | No diseñar sobre esa relación; abrir un ítem de medición dirigida en el siguiente artefacto (no en este gate). |

**Alcance declarado de este bloque (punto ciego):** sólo lista FK cuya tabla hija está en
`public`/`storage` o cuya tabla padre está en `auth`/`storage`. Las claves foráneas que nacen en otros
esquemas hacia `public` **no aparecen**. Si aparecen objetos en otros esquemas, su integridad referencial
queda fuera de la medición.

### B3 · `3_RLS_ENABLED`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `relrowsecurity`, `relforcerowsecurity` y `relreplident` de cada tabla de `public` y `storage`. |
| `EXPECTED_SHAPE` | Una fila por tabla; booleanos; `replica_identity_desc` legible. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED` en Production. En QA todo el sustrato es `authenticated`-only con 0 grants a `anon`, lo que no dice nada sobre Production. |
| `PASS_CONDITION` | Cada tabla que el candidato expone a la API tiene `rls_activo=true`, y la combinación `rls_forzado` + `security_definer` está registrada explícitamente: una función `SECURITY DEFINER` con `rls_forzado=false` **salta RLS**, y eso debe ser una decisión escrita, no un descubrimiento. |
| `BLOCKER_CONDITION` | `rls_activo=false` en una tabla que el candidato expone directamente (`profiles`, conversaciones y mensajes, notificaciones, presencia): sin RLS, los grants del sustrato no significan nada. También `rls_activo=true` con cero políticas en una tabla donde el candidato **espera** acceso (denegación total silenciosa). |
| `UNKNOWN_CONDITION` | Tabla nueva o de dominio desconocido cuyo rol en el candidato no está decidido. Se marca la tabla, no el bloque. |
| `RELATED_CUTOVER_ARTIFACT` | **A8** (grants/RLS) y, por dependencia, **A1**, **A6**, **A7**. |
| `RELATED_RISK` | RLS desactivado en `profiles` de Production es plausible precisamente porque V1 lee `profiles` de forma anónima: el sustrato V2 y el V1 vivo pueden chocar aquí. |
| `NEXT_ACTION_IF_PASS` | Fijar la matriz tabla→RLS como insumo de A8. |
| `NEXT_ACTION_IF_BLOCKED` | Registrar `SECURITY_BLOCKER`; A8 debe incluir el estado objetivo y el orden de aplicación. No se toca Production. |
| `NEXT_ACTION_IF_UNKNOWN` | Listar la tabla como no clasificable y excluirla del primer candidato. |

### B4 · `4_POLICIES`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_policies` de `public` y `storage`: politica, tipo (`PERMISSIVE`/`RESTRICTIVE`), roles, comando, `USING`, `WITH CHECK`. |
| `EXPECTED_SHAPE` | Una fila por política. Se espera ver el conjunto `authenticated`-only del sustrato V2 y **cero** políticas con rol `anon` en las tablas del candidato. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED` en Production. Medido en QA: 41 revokes y 0 grants a `anon`; toda función sólo a `authenticated, service_role`. En Production la recursión `is_conversation_member` está **CONFIRMED** y el hotfix sigue sin aplicar. |
| `PASS_CONDITION` | Toda tabla expuesta tiene exactamente las políticas previstas, con roles explícitos, sin `anon`; y **ninguna** política de las tablas de chat privado queda dentro del pass: esas se excluyen y se reportan aparte (§7). |
| `BLOCKER_CONDITION` | Cualquier política que dé acceso a `anon` sobre el sustrato; una política cuyo `USING` permita leer filas de otro usuario sin pertenencia; y la recursión de chat privado, clasificada como bloqueo **conocido y ya autorizado sin aplicar** — se reporta como bloqueo, no se repara. |
| `UNKNOWN_CONDITION` | Políticas cuyo `USING`/`WITH CHECK` llama a una función: la condición se ve, la **semántica no** (R-C). Se marca `UNKNOWN` la política, no el bloque. |
| `RELATED_CUTOVER_ARTIFACT` | **A8**; **A5** (reglas/elegibilidad) y **A7** (foto) en cuanto a quién puede invocar qué. |
| `RELATED_RISK` | `PRIVATE_CHAT_RLS_BLOCKER = AUTHORIZED_NOT_APPLIED`; y el riesgo de doble fuente de verdad entre la política y la función que ésta invoca. |
| `NEXT_ACTION_IF_PASS` | Congelar el conjunto de políticas como expectativa de A8; excluir chat privado del cómputo. |
| `NEXT_ACTION_IF_BLOCKED` | Clasificar `SECURITY_BLOCKER`; el candidato de identidad puede seguir diseñándose, pero ninguna capacidad de chat se enciende. |
| `NEXT_ACTION_IF_UNKNOWN` | Marcar la política como opaca; resolverla contra el repositorio, no con SQL adicional. |

### B5 · `5_GRANTS_RELATIONS`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | ACL efectiva de tablas, particiones, vistas, secuencias y foráneas vía `aclexplode(coalesce(relacl, acldefault('r',owner)))`, con el rol, el privilegio y el **origen** (`DEFAULT_ACL` vs `ACL_EXPLICITA`). |
| `EXPECTED_SHAPE` | Una fila por (objeto, rol, privilegio). Expectativa V2: **cero filas con rol `anon`** en las tablas del candidato. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED` en Production. En QA: 41 `revoke`, 0 grants a `anon`. El diseño asume que Production **sí** concede a `anon` sobre `profiles`, porque V1 lee perfiles de forma anónima. |
| `PASS_CONDITION` | Ninguna tabla del candidato da privilegio a `anon`; `authenticated` tiene el DML previsto; cada fila con `origen_acl='DEFAULT_ACL'` está identificada como tal (una ACL que hoy coincide por defecto puede cambiar sola). |
| `BLOCKER_CONDITION` | `anon` con `SELECT`/`INSERT`/`UPDATE`/`DELETE` sobre el sustrato **y** el candidato sin paso de revocación. En `profiles` esto no es sólo un fallo: es el choque entre V1 (que lo necesita para leer) y V2 (que lo prohíbe) ⇒ se clasifica `LEGACY_PRESERVE` y bloquea **el switch público**, no el montaje de identidad. |
| `UNKNOWN_CONDITION` | Privilegios concedidos a roles que el diseño no mapea (roles de plataforma como `supabase_auth_admin`, roles personalizados): se registran como `UNKNOWN` de semántica. `origen_acl='DEFAULT_ACL'` sin fila correspondiente en B7 también es UNKNOWN de procedencia. |
| `RELATED_CUTOVER_ARTIFACT` | **A8**; **A1** por `profiles`; **A2** por `profiles_bootstrap`. |
| `RELATED_RISK` | Es la trampa registrada de `default ACL`: un objeto nuevo en `public` nace abierto a los roles de API. Y el choque V1/V2 sobre lectura anónima de `profiles`. |
| `NEXT_ACTION_IF_PASS` | A8 puede declararse completo en su mitad de grants; documentar el estado de `anon`. |
| `NEXT_ACTION_IF_BLOCKED` | Separar dos decisiones: (i) `anon` fuera del sustrato V2 — obligatorio; (ii) V1 pierde su lectura anónima — **decisión de producto del owner**, no de ingeniería. Se clasifica y se eleva. |
| `NEXT_ACTION_IF_UNKNOWN` | No conceder ni revocar nada a ciegas; el rol no mapeado entra en el inventario de A8 antes de aplicar. |

### B6 · `6_GRANTS_SCHEMAS`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | ACL de esquema (`nspacl` con `acldefault('n', …)`) para `public`, `storage`, `auth`: quién tiene `USAGE` y quién tiene `CREATE`. |
| `EXPECTED_SHAPE` | Una fila por (esquema, rol, privilegio). Los roles de API con `USAGE` en `public`; **nadie** salvo el propietario con `CREATE`. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED` en Production. |
| `PASS_CONDITION` | Ningún rol de API con `CREATE` sobre `public`; `USAGE` presente para los roles que el candidato necesita; estado de `anon` explícito y coherente con B5 (un `USAGE` concedido sin grants de tabla es redundante; un `USAGE` revocado anula cualquier grant de tabla de B5). |
| `BLOCKER_CONDITION` | `CREATE` sobre `public` para `anon` o `authenticated`: cualquiera con la clave pública podría crear objetos, y las funciones del candidato dejarían de ser el único código en el esquema. También: `USAGE` revocado a `authenticated` (el sustrato entero dejaría de resolver). |
| `UNKNOWN_CONDITION` | Roles personalizados o de plataforma cuyo uso no está decidido. |
| `RELATED_CUTOVER_ARTIFACT` | **A8**; **A2** (crea funciones en `public`). |
| `RELATED_RISK` | `CREATE` abierto convierte cada futuro `CREATE OR REPLACE` del candidato en una superficie de suplantación. |
| `NEXT_ACTION_IF_PASS` | Documentar en A8 que el esquema no admite creación por roles de API. |
| `NEXT_ACTION_IF_BLOCKED` | `SECURITY_BLOCKER` para A8; el candidato debe declarar la revocación como paso previo, con su propia autorización. |
| `NEXT_ACTION_IF_UNKNOWN` | Registrar el rol y no incluirlo en el diseño de A8 hasta clasificarlo. |

### B7 · `7_DEFAULT_PRIVILEGES` — la trampa

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_default_acl`: qué privilegios heredará cada objeto nuevo, por tipo, por esquema y por rol que define, incluida la fila global (`defaclnamespace = 0`). |
| `EXPECTED_SHAPE` | Filas por (esquema, tipo, propietario, rol, privilegio). **Aquí la ausencia también informa** (§1): vacío ⇒ defaults de PostgreSQL ⇒ sin grants a `anon`. |
| `CURRENT_KNOWN_STATE` | Referencia medida en A5.2 sobre `public`: los objetos nuevos nacen con privilegios abiertos a los roles de API (`arwdDxtm`). Es la razón por la que el sustrato QA necesitó 41 `revoke` explícitos. Production: `UNMEASURED`. |
| `PASS_CONDITION` | O bien `pg_default_acl` está vacío (defaults builtin, sin `anon`), o bien las filas existentes no conceden a `anon` sobre el tipo de objeto que el candidato va a crear. Además: la semántica de **unión** está aplicada — la ACL efectiva de un objeto nuevo es (fila global ∪ fila por esquema ∪ `acldefault`), nunca una sustitución. |
| `BLOCKER_CONDITION` | Default con `EXECUTE` para `anon` sobre funciones, o cualquier privilegio para `anon` sobre tablas, en el esquema donde A1–A8 crearán objetos, **sin** un `REVOKE` explícito dentro del candidato. Sin ese paso, crear el candidato equivale a publicarlo. |
| `UNKNOWN_CONDITION` | Filas cuyo `defaclrole` no está mapeado (quién define importa: la fila sólo aplica a objetos creados por ese rol). |
| `RELATED_CUTOVER_ARTIFACT` | **A8**, y por dependencia **cada** artefacto que cree objetos: **A1, A2, A3, A5, A6, A7**. |
| `RELATED_RISK` | Es el riesgo con más historia del proyecto: el default permissive hizo nacer abierto todo el sustrato V2 y exigió 41 revokes. Repetirlo en Production es el peor escenario posible del corte. |
| `NEXT_ACTION_IF_PASS` | A8 puede declarar que los objetos nuevos nacerán cerrados; queda por verificar tras la creación, no antes. |
| `NEXT_ACTION_IF_BLOCKED` | A8 **obliga** a `REVOKE` inmediato tras cada `CREATE`, ordenado en el mismo paso. Sin eso, el candidato no es aplicable. |
| `NEXT_ACTION_IF_UNKNOWN` | No crear nada en ese esquema hasta clasificar al propietario que define. |

### B8 · `8_TRIGGERS`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_trigger` no interno de `public`, `storage` y `auth`: nombre, estado (`O`/`D`/`R`/`A`), definición. Incluye `auth` a propósito. |
| `EXPECTED_SHAPE` | Una fila por trigger. Debe aparecer `on_auth_user_created_profile` sobre `auth.users`, en estado activo, llamando a `handle_new_user_profile()`. **No** debe aparecer `a52_freeze_block_profile_insert`. |
| `CURRENT_KNOWN_STATE` | Repositorio: trigger `AFTER INSERT ON auth.users`, función `SECURITY DEFINER` que lee `raw_user_meta_data->>'username'`. La certificación de QA tiene `authUsers: 1` y no confirma la existencia del trigger ⇒ `UNKNOWN`. Del freeze: existe un guard autorizado (`a52_freeze_block_profile_insert`) que **nunca se aplicó** (`step2_applied: false`). |
| `PASS_CONDITION` | El trigger de alta existe y está activo; el guard del freeze **no** está presente o está desactivado; no hay trigger sobre el sustrato del candidato cuyo efecto no esté declarado en el diseño. |
| `BLOCKER_CONDITION` | Trigger ausente o desactivado: el alta crea cuenta sin perfil y el adaptador queda en `bootstrap` sin fila. Guard del freeze activo: toda inserción en `profiles` se rechaza y el alta falla en silencio. Trigger que escribe en `notifications`: doble productor de avisos (`C06`). |
| `UNKNOWN_CONDITION` | Trigger cuyo **cuerpo** no se lee (R-C): se conoce el nombre de la función, no lo que hace. Es el caso por defecto de `handle_new_user_profile`. |
| `RELATED_CUTOVER_ARTIFACT` | **A2** (`profiles_bootstrap` + revisión del trigger), **A1** (columnas que el trigger espera), **A3**. |
| `RELATED_RISK` | El desajuste conocido: el cliente envía `display_name` y el trigger busca `username` ⇒ username técnico `Usuario_<8>`. Y el riesgo simétrico: si el trigger no existe en Production, no hay fila que corregir. |
| `NEXT_ACTION_IF_PASS` | Comparar `md5(prosrc)` de B10 contra el `md5` calculado **offline** desde la migración del repositorio; si no coincide, A2 no puede asumir el cuerpo actual. |
| `NEXT_ACTION_IF_BLOCKED` | A2 pasa a ser obligatorio antes de cualquier alta; el freeze no se usa como herramienta del corte. |
| `NEXT_ACTION_IF_UNKNOWN` | Tratar el alta como no fiable: A2 debe ser idempotente y no depender del trigger, y la comparación offline es el único camino a certeza. |

### B9 · `9_FUNCTION_SIGNATURES`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_proc` de `public`, `auth`, `storage`: firma canónica sin nombres (`oid::regprocedure`), argumentos con nombres, `prosecdef`, volatilidad, `proconfig`, si usa default ACL, propietario. |
| `EXPECTED_SHAPE` | Una fila por función/procedimiento. La comparación se hace **siempre** por `firma_canonica`; `argumentos_con_nombres` es informativo. |
| `CURRENT_KNOWN_STATE` | Production tiene 25 RPCs y **ninguna** de las 44 funciones V2 (medido). Las funciones de identidad y foto del candidato existen sólo en QA/repositorio. |
| `PASS_CONDITION` | Cada función que el candidato necesita existe con la firma esperada **o** no existe en absoluto (caso limpio para crear); `prosecdef=true` viene acompañado de `config_sesion` con `search_path` fijado, o de una razón escrita; `usa_default_acl` coherente con B5/B7. |
| `BLOCKER_CONDITION` | **Colisión de nombre con firma distinta**: un `CREATE OR REPLACE` no reemplaza, crea un sobrecargo, y la llamada del cliente resuelve a la función equivocada. `prosecdef=true` sin `search_path` fijado en una función que el candidato instala: superficie de escalada. Función con nombre de RPC del candidato y tipo de retorno distinto. |
| `UNKNOWN_CONDITION` | Semántica del cuerpo (R-C) y `proacl is null` cuando B7 no aclara quién hereda. |
| `RELATED_CUTOVER_ARTIFACT` | **A2**, **A5** (8 reglas/elegibilidad), **A7** (16 funciones de foto: 14 de dominio + 2 de VM). |
| `RELATED_RISK` | Sobrecarga silenciosa: el error más caro y más difícil de ver, porque no falla nada, sólo cambia qué se ejecuta. |
| `NEXT_ACTION_IF_PASS` | Fijar el mapa firma→artefacto y pasar a B10 para congelar cuerpos. |
| `NEXT_ACTION_IF_BLOCKED` | A5/A7 deben declarar el `DROP`/`CREATE` del sobrecargo como paso explícito y autorizado, o cambiar de nombre. |
| `NEXT_ACTION_IF_UNKNOWN` | No invocar esa función desde el candidato hasta resolver la firma. |

**Trampa registrada que este paquete hereda:** `identity_arguments` incluye los nombres de los
parámetros; dos funciones idénticas con nombres distintos parecen distintas, y dos distintas con el
mismo nombre parecen iguales. Por eso la clave es `firma_canonica`, no `argumentos_con_nombres`.

### B10 · `10_FUNCTION_FINGERPRINTS`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | Para cada función: `md5(prosrc)` (cuerpo), longitud del cuerpo y `md5(pg_get_functiondef())` (definición completa, sensible a nombres y comentarios). Nunca imprime el cuerpo. |
| `EXPECTED_SHAPE` | Una fila por función, con las dos huellas **rotuladas por separado**. Comparar una con otra es un error de lectura. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED`. Referencia: en QA la certificación de foto dejó huellas propias, que no sirven para Production. |
| `PASS_CONDITION` | Cada huella está **fijada** (pinneada) y, para las funciones de las que el candidato depende, coincide con el `md5` calculado **offline** desde el repositorio o desde el artefacto de QA aprobado. Fijar sin comparar **no es PASS**: es `PARTIAL`, y se reporta como `UNKNOWN` de equivalencia. |
| `BLOCKER_CONDITION` | Una función que el diseño asume **ausente** aparece con firma esperada y **cuerpo distinto**: un `CREATE OR REPLACE` sobrescribiría lógica viva de V1 en Production. Y el caso inverso: huella de una función que el candidato va a reemplazar difiere de la versión sobre la que se diseñó A5/A7. |
| `UNKNOWN_CONDITION` | Cualquier función sin expectativa offline. Es el estado por defecto de casi todo el catálogo: 25 RPCs de Production que el candidato no toca, y el propio `handle_new_user_profile`. |
| `RELATED_CUTOVER_ARTIFACT` | **A2**, **A5**, **A7**; y **A6** en cuanto al sustrato que esas funciones tocan. |
| `RELATED_RISK` | El `md5(prosrc)` es sólo el cuerpo: no incluye firma ni `proconfig`. Dos funciones con el mismo cuerpo y distinto `search_path` tienen la misma huella y distinto riesgo. |
| `NEXT_ACTION_IF_PASS` | Congelar las huellas como línea base y re-verificarlas **después** de aplicar el candidato (el preflight no sustituye al verificador post-cutover: el artefacto se declara vencido si el candidato ya se aplicó). |
| `NEXT_ACTION_IF_BLOCKED` | `CONFLICTING_DEFINITION`: el candidato no puede usar `OR REPLACE` sobre esa función; debe declarar el cambio de contrato y su reversión. |
| `NEXT_ACTION_IF_UNKNOWN` | Calcular el `md5` offline desde el repositorio y comparar en la siguiente lectura. Mientras no coincida, la función se trata como desconocida. |

### B11 · `11_PUBLICATIONS` / `11_PUBLICATION_TABLES`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_publication` (incluye `puballtables`) y `pg_publication_tables` para `public` y `storage`. La ausencia informa (§1). |
| `EXPECTED_SHAPE` | Una fila por publicación y otra por tabla publicada. `todas_las_tablas=false` en cualquier publicación del sustrato. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED`. El chat en V2 no declara Realtime como capacidad certificada, así que una publicación amplia sería superficie no justificada. |
| `PASS_CONDITION` | Se conoce exactamente qué tablas emiten cambios; ninguna tabla del candidato queda publicada sin decisión escrita; `todas_las_tablas=false`. |
| `BLOCKER_CONDITION` | `todas_las_tablas=true`: toda tabla nueva quedaría emitida, incluidas las del candidato, sin pasar por ninguna revisión. Tabla del candidato publicada cuyas políticas admiten lectura cruzada. |
| `UNKNOWN_CONDITION` | Publicación que abarca tablas cuyo acceso depende de políticas opacas (R-C): se conoce el hecho, no el efecto. |
| `RELATED_CUTOVER_ARTIFACT` | **A8** (y **A3**/**A4** si alguna tabla suya se publica). |
| `RELATED_RISK` | Realtime no crea capacidades, pero amplía la superficie de lectura sin tocar RLS ni grants: un cambio de «quién ve qué» que no aparece en ningún otro bloque. |
| `NEXT_ACTION_IF_PASS` | Registrar el mapa publicación→tabla como invariante del corte. |
| `NEXT_ACTION_IF_BLOCKED` | `SECURITY_BLOCKER` de superficie; el candidato debe declarar la publicación explícita, tabla por tabla. |
| `NEXT_ACTION_IF_UNKNOWN` | Tratar la tabla como no apta para Realtime hasta clasificar sus políticas. |

### B12 · `12_STORAGE_BUCKETS` / `12_STORAGE_POLICIES`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `storage.buckets` (id, nombre, `public`, límite, MIME permitidos, fecha) y `pg_policies` del esquema `storage`. Sin objetos, sin rutas, sin contenido. |
| `EXPECTED_SHAPE` | Un conteo de buckets y, por bucket, su bandera `public`. En el recon: **1 bucket** en Production frente a 5 en QA. |
| `CURRENT_KNOWN_STATE` | Production: 1 bucket (`UNMEASURED` en nombre y en bandera). QA: 5 buckets con foto/reveal **certificados (53/53)** con dos identidades y objetos reales. El runtime de foto en Production no existe. |
| `PASS_CONDITION` | El bucket del candidato existe o su ausencia está declarada como trabajo de A6; `es_publico=false` en todo bucket que contenga media de usuario; políticas de `storage.objects` sólo para `authenticated`; el bucket no expone rutas predecibles. |
| `BLOCKER_CONDITION` | `es_publico=true` en un bucket de media de usuario: el reveal dejaría de ser una decisión del servidor y pasaría a ser una URL adivinable. Bucket inexistente cuando el candidato lo presume. Política de Storage que permita lectura cruzada. |
| `UNKNOWN_CONDITION` | Contenido y rutas de los objetos (fuera de alcance por diseño); políticas de otros esquemas que afecten a Storage. |
| `RELATED_CUTOVER_ARTIFACT` | **A6** (sustrato) y **A7** (runtime), ambos condicionados a `R-02`. |
| `RELATED_RISK` | La conducta del reveal: `invalidated` ≠ `revoked`, el blur no se firma en cliente, y bloquear es `safety_block`. Un bucket público anularía el diseño entero de privacidad. |
| `NEXT_ACTION_IF_PASS` | A6 puede declarar el sustrato de Storage como compatible; **no** certifica la foto (§8). |
| `NEXT_ACTION_IF_BLOCKED` | `SECURITY_BLOCKER`; A6 debe incluir el cambio de bandera como paso propio y autorizado. |
| `NEXT_ACTION_IF_UNKNOWN` | No asumir el bucket: A6 lo crea de forma idempotente y lo verifica después. |

### B13 · `13_EXTENSIONS`

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | `pg_extension`: nombre, versión, esquema, relocalizable. La ausencia informa (§1). |
| `EXPECTED_SHAPE` | Una fila por extensión instalada. |
| `CURRENT_KNOWN_STATE` | `UNMEASURED`. El candidato no requiere extensiones más allá de builtins para UUID (desde PG 13 `gen_random_uuid()` es nativo); cualquier requisito adicional debe ser explícito en A1–A8. |
| `PASS_CONDITION` | Toda extensión que el candidato necesite está presente con versión compatible; ninguna extensión instalada en un esquema que altere la resolución de nombres del sustrato. |
| `BLOCKER_CONDITION` | El candidato requiere una extensión ausente y no puede reescribirse sin ella; o una extensión ocupa un esquema con objetos que colisionan con los del candidato. |
| `UNKNOWN_CONDITION` | Versión presente cuya compatibilidad con el SQL del candidato no se puede decidir desde el catálogo. |
| `RELATED_CUTOVER_ARTIFACT` | **A1** (tipos/valores por defecto), **A7** (criptografía o hash, si aplica). |
| `RELATED_RISK` | Dependencia implícita: un `DEFAULT` o una función que sólo compila con una extensión concreta. |
| `NEXT_ACTION_IF_PASS` | Registrar la lista como precondición declarada de A1–A8. |
| `NEXT_ACTION_IF_BLOCKED` | Reescribir el artefacto afectado sin la extensión, o declarar la instalación como paso del owner. |
| `NEXT_ACTION_IF_UNKNOWN` | No usar la característica; dejar el artefacto en su forma comprobable. |

### B14 · `14_SUMMARY` — reconciliación, no veredicto

| Campo | Definición |
|---|---|
| `WHAT_IT_MEASURES` | Nueve conteos en una fila: tablas y funciones de `public`, políticas, tablas con RLS, buckets, políticas de Storage, triggers, tablas publicadas. |
| `EXPECTED_SHAPE` | Una sola fila. Línea base del recon: **31 tablas, 25 funciones, 1 bucket**. |
| `CURRENT_KNOWN_STATE` | Recon del 2026-10-30: 31 tablas / 25 RPCs / 1 bucket en Production; 23 / 53 / 5 en QA; 44 funciones V2 sólo en QA. |
| `PASS_CONDITION` | Los conteos cuadran con la línea base, o **cada** diferencia está explicada por un cambio documentado entre el recon y la ejecución. Cuadrar sin explicar no es pass. |
| `BLOCKER_CONDITION` | Diferencia no explicada en la dirección de **más superficie**: más buckets, más tablas publicadas, más políticas con `anon`, funciones que no estaban. Diferencia en la dirección de menos superficie se investiga antes de concluir: puede ser un instrumento que no ve (privilegio), no un objeto que falta. |
| `UNKNOWN_CONDITION` | Diferencia no explicada en cualquier dirección. Es el caso por defecto y se reporta como tal. |
| `RELATED_CUTOVER_ARTIFACT` | Todos (**A1–A8**): es el contraste que decide si el diseño se apoyó en una foto vieja. |
| `RELATED_RISK` | Tomar el recon como verdad cuando el propio recon declaró UNKNOWN por falta de canal SQL. Este bloque existe para detectar ese desfase. |
| `NEXT_ACTION_IF_PASS` | Cerrar el paquete de interpretación con baseline reconciliada. |
| `NEXT_ACTION_IF_BLOCKED` | Reabrir el inventario del candidato antes de aplicar nada; la diferencia no explicada tiene prioridad sobre el calendario. |
| `NEXT_ACTION_IF_UNKNOWN` | Declarar la baseline como provisional y no promocionar ningún artefacto que dependa de los conteos dudosos. |

---

## 3. Fallo del target guard

```
IF B0 OR B0b FAIL:

RESULT = TARGET_IDENTITY_NOT_PROVEN
ACTION = STOP
```

Sin matices y sin excepciones operativas:

- **No** ejecutar los bloques restantes.
- **No** modificar el guard.
- **No** borrar ni «ajustar» invariantes para que pase.
- **No** reinterpretar el resultado como Production.
- **No** continuar con el candidato.

Lo único que se reporta es: mensaje literal, qué invariante falló (B0 lo dice fila a fila; B0b lo
dice en el `EXCEPTION`), y la marca de tiempo. **Nada más.**

Distinción que evita dos errores caros:

| Síntoma | Lectura correcta | Lectura prohibida |
|---|---|---|
| `TARGET_PROOF_FAILED` por presencia | El proyecto leído no presenta la estructura esperada | «Es Production con otro nombre» |
| `TARGET_PROOF_FAILED` por marcador de QA | El proyecto leído se parece a QA | «QA es un espejo aceptable» |
| Excepción de otra clase (privilegio, `storage`) | Instrumento incompleto | «Target incorrecto» o «target correcto» |
| Aborta por un nombre de invariante desactualizado | Artefacto **vencido** | «Se edita el guard y se sigue» |

En el último caso la salida es un **artefacto re-sellado**: gate nuevo, `SHA-256` nuevo, autorización
nueva. Nunca una edición en caliente. El hash es la autorización; si el archivo cambia, la
autorización anterior no vale.

---

## 4. Clasificación del diff de Production

Se aplica **objeto por objeto**, en el momento en que exista la salida real. Todas las clases son
mutuamente excluyentes; si dos parecen aplicar, gana la de mayor severidad en el orden
`SECURITY_BLOCKER` > `CONFLICTING_DEFINITION` > `MISSING_IN_PRODUCTION` > `EXTRA_IN_PRODUCTION` >
`UNKNOWN` > `MATCHES_CANDIDATE` > `LEGACY_PRESERVE`.

| Clase | Definición operativa | Quién decide |
|---|---|---|
| `MATCHES_CANDIDATE` | El objeto en Production es exactamente lo que A1–A8 asumen: misma firma, mismo cuerpo (huella igual), misma ACL, mismo RLS. | Ingeniería (verificable) |
| `MISSING_IN_PRODUCTION` | El candidato lo necesita y no existe. No es un fallo: es trabajo de aplicación. | Ingeniería |
| `EXTRA_IN_PRODUCTION` | Existe en Production y el candidato no lo contempla. Obliga a declararlo; puede ser legado legítimo. | Ingeniería |
| `CONFLICTING_DEFINITION` | Existe con la misma identidad y distinta definición (firma, cuerpo, predicado, política, acción de FK). `CREATE OR REPLACE` lo sobrescribiría. | Ingeniería + owner si cambia contrato |
| `SECURITY_BLOCKER` | Abre acceso que el contrato prohíbe: `anon` con privilegios, RLS ausente, bucket público, `CREATE` en `public`, `prosecdef` sin `search_path`, `todas_las_tablas=true`. | Owner (autorización) |
| `LEGACY_PRESERVE` | V1 vivo depende de ello y V2 no puede convivir sin decisión: lectura anónima de `profiles`, objetos de V1 sin consumidor en V2, mapeo de identidad legacy. | Owner (producto) |
| `UNKNOWN` | No se pudo medir, o la medición no alcanza para decidir (semántica dentro de funciones, R-C). | Nadie todavía |

Regla de uso: un objeto `UNKNOWN` **no se clasifica después por parecido**. Se queda en `UNKNOWN`
hasta que haya medición o comparación offline.

---

## 5. Clasificación de promoción

Para cada objeto del diff:

| Clase | Criterio | Efecto |
|---|---|---|
| `QA_ONLY` | Sólo existe para soportar el entorno QA (fixtures de certificación, utilidades de harness). | No se promociona nunca. |
| `TEST_FIXTURE` | Datos u objetos creados para probar un caso; sin valor de producto. | No se promociona. |
| `READ_ONLY_VERIFIER` | Existe para verificar, no para servir; p. ej. `r25_safe_top_participants` y funciones de comprobación. | Se promociona sólo si el verificador post-cutover lo necesita, y se declara como tal. |
| `PRODUCTION_CANDIDATE` | Aporta una capacidad del contrato V2 y no contradice nada medido. | Entra en el candidato, con su propia autorización. |
| `SUPERSEDED` | Sustituido por otro objeto; su presencia en QA es residuo. | No se promociona; se documenta el sustituto. |
| `LEGACY_PRESERVE` | Pertenece a V1 vivo. | No se toca. |
| `BLOCKED` | Depende de un bloqueo abierto (`R-02`, chat privado, foto) o no tiene consumidor. | No se promociona aunque exista y funcione. |

**En este gate no se promociona nada.** La tabla existe para que la promoción futura sea una
clasificación, no una costumbre. Regla dura heredada del diseño: **no copiar QA entero**; el
candidato es un subconjunto limpio derivado del estado final aprobado.

---

## 6. Matriz de impacto del candidato de corte

Columnas exigidas. **`CURRENT_PRODUCTION` = `UNMEASURED` en todo lo que no consta medido**, y así se
imprime: la matriz se rellena con la salida del preflight, no con lo que el diseño espera.

| OBJECT | CURRENT_PRODUCTION | TARGET_V2 | DELTA | CLASSIFICATION | DEPENDENCIES | ROLLBACK_IMPACT | PUBLIC_SWITCH_IMPACT |
|---|---|---|---|---|---|---|---|
| `profiles` (columnas) | `UNMEASURED` | Columnas V2 de A1 | Por medir | — | A2, A5 | Bajo (aditivo) | Alto si RLS/grants cambian |
| `profiles.id → auth.users` FK | Repo: `ON DELETE CASCADE`; en vivo `UNMEASURED` | Igual | Por medir | — | A1, A2, baja de cuenta | Alto (identidad) | Alto |
| Trigger `on_auth_user_created_profile` | `UNMEASURED` | Revisado por A2 | Por medir | — | A2 | Medio | Alto (todo alta) |
| `profiles_bootstrap()` | `AUSENTE (diseño)` | Nueva, idempotente | Crear | `PRODUCTION_CANDIDATE` | A1, B7 | Medio | Alto |
| Tablas de onboarding (`profile_photo_versions`, etc.) | `AUSENTE (recon: hoy sólo QA)` | A3 | Crear | `PRODUCTION_CANDIDATE` / `BLOCKED` en foto | A6, R-02 | Medio | Alto |
| `platform_settings` / `product_rules` | `AUSENTE (recon)` | A4 | Crear | `PRODUCTION_CANDIDATE` | A5 | Bajo | Alto (reglas) |
| Reglas y elegibilidad (8 funciones) | `AUSENTE (recon: 0 de 44 V2)` | A5 | Crear | `PRODUCTION_CANDIDATE` | A1, A4 | Medio | Alto |
| Funciones de foto (16) | `AUSENTE (recon)` | A7 | Crear | **`BLOCKED` (R-02)** | A6, B12 | Bajo | Nulo hasta habilitar |
| Buckets de Storage | 1 bucket, nombre y bandera `UNMEASURED` | 2 buckets de A6 | Por medir | — | A6, R-02 | Bajo | Nulo hasta habilitar |
| Grants y RLS del sustrato | `UNMEASURED` | A8 | Por medir | — | todos | Alto | Alto |
| `auth_identity_links` | **Existe** (medido), sin lector ni escritor | Sin uso en V2 | Ninguno | `LEGACY_PRESERVE` | — | Nulo | Nulo |
| `user_migration_map` | **Existe** (medido), sin lector ni escritor | Sin uso con `RE_REGISTER` | Ninguno | `LEGACY_PRESERVE` | — | Nulo | Nulo |
| Conversaciones / participantes / mensajes | `UNMEASURED`; recursión confirmada | Fuera del corte de identidad | Ninguno | **`BLOCKED` (chat privado)** | — | Nulo | Alto si se enciende chat |
| `notifications` | `UNMEASURED`; doble productor legacy | Fuera del corte | Ninguno | `LEGACY_PRESERVE` / `SECURITY_BLOCKER` si duplica | — | Nulo | Medio |
| Presencia | `UNMEASURED` | Fuera del corte | Ninguno | `BLOCKED` (contrato R1 abierto) | — | Nulo | Nulo |
| `auth.users` (4 cuentas) | **Fuera de alcance por O-01** | Sin cambios | Ninguno | `LEGACY_PRESERVE` | — | Nulo | Nulo |

`ROLLBACK_IMPACT` se lee junto al hecho ya establecido: V2 **no tiene selector de proveedor**, así que
el rollback del corte es un **redeploy**, no un cambio de configuración. Todo artefacto que no pueda
revertirse con un redeploy necesita su propia reversión explícita en A8.

---

## 7. Chat privado: separado, y no se toca

```
PRIVATE_CHAT_RLS_BLOCKER = AUTHORIZED_NOT_APPLIED
```

- Autorización registrada (`CH01_B01`, `hotfix_sha256 75E4F669…`) y **no aplicada**: no hay canal DDL
  de Production; el owner pega el SQL.
- El preflight **mide** la forma de esa recursión (B4) y ahí termina su papel. Medir no es arreglar.
- Ningún resultado de B4 puede leerse como «chat privado apto»: las tablas de chat se **excluyen** del
  pass de B4 y se reportan como bloqueo conocido.
- El candidato de identidad no incorpora el hotfix. Si un artefacto del candidato tocara esas
  políticas, el gate se detiene: sería un arreglo incidental.
- Un `hotfix` aplicado sin este gate no cambia la clasificación: seguiría requiriendo su propia
  verificación.

---

## 8. Dominio de foto: A6/A7 condicionados a `R-02`

- `R-02`: `photo_activate` marca `processing` y emite `pg_notify('photo_processing')` con **0
  consumidores**. Nadie escucha; la foto nunca llega a `ready`; el requisito `photo` nunca se cumple.
- Por tanto A6 (sustrato) y A7 (16 funciones) quedan **condicionados**, y B12 no los desbloquea aunque
  el bucket exista y esté bien configurado.
- La certificación de QA (**53/53**, dos identidades, objetos reales) certifica el **sustrato y el
  adaptador en QA**, no la capacidad en Production. El runtime de foto de Production no existe.
- **La existencia futura de objetos no certifica la capacidad.** Que `photo_*` aparezca en B9/B10 no
  significa que la foto funcione: significa que el código está. La capacidad se certifica con
  evidencia de extremo a extremo, y el productor que falta es parte del camino.
- El manifiesto de capacidades no se toca en este gate: ninguna promoción.

---

## 9. O-01: `PRESERVE_UNTOUCHED`

Reglas de interpretación, sin excepciones:

- **No** se incluye `auth.users` en la interpretación: el artefacto no lo lee y este paquete no lo
  infiere.
- **No** se identifican usuarios, ni por correo, ni por identificador, ni por patrón.
- **No** se deduce propiedad de cuentas a partir de fechas, actividad o metadatos de otras tablas.
- **No** se propone limpieza, migración, fusión, reenvío de contraseña ni cambio de metadata.
- El recuento (1 frente a 4) sigue siendo `UNKNOWN` y **no se resuelve con SQL**: se lee del panel de
  Auth, por el owner, si lo considera necesario.
- La colisión de correo en el alta se clasifica como consecuencia conocida (`user_already_exists` →
  `INVALID_INPUT`, error que no revela existencia). No se «arregla» detectando cuentas.

---

## 10. Puntos ciegos estructurales del preflight (declarados, no disimulados)

1. **Los cuerpos de las funciones no se ven.** Sólo `md5` y longitud. Toda regla implementada dentro
   de una función queda `UNKNOWN` después del preflight, aunque B9 y B10 salgan perfectos. Se resuelve
   comparando offline contra el repositorio.
2. **El target se prueba por estructura, no por `ref`.** El `project_ref` no es legible desde SQL sin
   exponer secretos. Corolario incómodo: si un invariante cambia de nombre, el guard aborta un target
   **correcto**. La salida es re-sellar, nunca editar.
3. **Las FK tienen alcance parcial.** B2 sólo ve hijos en `public`/`storage` y padres en
   `auth`/`storage`.
4. **Fuera de alcance por diseño:** `auth.users` (O-01), objetos y rutas de Storage, contenido de
   tablas de negocio, configuración de aplicación (`VITE_*`, Vercel, allowlist de callbacks),
   identidades legacy de Firebase.
5. **Un bloque sin filas no es un bloque limpio** (§1), salvo en las cinco excepciones declaradas.

---

## 11. Cómo se agrega el veredicto

Los 16 resultados se combinan con una regla única, para que la interpretación no dependa de quién lea:

```
si B0 o B0b fallan            → TARGET_IDENTITY_NOT_PROVEN        (STOP)
si no, si algún bloque = BLOCKER  → PREFLIGHT_BLOCKED
si no, si algún bloque = UNKNOWN  → PREFLIGHT_PARTIAL_UNKNOWN
si no                             → PREFLIGHT_PASS
```

`PREFLIGHT_PASS` nunca significa «el corte está listo»: significa que el sustrato medido coincide con
lo que el diseño asumía. El corte sigue dependiendo de C-01 (canal manual de ejecución), de `R-02`, del
chat privado y de las decisiones que ya constan.

---

## 12. OUTPUT

```
GATE_ID                      = V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1
PREFLIGHT_SHA256_MATCHED     = 86cfe2e68e0757468a31e5128b1dc0129c582aeac8c952b3040d079fd00d24e3
BLOCKS_MAPPED                = 16
PASS_RULES_DEFINED           = 16
BLOCKER_RULES_DEFINED        = 16
UNKNOWN_RULES_DEFINED        = 16
TARGET_GUARD_FAILURE_ACTION  = STOP
PRODUCTION_EXECUTED          = NO
QA_EXECUTED                  = NO
SQL_CHANGED                  = NO
AUTH_USERS_TOUCHED           = 0
APPROVED_CHANGED             = NO
PRODUCTION_CHANGED           = NO
DEPLOY                       = NO
VERDICT                      = V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_READY
```

El paquete define la lectura de una medición que **todavía no existe**. No contiene ni un valor de
Production, y los que aparecen marcados `UNMEASURED` lo están a propósito: rellenarlos ahora sería
inventar.

**STOP.**
