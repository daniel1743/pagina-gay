# V2 · REQUISITOS DEL ADMIN P0

**Modo:** `PRODUCT_DECISION / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Base:** `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED_R1.md` · `V2_ADMIN_PANEL_OWNER_DECISION_PACKAGE_R1.md`
**Apoyos:** `V2_SUPPORT_TICKETS_IMPLEMENTATION_REQUIREMENTS_R1.md` · `V2_SUPPORT_STAFF_OPERATIONS_SPEC_R1.md` · `V2_SUPPORT_STAFF_ACCEPTANCE_MATRIX_R1.md`
**Cierre de política:** `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md`

> Requisitos funcionales y de autoridad. **No** es diseño técnico: ni SQL, ni pantallas, ni endpoints, ni contratos modificados. Los nombres de capacidad son **provisionales** hasta que Agent 2 modele `staff_memberships`.

---

# 0 · Resumen

| | |
|---|---|
| Áreas | **6** (las fijadas por el owner) |
| Requisitos | **62** |
| De autoridad | **12** (`ST-01`…`ST-12`) |
| Transversales | **8** (`X-01`…`X-08`) |
| Huecos de política | **0** — cerrados en `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md` |
| Ejecutables hoy | **0** |
| Bloqueante raíz | `staff_memberships` no existe |

**Lectura en una línea:** el P0 es el conjunto mínimo de actos con los que se puede operar el producto sin escribir SQL, **todos** autorizados por membresía, **todos** con rastro y **ninguno** con acceso general a la vida privada de nadie.

---

# 1 · Alcance y límites

**Qué es:** lo que el Admin V2 debe poder hacer antes de lanzar, quién puede hacerlo y qué debe quedar registrado.

**Qué no es:** no define tablas, ni RPC, ni componentes, ni rutas, ni el JSON del contrato. No decide retención de datos nuevos, no abre capacidades y no implementa nada.

**Regla de oro:** si un requisito no se puede comprobar mirando una acción concreta y su rastro, está mal escrito.

---

# 2 · Autoridad

## 2.1 Clases de capacidad del P0

Nombres provisionales. Agent 2 los fija al modelar `staff_memberships`.

| Clase | Alcance | Quién la tiene |
|---|---|---|
| `ADMIN_MAX` | Todo lo del P0, incluida la gestión de membresías | Sólo la máxima autoridad (`AUTH-2`, `ST-03`) |
| `MODERATION_VIEW` | Ver la cola de denuncias y las sanciones vigentes | Moderación y máxima autoridad |
| `MODERATION_ACT` | Sancionar, revocar sanción, mover el estado de una denuncia | Moderación y máxima autoridad |
| `MODERATION_CONTEXT` | Abrir el contexto asociado a **una** denuncia | Moderación y máxima autoridad, por acción y con motivo |
| `CONTENT_REMOVE` | Retirar contenido público | Moderación y máxima autoridad |
| `SUPPORT_VIEW` | Ver la cola de tickets | Sólo soporte (`AUTH-3`) |
| `SUPPORT_HANDLE` | Tomar, asignar, responder, nota interna, transición operativa | Sólo soporte |
| `SUPPORT_CLOSE` | Resolver y cerrar | Sólo soporte — **no** va obligatoriamente unida a `SUPPORT_HANDLE` |
| `MODERATION_CONTEXT_REOPEN` | Volver a abrir el contexto de una denuncia ya cerrada | Máxima autoridad, por acción, con motivo y uno de los tres supuestos |
| `AUDIT_VIEW` | Leer el rastro de acciones | Máxima autoridad; moderación sólo sobre sus propios actos |

`CONTENT_REMOVE` puede acabar siendo un ámbito dentro de `MODERATION_ACT`. Es decisión de Agent 2; el requisito no cambia.

## 2.2 Clases que **no** deben existir en P0

`IDENTITY_WRITE` · `NOTIFY_BROADCAST` · `CONFIG_WRITE` · `EXPORT` · cualquier clase de observación (`OBSERVE_*`) · cualquier clase de moderación automática.

Si aparecen en el modelo de `staff_memberships`, el modelo contradice las decisiones `D-04`, `D-05`, `D-06`, `D-07`, `D-08` y `D-09`.

## 2.3 Reglas que no se negocian

1. La autoridad es una **membresía**, no un campo de perfil.
2. La máxima autoridad no se identifica por nombre visible, alias, email visible ni `profiles.role`.
3. Sólo la máxima autoridad concede y revoca; nadie se concede a sí mismo.
4. **Soporte no arrastra moderación**, y moderación no arrastra soporte.
5. Sin membresía vigente, la capacidad es `false`. **No existe rol por defecto.**

---

# 3 · Requisitos por área

## 3.1 Staff y permisos

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `ST-01` | La autoridad es una membresía con ámbito; `profiles.role` no concede nada en el estado final | `AUTH-1` | — | Un perfil con `role='admin'` sin membresía recibe `FORBIDDEN` en todas las áreas |
| `ST-02` | Ninguna decisión de acceso usa nombre visible, alias, email visible ni un email fijo en código | `AUTH-2`, cerrada #2 | — | Cambiar el email de una cuenta no cambia sus capabilities |
| `ST-03` | Sólo la máxima autoridad concede y revoca membresías | `AUTH-2`, `D-10` | `ADMIN_MAX` | Un moderador o soporte que intenta conceder recibe `FORBIDDEN` |
| `ST-04` | Nadie se concede, amplía ni revoca su propia membresía | `AUTH-2` | — | Ninguna concesión tiene emisor igual a destinatario |
| `ST-05` | La revocación surte efecto en la petición siguiente | `D-10` | — | Revocar y volver a operar devuelve `FORBIDDEN`, sin sesión con permisos previos |
| `ST-06` | Una persona puede tener dos membresías distintas, revocables por separado | `AUTH-3` | — | Revocar soporte no quita moderación y viceversa |
| `ST-07` | Toda concesión y revocación deja rastro con actor, destinatario, ámbito y motivo, **incluidos los intentos denegados** | `AUTH-2` | — | No existe concesión sin registro ni denegación sin registro |
| `ST-08` | Existe una vista de sólo lectura de quién tiene qué | `D-01` | `ADMIN_MAX` | Un moderador no la ve |
| `ST-09` | Sin membresía vigente no hay área: la falta de fila devuelve `FORBIDDEN`, no un valor por defecto | `AUTH-1` | — | Ningún usuario sin membresía obtiene capacidad por inferencia |
| `ST-10` | Antes de retirar la autoridad legacy debe existir y estar **verificado** un recovery/break-glass de la máxima autoridad que **no** se apoye en email hardcodeado, ni en `display_name`/username, ni en `profiles.role`, ni reactive la autoridad Firebase legacy; usa **identidad Auth inmutable** | `D-10` paso 4, cierre §3 | — | Existe un procedimiento probado de recuperación que no reintroduce ninguna forma de la autoridad antigua |
| `ST-11` | El break-glass queda **auditado** en cada uso, es **revocable** y tiene **recuperación documentada** | cierre §3 | — | Cada uso deja registro; revocar el mecanismo surte efecto; el procedimiento está escrito |
| `ST-12` | El break-glass es **excepcional** y **no** se convierte en acceso administrativo cotidiano | cierre §3 | — | El uso repetido se trata como incidente, no como rutina |

`ST-10`…`ST-12` no son una pantalla: son la condición para poder ejecutar el paso 4 y el paso 5 de `D-10`. Sin ellas, el corte no se hace.

## 3.2 Usuarios y sanciones

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `US-01` | Buscar a una persona por su nombre de usuario, con coincidencia suficiente para no listar el directorio entero | `D-01` | `MODERATION_VIEW` | Buscar devuelve la persona o nada; no devuelve páginas de personas |
| `US-02` | La ficha muestra el mínimo necesario: identificador, nombre de usuario, si está sancionada, motivo y vigencia | `D-02` | `MODERATION_VIEW` | La respuesta no contiene email ni campos de perfil ajenos a la moderación |
| `US-03` | Sancionar exige motivo y duración, y se valida en servidor | `D-01` | `MODERATION_ACT` | Una petición sin motivo o con duración inválida devuelve `INVALID_INPUT` |
| `US-04` | Revocar una sanción exige motivo y **no borra** el registro: lo marca revocado | `D-01` | `MODERATION_ACT` | Tras revocar, la sanción sigue siendo consultable como revocada |
| `US-05` | Reiniciar el límite de mensajes es un efecto de la sanción, no una herramienta aparte | `D-01` | `MODERATION_ACT` | No existe operación independiente de reinicio |
| `US-06` | Ninguna operación del P0 cambia email, identidad ni credenciales | `D-04` | — | No hay acción que escriba en Auth ni en el email del perfil |
| `US-07` | Ninguna operación del P0 concede un rol: la autoridad se gestiona en Staff | `AUTH-1`, cerrada #1 | — | Ninguna escritura sobre `role` |
| `US-08` | No existen operaciones en lote sobre personas | `D-01`, descarte V1 | — | No hay acción que acepte una lista de destinatarios |
| `US-09` | Una persona sancionada recibe `BLOCKED` al intentar la acción restringida | Contrato | — | El error es del conjunto cerrado y no revela el motivo interno |

## 3.3 Reportes y moderación

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `RM-01` | Existe cola de denuncias con su estado y sin contenido que no haga falta para decidir | `D-01` | `MODERATION_VIEW` | La cola no devuelve conversaciones ni datos de perfil innecesarios |
| `RM-02` | El estado de una denuncia se mueve entre los estados existentes, con validación en servidor | `D-01` | `MODERATION_ACT` | Un salto de estado no permitido devuelve `CONFLICT` |
| `RM-03` | El acceso al contexto es **por denuncia**: se abre el contexto de *esa* denuncia, no el de la persona | `D-02` | `MODERATION_CONTEXT` | Desde una denuncia no se puede llegar al historial de la persona |
| `RM-04` | Se aplica `MINIMUM_NECESSARY_CONTEXT`: sólo lo estrictamente necesario para comprender la denuncia. **No hay número universal de mensajes** | `D-02`, cierre §2 | `MODERATION_CONTEXT` | La respuesta por defecto es corta y no es la conversación entera; ampliar es un acto aparte (`RM-10`) |
| `RM-05` | La capacidad de ver contexto es **explícita**: no se hereda por ser admin ni por ver denuncias | `D-02` | `MODERATION_CONTEXT` | Tener `MODERATION_VIEW` sin `MODERATION_CONTEXT` devuelve `FORBIDDEN` al abrir |
| `RM-06` | Cada acceso al contexto se registra con actor, denuncia y motivo | `D-02` | — | Toda apertura produce un registro; no hay acceso sin rastro |
| `RM-07` | No existe navegación libre: ninguna operación lista, busca ni abre conversaciones privadas no denunciadas, **ni recorre el historial de la persona** | `D-02`, cierre §2 | — | No hay forma de abrir un hilo privado sin denuncia asociada, ni de encadenar desde la persona a sus conversaciones |
| `RM-08` | No hay moderación automática ni envío de contenido a proveedores externos | `D-05` | — | Ninguna ruta del área llama a un tercero con contenido de usuarios |
| `RM-09` | El staff no publica ni edita contenido apareciendo como usuario anónimo | `D-03` | — | Ninguna operación de escritura crea contenido con autoría anónima |
| `RM-10` | Ampliar el contexto exige **acción explícita y motivo registrado**; no ocurre por desplazamiento ni por defecto | cierre §2 | `MODERATION_CONTEXT` | Toda ampliación produce su propio registro, separado de la apertura inicial |
| `RM-11` | Cuando la denuncia pasa a **cerrado o resuelto**, el acceso al contexto **caduca** | cierre §2 | — | Tras cerrar, abrir el contexto devuelve `FORBIDDEN` — sin borrar el rastro de las lecturas anteriores |
| `RM-12` | Tras la caducidad, sólo se reabre si concurren un supuesto (**apelación**, **investigación activa** o **revisión de seguridad**) **y** `MODERATION_CONTEXT_REOPEN` | cierre §2 | `MODERATION_CONTEXT_REOPEN` | Sin capability específica devuelve `FORBIDDEN`; la capability sola no basta sin supuesto declarado |

## 3.4 Soporte y tickets

Hereda la spec cerrada de staff; aquí se fija lo que el P0 exige y nada más.

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `TK-01` | Cola de tickets con estado, categoría, urgencia y asignación; sin `email` ni alias histórico | Spec §1 | `SUPPORT_VIEW` | Los campos excluidos no aparecen ni en la serialización |
| `TK-02` | Ver el hilo y responder con el alias del equipo, nunca con el nombre del miembro | Spec §2, `R-03` | `SUPPORT_HANDLE` | El mensaje enviado no contiene identidad del miembro |
| `TK-03` | Tomar un caso o asignarlo a otro miembro vigente | Spec §2 | `SUPPORT_HANDLE` | Asignar a un id desconocido devuelve `INVALID_INPUT` |
| `TK-04` | Notas internas invisibles al usuario, sin notificación y sin cambio de estado | Spec §3 | `SUPPORT_HANDLE` | La lectura del usuario no revela la nota ni su existencia |
| `TK-05` | Resolver y cerrar, con disposición interna que el usuario nunca ve | Spec §2, §7 | `SUPPORT_CLOSE` | El usuario ve «cerrado»; `spam`, `duplicate` y similares no salen nunca |
| `TK-06` | Soporte no accede a denuncias, sanciones, contenido público ni contexto privado | `AUTH-3` | — | Con sólo `SUPPORT_*`, toda operación de moderación devuelve `FORBIDDEN` |
| `TK-07` | Sin adjuntos y sin reapertura | `OD-S3`, `OD-S4` | — | No existe campo de adjunto ni operación de reapertura |
| `TK-08` | Una acción de staff produce como máximo una notificación, con precedencia responder > resolver > cerrar | Spec §2.6 | — | Responder y resolver en el mismo acto produce una sola notificación |

## 3.5 Seguridad y auditoría

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `AD-01` | Toda acción del P0 deja registro con actor, acción, objeto, estado previo y estado posterior | `D-01`, spec §10 | — | Ninguna de las acciones del P0 carece de registro |
| `AD-02` | El registro no guarda cuerpos: ni texto de notas, ni de respuestas, ni de mensajes | Spec §10, `D-04` | — | Buscar el texto de una nota en el registro no devuelve nada |
| `AD-03` | El registro es de sólo añadir: no hay ruta que lo actualice ni lo borre | Spec §10 | — | No existe operación de modificación del rastro |
| `AD-04` | La lectura de contexto de una denuncia se registra con el mismo rigor que una sanción | `D-02` | — | Abrir contexto y sancionar dejan rastro equivalente |
| `AD-05` | El rastro no se expone a la persona usuaria, ni resumido ni como «historial» | Spec §10, `D-06` | — | Ninguna operación del cliente devuelve registros de auditoría |
| `AD-06` | La auditoría es de sólo lectura y no se puede exportar | `D-06` | `AUDIT_VIEW` | No existe acción de exportación desde la vista de auditoría |
| `AD-07` | Sin dashboard decorativo, sin herramientas de observación y sin métricas de personas | `D-07` | — | No hay panel de KPIs, ni ranking, ni historial de sala, ni asistente |

## 3.6 Operación mínima estrictamente necesaria

| ID | REQUISITO | ORIGEN | AUTORIDAD | VERIFICACIÓN |
|---|---|---|---|---|
| `OM-01` | Retirar el contenido público denunciado, dejando rastro, **siempre que exista una capacidad segura** para hacerlo. No implica acceso al historial ni a la conversación | `D-01`, cierre §1 | `CONTENT_REMOVE` | El contenido deja de ser visible, el acto queda registrado y no se gana ninguna lectura adicional |
| `OM-02` | No existe borrado por patrones, por lote ni por lista de cadenas | descarte V1 | — | No hay operación que acepte patrones ni conjuntos de mensajes |
| `OM-03` | No hay editor de límites. Antes de cualquier panel, el límite se aplica en servidor con contador no reseteable desde el navegador, y está documentado | `D-09` | — | Borrar el almacenamiento del navegador no reinicia el límite |
| `OM-04` | No hay publicidad, destacados ni eventos en el panel | `D-08` | — | No existe área de anuncios; si vuelven, será producto nuevo |
| `OM-05` | Las acciones destructivas exigen confirmación explícita y su ausencia devuelve `NOT_CONFIRMED` | Contrato | — | Ejecutar sin confirmar no destruye nada |
| `OM-06` | Las acciones destructivas son idempotentes ante reintento: un envío repetido no duplica el efecto | Contrato | — | Reintentar el mismo acto produce un solo registro y un solo efecto |

`OM-01` está **confirmado** como P0 dentro de «Operación mínima estrictamente necesaria» (cierre §1). **No se crea un módulo Chat independiente**: retirar contenido es una operación, no un área.

---

# 4 · Requisitos transversales

> **`AUDIT_IS_CROSS_CUTTING_P0_DEPENDENCY`** — registrado en `V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md` §4. Ninguna acción sensible de Usuarios, Moderación, Staff o Soporte se considera P0 completa sin su rastro. La auditoría no es el último módulo: es condición del primero.

| ID | REQUISITO | VERIFICACIÓN |
|---|---|---|
| `X-01` | **Fail-closed:** sin capacidad declarada y certificada no hay operación. El área muestra estado pendiente, nunca datos de ejemplo | Con el contrato actual, toda operación devuelve `BACKEND_NOT_READY` |
| `X-02` | **El panel no decide desde el navegador:** toda escritura se resuelve en servidor; el cliente no calcula permisos | Ninguna comprobación de autoridad vive en el cliente |
| `X-03` | **Ningún dato interno cruza al cliente:** asignación, prioridad, disposición, notas y auditoría | Ninguno de esos campos aparece en respuestas al usuario ni en notificaciones |
| `X-04` | **Sin datos personales innecesarios:** el email no se muestra ni se serializa en el panel | Buscar el email en cualquier respuesta del panel no devuelve nada |
| `X-05` | **Errores del conjunto cerrado** del contrato, sin códigos propios del panel | Toda respuesta de error usa un código existente |
| `X-06` | **Nada de la lista de exclusiones existe:** dashboard, bots, usuarios falsos, IA administrativa, feature pulse, historial indiscriminado, publicidad, exportaciones identificables, editor de límites, foro admin, cambios de Auth/email | Ninguna de esas superficies tiene operación ni ruta |
| `X-07` | **Capacidad ≠ rol:** ninguna ruta del panel se abre por rol legacy ni por ser «admin» en un campo | Un `profiles.role='admin'` sin membresía no abre nada |
| `X-08` | **Auditoría como dependencia transversal:** ninguna acción sensible se declara P0 completa sin rastro; una acción puede estar construida y no estar terminada | Cada acción de Usuarios, Moderación, Staff y Soporte tiene su registro; sin él, el área no se da por cerrada |

---

# 5 · Lo que el P0 no incluye

Por decisión del owner, no por falta de tiempo:

| Excluido | Decisión |
|---|---|
| Dashboard decorativo, KPIs, embudos | `D-07` |
| Bots, usuarios falsos, métricas artificiales | cerrada #6 |
| IA administrativa y moderación por proveedor externo | `D-05` |
| Feature pulse, ranking, historial de sala, asistente | `D-07` |
| Historial indiscriminado de conversaciones | `D-02` |
| Publicidad y canales destacados | `D-08` |
| Exportaciones identificables | `D-06` |
| Editor de límites | `D-09` |
| Foro admin legacy (publicar/editar como anónimo) | `D-03` |
| Cambios administrativos de Auth, email o identidad | `D-04` |

---

# 6 · Dependencias y orden

```
staff_memberships (Agent 2)                    ← bloqueante raíz
        │
        ├─► ST  Staff / permisos ──► concede la máxima autoridad
        │
        ├─► US  Usuarios / sanciones
        ├─► RM  Reportes / moderación
        ├─► TK  Soporte / tickets
        ├─► AD  Auditoría          ──► debe existir con la primera mutación, no después
        └─► OM  Operación mínima
                        │
                        ▼
        Corte D-10: (1) membresías → (2) owner vinculado a UUID
                    → (3) acceso verificado → (4) break-glass verificado
                    → (5) SOLO ENTONCES retirar autoridad legacy
```

**Auditoría no es el último módulo: es condición del primero.** Una sanción sin rastro es un acto sin testigo. Si `AD` no está listo cuando `US` lo está, no se abre `US`.

---

# 7 · Enmienda de contrato — registrada, no ejecutada

`capabilities.json:1119-1129` marca `adminPrototype` como `NOT_NEEDED_V2`. Con `D-01` esa entrada queda **`SUPERSEDED`** por el Admin P0 acotado de este documento.

La enmienda futura deberá: no reescribir `adminPrototype` sino marcarlo superado; agrupar por facultad y no por pantalla; separar la operación de la capacidad que la autoriza; mantener fail-closed por operación; y certificar **por área**, no el grupo entero.

**No se modifica `capabilities.json` en esta tarea.** Mientras no se enmiende, el gate responderá `BACKEND_NOT_READY` a todas las operaciones del panel: se tendría el código y no el producto.

---

# 8 · Criterios de salida

El Admin P0 está terminado cuando:

1. Los **62 requisitos** pasan con backend real y superficie real.
2. Ninguna acción del P0 puede ejecutarse sin membresía vigente, y **ninguna** se autoriza por identidad visible.
3. Toda acción —incluida cada lectura de contexto denunciado— deja rastro, y ninguna guarda cuerpos.
4. No existe una sola ruta para abrir una conversación privada sin una denuncia asociada.
5. Los diez ámbitos excluidos de §5 no existen: ni ocultos, ni en una ruta sin enlace.
6. El corte de `D-10` se ejecutó **en el orden fijado**, con `ST-10` verificado antes del paso 5.

---

# 9 · Huecos declarados

Cerrados los tres de política (`V2_ADMIN_PANEL_P0_POLICY_CLOSURE_R1.md`), lo que queda **no es política**: es sustrato, certificación y dos definiciones que este documento no puede dar solo.

| Hueco | Consecuencia |
|---|---|
| `staff_memberships` **no existe** | Los 12 requisitos de `ST` y todo el P0 están bloqueados |
| Retirada de contenido sin certificar | `OM-01` es P0 por política, pero la RPC existente no está certificada |
| Retención del registro de auditoría no definida | `OD-S2` fijó 12 meses para tickets; el rastro administrativo no tiene plazo |
| Break-glass sin diseño técnico | `ST-10`…`ST-12` cerrados en política, no implementables todavía |
| Notificación a la persona sancionada | Este paquete no decide si una sanción avisa; no se asume |
| `capabilities.json` sin enmendar | El panel no puede operar aunque se construya |

**Ya no son huecos:** cuántos mensajes son «mínimo necesario» —decidido como principio, no como constante— y si el acceso caduca al cerrar la denuncia —decidido: caduca, con excepción regulada—.

---

# 10 · Veredicto

`V2_ADMIN_PANEL_P0_REQUIREMENTS_READY` — **política cerrada:** `V2_ADMIN_PANEL_P0_POLICY_CLOSED`

62 requisitos en 6 áreas: 12 de autoridad, 42 funcionales y 8 transversales. 0 ejecutables hoy. 0 huecos de política. Bloqueante raíz: `staff_memberships`. Registro de decisiones: `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED`.

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada eliminado.
