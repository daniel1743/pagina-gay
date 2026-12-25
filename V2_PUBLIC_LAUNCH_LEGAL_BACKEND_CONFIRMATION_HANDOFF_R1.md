# V2_PUBLIC_LAUNCH_LEGAL_BACKEND_CONFIRMATION_HANDOFF_R1

**Gate:** `V2_PUBLIC_LAUNCH_LEGAL_BACKEND_CONFIRMATION_HANDOFF_R1`
**Modo:** `TECHNICAL_CONFIRMATION_PLANNING / READ_ONLY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28
**Origen:** `V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1` (`BC-01..BC-12`), `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1`.

**Este gate no confirma backend.** Convierte doce confirmaciones en verificaciones exactas, asignables y reproducibles. No se ejecutaron consultas, no se mutó Supabase, no se tocó Producción, no se escribió código ni SQL de aplicación, no hubo deploy. `D-01..D-10` no se reabren ni se deciden aquí.

---

## §0. Reglas de ejecución

**1. Las comprobaciones están especificadas, no ejecutadas.** Cada `READ_ONLY_CHECK` es una lectura de catálogo o una búsqueda en el árbol. Cuando se ejecuten, deben ser **`SELECT` sobre catálogo** en un proyecto de lectura o preview, nunca en Producción, y nunca una escritura. Si alguien cierra una de estas con un `UPDATE`, `INSERT`, `ALTER` o una llamada que mute, el resultado no vale como confirmación: mide otra cosa.

**2. `NOT_CONFIRMED` es un resultado, no un hueco.** Si una comprobación no puede cerrarse con evidencia, el estado es `NOT_CONFIRMED` y **no se convierte en hecho legal**. Ni `RESULT_A` ni `RESULT_B`: ausencia de prueba.

**3. El repositorio no es la base de datos.** Los `supabase/migrations/*.sql` del árbol llevan en su cabecera *«This file is prepared locally and is NOT executed by this task»*. Demuestran **qué forma se quiso dar al esquema**, no qué existe hoy en el proyecto que sirve a V2. Toda confirmación que dependa del comportamiento real se cierra contra el catálogo vivo, no contra el archivo.

### §0.1. `PREREQUISITE-00` — sin esto, ninguna de las doce significa nada

**Pregunta:** ¿a qué proyecto, esquema y sustrato físico corresponde el contrato V2 `2.0.0-design.2`?

Hoy conviven al menos tres referencias: el catálogo de capacidades (`capabilities.json`, `catalogGate: CLOSED_AF2_OWNER_CAPTURE`), el esquema V1 de las 39 migraciones (`identity_profiles`, `chat_*`, `opin_*`) y el frontend canónico en `v2-integration/approved`, que **no está en Git**. Nada en el árbol demuestra que el proyecto que atenderá el lanzamiento use las tablas de esas migraciones.

**Por qué es condición previa:** si BC-09 dice «sí, existe borrado» refiriéndose a un esquema que no es el del lanzamiento, la privacidad afirmará algo falso con evidencia verdadera. **Esta es la forma más probable de error de todo el gate.**

**Chequeo:** comparar los `physicalSubstrate` de `capabilities.json` con los objetos del proyecto vivo (`to_regclass` de las tablas citadas) y registrar el `ref` del proyecto y el digest del catálogo.

### §0.2. Intención frente a hecho, en cada fila

| ETIQUETA | QUÉ ES |
|---|---|
| `WHAT_PRODUCT_INTENDS` | Lo que el contrato y la UI quieren decir. **No es evidencia.** |
| `WHAT_CODE/BACKEND_CURRENTLY_PROVES` | Lo que el árbol demuestra hoy, con archivo y línea. **Es la única base escribible.** |
| `NOT_CONFIRMED` | No hay evidencia ni a favor ni en contra. No se escribe la frase. |

La UI que dice «privado» no prueba privacidad. Un bucket llamado `chat-private` no es privado por llamarse así. Un campo `canOpenOriginal` no impide abrir el original: describe una intención del cliente.

---

## §1. Evidencia ya disponible en el árbol

Lo que este gate **sí** puede afirmar hoy leyendo, sin ejecutar nada. Es el punto de partida de cada comprobación, y evita que alguien vuelva a buscarlo.

| EVIDENCIA | ARCHIVO:LÍNEA | QUÉ PRUEBA |
|---|---|---|
| `community_policy_accepted_at timestamptz` | `supabase/migrations/202608270001_identity_profiles.sql:22` | Existe una columna de instante de aceptación — pero **una sola, de política de comunidad** |
| `community_policy_version text` | `…/202608270001_identity_profiles.sql:23` | Existe una versión registrada — **pero la pone el cliente** |
| Trigger de alta: `case when (raw_user_meta_data->>'community_policy_accepted')::boolean then now()` | `…/202608270001_identity_profiles.sql:123-127` | El instante lo genera **el servidor**; la versión entra con `left(new.raw_user_meta_data->>'community_policy_version',40)` — **sin comparar con la vigente** |
| `age smallint check (age between 18 and 120)` | `…/202608270001_identity_profiles.sql:14` | **El esquema tiene una edad numérica**, no sólo una atestación. Ver §3, corrección 01 |
| `show_age boolean default false` | `…/202608270001_identity_profiles.sql:33` | Existe un interruptor de visibilidad de la edad |
| `role text check (role in ('user','moderator','admin'))` | `…/202608270001_identity_profiles.sql:20` | **Existe un rol de moderación** en el esquema. Ver §3, corrección 02 |
| `moderation_actions(moderator_id, target_user_id, action_type, reason, expires_at)` y tipos `warning, mute, temp_ban, suspend, shadowban, perm_ban` | `…/202608270009_moderation_rpc.sql:80,138-139` | **Existe una escalera de sanciones real**, validada en servidor (`INVALID_MODERATION_ACTION`) — pero **no uniforme**: `:75` valida cinco tipos y `:138` seis |
| `is_moderator` concedido por la recompensa `moderator_1_month` | `…/202608270016_rewards.sql:77` | El rol de moderador **se puede obtener por recompensa de producto** — hecho de política para `NC-13` |
| `insert into storage.buckets … ('avatars','avatars', true, 143360, …)` | `…/202608270004_rls_storage_realtime.sql:438` | **El bucket de avatares es público.** Ver §3, corrección 03 |
| Políticas de `avatars`: sólo `insert`, `update`, `delete` del dueño; **ninguna `select`** | `…/202608270004_rls_storage_realtime.sql:446-458` | Coherente con lectura pública por URL: no hay control por concesión |
| `profiles.id references auth.users(id) on delete cascade` | `…/202608270001_identity_profiles.sql:8` | Borrar el usuario de auth borra el perfil — **pero no el objeto de storage** |
| `avatar_url text` — una sola columna | `…/202608270001_identity_profiles.sql:11` | No hay par original/derivado en el esquema |
| `audit_events` (citada como tabla sin escritura de cliente) | `…/202608270004_rls_storage_realtime.sql:433-434` | Existe un sustrato natural para registrar revelaciones |
| Bloqueo de 10 minutos entre contactos privados | `…/202608270008_private_contacts.sql:68` | Precedente real de límite por ventana — **no es retención** |
| `expires_at … now() + interval '7 days'` | `…/202608270008:111`, `…/202608270021:8` | Caducidad de negocio — **no es retención** |
| Sin `pg_cron`, sin `cron.schedule`, sin purga | búsqueda en `supabase/migrations/` | **Ninguna política de retención automática** |
| `photo.*` = 12 operaciones y `onboarding.*` = 3, todas `NOT_IMPLEMENTED_YET` | `v2-integration/approved/capabilities.json` | El pipeline de foto de V2 no existe |

### §1.1. Fuera de alcance, porque ya está cerrado

| ÁREA | POR QUÉ NO SE REPITE |
|---|---|
| Notificaciones | La auditoría R1 ya midió columnas, `preferences` y la guarda `SECURITY INVOKER`/`DEFINER`; ninguna de las doce confirmaciones legales toca ese subsistema |
| B5 / `/ahora` | `V2_PUBLIC_LAUNCH_B5_AHORA_ACCEPTANCE_CONTRACT_R1` ya fijó que `app.getRules` es condición de existencia y que `presence.*` no se infiere; presencia solo reaparece en `BC-*` como categoría de datos, no como capacidad que medir |
| SEO | El switch V1→V2 ya se verificó sirviendo el worker real; no hay documento legal que dependa de él |
| UX acceptance | Sus 14 bloqueantes son de copy y de estado de UI; los documentos legales no dependen de ninguno |

Las doce confirmaciones de este handoff **no duplican ninguna** de esas cuatro áreas.

---

## §2. GROUP A — se puede medir ya

Ocho confirmaciones cuyo estado actual es demostrable con lecturas sobre el árbol y el catálogo existente. **Un resultado negativo también cierra la confirmación**: «no existe» es una respuesta medible, y es la que hoy esperan varias.

---

### `BC-01` — ¿Se almacena el original de la foto, o sólo derivados?

**QUESTION_TO_PROVE** · ¿Existen dos objetos por foto (original + derivado) o uno solo, y cuál sirve el producto?

**WHAT_PRODUCT_INTENDS** · Un original que el dueño conserva y una presentación derivada que ven los demás (`PhotoPresentation.presentationHandle`, `PhotoRules.recipeVersion`).

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · El esquema declara **una** columna `avatar_url text` y el bucket `avatars`. No hay tabla que empareje original y derivado, ni columna de receta, ni prefijo documentado. En V2 las 12 operaciones `photo.*` están `NOT_IMPLEMENTED_YET`.

**WHY_LEGAL_NEEDS_IT** · La privacidad tiene que decir cuántas formas de la imagen existen y cuál ve quien no es el dueño. Con una sola forma, la frase «el original no se muestra» no se puede escribir: no hay original separado.

**EXPECTED_SOURCE_OF_TRUTH** · Catálogo de storage del proyecto que sirve a V2 (condicionado a `PREREQUISITE-00`).

**FILES_OR_CAPABILITIES_TO_INSPECT** · `storage.buckets`, `storage.objects`; `public.profiles` (columnas de imagen); `capabilities.json` grupos `photo.*`.

**READ_ONLY_CHECK**
```sql
select id, public, file_size_limit from storage.buckets;
select bucket_id, split_part(name,'/',1) as prefix, count(*) from storage.objects group by 1,2 order by 1,2;
```
más `grep -rn "avatar_url\|original\|derived" supabase/migrations/`.

**POSSIBLE_RESULTS** · `A` un objeto por usuario · `B` dos o más prefijos por usuario (p. ej. `original/` y `thumb/`) · `NOT_CONFIRMED` el bucket no existe.

**RESULT_A_PRODUCT_MEANING** · El documento sólo puede hablar de «tu foto»; nunca de original frente a derivado. La promesa de `D-08` se reduce a la visibilidad de ese único objeto.

**RESULT_B_PRODUCT_MEANING** · Hay dos formas y el documento debe explicar cuál ve quién; y `BC-03` pasa a ser la pregunta central.

**OWNER_DECISION_AFFECTED** · `D-08` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-03` — ¿La entrega del original está guardada en servidor?

**QUESTION_TO_PROVE** · ¿Puede un tercero obtener el original sin una concesión, con sólo tener la URL?

**WHAT_PRODUCT_INTENDS** · Sólo con `canOpenOriginal` cierto, tras `requestReveal` → `granted`.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · **El bucket `avatars` está declarado público** (`202608270004:438`, tercer valor `true`) y sus políticas sólo cubren `insert`, `update` y `delete` del dueño: **no hay política `select`**, que es exactamente lo que hace un bucket público. La lectura no depende de ninguna concesión.

**WHY_LEGAL_NEEDS_IT** · Es la diferencia entre poder escribir «no entregamos tu foto original sin tu permiso» y no poder escribir nada parecido. Si el bucket es público, la afirmación es falsa hoy y `D-08` opción `A` no es «añadir una guarda» sino construir el pipeline.

**EXPECTED_SOURCE_OF_TRUTH** · `storage.buckets.public` + `pg_policies` sobre `storage.objects`.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `storage.buckets`, `pg_policies`, `pg_class` de tablas de concesión; `v2-integration/approved/src/contracts/models.ts` (`PhotoPresentation`).

**READ_ONLY_CHECK**
```sql
select id, public from storage.buckets where id = 'avatars';
select polname, cmd, qual from pg_policies
where schemaname='storage' and tablename='objects' and (qual ilike '%avatar%' or polname ilike '%avatar%');
```

**POSSIBLE_RESULTS** · `A` `public = false` y una política `select` que exige concesión · `B` `public = true` y/o ninguna política `select` · `NOT_CONFIRMED` no hay bucket.

**RESULT_A_PRODUCT_MEANING** · «No se entrega sin tu permiso» es escribible, con la salvedad obligatoria de que un archivo ya copiado viaja solo.

**RESULT_B_PRODUCT_MEANING** · **No se puede escribir ninguna frase de privacidad sobre el original.** El documento describe sólo que la foto es visible para la comunidad, y `D-08` queda sin efecto útil hasta construir el pipeline.

**OWNER_DECISION_AFFECTED** · `D-08` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-07` — ¿Se registra quién pidió, quién concedió y cuándo?

**QUESTION_TO_PROVE** · ¿Existe un registro consultable de solicitudes y concesiones de revelación?

**WHAT_PRODUCT_INTENDS** · `photo.listRevealRequests` y `revealState` por espectador.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · No hay tabla de revelaciones en el esquema del árbol. Sí existe la forma `audit_events`, citada como tabla sin escritura de cliente (`202608270004:433-434`), que sería el sustrato natural. En V2 la operación está `NOT_IMPLEMENTED_YET`.

**WHY_LEGAL_NEEDS_IT** · Sin registro no se puede afirmar trazabilidad ni atender una reclamación del tipo «¿quién vio mi foto?».

**EXPECTED_SOURCE_OF_TRUTH** · Catálogo de tablas + tipos de evento registrados.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `pg_class` / `to_regclass`, `audit_events`, RPC de `photo.listRevealRequests`.

**READ_ONLY_CHECK**
```sql
select to_regclass('public.audit_events') as audit, to_regclass('public.photo_reveals') as reveals;
select distinct event_type from public.audit_events limit 50;   -- si la columna existe
```

**POSSIBLE_RESULTS** · `A` hay eventos de revelación con solicitante, concedente y marca de tiempo · `B` no se registra nada · `NOT_CONFIRMED` existe la tabla pero no hay eventos que inspeccionar.

**RESULT_A_PRODUCT_MEANING** · La privacidad puede decir que se conserva un registro de quién solicitó y quién concedió, y `D-10` puede extenderse a ese registro.

**RESULT_B_PRODUCT_MEANING** · El documento no menciona trazabilidad de revelaciones. Es una omisión consciente, no un descuido.

**OWNER_DECISION_AFFECTED** · `D-08` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-08` — ¿Existe un límite de solicitudes de revelación?

**QUESTION_TO_PROVE** · ¿Hay un límite por persona y ventana, y se aplica en servidor?

**WHAT_PRODUCT_INTENDS** · `ProductRules.rates: Record<string, { limit, windowSeconds }>` — el contrato publica tasas; `photo.getRules` publicaría las de foto.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · Las `rates` las publica `app.getRules`: el cliente **recibe** el valor, no lo impone. No hay ninguna cláusula de ventana asociada a revelaciones en el esquema. Existe un precedente de límite por ventana en otro flujo (`202608270008_private_contacts.sql:68`, 10 minutos entre contactos privados), lo que demuestra que el patrón es posible, **no que exista aquí**.

**WHY_LEGAL_NEEDS_IT** · `NC-06` describe el abuso por insistencia. Sin límite real, las normas no pueden decir que el producto lo impide.

**EXPECTED_SOURCE_OF_TRUTH** · El cuerpo de la función que sirve la solicitud y el valor publicado en `app.getRules`.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `pg_proc.prosrc` de la RPC de solicitudes; `capabilities.json` `app.getRules`.

**READ_ONLY_CHECK**
```sql
select proname, (prosrc ilike '%interval%') as has_window, (prosrc ilike '%rate%') as mentions_rate
from pg_proc where proname ilike '%request%' or proname ilike '%reveal%';
```

**POSSIBLE_RESULTS** · `A` hay comparación de ventana en la función · `B` no hay ninguna · `NOT_CONFIRMED` no existe la función.

**RESULT_A_PRODUCT_MEANING** · Las normas pueden describir un límite concreto; el valor lo publica el backend, no el documento.

**RESULT_B_PRODUCT_MEANING** · Las normas **no** pueden afirmar protección frente a la insistencia; sólo pueden prohibir la conducta. Sin límite, la carga de defensa recae en el bloqueo.

**OWNER_DECISION_AFFECTED** · `D-08`, `NC-06` · **CROSS_AGENT** (backend: ¿existe?; frontend: ¿la UI evita ofrecer la acción cuando la tasa está agotada?) · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-09` — ¿Existe realmente una operación de eliminación de cuenta y datos?

**QUESTION_TO_PROVE** · ¿Se pueden borrar los datos de una cuenta, aunque sea por procedimiento manual? ¿Queda algo detrás?

**WHAT_PRODUCT_INTENDS** · Nada: no hay intención declarada. Éste es el hueco `DG-01`.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES**
- No existe operación de eliminación en el contrato V2 (`ports.ts`).
- En el esquema del árbol, `profiles.id uuid primary key references auth.users(id) on delete cascade`: **borrar el usuario de auth borra el perfil y todo lo que cuelgue de él con `cascade`.**
- **Pero los objetos de storage no están en esa cascada**: no hay clave foránea desde `storage.objects`. La imagen sobrevive al borrado de la cuenta (ver `BC-05`).

**WHY_LEGAL_NEEDS_IT** · Es la condición de la recomendación `D-06 = C`. Sin una vía real de borrado, `C` describe un proceso que nadie puede ejecutar y hay que caer a `B`.

**EXPECTED_SOURCE_OF_TRUTH** · Grafo de claves foráneas del catálogo vivo, no el archivo de migración.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `pg_constraint` (`confdeltype`), tablas que referencian `profiles`, `storage.objects`.

**READ_ONLY_CHECK**
```sql
select conrelid::regclass as child, conname, confdeltype
from pg_constraint where confrelid = 'public.profiles'::regclass order by 1;
-- confdeltype: 'c' = cascade, 'r' = restrict, 'n' = set null, 'a' = no action
select count(*) from pg_constraint where confrelid='public.profiles'::regclass and confdeltype='r';
```

**POSSIBLE_RESULTS** · `A` todo lo del usuario cuelga con `cascade` (o borrado explícito en una función) y no hay `restrict` bloqueante · `B` hay tablas con `restrict`/`no action` que retienen datos, o el borrado no arrastra objetos de storage.

**RESULT_A_PRODUCT_MEANING** · `D-06 C` es recomendable y la privacidad puede describir una petición de borrado con un procedimiento real detrás.

**RESULT_B_PRODUCT_MEANING** · `D-06` debe caer a `B`, y el documento tiene que decir qué **no** se borra. `D-07` hereda la limitación: cualquier plazo es inejecutable para las categorías que sobreviven.

**OWNER_DECISION_AFFECTED** · `D-06`, `D-07` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-10` — ¿Puede el equipo retirar contenido ajeno, y quién ve las denuncias?

**QUESTION_TO_PROVE** · ¿Existe una capacidad real de moderación con acciones definidas, o sólo herramientas de usuario?

**WHAT_PRODUCT_INTENDS** · `D-04 A` describe «retirada de contenido, suspensión y cierre»; `D-05 A` describe una función interna de moderación.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · **Más de lo que el paquete legal asumió.** El esquema del árbol declara `role in ('user','moderator','admin')`, una tabla `moderation_actions` con `moderator_id`, `target_user_id`, `action_type`, `reason`, `expires_at`, tipos validados en servidor (`warning, mute, temp_ban, suspend, shadowban, perm_ban`), y RLS que abre lectura de storage a `role in ('admin','moderator')` (`202608270004:31`). Además, `is_moderator` se puede obtener por la recompensa `moderator_1_month` (`202608270016:77`).

**Aviso para el verificador:** hay **dos funciones escritoras y no aceptan el mismo conjunto** —`202608270009:75` valida cinco tipos (sin `perm_ban`) y `:138` valida seis—. La escalera **no es uniforme**; hay que enumerar las dos y registrar sus diferencias en lugar de dar por buena la lista más larga.

**WHY_LEGAL_NEEDS_IT** · `D-04` y `D-05` sólo se pueden escribir si existe la capacidad; y si existe, el documento puede ser específico en lugar de vago. El hecho de que el rol sea obtenible por recompensa es, además, una decisión de política de `NC-13` que el owner debería conocer antes de redactar «quién modera».

**EXPECTED_SOURCE_OF_TRUTH** · Catálogo vivo: restricciones de `role`, existencia de `moderation_actions`, RPC cuyo `prosrc` escriba en ella, y las políticas que la leen.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `pg_constraint` de `profiles.role`, `to_regclass('public.moderation_actions')`, `pg_proc.prosrc`, `pg_policies`, `202608270016_rewards.sql`.

**READ_ONLY_CHECK**
```sql
select pg_get_constraintdef(oid) from pg_constraint
where conrelid='public.profiles'::regclass and conname ilike '%role%';
select proname from pg_proc where prosrc ilike '%moderation_actions%';
select polname, roles, cmd from pg_policies where qual ilike '%moderator%';
```

**POSSIBLE_RESULTS** · `A` existe la escalera con seis tipos y una función que la aplica · `B` sólo existen herramientas de usuario (bloquear/denunciar) · `NOT_CONFIRMED` la tabla no existe en el proyecto del lanzamiento.

**RESULT_A_PRODUCT_MEANING** · `D-04 A` puede enumerar medidas concretas con caducidad, mucho más útil para el usuario que «aplicamos medidas». `D-05 A` es escribible.

**RESULT_B_PRODUCT_MEANING** · `D-04` se limita a suspensión y cierre de cuenta (`stage: 'blocked'`), y la privacidad no puede decir quién revisa.

**OWNER_DECISION_AFFECTED** · `D-04`, `D-05`, `D-09`, `NC-13` · **CROSS_AGENT** (backend: la capacidad; frontend: que V2 no expone ninguna superficie de moderación y el documento no puede sugerir que la hay) · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-11` — ¿Se registra realmente el instante de la aceptación?

**QUESTION_TO_PROVE** · ¿Qué se guarda exactamente al aceptar: qué documento, qué versión, qué instante, y quién genera cada dato?

**WHAT_PRODUCT_INTENDS** · `D-10 A`: por documento, versión + instante + qué se mostró, y consulta por el usuario.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES**
- `community_policy_accepted_at` se rellena con **`now()` del servidor**, condicionado a que el cliente envíe `community_policy_accepted = true` en `raw_user_meta_data` (`202608270001:123-127`). El instante es fiable; **la condición es del cliente**.
- `community_policy_version` se copia de `raw_user_meta_data` truncado a 40 caracteres: **es lo que el cliente dijo, no la versión vigente.**
- **No hay columnas separadas** para términos, privacidad o normas. Hay una sola pareja, de «política de comunidad».
- **No hay columna de atestación de edad**, pero sí `age smallint` (§3, corrección 01).

**WHY_LEGAL_NEEDS_IT** · Es el párrafo de la privacidad que dice qué constancia queda de un consentimiento. Y es una de las dos puertas de un solo sentido de `D-10`.

**EXPECTED_SOURCE_OF_TRUTH** · Columnas de `profiles` y cuerpo del trigger de alta en el proyecto vivo.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `information_schema.columns` de `profiles`; `pg_get_triggerdef`, `pg_proc.prosrc`; `models.ts` (`requirements[].requiredVersion`).

**READ_ONLY_CHECK**
```sql
select column_name, data_type from information_schema.columns
where table_schema='public' and table_name='profiles'
  and (column_name ilike '%polic%' or column_name ilike '%accept%' or column_name ilike '%age%');
select prosrc from pg_proc where prosrc ilike '%community_policy%';
```

**POSSIBLE_RESULTS** · `A` hay una constancia por documento con instante de servidor y versión afirmada por el servidor · `B` una sola pareja de política de comunidad, con versión aportada por el cliente y sin constancia separada de términos/privacidad/normas/edad.

**RESULT_A_PRODUCT_MEANING** · `D-10 A` es casi alcanzable; sólo falta la consulta para el usuario. La privacidad puede enumerar qué se guarda.

**RESULT_B_PRODUCT_MEANING** · `D-10 A` es trabajo nuevo, y la privacidad sólo puede decir la verdad limitada: *«registramos la fecha en que aceptaste las normas de comunidad y la versión que nos indicaste al crear la cuenta»*. Cualquier frase más amplia es falsa.

**OWNER_DECISION_AFFECTED** · `D-10`, `D-03` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-12` — ¿`acceptPolicyAge` rechaza una versión que no sea la vigente?

**QUESTION_TO_PROVE** · ¿Hay comparación contra una versión vigente, o se acepta lo que el cliente envíe?

**WHAT_PRODUCT_INTENDS** · `AR-02`: la versión aceptada debe ser la vigente en ese instante; aceptar otra debe rechazarse.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · **No hay comparación en ninguna parte.** El único escritor de aceptación guarda el texto que llega del cliente, truncado a 40 caracteres. No existe tabla de versiones vigentes en el esquema del árbol. `onboarding.acceptPolicyAge` está `NOT_IMPLEMENTED_YET`.

**WHY_LEGAL_NEEDS_IT** · Determina si el recibo prueba **lo que estaba en vigor** o sólo **lo que el cliente afirmó**. Son dos frases legales distintas y la segunda es mucho más débil.

**EXPECTED_SOURCE_OF_TRUTH** · El cuerpo de la función que escribe la aceptación en el proyecto vivo.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `pg_proc.prosrc`; `to_regclass('public.policy_versions')` o equivalente.

**READ_ONLY_CHECK**
```sql
select proname, prosrc ilike '%raise%' as raises, prosrc ilike '%current%version%' as compares
from pg_proc where prosrc ilike '%policy%version%';
select to_regclass('public.policy_versions') as versions_table;
```

**POSSIBLE_RESULTS** · `A` la función compara y lanza excepción ante una versión no vigente · `B` almacena sin comparar.

**RESULT_A_PRODUCT_MEANING** · `AR-02` se cumple y el recibo tiene valor probatorio de la versión en vigor.

**RESULT_B_PRODUCT_MEANING** · `AR-02` **no se cumple**. La privacidad no puede decir que la aceptación corresponde a la versión vigente; dice lo que el usuario declaró. `D-03` (`policy` como versión única) gana peso, porque una clave más sin validación no aportaría nada.

**OWNER_DECISION_AFFECTED** · `D-03`, `D-10` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = NO` · `BLOCKS_PUBLIC_SWITCH = YES`

---

## §3. GROUP B — necesita backend certificado

Cuatro confirmaciones que **no se pueden cerrar mirando el árbol** porque su respuesta depende de comportamiento en ejecución: bytes de una imagen, efecto de una revocación, y qué pasa con un objeto al cambiar o cerrar una cuenta. Requieren que la función exista y esté corriendo.

---

### `BC-02` — ¿Se eliminan los metadatos (EXIF, GPS) de la imagen?

**QUESTION_TO_PROVE** · Tras subir una foto, ¿el objeto almacenado conserva EXIF y coordenadas?

**WHAT_PRODUCT_INTENDS** · Nada declarado. `PhotoRules.recipeVersion` sugiere un procesado, pero una receta de imagen no implica borrado de metadatos.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · **Nada.** No hay una sola mención de EXIF, metadatos o limpieza en el árbol. Es una ausencia, no una negación.

**WHY_LEGAL_NEEDS_IT** · Si el EXIF sobrevive, hay una categoría de datos que **nadie ha mapeado**: la ubicación en la foto. Cambia el mapa de datos de la privacidad y el alcance de `D-07`.

**EXPECTED_SOURCE_OF_TRUTH** · Los bytes del objeto almacenado, tras una subida real en un entorno de prueba.

**FILES_OR_CAPABILITIES_TO_INSPECT** · Un objeto subido; cualquier función de procesado; `PhotoRules`.

**READ_ONLY_CHECK** · Descargar un objeto de prueba y leer sus metadatos (`exiftool`, o un lector de EXIF en un script aislado). **Es una lectura de un fichero, no una mutación.** Requiere que exista al menos una subida real.

**POSSIBLE_RESULTS** · `A` sin metadatos · `B` con EXIF, incluida geolocalización · `NOT_CONFIRMED` no hay objetos que inspeccionar (estado actual probable: `photo.*` `NOT_IMPLEMENTED_YET`).

**RESULT_A_PRODUCT_MEANING** · Se puede afirmar que no se conservan datos de ubicación de la imagen, y el mapa de datos no cambia.

**RESULT_B_PRODUCT_MEANING** · **Categoría nueva** `DM-24` (ubicación en metadatos de imagen) que entra en `D-07` y en la privacidad, con su propia decisión de conservación. Sin esto, el mapa de datos está incompleto.

**OWNER_DECISION_AFFECTED** · `D-08`, `D-07` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-04` — ¿Qué alcance real tiene la revocación?

**QUESTION_TO_PROVE** · Al revocar una concesión, ¿qué deja de ser posible exactamente?

**WHAT_PRODUCT_INTENDS** · `photo.revokeReveal`: el espectador vuelve a `none`.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · No hay mecanismo que revocar: no existe tabla de concesiones ni ruta de lectura que la consulte. `NOT_CONFIRMED` por inexistencia.

**WHY_LEGAL_NEEDS_IT** · El documento tiene que decir qué hace revocar y, sobre todo, **qué no hace**: no recupera lo ya descargado. Es la frase que más se omite y la que más decepciona al usuario.

**EXPECTED_SOURCE_OF_TRUTH** · Comportamiento tras conceder y revocar, sobre un objeto real.

**FILES_OR_CAPABILITIES_TO_INSPECT** · Ruta de lectura del original; tabla de concesiones; `photo.revokeReveal`.

**READ_ONLY_CHECK** · Con una concesión ya existente en un entorno de prueba: intentar leer el original antes y después de revocar, sin modificar nada. Registrar el par de respuestas. **No se crea ni se altera ninguna concesión**: se mide una que ya exista.

**POSSIBLE_RESULTS** · `A` tras revocar, la lectura falla y no hay forma de regenerar el acceso · `B` la lectura sigue funcionando porque la URL es pública o ya estaba firmada · `NOT_CONFIRMED` no existe el mecanismo.

**RESULT_A_PRODUCT_MEANING** · Se puede decir «impide el acceso futuro», y hay que añadir que no borra lo ya descargado.

**RESULT_B_PRODUCT_MEANING** · **La revocación no revoca.** El documento no puede mencionarla como control, y `D-08` no puede apoyarse en ella.

**OWNER_DECISION_AFFECTED** · `D-08` · **CROSS_AGENT** (contrato en `models.ts` + comportamiento en backend) · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-05` — ¿Qué ocurre con la foto al cambiarla o al cerrar la cuenta?

**QUESTION_TO_PROVE** · ¿Se elimina el objeto anterior al sustituirlo? ¿Se elimina al borrar la cuenta?

**WHAT_PRODUCT_INTENDS** · Nada declarado.

**WHAT_CODE/BACKEND_CURRENTLY_PROVES**
- Al borrar la cuenta: `profiles.id … on delete cascade` borra la fila, **pero no hay cascada hacia `storage.objects`** — no existe clave foránea desde el bucket. La imagen **sobrevive** al borrado de la cuenta.
- Al cambiar de foto: el dueño tiene política de `delete`, así que **puede** borrar el objeto anterior, pero nada lo hace automáticamente. Depende de que el cliente lo pida.

**WHY_LEGAL_NEEDS_IT** · Es la frase que cualquier usuario espera leer en una política de privacidad y la que hoy sería falsa: «al borrar tu cuenta se elimina tu foto».

**EXPECTED_SOURCE_OF_TRUTH** · Comportamiento observado en un entorno de prueba (borrar una cuenta de prueba y comprobar el bucket), más el grafo de claves foráneas.

**FILES_OR_CAPABILITIES_TO_INSPECT** · `storage.objects`; `pg_constraint`; cualquier procedimiento de limpieza.

**READ_ONLY_CHECK** · Sobre un entorno de prueba con un usuario ficticio **ya borrado** por el procedimiento vigente: contar objetos de ese usuario en el bucket. No se borra nada nuevo: se inspecciona el resultado de un borrado ya ocurrido.

**POSSIBLE_RESULTS** · `A` el procedimiento de cierre elimina también los objetos · `B` la fila desaparece y la imagen permanece.

**RESULT_A_PRODUCT_MEANING** · Se puede escribir «se elimina tu foto» con un procedimiento detrás.

**RESULT_B_PRODUCT_MEANING** · **No se puede escribir.** La privacidad debe decir que la imagen puede permanecer tras el cierre, o el producto debe introducir la limpieza antes del switch. Es un hueco nuevo, más allá de `DG-01`: afecta a `D-06` y `D-07` a la vez.

**OWNER_DECISION_AFFECTED** · `D-08`, `D-06`, `D-07` · **AGENT2_BACKEND_READONLY** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

### `BC-06` — ¿La foto es visible antes de completar la incorporación?

**QUESTION_TO_PROVE** · ¿Desde qué instante exacto un tercero puede ver la foto de una cuenta?

**WHAT_PRODUCT_INTENDS** · Sólo tras completar la incorporación (`stage: 'complete'`).

**WHAT_CODE/BACKEND_CURRENTLY_PROVES** · **Nada ata la lectura de `avatar_url` al estado de incorporación.** El bucket es público y ninguna política filtra por etapa. Si el objeto existe, es legible.

**WHY_LEGAL_NEEDS_IT** · Determina la frase «tu foto se muestra cuando…». Si es visible desde la subida, decirlo es obligatorio: alguien podría creer que hasta completar el perfil su imagen no se ve.

**EXPECTED_SOURCE_OF_TRUTH** · El camino de lectura y cualquier filtro por etapa en las vistas o RPC que sirven perfiles.

**FILES_OR_CAPABILITIES_TO_INSPECT** · RPC/vistas que devuelven perfiles; políticas de storage; en el frontend, dónde se renderiza `PhotoPresentation`.

**READ_ONLY_CHECK** · Inspeccionar el `prosrc` de las funciones que sirven perfiles y buscar filtros por estado de incorporación; en el frontend, `grep -rn "PhotoPresentation\|presentationHandle" v2-integration/approved/src`.

**POSSIBLE_RESULTS** · `A` hay un filtro por etapa · `B` no hay ninguno: visible desde la subida · `NOT_CONFIRMED` no hay función de lectura que inspeccionar.

**RESULT_A_PRODUCT_MEANING** · Se puede decir «no se muestra hasta que completas tu perfil».

**RESULT_B_PRODUCT_MEANING** · Hay que decir que la foto es visible desde que se sube. Cambia una de las frases más leídas de la privacidad.

**OWNER_DECISION_AFFECTED** · `D-08` · **CROSS_AGENT** · `BLOCKS_LEGAL_DRAFTING = YES` · `BLOCKS_PUBLIC_SWITCH = YES`

---

## §4. GROUP C — no es técnico

**Ninguna de las doce.** `BC-01..BC-12` son todas verificables con lecturas o con una función en ejecución; el owner no confirma hechos técnicos, decide política.

Las tres cosas que sólo el owner puede aportar (`OI-01` responsable legal, `OI-02` proveedores y región, `OI-03` vía de contacto) siguen en el paquete anterior y **no son confirmaciones**: no se comprueban, se entregan.

---

## §5. Retención

**Resultado de partida: `NO_AUTOMATED_RETENTION_POLICY_CONFIRMED`.**

No hay `pg_cron`, ni `cron.schedule`, ni una sola sentencia de purga por antigüedad en las 39 migraciones del árbol. `BC-02` y `BC-05` pueden **añadir** categorías que retener, pero ninguno de los doce crea una política.

### §5.1. Los intervalos que existen **no son retención**

En el esquema aparecen cuatro ventanas temporales. Ninguna es un plazo de conservación, y citarlas como tal sería exactamente el número inventado que el brief prohíbe:

| INTERVALO | QUÉ ES REALMENTE | ARCHIVO |
|---|---|---|
| 10 minutos | Bloqueo entre contactos privados — regla antiflood | `202608270008_private_contacts.sql:68` |
| 7 días | Caducidad de una solicitud de compartir contacto | `202608270008:111` |
| 7 días | Caducidad de un registro de Esencias | `202608270021_esencias.sql:8` |
| 24 horas | Ventana de métricas de OPIN | `202608270007_opin_metrics.sql:135` |

Son reglas de negocio con caducidad de **un registro concreto**, no plazos para **categorías de datos**. Un documento que dijera «conservamos los mensajes 7 días» por haber visto ese `7 days` estaría citando la caducidad de una solicitud de contacto.

### §5.2. Qué queda abierto

La retención sigue siendo `OWNER_POLICY_DECISION_REQUIRED` (`D-07`). Este handoff no la cierra: sólo demuestra que **hoy no hay nada que medir**, porque no existe implementación. Si `D-07` elige `A` o `B`, el plazo lo pone el owner y entonces sí habrá que verificar que la purga existe y que corre.

---

## §6. Aceptaciones — qué debe medirse exactamente

Seis medidas `AM-01..AM-06`. Son el detalle de `BC-11` y `BC-12`, y cubren lo que el brief encontró: `requirements` sólo contempla `age` y `policy`, **no `norms`**.

| AM_ID | QUÉ SE MIDE | CÓMO | ESTADO ESPERADO HOY |
|---|---|---|---|
| `AM-01` | **Edad**: ¿se guarda un valor, una atestación, o nada? | Columnas de `profiles` + trigger de alta | Hay `age smallint` y **no** hay atestación (§3, corrección 01) |
| `AM-02` | **`policyVersion`**: ¿lo afirma el servidor o el cliente? | `prosrc` del trigger | Lo aporta el cliente desde `raw_user_meta_data` |
| `AM-03` | **Normas**: ¿existe constancia propia? | Columnas de `profiles`; `to_regclass` de una tabla de normas | **No existe**: sólo «community_policy». Confirma el hallazgo del brief |
| `AM-04` | **Timestamp**: ¿lo genera el servidor? | `prosrc` del trigger | **Sí**: `now()` en el servidor, condicionado a un booleano del cliente |
| `AM-05` | **Versión vigente**: ¿se compara? | `prosrc` de la función de aceptación | **No**: se almacena sin comparar (`BC-12`) |
| `AM-06` | **Reaceptación**: ¿puede exigirse una versión nueva? | `requirements[].requiredVersion` en el contrato + escritura en backend | En el contrato sí (mecanismo genérico); en backend **no hay tabla de versiones que lo dispare** |

**Lectura conjunta:** hoy existe **una** constancia (`community_policy`), con instante fiable y versión no fiable, y **ninguna** para términos, privacidad, normas o edad por separado. Eso deja `D-10 A` en trabajo nuevo y hace que la frase escribible de la privacidad sea estrecha y concreta.

---

## §7. Correcciones a documentos aceptados

Tres hechos medidos en este gate contradicen frases de documentos ya aceptados. **No se reabre ninguna decisión** (`D-01..D-10` intactas): se corrige el **hecho** que las alimenta, porque el brief pedía justamente distinguir contrato de backend.

### `CORRECTION-01` — la edad: `DM-06` y `§3.1` del brief

- **Se dijo:** «No se recoge fecha de nacimiento: sólo atestación» y «la única edad que existe es un `boolean`».
- **Verificado:** es cierto del **contrato V2** (`src/contracts/models.ts` no tiene campo de edad; `ageAttestation: boolean` es el único dato). Pero el esquema del árbol declara `age smallint check (age between 18 and 120)` (`202608270001:14`) y un `show_age` para mostrarla (`:33`).
- **Consecuencia:** la privacidad **no puede** decir «no guardamos tu edad» sin que el backend lo haga cierto. `D-01` sigue cerrada y no cambia: sigue siendo atestación frente a verificación. Lo que cambia es que `DM-06` tiene una fila más de la que el brief conocía.

### `CORRECTION-02` — la escalera de sanciones: `D-04` y `D-05`

- **Se dijo:** «No existe escalera definida», «no hay rol de moderación en el contrato V2».
- **Verificado:** cierto del **contrato V2** (`ports.ts` no expone moderación). Pero el esquema declara `role in ('user','moderator','admin')`, `moderation_actions` con seis tipos validados y `expires_at` (`202608270009:124-139`), y hasta una recompensa que concede el rol (`202608270016:77`).
- **Consecuencia:** `BC-10` puede devolver `RESULT_A`, y en ese caso `D-04` **puede ser más específica** de lo que la opción `A` preveía —enumerar medidas con caducidad— sin cambiar de opción. Y aparece un hecho de política que el owner debe conocer antes de `NC-13`: el rol de moderador es obtenible por recompensa de producto.

### `CORRECTION-03` — el bucket de avatares: `D-08` y `§4.1` del brief

- **Se dijo:** el original no se muestra por defecto y la revelación es por espectador (hechos del **contrato**, `§4.1`).
- **Verificado:** el bucket `avatars` está declarado **público** (`202608270004:438`) y no tiene política `select`. La lectura no pasa por ninguna concesión.
- **Consecuencia:** la afirmación del contrato **no se sostiene sobre el backend**. Mientras siga así, el documento no puede decir que el original está protegido, y `D-08` opción `A` es construcción de pipeline, no refuerzo.

**Regla de cierre de estas tres:** ninguna corrección cambia una decisión del owner; todas cambian lo que el redactor puede escribir. Se registran para que la primera redacción no herede una frase ya sabida falsa.

---

## §8. Orden de ejecución

| FASE | QUÉ | POR QUÉ EN ESTE ORDEN |
|---|---|---|
| 0 | `PREREQUISITE-00` | Sin saber qué esquema sirve a V2, toda respuesta es de otro producto |
| 1 | `BC-03`, `BC-01`, `BC-09` | Las tres que más frases legales bloquean: privacidad del original, formas de la imagen, salida de la cuenta |
| 2 | `BC-11`, `BC-12`, `BC-10` | Aceptaciones y moderación: fijan qué puede afirmarse con nombre propio |
| 3 | `BC-07`, `BC-08` | Trazabilidad y límites: afinado, no estructural |
| 4 | `BC-04`, `BC-05`, `BC-06` | Requieren función en ejecución (Group B); no se pueden adelantar |
| 5 | `BC-02` | Requiere una subida real; es el único que puede añadir una categoría de datos nueva |

Las fases 1–3 son lecturas de catálogo y pueden ejecutarse en un solo bloque. La 4 y la 5 dependen de que `photo.*` exista: hoy no existe.

---

## §9. Recuento

```
TOTAL_CONFIRMATIONS                        = 12   (BC-01..BC-12)
GROUP_A_CAN_MEASURE_NOW                    = 8    (BC-01, 03, 07, 08, 09, 10, 11, 12)
GROUP_B_NEEDS_IMPLEMENTATION               = 4    (BC-02, 04, 05, 06)
GROUP_C_OWNER_ONLY                         = 0

AGENT1_CONFIRMATIONS                       = 0
AGENT2_CONFIRMATIONS                       = 8    (BC-01, 02, 03, 05, 07, 09, 11, 12)
CROSS_AGENT_CONFIRMATIONS                  = 4    (BC-04, 06, 08, 10)
OWNER_ONLY_CONFIRMATIONS                   = 0

CAN_MEASURE_NOW                            = 8
NEEDS_IMPLEMENTATION_BEFORE_CONFIRMATION   = 4

BLOCKS_LEGAL_DRAFTING                      = 11   (todos menos BC-12)
BLOCKS_PUBLIC_SWITCH                       = 12

UNOWNED_CONFIRMATIONS                      = 0
CONFIRMATIONS_REQUIRING_PREREQUISITE_00    = 12

RETENTION_VERDICT                          = NO_AUTOMATED_RETENTION_POLICY_CONFIRMED
RETENTION_INTERVALS_MISREADABLE_AS_POLICY  = 4    (10 min, 7 d, 7 d, 24 h — ninguno es retención)
CORRECTIONS_TO_ACCEPTED_DOCUMENTS          = 3    (CORRECTION-01..03)

CODE_CHANGED        = NO
BACKEND_CHANGED     = NO
SQL_EXECUTED        = NO
SUPABASE_MUTATED    = NO
PRODUCTION_TOUCHED  = NO
```

**Por qué `AGENT1_CONFIRMATIONS = 0`:** ninguna de las doce se cierra leyendo React. El frontend sólo expresa intención —un bucket llamado `chat-private`, un campo `canOpenOriginal`, una UI que dice «privado»—, y la intención no es evidencia. Las cuatro `CROSS_AGENT` son mixtas porque el frontend debe confirmar, además, **qué superficie no puede afirmar nada**; por ejemplo, que V2 no expone moderación y el documento no puede sugerir un panel.

**Por qué `BLOCKS_LEGAL_DRAFTING = 11`:** sólo `BC-12` no bloquea redacción. Que un backend rechace o no una versión caducada no cambia ninguna frase de los documentos; cambia el valor probatorio del recibo, que es asunto de switch. Las otras once deciden si una frase se puede escribir o hay que omitirla.

---

## Veredicto

`V2_PUBLIC_LAUNCH_LEGAL_BACKEND_CONFIRMATION_HANDOFF_READY`

Doce confirmaciones convertidas en comprobaciones reproducibles, con fuente de verdad declarada, resultado A y B con su significado de producto, dueño y efecto sobre la redacción y sobre el switch. Ocho se pueden ejecutar hoy con lecturas de catálogo; cuatro exigen que `photo.*` exista.

Lo más importante que produce este gate no son los doce formularios, sino **tres hallazgos que cambian lo que se puede escribir**: el bucket de avatares es público y el original no está protegido hoy (`CORRECTION-03`); el esquema guarda una edad numérica además de la atestación (`CORRECTION-01`); y existen una escalera de sanciones y un rol de moderación reales, más de lo que el paquete legal asumió (`CORRECTION-02`). Ninguna reabre una decisión del owner; las tres evitan que la primera redacción herede una frase ya sabida falsa.

Y una advertencia que ordena todo lo demás: **el repositorio no es la base de datos**. Hasta que `PREREQUISITE-00` diga qué esquema sirve al contrato V2, cualquiera de estas doce respuestas puede ser verdadera de un producto y falsa del que se lanza.

No se ejecutó ninguna consulta, no se mutó Supabase, no se tocó Producción, no se escribió código.

**Después: detenerse.**
