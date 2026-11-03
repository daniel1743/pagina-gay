# V2 · PAQUETE COMPACTO — LAS 7 DECISIONES REALES DEL OWNER (R1)

**Gate:** `V2_OWNER_REAL_PENDING_DECISIONS_COMPACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / OWNER DECISION SUPPORT
**Modo:** `DOCUMENTATION ONLY` · `NO_IMPLEMENTATION`
**Fecha:** 2026-10-29 · **Base:** `V2_OWNER_DECISIONS_REMAINING_PACKET_R1.md`

```
OWNER_PENDING_REAL        = 7
PRE_LAUNCH_USEFUL         = 1   (S-01)
POST_LAUNCH_SAFE          = 6   (P-01, P-02, P-03, PW-01, AS-01, AS-02)
FALSE_PENDING_NEW         = 0
NEW_ITEMS_OUTSIDE_THE_7   = 1   (declarado en §6, no contado)
P0_OWNER_DECISIONS        = 0

NO SQL. NO backend. NO Production. NO deploy. NINGUNA OPCIÓN ELEGIDA.
```

---

## §0 · Verificación: las siete siguen abiertas

Se buscó evidencia **posterior** al registro de cada una. Resultado:

| ID | Fuente vigente | Evidencia posterior encontrada | Estado |
|---|---|---|---|
| `P-01` | `V2_PRESENCE_OWNER_DECISION_PACKET_R1.md` | ninguna | **ABIERTA** |
| `P-02` | ídem | `V2_PRESENCE_BACKEND_HANDOFF_R1.md:45` **asume** `P-02 = A` — es una suposición de ingeniería, **no** una decisión | **ABIERTA** |
| `P-03` | ídem | ninguna | **ABIERTA** |
| `S-01` | `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md` | `V2_SUPPORT_PREONBOARDING_ACCESS_FRONTEND_FIX_R1.md:86`: «El canal … sigue siendo **S-01, pendiente del owner**» | **ABIERTA** (reformulada, §2) |
| `PW-01` | `V2_SUPPORT_NOVEDADES_PWA_ADMIN_…_R1.md:55` | ninguna | **ABIERTA** |
| `AS-01` | `ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md` | ninguna | **ABIERTA** |
| `AS-02` | `ASSISTANT_PROVIDER_SELECTION_DECISION_R1.md` | ninguna | **ABIERTA** |

```
FALSE_PENDING_NEW = 0
OWNER_CLOSED_NEW  = 0
```

**La única que cambió de forma es `S-01`**, y no porque se haya decidido: porque se
midió que su opción recomendada **ya está en el código**. Se reformula como
decisión de política (§2).

---

## §1 · BLOQUE PRESENCIA — tres IDs, una sola conversación

```
┌─ P-01 · P-02 · P-03 ─────────────────────────────────────────────────────────┐
│ Nada de esto enciende Presence. Las tres bloquean su REACTIVACIÓN, que no     │
│ está en el camino del lanzamiento. Hasta decidirlas e implementarlas,          │
│ «Disponibles ahora» no se promete en ningún sitio.                             │
└───────────────────────────────────────────────────────────────────────────────┘
```

```
P-02 · Presencia · ¿global o por sala?
QUESTION       ¿Qué significa «disponible»: que está en cualquier sala pública, o sólo en la mía?
A              Global agregada — se ve a quien está en alguna sala. Ya es lo que hace el código: 0 SQL
B              Estricta por sala — sólo se ve a quien está en mi sala; /ahora desaparece o cambia de significado
C              Lease global separado — esquema nuevo, dos fuentes de verdad y presencia sin contexto de sala
RECOMMENDATION A — la única que no cuesta SQL
IMPACT         A revela «está en alguna sala», nunca cuál. Elegir B reescribe R-P-01, R-P-08 y R-P-11 del handoff
CAN_WAIT       YES
```

```
P-01 · Presencia · ¿vuelve «disponibilidad» escrita por la persona?
QUESTION       El prototipo pinta {comuna} · {availability}. V2 no tiene el campo: ProfileVM no lo admite
A              No recuperarlo — cero cambio de contrato; el panel pierde la segunda línea
B              Texto libre por persona — exige moderación y una retención que hoy no tiene plazo (D-07 = B)
C              Vocabulario cerrado — hay que fijar el vocabulario; «Disponibles ahora» deja de ser «en línea»
RECOMMENDATION A — y nunca C
IMPACT         C convierte una lista de presencia en un directorio de intenciones: es otro producto
CAN_WAIT       YES
```

```
P-03 · Presencia · ¿la ciudad se sigue viendo en el panel de /ahora?
QUESTION       ahora.tsx:142 pinta {x.city} junto al nombre, en el panel con menos contexto de la app
A              Mantenerla — fiel al prototipo; publica ciudad a quien está en «Disponibles ahora»
B              Quitarla del panel; conservarla en /personas y en el perfil — borrar un literal, cero backend
C              Quitarla en todas partes — cambia el modelo de perfil, no sólo el panel
RECOMMENDATION B
IMPACT         A es la más expositiva: disponibilidad + ciudad en la misma línea. B separa las dos señales
CAN_WAIT       YES
```

---

## §2 · S-01 — decisión de política, no feature pendiente

**Lo medido primero (sin esto, la pregunta estaría mal planteada):**

| Comprobación | Resultado |
|---|---|
| Componente | `src/components/v2/HelpExit.tsx` — un solo componente |
| Destino | `/faq`, ruta **pública**, fuera de `_app` (`HelpExit.tsx:18`) |
| Montado en | `incorporacion/index.tsx:76` · `incorporacion/foto.tsx:54` · `EligibilityGate.tsx:94` |
| Estados que cubre | **cinco** bloqueantes: edad y normas · foto pendiente · incorporación incompleta · sin sesión · servicio sin certificar |
| ¿Promete un ticket? | **NO** — hay un test que falla si el panel contiene «enviar ticket» o «enviar mensaje» |
| ¿Correo, formulario o buzón? | **NO** — `OI03_INVENTED = NO` |

```
S-01 · Soporte · ¿se acepta lanzar sin canal para quien no puede iniciar sesión?
QUESTION       Quien no puede entrar (contraseña, correo perdido, cuenta bloqueada) no tiene a quién escribir.
               ¿Se acepta y se dice, o se abre un canal?
A              Aceptar P0 sin canal no-login, con /faq como salida informativa — es lo que YA está implementado
B              Formulario público + correo de contacto — segundo canal: identidad no verificada, buzón, retención, anti-abuso
C              Publicar el correo ahora — prohibido por D-SUP-02 mientras no haya buzón verificado y monitoreado
RECOMMENDATION A — ratificar la política que el código ya aplica
IMPACT         Cero técnico. Publica una carencia en lugar de esconderla; B es un producto aparte, no una pantalla
CAN_WAIT       NO — no bloquea el lanzamiento, pero deja una posición de producto publicada sin respaldo del owner
```

> **`CAN_WAIT = NO` no significa bloqueo.** Significa que es la única del paquete
> que conviene cerrar **antes** de publicar, porque su texto ya está en pantalla.

---

## §3 · PW-01

```
PW-01 · PWA · ¿ventana sin chrome en iOS?
QUESTION       El manifiesto declara display:standalone, pero iOS lo ignora sin apple-mobile-web-app-capable
A              Añadir el meta + barra de estado — una línea; la app instalada abre sin chrome en iOS
B              Dejarlo como está — Android ya instala en standalone; en iOS abre con barra del navegador
C              Retirar display:standalone del manifiesto — afecta también a Android
RECOMMENDATION B — no hay copy que prometa instalación, y A cambia cómo se navega dentro de la app instalada
IMPACT         Cosmético en iOS. Ninguno en Android ni en el lanzamiento
CAN_WAIT       YES
```

---

## §4 · BLOQUE ASISTENTE — dos IDs

```
┌─ AS-01 · AS-02 ──────────────────────────────────────────────────────────────┐
│ El asistente está APAGADO y falla cerrado. Ninguna de las dos bloquea el       │
│ lanzamiento. NO forman parte de este bloque, y son ingeniería:                 │
│   · AS-03 (store del cupo de turnos)                                           │
│   · KB_PATCH_01 (handoff a MORADO: 17 entradas, 14 ids, bump a kb-v2)          │
│   · sujeto del límite de tasa (S-2 · quién se cuenta)                          │
│   · integración del proveedor (SDK, clave, adapter)                            │
└───────────────────────────────────────────────────────────────────────────────┘
```

```
AS-01 · Asistente · ¿qué devuelve el modelo: texto o id?
QUESTION       Hoy success exige igualdad literal con una respuesta de la KB: se le pide copiar un párrafo
A-texto        Mantener el anclaje literal actual — es lo que hay en código hoy
A-id           El modelo devuelve un id y el servidor compone el texto aprobado, con abstención explícita
B / C          B piezas combinatorias acotadas · C generación con validadores (la única con riesgo de inventar)
RECOMMENDATION A-id — misma garantía de servidor, sin pedirle al modelo una tarea que no es la suya
IMPACT         Cambia el diseño del adaptador, no la garantía: el servidor sigue sirviendo sólo texto aprobado
CAN_WAIT       YES
```

```
AS-02 · Asistente · ¿qué proveedor, y con qué retención de contenido?
QUESTION       Ninguno conectado: sin SDK, sin clave, sin llamada de red. Criterio de primer orden: sin retención
1 / 2 / 3      1 Anthropic clase pequeña · 2 OpenAI clase pequeña · 3 Google Flash   (4 DeepSeek · 5 autoalojado)
RECOMMENDATION 1, con 2 como segunda opción
IMPACT         Coste, latencia y una cláusula de tratamiento de datos que entra en LC-04
CAN_WAIT       YES
```

---

## §5 · Autorización en QA — no es una decisión y no se cuenta

`AUTH-QA-CREATEUSER` **no** está en las siete. Se incluye sólo porque el owner
preguntó por su evidencia.

**Evidencia encontrada — una sola, y es acotada:**

```
ARCHIVO  V2_P0_PHOTO_PRIVACY_REVEAL_QA_BEHAVIORAL_CERTIFICATION_R1.md
LÍNEA    34
TEXTO    «Autorizados por el owner en este gate. **No se ha borrado nada.**»
FECHA    2026-10-29 (fixtures 15:23:24Z · suite 15:34:59Z)
ALCANCE  UNA puerta: 2 identidades (qabx-owner / qabx-viewer, @example.invalid,
         user_metadata.qa_fixture = true) + 2 objetos de Storage. «ni uno más»
```

**Cómo se lee esto, sin adornos:** la autorización **existió y está registrada**,
pero (a) cubre **un gate y un inventario cerrado**, no `createUser` en general; y
(b) la frase es la afirmación del propio documento de certificación, no una
instrucción del owner transcrita. Para el productor de foto, el runbook R2 de
moderación y el plan de sesión de auth **no hay autorización**.

```
AUTH_QA_CREATEUSER_OWNER_EVIDENCE = FOUND (acotada a un gate, 2026-10-29)
AUTH_QA_CREATEUSER                = AUTHORIZATION_REQUIRED para cualquier alcance nuevo
```

---

## §6 · Lo que queda fuera de este paquete

- **`ENGINEERING_ONLY`** (no se pregunta): `AUTH_ENV_QA_OVERRIDE`, `AS-03`,
  `D-ACCDEL-03`, `D-PHOTO-DERIV-01`.
- **`OWNER_DATA_REQUIRED` = 3**: `OI-01`, `OI-02`, `OI-03`.
- **`LEGAL_COUNSEL` = 5**: `LC-01`…`LC-05`.
- **`AUTHORIZATION_REQUIRED` = 2**: `AUTH-QA-CREATEUSER` · `AUTH-QA-PHOTO-C1C2`.
- **`FEATURE_DEPENDENCY` = 7**: las respuestas `HELD` del asistente.

**Un ítem nuevo apareció después del registro, y también es ingeniería:**
`V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_R1.md:311` propone
enmendar una línea de la guarda sellada que hoy prohíbe **cualquier** cliente de
Supabase en el bundle — incluido el que el manifiesto congelado declara como
`public-client-key`. El documento lo deja «para que lo decida el owner o el dueño
del paquete». **No se cuenta como decisión del owner**: no cambia ninguna promesa
al usuario y la propiedad de seguridad se mantiene; pero toca una guarda sellada,
así que necesita firma de ingeniería, no silencio.

```
NEW_ITEMS_OUTSIDE_THE_7 = 1
OWNER_PENDING_REAL      = 7   (sin cambios)
```

---

## §7 · Salida

```
OWNER_PENDING_REAL              = 7
PRE_LAUNCH_USEFUL               = 1     (S-01)
POST_LAUNCH_SAFE                = 6     (P-01, P-02, P-03, PW-01, AS-01, AS-02)
DEFERRED                        = 0

FALSE_PENDING_NEW               = 0
OWNER_CLOSED_NEW                = 0
NEW_ITEMS_OUTSIDE_THE_7         = 1     (enmienda de guarda → ingeniería)

AUTH_QA_CREATEUSER_OWNER_EVIDENCE = FOUND (acotada: 2026-10-29, gate de reveal)
AUTH_QA_CREATEUSER                = AUTHORIZATION_REQUIRED para alcance nuevo

P0_OWNER_DECISIONS              = 0
DECISIONS_TAKEN_BY_AGENT        = 0
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO

VEREDICTO: V2_OWNER_REAL_PENDING_DECISIONS_COMPACT_READY
```

**STOP.**
