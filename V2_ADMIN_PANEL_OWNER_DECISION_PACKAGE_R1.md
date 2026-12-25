# V2 · PAQUETE DE DECISIONES DEL OWNER — PANEL ADMIN

**Modo:** `PRODUCT_DECISION / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Fuentes:** `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md` · `V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_R1.md` · `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md`

> Documento de decisión, no de ingeniería. No se modifica frontend, backend, SQL, Supabase, Production ni el contrato. No se implementa nada y no se crean capacidades.

---

# 0 · Cómo leer este documento

> **ESTADO: RESUELTO.** Las diez decisiones están contestadas. El registro está en `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED_R1.md` y los requisitos en `V2_ADMIN_PANEL_P0_REQUIREMENTS_R1.md`. Este documento se conserva **tal como se planteó** —no se reescribe el razonamiento— y cada decisión lleva su línea `STATUS` con la resolución.

| | |
|---|---|
| Decisiones planteadas | **10** |
| Resueltas | **10** |
| Pendientes | **0** |
| De ellas, bloqueaban el lanzamiento | **3** (`D-01`, `D-02`, `D-10`) |
| Decisiones ya cerradas que **no** se volvieron a preguntar | **7** |
| Módulos en el P0 propuesto | **6** |
| Funciones legacy evaluadas | **15** |

Las 50 capacidades del inventario **no** se preguntan una a una. Doce dependían de una decisión; se han agrupado en ocho preguntas, y se han añadido dos que la auditoría dejó fuera y que sí son tuyas: la configuración operativa y el retiro de la autoridad vieja.

**Qué significa cada campo:**

- **`QUESTION`** — la pregunta, en castellano y sin tecnicismos.
- **`CONTEXT`** — lo que hoy pasa de verdad, para que la respuesta no sea a ciegas.
- **`RECOMMENDATION`** — mi recomendación, con el motivo.
- **`IF_YES` / `IF_NO`** — la consecuencia real de cada respuesta. No son simétricas: casi siempre una cuesta más que la otra.
- **`P0/P1/P2_IMPACT`** — en qué fase aterriza.
- **`LAUNCH_BLOCKER_YES_NO`** — si la respuesta **afirmativa** tiene que estar construida **antes de abrir**. No mide si la pregunta es importante, sino si frena el lanzamiento.

---

# 1 · Decisiones ya cerradas

No se preguntan. Se registran aquí para que ninguna se reabra por accidente.

| # | Decisión cerrada | Dónde aterriza |
|---|---|---|
| 1 | **`staff_memberships`** es la autoridad canónica de V2 | Requisito previo de todo el P0. No lo decide este paquete. |
| 2 | La máxima autoridad **no** se identifica por nombre visible, alias, email visible ni `profiles.role` | Sustituye a `C-48` y a `firestore.rules:54-57` |
| 3 | La máxima autoridad se asocia a **identidad Auth inmutable (UUID) + membresía máxima** | Es lo que hace posible `D-10` |
| 4 | **Soporte no implica** moderación, administración, recompensas ni configuración | Ya aplicado en la spec de staff; ningún módulo del P0 lo contradice |
| 5 | **BAÚL → DROP**, reemplazado por Personas | Desaparece también de `adminFeaturePulseService.js:5` |
| 6 | **Bots y usuarios falsos simulando actividad → DROP_LEGACY** | Ya está muerto en código (§4) |
| 7 | **Gaming y videochat legacy → DROP_LEGACY** | Fuera del panel; no afecta a las 50 capacidades |

---

# 2 · Las diez decisiones

## 2.0 Trazabilidad con la auditoría

| Auditoría | Este paquete |
|---|---|
| `OD-A1` identidad | **`D-04`** |
| `OD-A2` foro | **`D-03`** |
| `OD-A3` chat de la denuncia | **`D-02`** |
| `OD-A4` moderación IA | **`D-05`** |
| `OD-A5` historial de sala | **`D-07`** (agrupada) |
| `OD-A6` asistente | **`D-07`** (agrupada) |
| `OD-A7` publicidad | **`D-08`** |
| `OD-A8` gamificación | **`D-07`** (agrupada) |
| `OD-A9` exportar CSV | **`D-06`** |
| `OD-A10` panel sí o no | **`D-01`** |
| — | **`D-09`** configuración operativa (nueva) |
| — | **`D-10`** retirada de la autoridad V1 (nueva) |

Las tres preguntas de observación (`OD-A5`, `OD-A6`, `OD-A8`) se agrupan porque comparten la misma respuesta de producto y ninguna sostiene una operación.

---

## D-01 · ¿Hay panel el día del lanzamiento?

| | |
|---|---|
| **STATUS** | **RESUELTA — `YES_P0_MINIMAL_ADMIN`** |
| **QUESTION** | ¿Quieres que el día del lanzamiento exista un panel para atender denuncias, suspender a alguien, responder tickets y ver quién hizo qué — o prefieres abrir operando a mano contra la base de datos? |
| **CONTEXT** | Hoy las cuatro rutas del panel V1 están vivas en producción y su autoridad no la da una membresía: la da un email personal fijo escrito en las reglas del servidor (`firestore.rules:54-57`). Sin panel, cada denuncia se atiende abriendo Supabase y escribiendo a mano, y no queda rastro. |
| **RECOMMENDATION** | **Sí, un panel mínimo de seis módulos**: Usuarios/sanciones, Reportes/moderación, Soporte/tickets, Chat, Auditoría y Staff. Es el mínimo que permite operar sin depender de que una sola persona escriba SQL. Todo lo demás puede esperar. |
| **IF_YES** | Se construyen los seis módulos tras `staff_memberships`, en el orden de §3.3. Las decisiones `D-02`, `D-04`, `D-05`, `D-06`, `D-08` y `D-09` pasan a tener destino; `D-03` y `D-07` quedan fuera del P0 de todos modos. |
| **IF_NO** | Se lanza con operación manual. Consecuencias: latencia de horas por incidente, sin rastro de auditoría, y los 66 criterios `P0_REQUIRED` de la spec de soporte quedan sin quién los cumpla. `D-02` deja de ser bloqueante porque no habría dónde ejercerla. |
| **P0/P1/P2_IMPACT** | **P0** — define todo lo demás |
| **LAUNCH_BLOCKER_YES_NO** | **SÍ** |

---

## D-02 · Las conversaciones privadas de una denuncia

| | |
|---|---|
| **STATUS** | **RESUELTA — `YES_REPORT_SCOPED_CONTEXT_ONLY`** |
| **QUESTION** | Cuando alguien denuncia un chat privado, ¿puede quien modera abrir esa conversación concreta para decidir, o debe sancionar sólo con lo que el denunciante cuenta? |
| **CONTEXT** | Hoy se puede abrir, y sin límite: `C-12` usa `isAdminOrSupport` para mostrar el hilo completo, sin motivo, sin caducidad y sin registrar que alguien lo ha leído. Es la facultad más invasiva del panel. |
| **RECOMMENDATION** | **Sí, pero acotado y en P0**: sólo el hilo exacto que se denuncia, sólo mientras la denuncia esté abierta, con un motivo escrito antes de abrir y con cada lectura registrada. Nunca el historial de la persona, nunca el buscador para curiosear. |
| **IF_YES** | Hace falta una capacidad propia de lectura de contexto y auditoría de lecturas. El acto de leer entra en el mismo registro que el de sancionar. |
| **IF_NO** | La moderación queda a ciegas: se sanciona por lo que dice una parte, el mensaje abusivo sigue visible, y una denuncia falsa es indistinguible de una verdadera. Es la opción más barata de construir y la más cara de sostener. |
| **P0/P1/P2_IMPACT** | **P0** |
| **LAUNCH_BLOCKER_YES_NO** | **SÍ** |

---

## D-03 · Hablar en el foro como si fueras la comunidad

| | |
|---|---|
| **STATUS** | **RESUELTA — `NO_ANONYMOUS_STAFF_POSTING`** |
| **QUESTION** | ¿Puede alguien del equipo publicar o editar mensajes en el foro apareciendo como una persona anónima más de la comunidad? |
| **CONTEXT** | Hoy sí, y hace las dos cosas a la vez: guarda el identificador real de quien escribe y muestra «Usuario Anónimo #…» (`forumService.js:395-402` y `:490-497`). Es anónimo para quien lee y rastreable para quien administra. |
| **RECOMMENDATION** | **No.** Si hace falta un canal oficial, que sea una cuenta de sistema que se identifique como tal —«Equipo de Chactivo»—, nunca un anónimo. El foro además no está conectado en V2, así que no urge. |
| **IF_YES** | Obliga a decidir la atribución (`D-03` no puede resolverse con anonimato falso). Coste real: identidad de sistema visible, badge y una regla de moderación distinta para ella. |
| **IF_NO** | El equipo sólo borra y modera en el foro; no escribe. Se acepta que la comunidad hable sin voz institucional dentro del foro. |
| **P0/P1/P2_IMPACT** | **P1** — el foro no está en el MVP de V2 |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-04 · Cambiar la identidad de una persona

| | |
|---|---|
| **STATUS** | **RESUELTA — `NO_IDENTITY_EDIT_P0`** |
| **QUESTION** | ¿Puede el equipo cambiar el nombre de usuario o el email de una persona desde el panel? |
| **CONTEXT** | Hoy se puede, desde el navegador. El cambio de email no toca el sistema de login: a partir de ese momento el email del perfil y el de acceso dejan de coincidir (`adminService.js:271-320`). El nombre de usuario, además, vive en un índice aparte que hay que reescribir en la misma operación. |
| **RECOMMENDATION** | **No en P0.** La identidad la cambia su dueño con un flujo que actualice el acceso de verdad; el equipo sólo suspende. Si se necesita en P1: operación de servidor que actualice login y perfil a la vez, con verificación de que quien pide el email nuevo lo controla, y con rastro. |
| **IF_YES** | Entra un bloque de identidad antes del lanzamiento: capability propia, operación de servidor, verificación de titularidad del email nuevo, auditoría. Es el trabajo más delicado del panel y no es necesario para abrir. |
| **IF_NO** | Ningún módulo de identidad en P0. El índice de nombres de usuario sólo cambia por el flujo de la persona. |
| **P0/P1/P2_IMPACT** | **P1** |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-05 · Mandar el contenido de las personas a una IA externa

| | |
|---|---|
| **STATUS** | **RESUELTA — `NO_EXTERNAL_PROVIDER_P0`** |
| **QUESTION** | ¿Quieres que los mensajes y publicaciones de las personas se envíen a un proveedor de inteligencia artificial externo para detectar contenido sensible? |
| **CONTEXT** | Hoy la pestaña lo dice por escrito: «Alertas automáticas de contenido sensible detectadas por ChatGPT» (`AdminPage.jsx:3139`). En el repositorio no hay base jurídica, ni aviso a la persona, ni contrato con ese proveedor. |
| **RECOMMENDATION** | **No en P0.** Si se quiere, que sea una función propia: qué contenido sale, a quién, con qué base, informado en la política de privacidad, y con una vía que no dependa de un tercero. |
| **IF_YES** | Proyecto aparte de P1 con trabajo legal y de privacidad previo. No puede ser un efecto colateral de una pestaña. |
| **IF_NO** | Moderación por denuncia y por criterio humano, que es exactamente lo que asumen los 66 criterios de la spec de soporte. |
| **P0/P1/P2_IMPACT** | **Fuera de P0/P1** hasta que haya decisión y base |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-06 · Descargar los datos de las personas

| | |
|---|---|
| **STATUS** | **RESUELTA — `NO_IDENTIFIABLE_EXPORT_P0`** |
| **QUESTION** | ¿Se permite descargar en un fichero la lista de personas con sus datos? |
| **CONTEXT** | `C-09` vuelca la tabla a CSV desde el navegador, sin motivo y sin registro. Con cincuenta filas es una comodidad; con cincuenta mil es una exfiltración, y el fichero deja de estar bajo control en cuanto se descarga. |
| **RECOMMENDATION** | **No en P0.** Si hace falta para analizar, exportación sin identificar a nadie (agregada por día o por sala) o, si de verdad hace falta con identidad, capability propia, motivo obligatorio y registro. |
| **IF_YES** | Capability + auditoría + regla de retención del fichero. Y un problema de producto: el fichero ya no se puede borrar. |
| **IF_NO** | Analítica sin datos personales, que ya existe en Supabase (`C-42`). |
| **P0/P1/P2_IMPACT** | **P1** |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-07 · Las tres herramientas de observación

| | |
|---|---|
| **STATUS** | **RESUELTA — `DROP_OR_DEFER_OBSERVATION_TOOLS`** |
| **QUESTION** | ¿Quieres conservar alguna de las tres herramientas que sólo sirven para mirar: el historial de actividad por sala, el asistente que responde preguntas sobre los datos, y el ranking de las veinte personas más activas? |
| **CONTEXT** | Ninguna sostiene una operación. El historial registra presencia y conversación por sala (`C-43`, un servicio de 30 líneas sin rama Supabase). El asistente ya tiene su propio contrato aparte y está apagado (`C-44`). El ranking enseña a unas personas la actividad de otras (`C-29`). |
| **RECOMMENDATION** | **Ninguna.** Si alguna vuelve, en P2 y con su propia decisión de retención y privacidad. |
| **IF_YES** | Son tres proyectos, no uno: cada uno necesita su decisión sobre qué se guarda y durante cuánto tiempo. |
| **IF_NO** | El dashboard con métricas sin identidad cubre la necesidad de saber cómo va el producto. |
| **P0/P1/P2_IMPACT** | **P2** |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-08 · Publicidad destacada en el panel

| | |
|---|---|
| **STATUS** | **RESUELTA — `NO_ADVERTISING_ADMIN_P0`** |
| **QUESTION** | ¿La publicidad destacada se gestiona desde el panel, o se publica por otro medio? |
| **CONTEXT** | Ya está decidido que «destacados» es publicidad y no una función social. Lo que falta es si el panel la administra. Hoy es un CRUD con reordenación y encendido/apagado, y no hay producto publicitario aprobado. |
| **RECOMMENDATION** | **No en P0.** Cuando haya producto publicitario, en P2 y como módulo propio. |
| **IF_YES** | Se añade un módulo que depende de un producto que todavía no existe. |
| **IF_NO** | Mientras haya pocos anuncios, se cambian por despliegue o a mano. |
| **P0/P1/P2_IMPACT** | **P2** |
| **LAUNCH_BLOCKER_YES_NO** | **NO** |

---

## D-09 · Cambiar límites y textos sin desplegar

| | |
|---|---|
| **STATUS** | **RESUELTA — `SERVER_LIMITS_FIRST`** |
| **QUESTION** | ¿Necesitas poder cambiar sin publicar una versión nueva los límites de uso —invitaciones y mensajes directos al día— y los textos operativos? |
| **CONTEXT** | Hoy esos límites están escritos en el código que se envía al navegador (`limitService.js:18-22`), y los contadores viven en el almacenamiento del propio dispositivo. El propio código admite que si la base falla, ese contador «es suficiente» (`:216`, `:268`). Dos consecuencias: cambiarlo exige publicar, y borrar los datos del navegador lo reinicia — el límite hoy es una invitación, no una regla. |
| **RECOMMENDATION** | Los límites, sí, pero **como regla de servidor, no como pantalla**: eso es trabajo de backend (Agent 2), no del panel. Los textos, en P1. En P0 no hay módulo de configuración. Construir el editor antes de arreglar la aplicación sería una pantalla bonita para una regla que se salta. |
| **IF_YES** | Primero el contador en servidor; después el valor editable. Dos trabajos, en ese orden, y el primero no es del panel. |
| **IF_NO** | Los límites quedan como están: cambiar un número exige publicar, y el reinicio borrando el navegador sigue siendo posible. Aceptable con poco volumen; no deja de ser un agujero. |
| **P0/P1/P2_IMPACT** | **P1** en el panel. El refuerzo del límite en servidor es trabajo de backend y se sigue por su propia vía, no por este paquete. |
| **LAUNCH_BLOCKER_YES_NO** | **NO** — el agujero existe hoy y el panel no lo empeora |

---

## D-10 · Retirar la autoridad vieja

| | |
|---|---|
| **STATUS** | **RESUELTA — `RETIRE_LEGACY_AUTHORITY_AFTER_NEW_AUTH_VERIFIED`** |
| **QUESTION** | Al abrir V2, ¿se retira la autoridad del panel V1 —incluido el acceso máximo por email personal— o se mantiene hasta que el modelo nuevo esté probado? |
| **CONTEXT** | Hoy el acceso máximo no lo da una membresía: lo da una dirección de correo concreta escrita en las reglas del servidor (`firestore.rules:54-57`), y esa dirección está en el historial de git. Mientras siga viva, cualquier autoridad nueva convive con una puerta que no pasa por ella. |
| **RECOMMENDATION** | **Retirar en el corte, y en este orden**: (1) dar de alta la máxima autoridad en `staff_memberships`; (2) comprobar que entra y que la membresía se puede revocar; (3) quitar la regla por email y el rol en Firestore; (4) cerrar las rutas del panel V1. Nunca al revés: si se cierra primero, el día del corte no hay nadie que pueda entrar. |
| **IF_YES** | Hace falta que `staff_memberships` exista y que la máxima autoridad esté dada de alta **antes** del corte. Es un procedimiento, no una construcción nueva. |
| **IF_NO** | Conviven dos autoridades y la del panel nuevo es decorativa: la puerta vieja sigue abierta y cualquier incidente deja un rastro incompleto, porque hay acciones que no pasan por el registro nuevo. |
| **P0/P1/P2_IMPACT** | **P0** — seguridad |
| **LAUNCH_BLOCKER_YES_NO** | **SÍ** |

---

# 3 · P0 del panel: el mínimo para lanzar

## 3.1 Criterio

Un módulo entra en P0 **sólo si sin él no se puede operar el producto el día uno sin escribir SQL a mano**. Todo lo demás es P1 o P2, aunque existiera en V1 y aunque fuera popular.

`MUST_HAVE_BEFORE_LAUNCH` · `CAN_WAIT_P1` (incluye lo que va a P2) · `DROP` (no vuelve en ninguna fase).

## 3.2 Las seis áreas

### Usuarios y sanciones

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Buscar a una persona | `C-25` | `MUST_HAVE_BEFORE_LAUNCH` | El mismo buscador sirve para recompensas |
| Ver si está sancionada, por qué y hasta cuándo | `C-20`/`C-21` | `MUST_HAVE_BEFORE_LAUNCH` | Sin esto, revocar es a ciegas |
| Sancionar con motivo y duración | `C-20` | `MUST_HAVE_BEFORE_LAUNCH` | RPC ya existe en Supabase |
| Revocar una sanción con motivo | `C-21` | `MUST_HAVE_BEFORE_LAUNCH` | Ya está bien hecho: revoca, no borra |
| Reiniciar el límite de mensajes | `C-18` | `MUST_HAVE_BEFORE_LAUNCH` | Es la misma sanción, no una herramienta aparte |
| Cambiar nombre de usuario o email | `C-16`, `C-17` | `CAN_WAIT_P1` | Depende de `D-04` |
| Actualizar usuarios en lote | `C-49` | `DROP` | Escritura arbitraria sin lista blanca |
| Cambiar el rol de una persona | `C-48` | `DROP` | Sustituido por membresías |
| FAQ de sanciones dentro del panel | `C-22` | `DROP` | Es copy de producto, no herramienta |

### Reportes y moderación

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Ver la cola de denuncias con su estado | `C-10` | `MUST_HAVE_BEFORE_LAUNCH` | |
| Pasar una denuncia a revisión y a resuelta | `C-11` | `MUST_HAVE_BEFORE_LAUNCH` | RPC ya existe |
| Sancionar desde la denuncia | `C-20` | `MUST_HAVE_BEFORE_LAUNCH` | Misma acción que en Usuarios |
| Leer la conversación denunciada | `C-12` | `MUST_HAVE_BEFORE_LAUNCH` **si `D-02` = sí** | Acotada al hilo de la denuncia |
| Retirar el mensaje denunciado | RPC de borrado | `MUST_HAVE_BEFORE_LAUNCH` | Vive en el módulo de Chat |
| Alertas automáticas por IA | `C-45` | `CAN_WAIT_P1` | Depende de `D-05`; recomendado no |
| Moderar OPIN desde el panel | `C-38` | `CAN_WAIT_P1` | Se cubre con el reporte mientras el volumen sea bajo |

### Soporte y tickets

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Cola de tickets con filtros | `C-13` | `MUST_HAVE_BEFORE_LAUNCH` | Tablas ya existen; falta operación |
| Ver el hilo y responder | `C-13`, `C-15` | `MUST_HAVE_BEFORE_LAUNCH` | Respuestas rápidas adaptadas |
| Tomar el caso o asignarlo | Spec de staff §2 | `MUST_HAVE_BEFORE_LAUNCH` | No viene de V1: viene de la spec ya cerrada |
| Notas internas | Spec de staff §3 | `MUST_HAVE_BEFORE_LAUNCH` | El sustrato ya tiene `admin_notes` |
| Resolver y cerrar | `C-14` | `MUST_HAVE_BEFORE_LAUNCH` | Semántica ya redefinida en la spec |
| Adjuntos | — | `DROP` | Descartado en `OD-S3` |
| Reapertura | — | `DROP` | Descartado en `OD-S4` |

### Seguridad y auditoría

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Ver quién hizo qué, con antes y después y sin cuerpos | `C-19` + spec §6 | `MUST_HAVE_BEFORE_LAUNCH` | Sin esto, sancionar es un acto sin testigo |
| Rastro de concesiones y revocaciones de membresía | `AUTH-2` | `MUST_HAVE_BEFORE_LAUNCH` | Incluye los intentos denegados |
| Alertas por umbral | `C-03` | `CAN_WAIT_P1` | |
| Analítica, embudos, fuentes, horas | `C-01`…`C-06`, `C-42` | `CAN_WAIT_P1` | La RPC de analítica ya existe |
| Pulsos de uso por función | `C-08` | `DROP` | Ver §4 |
| Exportar CSV | `C-09` | `CAN_WAIT_P1` | Depende de `D-06` |

### Staff y permisos

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Ver quién tiene qué capacidad | — | `MUST_HAVE_BEFORE_LAUNCH` | **Sin precedente en V1**: allí la autoridad era un campo de rol |
| Conceder y revocar membresía | `C-48` (sustituido) | `MUST_HAVE_BEFORE_LAUNCH` | Sólo la máxima autoridad, con rastro |
| Identidad genérica del staff | `C-47` | `DROP` | Sólo cambia la vista y vive en el navegador |
| Permisos finos por persona | — | `CAN_WAIT_P1` | Empieza por clases de capacidad, no por excepciones |

### Configuración operativa

| Capacidad | V1 | Veredicto | Nota |
|---|---|---|---|
| Cambiar sin desplegar los límites de uso | `limitService.js:18-22` | `CAN_WAIT_P1` | Depende de `D-09`; primero el servidor |
| Textos y avisos operativos | — | `CAN_WAIT_P1` | No hay fuente de configuración en V1 |
| Eventos | `C-46` | `CAN_WAIT_P1` | Poca frecuencia; SQL a mano es aceptable |
| Publicidad destacada | `C-26`…`C-28` | `CAN_WAIT_P1` | Depende de `D-08`; recomendado P2 |
| Módulo de configuración genérico | — | `CAN_WAIT_P1` | |

## 3.3 El P0, en una línea por módulo

| Módulo | Debe permitir, y nada más |
|---|---|
| **Usuarios/sanciones** | Buscar, ver estado, sancionar, revocar |
| **Reportes/moderación** | Ver cola, mover estado, sancionar, leer el hilo denunciado |
| **Soporte/tickets** | Cola, hilo, responder, asignar, nota interna, resolver, cerrar |
| **Chat** | Retirar un mensaje público denunciado |
| **Auditoría** | Ver quién hizo qué, con antes y después |
| **Staff** | Ver, conceder y revocar membresías |

**Seis módulos. Ninguno es un dashboard.** Todos dependen de `staff_memberships`, que no existe: es el bloqueante raíz y no lo decide este paquete.

> **Actualizado por el owner:** el P0 se cierra en seis áreas con «Operación mínima estrictamente necesaria» en sexto lugar, en lugar de «Chat». El efecto sobre la retirada de contenido público está registrado en `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED_R1.md` §5.

## 3.4 Lo que queda fuera del P0 y por qué

Dashboard · OPIN · fotos · notificaciones masivas · configuración · publicidad · esencias · foro · asistente · historial de sala · ranking · moderación IA · identidad · exportaciones.

Ninguno se excluye por falta de tiempo. Se excluye porque **ninguno impide operar el día uno**, y varios añaden riesgo en vez de quitarlo: un broadcast mal enviado no se puede recoger, y una exportación no se puede deshacer.

---

# 4 · Funciones legacy

Se evalúan una a una para que ninguna entre en V2 por inercia.

| LEGACY_CAPABILITY | DECISION | REASON |
|---|---|---|
| **Bots conversacionales en salas** | `DROP` | Sólo queda `botCoordinator.js.backup`, sin un solo importador; `botProfiles` y `geminiBotService` ya no existen. Ya está muerto en código. Cerrado por el owner. |
| **Mensajes automáticos en salas (VOC)** | `DROP` | `vocService.js:1-10` es un no-op explícito: «Chactivo no genera mensajes automáticos en salas reales». Ya está muerto. |
| **Métricas artificiales (engagement boost)** | `DROP` | `engagementBoostService.js:1-6` devuelve `false` y declara que no escribe métricas artificiales. Ya está muerto. |
| **Feature pulse (pulsos de uso)** | `DROP` | `C-08`. Cuenta `baul_view` (`adminFeaturePulseService.js:5`) — y BAÚL está fuera — y OPIN. Lo que hace falta de verdad (analítica agregada) ya existe en Supabase. Cambia de `REBUILD_FOR_SUPABASE` a `DROP`: la auditoría la veía reconstruible, el owner la sitúa en legacy. |
| **Historial de sala** | `DECIDE — D-07` | `C-43`, servicio de 30 líneas sin rama Supabase. Registra presencia y conversación por sala. Recomendación: no. |
| **Asistente admin** | `DECIDE — D-07` | `C-44`. Ya tiene contrato propio y está apagado. Recomendación: fuera del panel. |
| **Moderación IA (ChatGPT)** | `DECIDE — D-05` | `C-45`, `S-10`. Envía contenido de personas a un tercero sin base registrada. Recomendación: no en P0. |
| **Foro admin: publicar o editar como anónimo** | `DECIDE — D-03` | `C-31`, `C-32`, `C-35`, `C-36`, `S-07`. Autoría falsa: guarda el staff y muestra anónimo. Recomendación: `DROP`. |
| **OPIN admin legacy** | `DROP` | `C-38`: el staff publica en el feed como si fuera un usuario. Misma falsificación de autoría que el foro, y `opinService` (1662 líneas) no tiene ni una rama Supabase. Si algún día hay voz oficial, será una cuenta de sistema (`D-03`), no esta herramienta. |
| **Identidad: cambiar username/email** | `DECIDE — D-04` | `C-16`, `C-17`. Escritura desde el navegador; el email no toca el login (`S-04`). Recomendación: no en P0. |
| **Identidad: rol, alias genérico y lote** | `DROP` | `C-47`, `C-48`, `C-49`. Rol en documento sin segunda aprobación, alias en `localStorage`, campos arbitrarios sobre N usuarios. Las tres contradicen las decisiones cerradas 1, 2 y 4. |
| **Canales destacados / publicidad vieja** | `DECIDE — D-08` | `C-26`, `C-27`, `C-28`. Cambia la apariencia del producto y no hay producto publicitario aprobado. Recomendación: P2. |
| **Bienvenida retroactiva a todos** | `DROP` | `C-40`, `systemNotificationsService.js:546-556`. Campaña de lanzamiento guardada como herramienta permanente, irreversible. |
| **Limpieza por patrones hardcodeados** | `DROP` | `C-50`, `AdminCleanup.jsx:5-33`. 26 cadenas de un incidente concreto y salas fijas. Borra desde el navegador. |
| **FAQ de sanciones dentro del panel** | `DROP` | `C-22`. Copy de producto en una pestaña de administración. |

**Ya cerradas por el owner y fuera de esta tabla, porque no son capacidades de panel:** BAÚL (`DROP`, sustituido por Personas), bots y usuarios falsos (`DROP_LEGACY`), gaming y videochat legacy (`DROP_LEGACY`).

**Nota de método:** dos filas cambian la clasificación de la auditoría. `C-08` pasa de `REBUILD_FOR_SUPABASE` a `DROP`, y `C-38` de `REBUILD_FOR_SUPABASE` a `DROP`. No es una corrección silenciosa: ambas dependen de productos que ya están fuera o de una autoría que se descarta, y se señalan para que el cambio quede registrado.

---

# 5 · Contradicción de contrato

## 5.1 El hecho

`v2-integration/approved/src/contracts/capabilities.json:1119-1129` declara:

> `adminPrototype` → `NOT_NEEDED_V2`, con `phase: "Outside current MVP"`.

La auditoría demuestra lo contrario para un subconjunto: **seis módulos son necesarios el día del lanzamiento**. No es un desacuerdo de énfasis; es una entrada del contrato que hoy dice «esto no hace falta» sobre algo que sin ello no se puede operar.

**No se modifica.** `capabilities.json` queda intacto en esta tarea.

## 5.2 Enmienda conceptual que deberá hacerse después de tus respuestas

No es JSON todavía. Es la forma que la enmienda tendrá que respetar:

1. **`adminPrototype` no se reescribe.** Queda como registro del artefacto V1 y se marca superado. Reescribirlo borraría la historia de lo que V1 fue.
2. **Grupo nuevo, por facultad y no por pantalla.** Una pantalla no es una capacidad: `Usuarios` y `Sanciones` son dos facultades que pueden vivir en la misma pantalla. El grupo se organiza por lo que se puede hacer, no por dónde se hace clic.
3. **Quién y qué, separados.** La operación («sancionar») y la capacidad que la autoriza («moderar») son ejes distintos en el contrato. Si se funden, el aislamiento de soporte (`AUTH-3`) no se puede expresar.
4. **Nada se marca disponible por existir.** Sigue fail-closed: cada operación nace `BACKEND_NOT_READY` y sólo cambia con certificación y evidencia. Tener la RPC en Supabase no basta.
5. **El grupo no se abre entero.** Se certifica por módulo, en el orden de §3.3, para que el panel pueda existir a medias sin fingir que está terminado.

## 5.3 Secuencia

Tus 10 respuestas → borrador de enmienda → modelo `staff_memberships` (Agent 2) → certificación por módulo → construcción.

## 5.4 Si no se enmienda

El panel V2 no puede existir **aunque se implemente**: el gate respondería `BACKEND_NOT_READY` a todas sus operaciones, por diseño. Se tendría el código y no el producto. Por eso la enmienda es requisito del P0 y no una mejora posterior.

---

# 6 · Qué cambia según lo que respondas

> **Registro histórico.** Las diez respuestas coincidieron con la recomendación; esta tabla queda como constancia de lo que se habría perdido en el otro caso, no como estado actual.

La columna central dice la respuesta **distinta de la recomendada** y lo que cuesta.

| Decisión | Si respondes lo no recomendado | Qué se cae del alcance |
|---|---|---|
| `D-01` (recomendado: sí) | **No hay panel en P0** | Los otros cinco módulos P0, y la spec de soporte queda sin quien la cumpla |
| `D-02` (recomendado: sí, acotado) | **Moderación a ciegas** | Se puede sancionar sin contexto; no se puede detectar una denuncia falsa |
| `D-03` (recomendado: no) | **Sí: el staff publica como anónimo** | Entra un bloque de identidad de sistema antes del lanzamiento; el anonimato deja de ser creíble para quien lo lea |
| `D-04` (recomendado: no en P0) | **Sí: identidad editable por staff** | Entra un bloque de identidad en P0, con verificación del email nuevo y auditoría |
| `D-05` (recomendado: no) | **Sí: proveedor externo** | Proyecto de P1 con trabajo legal y de privacidad previo |
| `D-06` (recomendado: no en P0) | **Sí: exportar con identidad** | Capability propia, motivo obligatorio, registro y regla de retención del fichero |
| `D-07` (recomendado: ninguna) | **Se conserva alguna** | Tres decisiones de privacidad y retención, una por herramienta |
| `D-08` (recomendado: no en P0) | **Sí: publicidad en el panel** | Módulo que depende de un producto publicitario que aún no existe |
| `D-09` (recomendado: servidor primero) | **Editor de límites ya** | Una pantalla para una regla que hoy se salta borrando el navegador |
| `D-10` (recomendado: sí, en orden) | **No se retira** | El panel nuevo queda decorativo y la auditoría, incompleta |

---

# 7 · Decisiones

`OWNER_DECISIONS_REQUIRED = 0`

`OWNER_DECISIONS_RESOLVED = 10`

1. ¿Hay panel el día del lanzamiento, o se abre operando a mano contra la base de datos? → **SÍ** · `YES_P0_MINIMAL_ADMIN`
2. ¿Quien modera puede abrir la conversación privada concreta que se denuncia, o debe decidir sólo con lo que cuenta el denunciante? → **SÍ, ACOTADO A LA DENUNCIA** · `YES_REPORT_SCOPED_CONTEXT_ONLY`
3. ¿Puede alguien del equipo publicar o editar en el foro apareciendo como una persona anónima de la comunidad? → **NO** · `NO_ANONYMOUS_STAFF_POSTING`
4. ¿Puede el equipo cambiar el nombre de usuario o el email de una persona desde el panel? → **NO EN P0** · `NO_IDENTITY_EDIT_P0`
5. ¿Se envía el contenido de las personas a un proveedor de IA externo para detectar lo sensible? → **NO EN P0** · `NO_EXTERNAL_PROVIDER_P0`
6. ¿Se permite descargar en un fichero la lista de personas con sus datos? → **NO EN P0** · `NO_IDENTIFIABLE_EXPORT_P0`
7. ¿Se conserva alguna de las tres herramientas de observación: historial por sala, asistente o ranking? → **NINGUNA** · `DROP_OR_DEFER_OBSERVATION_TOOLS`
8. ¿La publicidad destacada se gestiona desde el panel? → **NO EN P0** · `NO_ADVERTISING_ADMIN_P0`
9. ¿Necesitas cambiar límites y textos sin publicar una versión nueva? → **SERVIDOR PRIMERO; EDITOR EN P1** · `SERVER_LIMITS_FIRST`
10. Al abrir V2, ¿se retira la autoridad del panel V1, incluido el acceso máximo por email personal? → **SÍ, DESPUÉS DE VERIFICAR LA NUEVA** · `RETIRE_LEGACY_AUTHORITY_AFTER_NEW_AUTH_VERIFIED`

---

**Veredicto:** `V2_ADMIN_PANEL_OWNER_DECISION_PACKAGE_READY` — **superado por `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED`** (10 de 10 resueltas).

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada eliminado.
