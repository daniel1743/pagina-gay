# V2 · REGISTRO CANÓNICO DE DECISIONES QUE AÚN REQUIEREN AL OWNER (R1)

**Gate:** `V2_OWNER_DECISIONS_REMAINING_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / GOVERNANCE / OWNER DECISIONS
**Modo:** `DOCUMENTATION ONLY` · `READ_ONLY FIRST` · `NO_IMPLEMENTATION`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Frontend canónico:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Naturaleza:** registro y clasificación. **No decide nada, no reabre nada, no crea decisiones.**

```
OWNER_PENDING_REAL          = 7
OWNER_CLOSED_TOTAL          = 67
FALSE_PENDING_FOUND         = 7
ENGINEERING_ONLY            = 4
LEGAL_COUNSEL_PENDING       = 5
OWNER_DATA_REQUIRED         = 3
AUTHORIZATION_REQUIRED      = 2
P0_OWNER_DECISIONS          = 0

NO SQL. NO backend. NO Production. NO deploy. NO código de runtime.
DECISIONES TOMADAS POR EL AGENTE = 0
DECISIONES CERRADAS REABIERTAS   = 0
```

> **Lo que este documento corrige de la conversación anterior.** El packet
> `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1` contaba 7 pendientes y 3
> correcciones de copy abiertas (`B07`, `B15`, `B19`). Esas tres se cerraron hoy
> (`V2_LANDING_ASSISTANT_COPY_FINALIZATION_R1`). Nada más cambió en la cola: los 7
> pendientes siguen siendo los mismos, y este packet los vuelve a medir uno a uno
> en lugar de heredarlos.

---

# §0 · Método y fuentes auditadas

## 0.1 · La regla que se aplica a cada candidata

Una decisión se cuenta como **PENDIENTE** sólo si cumple las cuatro condiciones:

1. depende del **owner o de producto**, no de ingeniería;
2. **no** existe una decisión anterior que ya la conteste;
3. ingeniería **no puede derivarla** técnicamente;
4. no está bloqueada **sólo** porque la feature no exista.

Todo lo que falle una condición sale de la cola y se clasifica con nombre propio
(§C–§H). **Ninguna decisión nueva se ha creado.**

## 0.2 · Fuentes cruzadas

| Fuente | Qué aporta | Estado |
|---|---|---|
| `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1.md` | `P-01..03`, `S-01`, `PW-01`, `AS-01/02`, y el censo de marcadores vencidos | vigente, re-medido |
| `V2_PRESENCE_OWNER_DECISION_PACKET_R1.md` | las 3 de Presencia, sin tocar | **vigente** |
| `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md` | `S-01` | **vigente** |
| `V2_SUPPORT_NOVEDADES_PWA_ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md` | `PW-01` (`:55`) y dos duplicados de `S-01` (`:46`, `:47`) | vigente |
| `ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md` | `AS-01` | vigente |
| `ASSISTANT_PROVIDER_SELECTION_DECISION_R1.md` | `AS-02` | vigente |
| `V2_LANDING_ASSISTANT_OWNER_DECISION_PACKET_R1.md` + `..._CANONICAL_ANSWERS_R1.md` §F | `B07`, `B15`, `B19` **cerradas hoy**; 7 `HELD` | **cerrado** |
| `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` · `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md` | 8 cerradas + 3 datos | vigente |
| `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md` · `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md` | `D-ACCDEL-01/02`, `D-PRIV-01`, `D-ACCDEL-03` | vigente |
| `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md` | `D-MOD-01..07` = `OWNER_APPROVED` | vigente |
| `V2_PHOTO_UPLOAD_QA_IMPLEMENTATION_PLAN_R1.md` + `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql` | `D-PHOTO-DERIV-01`, C1/C2 | vigente |
| `V2_P0_PHOTO_PRIVACY_REVEAL_QA_BEHAVIORAL_CERTIFICATION_R1.md` | precedente de autorización de identidades | vigente |
| `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1.md` + `V2_MASTER_AUDIT_RECONCILIATION_R1.md` (auditoría **VERDE**) | `D-IDENTITY-PROVIDER` y `FALSE_OWNER_PENDING_COUNT = 2` | vigente |
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md` | las 4 filas `OWNER_DECISION_PENDING` del registro maestro | vigente, 4 filas = 0 decisiones |

## 0.3 · Las clases, definidas antes de usarlas

| Clase | Qué es | Quién resuelve |
|---|---|---|
| `OWNER_PENDING` | Dos o más comportamientos vivos e incompatibles, sin decisión previa | **Daniel** |
| `OWNER_CLOSED` | Ya decidido. Se cita para que no se reabra | nadie |
| `ENGINEERING_ONLY` | La elección es *cómo*, no *qué*; no cambia comportamiento visible ni política | ingeniería |
| `LEGAL_COUNSEL` | Depende de una norma, no de una preferencia | revisión jurídica |
| `OWNER_DATA_REQUIRED` | No hay opciones: son hechos que sólo el owner tiene | **Daniel, como dato** |
| `AUTHORIZATION_REQUIRED` | Hay que autorizar una **ejecución** ya escrita y acotada | **Daniel, con una palabra** |
| `FEATURE_DEPENDENCY` | La pregunta no se puede contestar porque la feature no existe | nadie, todavía |
| `SUPERSEDED` | La pregunta la resolvió una implementación o una decisión posterior | nadie |
| `FALSE_PENDING` | No es una decisión del owner y aun así se ha contado como tal | nadie |

---

# §A · `OWNER_CLOSED_TOTAL = 67`

Sólo se cuentan los IDs **enumerables** en el repositorio. Las familias cuya
cardinalidad el repositorio no fija (`US-*`, `RM-*`, `TK-*`, `AD-*`, `OM-*`, y los
`D-01…D-10` del spec de staff, que es otro espacio de nombres) **no se cuentan**:
contarlas sería inventar el número.

| Familia | IDs | n |
|---|---|---|
| Legal | `D-01`, `D-02`, `D-07`, `D-LEG-01`, `D-LEG-02`, `D-LEG-03`, `D-LEG-04`, `D-LEG-05` | 8 |
| Moderación y staff | `D-MOD-01`…`D-MOD-07` | 7 |
| Baja de cuenta y privacidad | `D-ACCDEL-01`, `D-ACCDEL-02`, `D-PRIV-01` | 3 |
| Soporte | `D-SUP-01`, `D-SUP-02` | 2 |
| PWA | `D-PWA-01` | 1 |
| Lanzamiento | `D-LAUNCH-01`…`D-LAUNCH-05` | 5 |
| Asistente · copy | `D-PC-01 = C`, `D-PC-02 = A`, `D-PC-03 = A`, `B07`, `B15`, `B19` (enrutada) | 6 |
| Asistente · infraestructura | `DEC-INFRA-01 = RESOLVED_VERCEL` | 1 |
| Identidad | `D-IDENTITY-PROVIDER = SUPABASE` | 1 |
| Foto | `D-PHOTO-SELF-01` | 1 |
| OPIN / Esencias | `D-OPIN-LEG-01..05`, `-PII-01`, `-CUTOFF-01`, `D-ES-01..06` | 13 |
| Cookies | `ESSENTIAL_ONLY` | 1 |
| Auth | `AUTH-1`, `AUTH-2`, `AUTH-3` | 3 |
| Sustrato | `X-1`, `X-2`, `X-4` | 3 |
| Spec de staff | `ST-01`…`ST-12` | 12 |
| **Total enumerado** | | **67** |

```
CLOSED_DECISIONS_REOPENED = 0
```

---

# §B · Las 7 decisiones que sí requieren al owner

Formato del encargo: `ID · QUESTION · A · B · C · RECOMMENDATION · WHY ·
WHAT IT BLOCKS · DEFAULT_IF_UNDECIDED`. Máximo 10 líneas cada una. **Ninguna se ha
elegido.** La recomendación no vincula.

**Propiedad común a las siete:** el `DEFAULT_IF_UNDECIDED` es lo que el producto ya
hace hoy, y es seguro porque todas estas features están **apagadas o cerradas**
(`presence`, asistente) o ya implementadas en su forma recomendada (`S-01`).

## B.1 · Presencia (3)

```
P-02 · Presencia · ¿global agregada o estricta por sala?
QUESTION  presence_join(p_room_id, …) exige sala; person_card agrega cualquier lease vivo sin mirar la sala
A         Agregación global de leases de sala → /ahora lista a quien esté en alguna sala (0 SQL: ya es el comportamiento)
B         Estricta por sala → /ahora desaparece o cambia de significado; exige proyección filtrada
C         Lease global separado → esquema nuevo y dos fuentes de verdad
RECOMMENDATION  A — es la única que no cuesta SQL
WHY       A revela «está en alguna sala», nunca cuál; B es más privada pero se lleva /ahora por delante
BLOCKS    Reactivación de Presence y el panel «Disponibles ahora». NO bloquea el lanzamiento
DEFAULT   A (status quo). Si no se decide, nada cambia y Presence sigue apagada
```

```
P-01 · Presencia · ¿vuelve la disponibilidad declarada (availability)?
QUESTION  el prototipo pinta {comuna} · {availability}; ProfileVM sólo tiene id, displayName, bio, city, photo, presence + 6 flags (models.ts:52-57) y ProfilePatch sólo admite displayName/bio/city
A         No recuperarla → cero cambio de contrato; el panel pierde la segunda línea
B         Texto libre por persona → necesita moderación y una clase de retención que hoy no tiene plazo (D-07 = B)
C         Vocabulario cerrado → hay que fijar el vocabulario y «Disponibles ahora» deja de ser «en línea»
RECOMMENDATION  A — y nunca C
WHY       C convierte una lista de presencia en un directorio de intenciones, que es otro producto
BLOCKS    Reactivación de Presence · contrato design.2. NO bloquea el lanzamiento
DEFAULT   A (status quo): el campo no existe y no se echa en falta en ninguna ruta activa
```

```
P-03 · Presencia · ¿la ciudad se sigue mostrando en el panel de /ahora?
QUESTION  ahora.tsx:142 pinta {x.city} junto al nombre, sin más contexto; /personas y el perfil también la muestran, con nota de honestidad
A         Mantener en el panel → fiel al prototipo; publica ciudad a quien está en «Disponibles ahora»
B         Quitar del panel; conservar en /personas y en el perfil → panel = nombre + avatar
C         Quitar en todas partes → cambia el modelo de perfil, no sólo el panel
RECOMMENDATION  B — es borrar un literal condicional; cero backend
WHY       el panel es el sitio con menos contexto y más exposición: disponibilidad + ciudad juntas
BLOCKS    Una línea del panel de /ahora. NO bloquea el lanzamiento
DEFAULT   A (status quo): la ciudad se sigue viendo
```

## B.2 · Soporte (1)

```
S-01 · Soporte · ¿hay canal para quien NO puede iniciar sesión?
QUESTION  un ticket exige sesión (el autor sale del token); quien no puede entrar no tiene camino: /soporte está tras _app y D-SUP-02 prohíbe publicar un correo sin buzón verificado
A         Aceptar el hueco y decirlo → copy que dirige a recuperación de contraseña y a /faq
B         Formulario público + correo de contacto → producto aparte: identidad no verificada, buzón, retención, anti-abuso
C         Publicar el correo ahora → prohibido por D-SUP-02
RECOMMENDATION  A — y ya está implementada: HelpExit.tsx:18 enlaza a /faq en las tres pantallas donde la persona se atasca
WHY       B no es una pantalla: es un segundo canal con su propia política, y C reproduce el fallo que D-SUP-02 evita
BLOCKS    Sólo la frase de ayuda; no bloquea nada más
DEFAULT   A (status quo, ya en código). La decisión pendiente es ratificarla o abrir canal más adelante
```

## B.3 · PWA (1)

```
PW-01 · PWA · ¿ventana sin chrome en iOS?
QUESTION  el manifiesto declara display:standalone, pero iOS lo ignora sin apple-mobile-web-app-capable; __root.tsx:80-90 no lo añade
A         Añadir el meta + barra de estado → una línea; la PWA pasa a abrirse sin chrome en iOS
B         Dejarlo como está → Android ya instala en standalone; iOS abre con chrome del navegador
C         Retirar display:standalone del manifiesto → afecta también a Android
RECOMMENDATION  B — hoy no hay ningún copy que prometa instalación, y A cambia la experiencia de navegación en iOS (sin barra, sin botón atrás)
WHY       no es un defecto: es una elección de producto sobre cómo se abre la app instalada
BLOCKS    Nada. Cosmético y posterior al lanzamiento
DEFAULT   B (status quo)
```

## B.4 · Asistente (2)

```
AS-01 · Asistente · ¿qué estrategia responde: texto anclado o id?
QUESTION  hoy success exige igualdad literal con una respuesta de la KB (handler.ts, validateProviderOutput): al modelo se le pide copiar un párrafo, no elegirlo
A-texto   mantener el anclaje literal actual (lo que hay en código)
A-id      el modelo devuelve un id y el servidor compone el texto aprobado, con abstención explícita
B         piezas combinatorias acotadas · C generación con validadores (única con riesgo de inventar)
RECOMMENDATION  A-id — misma garantía de servidor, sin pedirle al modelo que transcriba
WHY       el anclaje literal es fuerte pero pide una tarea que no es la que el mecanismo comprueba
BLOCKS    El diseño del adaptador de proveedor. NO bloquea el lanzamiento (asistente apagado, fail-closed)
DEFAULT   A-texto (status quo): el adapter no existe y el endpoint responde unavailable
```

```
AS-02 · Asistente · ¿qué familia de proveedor y con qué retención?
QUESTION  ninguna conectada: sin SDK, sin clave, sin llamada de red. Criterio de primer orden: sin retención de contenido
1 Anthropic clase pequeña · 2 OpenAI clase pequeña · 3 Google Flash · 4 DeepSeek · 5 modelo abierto autoalojado
RECOMMENDATION  1, con 2 como segunda opción
WHY       con AS-01 = A-id el modelo es un clasificador de 19+ salidas: mandan latencia, coste y no-retención
BLOCKS    Activación del asistente y su cláusula de tratamiento de datos en LC-04. NO bloquea el lanzamiento
DEFAULT   sin proveedor (status quo)
```

**Lo que las siete NO tocan:** `D-MOD-*`, `D-LEG-*`, `D-ACCDEL-*`, `D-PRIV-01`,
`D-LAUNCH-01..05`, `D-SUP-01/02`, `D-PWA-01`, las 13 de OPIN/Esencias ni las 6 del
copy del asistente.

---

# §C · `ENGINEERING_ONLY = 4` — no se piden al owner

| ID | Qué se decide | Por qué no es del owner | Quién |
|---|---|---|---|
| `AUTH_ENV_QA_OVERRIDE` | de dónde sale el `EXPECTED_SUPABASE_URL` para que un build de QA se certifique sin abrir la puerta a cualquier proyecto | `validatePublicEnvironment` vive en `src/contracts/`, que `AGENTS.md` declara de ingeniería; el diseño (`READY`) ya fija las tres guardas | ingeniería |
| `AS-03` | dónde vive el store del cupo de turnos | criterio técnico (número de piezas, acoplamiento) con fail-closed ya fijado | ingeniería |
| `D-PHOTO-DERIV-01` | ¿se guardan `width`/`height`/`recipeVersion` del derivado? | **reclasificada por este gate.** El efecto sobre el usuario es **ninguno**; lo único que cuesta es re-abrir la certificación de reveal (53/53), y el propio plan recomienda no hacerlo ahora. Su fuente la etiqueta «decisión del owner» (§4 de `V2_PHOTO_UPLOAD_QA_IMPLEMENTATION_PLAN_R1.md`): **no se acepta esa etiqueta** y se devuelve a ingeniería. Si alguien la quiere de vuelta, es una línea del owner | ingeniería |
| `D-ACCDEL-03` | ¿baja con `CASCADE` o `on delete set null`? | `D-MOD-06 = B` excluye `CASCADE` (se llevaría la evidencia de 24 meses); lo que queda es implementación equivalente en política | ingeniería |

**Trabajo de ingeniería que no es decisión y que este registro no cuenta:**
`R-09` (el borrado físico de la foto no existe), `AMD-13` (las dos FK que hoy
impiden el efecto de `D-LEG-05`), `RETENTION_PURGE = MISSING`, los seis huecos de
validador del asistente (`D-BE-01`…`D-BE-06`), el límite de turnos por sesión/IP
sin cifra aprobada, y la migración de identidad `CURRENT_PRODUCTION = FIREBASE` →
`TARGET = SUPABASE`.

```
TECHNICAL_ITEMS_DEESCALATED = 1   (D-PHOTO-DERIV-01)
```

---

# §D · `OWNER_DATA_REQUIRED = 3` — datos, no decisiones

| ID | Dato | Qué queda sin redactar | ¿Se inventa? |
|---|---|---|---|
| `OI-01` | responsable del tratamiento: denominación, forma jurídica, domicilio, identificación fiscal | `B1` §1 y §16 · `B2` §1 | **NO** |
| `OI-02` | proveedores y región de alojamiento (hosting, BD, storage, correo, avisos) | `B2` §4.3 | **NO** |
| `OI-03` | canal de contacto publicable **y monitoreado** | `B1` §18 · `B2` §8.2 y §14 · `B3` §14 | **NO** — condicionado por `D-SUP-02` |

**Dos hechos operativos que se parecen a un dato y no entran en el contador:**

- `OD-S1` — quién atiende soporte y en qué horario. No bloquea construir nada;
  bloquea **publicar una promesa de disponibilidad**. Hoy no hay ninguna: el canal
  está cerrado (`S-01 = A`). No se cuenta.
- La **revocación de las claves de Firebase** sigue pendiente del owner. Es una
  acción de seguridad, no una decisión de producto: fuera de este registro.

---

# §E · `LEGAL_COUNSEL_PENDING = 5` — no son decisiones de producto

| ID | Punto | Qué espera |
|---|---|---|
| `LC-01` | plazos de retención de las 17 categorías sin número | tabla aprobada **y** mecanismo que la ejecute (`D-07 = B`) |
| `LC-02` | menor confirmado: alcance del borrado más allá de la cuenta y licitud de lo que se conserva | revisión jurídica |
| `LC-03` | licitud y necesidad de conservar un marcador pseudonimizado tras la baja (atribución 24 m) | revisión jurídica |
| `LC-04` | revisión final de los tres textos obligatorios antes de publicar — y, si `AS-02` elige proveedor, su tratamiento de datos | `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES` |
| `LC-05` | qué obligaciones son «estrictamente necesarias» para que un `legal_hold` prevalezca sobre el borrado de un menor confirmado | lista cerrada de `reason_code` |

**Una decisión del owner que existe pero no se cuenta hoy** — `D-ACCDEL-03`:
si `LC-03` concluye que la atribución exige conservar un marcador pseudonimizado,
el owner tendrá que elegir entre tombstone y otra forma. **Condicional**: no se
abre mientras el consejo no la abra.

```
PRODUCT_POLICY_APPROVED != LEGAL_LANGUAGE_FINAL
LEGAL_TEXT_PUBLISHED = NO
```

---

# §F · `AUTHORIZATION_REQUIRED = 2` — autorizar, no decidir

| ID | Qué se autoriza | Estado | Precedente |
|---|---|---|---|
| `AUTH-QA-CREATEUSER` | crear identidades de prueba en QA con `auth.admin.createUser` y `service_role` | **pendiente** para el productor de foto (P2–P14), el runbook R2 de moderación (P2) y el plan de sesión de auth | **ya concedido una vez** el 2026-10-29 para el gate de reveal: dos identidades `qabx-*`, con `user_metadata.qa_fixture = true`, y **siguen sin borrar** |
| `AUTH-QA-PHOTO-C1C2` | ejecutar en QA el candidato `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql` (C1 actualiza `photo_begin_upload`; C2 añade `photo_orphan_scan()`, **sólo lectura**, `service_role`) | **pendiente** — el SQL está listo y sin ejecutar | el propio fichero lo dice: «llega listo pero sin ejecutar; ambos quedan bajo decisión del owner» |

**Por qué están separadas de la cola:** una autorización no crea política. El owner
dice «sí» y la ejecución ocurre; no hay opciones A/B/C que comparar. Y **no hay
canal SQL de QA desde esta máquina**: Daniel pega el script.

---

# §G · Fuera de la cola: dependencias, superadas e históricas

## G.1 · `FEATURE_DEPENDENCY = 7` — las respuestas del asistente en `HELD`

No son decisiones del owner **hoy**: se contestan cuando la feature exista y esté
certificada. Resucitarlas como preguntas sería convertir un hueco de producto en
una decisión (§0.1, condición 4).

| ID | Tema | Qué falta |
|---|---|---|
| `B03` | soporte | canal de soporte (`S-01 = A`: no hay) |
| `B09` | seguridad | denuncias y moderación certificadas |
| `B10` | bloqueo | `safety.block` sin certificar |
| `B11` | reportar | `safety.report` sin certificar |
| `B22` | esencias | Esencias oculta y sin backend |
| `B24` | recuperar cuenta | flujo de recuperación con garantías decididas |
| `B04` | normas | el texto de `/legal/normas` no está redactado (`OI-01..03` + `LC-04`) |

## G.2 · `SUPERSEDED = 3`

| Fila | Quién la superó |
|---|---|
| `BLK-LEG-A-01` | las decisiones legales aplicadas el 2026-10-29 |
| `BLK-LEG-A-02` | ídem |
| `BLK-DEPLOY-02` | implementación: el gate de SEO ya sirve `/faq`, `/es`, `/br`, `/mx`, `/ar` y las cuatro de ciudad bajo `D-LAUNCH-05` |

## G.3 · `HISTORICAL_ARCHIVED = 1` paquete (2 documentos)

`CHATACTIVO_CHAT2_01_MASTER_PRODUCT_FLOW_AUDIT.md:1108` y
`CHATACTIVO_CHAT2_MACROCONTEXTO_PARA_DANIEL_Y_CHATGPT_2026-10-20.md:2422` terminan
en `OWNER_APPROVAL_REQUIRED`. Son el mismo paquete archivado y su aprobación era
del prototipo de Magic Patterns, no de V2. **No es una decisión vigente.**

---

# §H · `FALSE_PENDING_FOUND = 7`

Cada fila es una afirmación del repositorio que hoy es falsa. Se cita el sitio para
que nadie la vuelva a contar.

| # | Lo que dice el repositorio | Dónde | Por qué es falso | Clase real |
|---|---|---|---|---|
| 1 | «decidir Firebase vs Supabase» | `V2_MASTER_AUDIT_RECONCILIATION_R1.md:172` | `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE` desde antes del 2026-10-29. Falta **migrar**, no decidir | `OWNER_CLOSED` + `ENGINEERING_MIGRATION_GAP` |
| 2 | «8 decisiones legales del owner pendientes» | `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md:11` = `OWNER_DECISIONS_PENDING = 0` | las 7 + `D-LEG-05` están aplicadas; lo que queda son **datos** y **consejo** | `OWNER_CLOSED` |
| 3 | `D-ACCDEL-03` como decisión del owner | `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md:156` | la política ya la fijaron `D-MOD-06` y `D-ACCDEL-01`; `CASCADE` está excluido | `ENGINEERING_ONLY` |
| 4 | `AUTH_ENV_QA_OVERRIDE` como `PENDING_DECISION` | `V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md:176` | vive en `src/contracts/`, que es de ingeniería | `ENGINEERING_ONLY` |
| 5 | `AS-03` con `OWNER_APPROVAL_REQUIRED` | `ASSISTANT_TURN_RATE_STORE_DECISION_R1.md:7` | criterio técnico con fail-closed ya fijado | `ENGINEERING_ONLY` |
| 6 | `BLK-LEG-A-03` = `OWNER_DECISION_PENDING` | `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md:624-639` | es la misma fila que `OI-01..03`: **tres datos**, no una decisión | `OWNER_DATA_REQUIRED` |
| 7 | «confirmar que el proyecto QA es `lbabocnkvdxjuddbaarn`» — pendiente | `V2_MODERATION_R2_QA_EXECUTION_RUNBOOK_R1.md:345` (P1) | el QA canónico **existe y responde**; la confusión fue un typo de un carácter en el ref | `SUPERSEDED` |

**Y un recuento que se corrige:** la conciliación de frontend de soporte/PWA marca
tres `OWNER_DECISION_REQUIRED` (`:46`, `:47`, `:55`). Son **dos** decisiones: `:46`
(¿hay salida de ayuda en el gate?) y `:47` (¿se publica un correo?) son `S-01`
vistas desde el frontend; `:55` es `PW-01`. No se cuentan dos veces.

---

# §I · Los seis grupos del encargo

| Grupo | Miembros | n |
|---|---|---|
| **1 · NEEDS_OWNER_NOW** | — | **0** |
| **2 · CAN_WAIT** | `P-02`, `P-01`, `S-01`, `P-03`, `PW-01`, `AS-01`, `AS-02` | 7 |
| **3 · LEGAL_COUNSEL** | `LC-01`…`LC-05` | 5 |
| **4 · OWNER_DATA_REQUIRED** | `OI-01`, `OI-02`, `OI-03` | 3 |
| **5 · ENGINEERING_NOT_OWNER** | `AUTH_ENV_QA_OVERRIDE`, `AS-03`, `D-PHOTO-DERIV-01`, `D-ACCDEL-03` | 4 |
| **6 · AUTHORIZATION_ONLY** | `AUTH-QA-CREATEUSER`, `AUTH-QA-PHOTO-C1C2` | 2 |

## I.1 · Por qué `NEEDS_OWNER_NOW = 0`, dicho sin rodeos

Porque **ninguna de las siete desbloquea trabajo que pueda empezar hoy**:

- `P-01`, `P-02`, `P-03` bloquean la **reactivación de Presence**, que no está en
  el camino crítico y no puede activarse sin backend V2 vivo.
- `S-01` en su forma recomendada **ya está en código** (`HelpExit.tsx:18`); la
  pregunta abierta es si algún día habrá canal, no cómo se escribe el copy.
- `PW-01` es cosmético y posterior al lanzamiento.
- `AS-01` y `AS-02` bloquean el diseño del adaptador de un asistente **apagado**.

Lo que sí bloquea trabajo de hoy es `AUTH-QA-CREATEUSER` (desbloquea 7 puntos del
productor de foto y 2 stages del runbook de moderación), y **es una autorización**,
no una decisión. Si el owner quiere dedicar un minuto a algo, ese es el minuto.

---

# §J · Prioridad — sólo decisiones del owner

| Nivel | Miembros | n | Qué bloquean |
|---|---|---|---|
| **P0_BLOCKER** | — | **0** | Nada del lanzamiento público depende de una decisión del owner |
| **PRE_LAUNCH** | `S-01` | 1 | Una frase de ayuda que se publica. Ya escrita en su forma recomendada |
| **POST_LAUNCH** | `P-02`, `P-01`, `P-03`, `PW-01`, `AS-01`, `AS-02` | 6 | Presencia (3), iOS (1) y el asistente (2) |
| **DEFERRED** | — | 0 | — |

```
P0_OWNER_DECISIONS = 0
```

**Lo que sí bloquea el lanzamiento, y no es una decisión del owner:** la migración
de identidad a Supabase (ingeniería), los tres datos de `OI-01..03` (owner, como
dato) y la revisión jurídica de los textos (`LC-01..04`).

---

# §K · Verificación

| Comprobación | Resultado | Cómo |
|---|---|---|
| `OWNER_PENDING_REAL` | **7** | §B, una por una, contra su fuente vigente |
| `OWNER_CLOSED_TOTAL` | **67** | §A, IDs enumerados; familias de cardinalidad desconocida declaradas fuera |
| `CLOSED_DECISIONS_REOPENED` | **0** | ninguna fila de §B toca una cerrada |
| `FALSE_PENDING_FOUND` | **7** | §H, con archivo y línea |
| `ENGINEERING_ONLY` | **4** | §C — una de ellas (`D-PHOTO-DERIV-01`) **de-escalada** de una fuente que la llamaba «decisión del owner» |
| `LEGAL_COUNSEL_PENDING` | **5** | §E |
| `OWNER_DATA_REQUIRED` | **3** | §D — ninguno rellenado, ni con ejemplo |
| `AUTHORIZATION_REQUIRED` | **2** | §F — uno con precedente concedido hoy |
| `FEATURE_DEPENDENCY` | **7** | §G.1 — los `HELD` del asistente |
| `P0_OWNER_DECISIONS` | **0** | §J |
| `NEW_DECISIONS_CREATED` | **0** | ninguna fila sin fuente previa |
| `DECISIONS_TAKEN_BY_AGENT` | **0** | ninguna opción elegida |
| `SQL_EXECUTED` | **NO** | — |
| `PRODUCTION_CHANGED` | **NO** | — |
| `CODE_MODIFIED` | **NO** | 0 archivos de `v2-integration/approved` tocados |
| `DEPLOY` | **NO** | — |
| `LEGAL_TEXT_PUBLISHED` | **NO** | — |
| `PRESENCE_ACTIVATED` | **NO** | — |
| `ASSISTANT_ACTIVATED` | **NO** | `assistantKb.ts` sigue en `assistant-kb-v1` |
| `OPIN` / `ESENCIAS` | ocultos, sin cambios | — |

---

# Veredicto

`V2_OWNER_DECISIONS_REMAINING_PACKET_READY`

Siete decisiones reales, sesenta y siete cerradas, siete falsos pendientes
identificados con archivo y línea. La cola del owner no es larga: es **corta y
antigua** — seis de las siete existen desde antes del 2026-10-29 y ninguna ha
cambiado de opciones.

Tres cosas conviene no perder. **Primera: cero decisiones del owner bloquean el
lanzamiento.** Lo que bloquea el switch son una migración de identidad, tres datos
y una revisión jurídica; ninguna de las tres es una elección entre alternativas.
**Segunda: la única urgencia no es una decisión sino una autorización** —
`AUTH-QA-CREATEUSER`, que desbloquea certificación real y ya se concedió una vez hoy
para el gate de reveal. **Tercera: se ha devuelto a ingeniería una decisión que su
propio documento atribuía al owner** (`D-PHOTO-DERIV-01`): no cambia nada de lo que
ve una persona y lo único que cuesta es re-abrir una certificación que hoy está
cerrada.

Nadie decide aquí. El owner elige; este registro sólo garantiza que no se le
pregunte por lo ya decidido ni por lo que no es suyo.

```
OWNER_PENDING_REAL          = 7     (P-01, P-02, P-03, S-01, PW-01, AS-01, AS-02)
OWNER_CLOSED_TOTAL          = 67
FALSE_PENDING_FOUND         = 7
ENGINEERING_ONLY            = 4
LEGAL_COUNSEL_PENDING       = 5
OWNER_DATA_REQUIRED         = 3
AUTHORIZATION_REQUIRED      = 2
P0_OWNER_DECISIONS          = 0

NEEDS_OWNER_NOW             = 0
NEW_DECISIONS_CREATED       = 0
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO

VEREDICTO: V2_OWNER_DECISIONS_REMAINING_PACKET_READY
```

**STOP.**
