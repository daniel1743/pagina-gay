# CHACTIVO V2 — R1 B01 Runtime Fixture Preflight

Owner: Daniel. Encargo `CHACTIVO_V2_R1_B01_RUNTIME_COMPLETION`, fase `R1_B01`, modo `EPHEMERAL_RUNTIME_QA_REVIEW`. Fecha: **22-10-2026, America/Santiago**. Proyecto: **uvggszuvxdrdbaaedqyr**. Trabajo ejecutado: **STAGE 1 READ ONLY**, sin insertar fixtures ni ejecutar la matriz.

## 1. Resultado

**B01_RUNTIME_FIXTURE_PLAN_BLOCKED.** El estado fresco confirma que el grafo de fixtures solicitado no puede construirse con UUID sintéticos sin filas correspondientes en `auth.users`. Las claves son obligatorias, validadas y **NOT DEFERRABLE**. Simular `auth.uid()` mediante settings de request no crea esas filas ni evita las claves foráneas. Un ROLLBACK posterior no permite superar un constraint que se comprueba al terminar el INSERT.

El encargo prohíbe crear cuentas Auth y reutilizar IDs/perfiles reales. No se propone desactivar triggers, cambiar `session_replication_role`, modificar constraints, sustituir tablas o alterar la función para superar ese límite. La condición `required fixture shape cannot be safely synthesized` del pedido activa STOP antes de cualquier inserción.

**B01 sigue aplicado y su postestado coincide con el certificado. Runtime sigue PARTIAL.** Esta revisión no observa un fallo nuevo de B01: identifica la imposibilidad del método de prueba solicitado bajo estas restricciones. No se emiten `B01_RUNTIME_FIXTURE_PLAN_SAFE`, `READY_FOR_EXPLICIT_RUNTIME_FIXTURE_AUTHORIZATION`, `B01_RUNTIME_PASS`, `R1_B01_COMPLETE` ni `READY_FOR_R2_REVIEW`. No corresponde pedir autorización para ejecutar este plan bloqueado.

## 2. Captura actual y canal

Se confirmó el recurso HTTPS del proyecto exacto: id/ref `uvggszuvxdrdbaaedqyr`, host `db.uvggszuvxdrdbaaedqyr.supabase.co`, HTTP 200. Se reutilizó la autenticación existente de Supabase CLI únicamente en memoria, sin exportar credenciales. TLS validado y redirects rechazados.

Se envió **un único SELECT de metadatos** al endpoint oficial `POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query/read-only`; HTTP **201**. No se usó el endpoint de escritura, la conexión vinculada de CLI ni una ruta que cree roles. [Supabase: consultas de solo lectura](https://supabase.com/docs/reference/api/v1-read-only-query).

| Control | Resultado observado |
| --- | --- |
| Timestamp PostgreSQL | **2026-10-22T19:13:34.801099Z**, 16:13:34.801099 Chile |
| Database / versión | postgres / 170006 |
| current_user / session_user | supabase_read_only_user / supabase_read_only_user |
| transaction_read_only / aislamiento | on / read committed; un solo snapshot de statement |
| session_replication_role observado | origin; no se cambió |
| Respuesta cruda | 176.069 bytes; JSON válido; footer completed=true |
| Tablas raíz / cierre FK | 4 / 6: las cuatro solicitadas, profiles y auth.users |
| Funciones / triggers capturados | 22 / 265; incluye triggers internos de integridad referencial y triggers public, no 265 hooks externos |
| Filas de negocio / cuentas leídas | **0 / 0**; sólo definiciones y metadatos, sin valores de auth.users |

SQL enviado SHA-256: `2a74dcbee90b698f60d0f0acf3999157fc62a4bc4097a1a2a5d33a5b7c625894`. Respuesta API cruda SHA-256: `c628507e211856405d6f5d05826afbf8952e20d25f8f103630cd5ea4861106de`. No se reutiliza AF2 como captura actual ni se afirma drift global cero.

## 3. Constraints y forma requerida

| Tabla / constraint actual | Referencia obligatoria | Efecto sobre el diseño |
| --- | --- | --- |
| conversations / conversations_created_by_fkey | created_by NOT NULL → auth.users(id) | H y H2 necesitan creador Auth existente. |
| conversation_members / conversation_members_user_id_fkey | user_id NOT NULL → auth.users(id) | A, B, C y L necesitan filas Auth existentes. left_at no exime la FK. |
| private_messages / private_messages_author_id_fkey | author_id NOT NULL → auth.users(id) | El mensaje sintético también necesita autor Auth existente. |
| private_messages / private_messages_sender_id_fkey | sender_id NOT NULL → profiles(id) | Se necesita perfil canónico para el remitente. |
| private_message_receipts / private_message_receipts_user_id_fkey | user_id NOT NULL → profiles(id) | Se necesita perfil para el destinatario. |
| profiles / profiles_id_fkey | id NOT NULL → auth.users(id) | Insertar sólo perfiles sintéticos tampoco resuelve el problema. |

Las **seis FK** anteriores están validadas, `deferrable=false`, `deferred=false`. Las demás FK entre conversación, membresías, mensajes y receipts obligan además a respetar ese orden de padres. Ni un orden de INSERT distinto ni `SET CONSTRAINTS ALL DEFERRED` puede posponer las FK NOT DEFERRABLE. [PostgreSQL 17: SET CONSTRAINTS](https://www.postgresql.org/docs/17/sql-set-constraints.html).

Se revisaron las **43 columnas**, defaults, checks, índices y constraints de las cuatro tablas:

| Tabla | Columnas | Requisitos relevantes para una prueba futura |
| --- | --- | --- |
| conversations | 14 | UUID id, created_by; conversation_type private/group; title NULL o máximo 80; defaults private/direct, active y timestamps. |
| conversation_members | 7 | conversation_id y user_id; member_role owner/member; joined_at y muted con default; left_at nullable permite representar L sólo si existe su identidad referenciada. |
| private_messages | 18 | id, conversation_id, author_id, sender_id y content; contenido 1..2000; message_type y status con CHECK; media JSONB y timestamps con default. |
| private_message_receipts | 4 | private_message_id y user_id; read_at exige delivered_at no NULL. |

No hay columnas generated o identity en esas cuatro tablas. Sus defaults usan UUID, literales y timestamps; no se observa `nextval`/`setval`. No hay reglas de reescritura adjuntas en las seis relaciones capturadas. No se consultó el valor de secuencias. Los cambios de secuencia no se deshacen con rollback; por eso una futura prueba debe revisar también cualquier camino añadido de auditoría. [PostgreSQL 17: secuencias](https://www.postgresql.org/docs/17/functions-sequence.html).

## 4. Triggers, red, notificaciones y publicación

Las cuatro tablas raíz tienen **32 triggers: 30 internos de FK y dos de aplicación**. Los internos se identificaron mediante sus definiciones, función `internal` y símbolos RI de PostgreSQL; no tienen cuerpo PL/pgSQL inspeccionable. Los dos de aplicación son:

| Trigger | Evento | Cuerpo comprobado |
| --- | --- | --- |
| conversations_set_updated_at | BEFORE UPDATE | public.set_updated_at() asigna new.updated_at y devuelve NEW. |
| private_messages_set_updated_at | BEFORE UPDATE | La misma función, sin otras escrituras o llamadas de red. |

**No hay trigger de aplicación para INSERT en las cuatro tablas raíz.** Se capturó y revisó la definición completa de `set_updated_at()`, además de las funciones públicas y funciones de triggers del alcance ampliado. Se inventariaron los triggers de public y del cierre FK, incluido el alta de perfil en auth.users; crear Auth sigue prohibido y no se propone como parte del diseño.

No aparecen extensiones instaladas `pg_net`, `http` o `dblink`, ni rutinas en `net`, `http` o `supabase_functions` o con los nombres de webhook/HTTP buscados. Tampoco se encontraron llamadas de red, webhook o endpoint Edge en los cuerpos capturados. No se observa un Database Webhook adjunto a las cuatro tablas. Los webhooks de base de datos de Supabase se implementan mediante triggers, por lo que se inspeccionó esa superficie concreta. [Supabase: Database Webhooks](https://supabase.com/docs/guides/database/webhooks).

No se observa un trigger raíz que escriba notificaciones, audit_events, secuencias o analytics. **Sí existen productores de notifications en send_private_request, respond_private_request y send_private_message**, detectados en sus cuerpos; no se invocaron ni se usan como mecanismo de fixtures. Un nombre de RPC no se trata como lectura inocua.

Realtime: `private_messages` y `private_message_receipts` pertenecen a `supabase_realtime`, sin row_filter. Sus replica identity son respectivamente default y full. `conversations` y `conversation_members` no están publicadas en el inventario actual. Publicación no certifica entrega, permisos o ausencia de consumidores externos; no se abrieron listeners ni se generaron eventos de prueba.

**Límite de la revisión:** no se inspeccionó configuración desplegada de Edge Functions, consumidores externos, log drains o analytics fuera del catálogo. No se certifica ausencia global de efectos externos ni se declara seguro el rollback por encontrar cero hooks en estas tablas. El bloqueo FK es suficiente e independiente para detener el plan; no se amplía esta fase a una auditoría de infraestructura ajena al fixture imposible.

## 5. Identidad SQL y alcance real de RLS

`auth.uid()` actual obtiene el UUID de `request.jwt.claim.sub` o de `request.jwt.claims`; su cuerpo no exige consultar auth.users. Esto permite diseñar un contexto SQL de UID sintético, **pero no materializar las membresías que la función necesita**. No se estableció ese contexto ni se ejecutó una prueba de actor en esta fase. No se emitieron JWT, crearon sesiones o usaron postgres/service_role como sustitutos de actores.

Las cuatro tablas conservan owner postgres, RLS=true y FORCE=false. authenticated y anon no son superuser ni BYPASSRLS. Un ensayo futuro debe comprobar current_user, auth.uid(), esos atributos y las lecturas con RLS normal; claims SQL no equivalen a un transporte Auth/JWT real.

Las 17 policies capturadas siguen siendo permisivas. Los caminos solicitados de dos UUID conviven con policies OR que llaman a la sobrecarga de un UUID y con ramas de propietario/usuario propio. **Una lectura permitida no demuestra que se haya evaluado específicamente la policy member_select**, porque el optimizador puede resolver la autorización mediante otra rama. Las lecturas deben comprobar la composición real, junto con pruebas directas separadas del helper. [PostgreSQL 17: combinación de policies](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

La sobrecarga de un UUID sigue sin comprobar left_at: un L retirado puede obtener true por esa firma y conservar lecturas mediante las ramas legacy. En particular, la policy propia de conversation_members puede mostrarle su fila; receipts también tiene una rama de user_id propio. No se debe convertir el respeto de left_at del helper de dos UUID en una afirmación de denegación global a retirados. **SEPARATE_DEBT**, sin cambio de helper o policies dentro de B01.

## 6. Diseño preparado y estado B01

En evidencia privada se generaron UUID aleatorios únicamente locales para A/B/C/L/X, H/H2, conversación inexistente, mensaje y receipt. No se compararon contra filas reales ni se enviaron a Supabase. El diseño conserva H con A/B activos y L retirado, H2 con C activo, X sin membresía y mensaje/receipt propios del grafo sintético. Se registra como **DESIGN_ONLY_NOT_EXECUTABLE**, con las FK insatisfechas explícitas.

La matriz preparada tiene **12 casos, todos NOT EXECUTED**: A→A/B en H y B→A=true; A→L/X, C→A/B, L→A/B y A→C en H2=false; hilo inexistente=false; anon=EXECUTE denegado. Incluye los cuatro caminos policy solicitados y la advertencia de composición anterior. No se preparó ni entregó un script de INSERT que sólo pudiera funcionar desactivando controles o creando identidades prohibidas. El SQL ejecutable entregado es exclusivamente la captura SELECT de metadatos.

La secuencia BEGIN/timeouts/fixtures/actores/resultados/ROLLBACK y las comprobaciones posteriores quedan como **especificación condicionada**, sin ejecución autorizada o ensayada. Si alguna vez se presenta otro diseño seguro, debe manejar la denegación esperada de anon dentro de una subtransacción, impedir COMMIT y verificar luego UUID ausentes y postestado B01 independiente. Comparar conteos globales requeriría una ventana controlada o explicar escrituras concurrentes; contar filas no sustituye buscar los IDs de fixtures. Aquí no se insertó ni se hizo rollback de fixtures, por lo que no existe recibo post-rollback que inventar.

| Postestado fresco B01 | Resultado |
| --- | --- |
| Definición exacta SHA-256 | `10ef68ad693dd50670b5c05adc00d6dce6ecf5d73409f0a7138607530d8f48bc` |
| prosrc exacto SHA-256 | `5fef916d3975694a092bfd2335833fb3164562213c31c7142e487d55d938e5f6` |
| Modo / owner / search_path | SECURITY DEFINER / postgres / public, pg_temp |
| ACL cruda | postgres=X/postgres; authenticated=X/postgres; service_role=X/postgres |
| EXECUTE efectivo | anon=false; authenticated=true; service_role=true |
| Sobrecarga un UUID SHA-256 | `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da` |

**Coincide con el postestado aplicado.** No se reaplicó ni revirtió B01. Las nueve comprobaciones runtime del [informe de apply](CHACTIVO_V2_R1_B01_APPLY_REPORT.md) siguen siendo evidencia histórica parcial; no se suman como pruebas nuevas de esta fase.

## 7. Evidencia y preservación

Directorio privado: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r1-b01-runtime-preflight-20261022/`.

- `project-verification.json`, recibos API y respuesta cruda de catálogo.
- `capture-fixture-metadata.sql`, `fresh-fixture-catalog.json` y `catalog-definition-hashes.json`.
- `blocking-foreign-keys.json`, `side-effect-analysis.json` y `function-side-effect-markers.json`.
- `fixture-design-BLOCKED.json`, `runtime-matrix-NOT-EXECUTED.json` y `b01-poststate-check.json`.
- Inventarios del workspace, revisión de preservación, escaneo de patrones y hashes de evidencia.

Se inventariaron **1.763 archivos preexistentes**, excluyendo .git, dependencias y salidas declaradas de build. La comprobación final conserva sus hashes y ubicación; no hubo modificación o eliminación preexistente. **Única adición al workspace por esta tarea: este informe.** Se preservaron también los archivos del carril push-architecture, sin intervenir en ellos. No hubo reset, stash, limpieza, commit o push, ni cambios en frontend, contratos o capabilities. No corresponde repetir build/tests frontend por este análisis de catálogo.

## 8. Cierre y continuación

Contadores de esta fase: **GET proyecto=1; SELECT remoto de metadatos=1; filas de negocio leídas=0; fixtures insertados=0; matriz runtime ejecutada=0; DDL/DML/GRANT/REVOKE=0; B01 apply/rollback=0; Auth cuentas/sesiones/JWT=0; RPC negocio=0; cambios policies/helper un UUID/R2=0; frontend/Auth/Storage/Realtime/deploy/DNS/commit/push=0.** No se emiten certificaciones de backend, privados o producción.

Para completar la cobertura sin reutilizar usuarios reales ni crear cuentas Auth en producción, la alternativa a preparar por separado es **un entorno PostgreSQL de pruebas aislado**, con definiciones, roles, FK, triggers y policies reproducidos y referenciados por hash, donde las identidades de prueba no sean cuentas del proyecto productivo. Esa preparación no se ejecutó aquí. Su evidencia SQL debe distinguirse de pruebas posteriores de transporte Auth/JWT real; no certifica automáticamente producción ni resuelve las policies legacy.

La autorización actual no permite modificar las premisas para habilitar el ensayo. No se pide aprobar una inserción incompatible con ellas. R1 conserva runtime parcial y **R2 no se inicia**. G-CATALOG permanece cerrado para AF2; esta captura agrega evidencia acotada actual sin reabrirlo.

**Estado emitido: B01_RUNTIME_FIXTURE_PLAN_BLOCKED.**
