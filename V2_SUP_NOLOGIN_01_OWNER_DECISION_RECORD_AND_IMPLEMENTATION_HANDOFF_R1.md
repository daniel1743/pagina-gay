# V2 · REGISTRO DE LA DECISIÓN `SUP-NOLOGIN-01` Y HANDOFF DE IMPLEMENTACIÓN (R1)

**Gate:** `V2_SUP_NOLOGIN_01_OWNER_DECISION_RECORD_AND_IMPLEMENTATION_HANDOFF_R1`
**Agente:** AGENTE 3 NARANJA — PRODUCT / LEGAL / SUPPORT DECISION RECORDER + IMPLEMENTATION HANDOFF
**Modo:** `READ_ONLY DECISION CONSOLIDATION + HANDOFF` · **Fecha:** 2026-10-31 · HEAD `f2d9d7d1`
**Rev.:** 2 — cubre la reemisión del gate con las secciones exigidas (la rev. 1, 2026-10-30, registró la misma decisión y el mismo mapa sin las secciones de legal, congelación y bloqueantes restantes)
**Entradas:** `V2_OWNER_DECISION_S01_EXACT_PACKET_R1.md` · `V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_R1.md`

```
Nada de este documento implementa nada. Es registro y handoff.
```

---

## §1 · Owner decision record

```
DECISION_ID          = SUP-NOLOGIN-01
LEGACY_ALIAS         = S-01
OWNER_DECISION       = A
STATUS               = DECIDED_OWNER
DECISION_DATE        = 2026-10-30   (reemitido 2026-10-31; sin re-decisión)
RECORDED_BY          = AGENTE 3 NARANJA — transcripción, no interpretación
OWNER_SIGNED_FOR     = NO
OWNER_DECISION_REOPENED = NO
```

**Texto exacto de lo decidido:**

> Chactivo **no** tendrá formulario público de soporte sin login en el lanzamiento.
> Cuando una persona no pueda iniciar sesión: mostrar ayuda honesta; no prometer un
> canal humano inexistente; dirigir a `/faq` donde corresponda; presentar recuperación
> de contraseña **únicamente** cuando exista una capacidad real y certificada; no
> presentarla como funcional mientras `BACKEND_NOT_READY`.

```
OPTION_B_STATUS = DEFERRED_NOT_SELECTED   (no prohibida para una fase futura)
```

**Registro maestro — ya aplicado** (`V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_R1.md`,
§7, §8.1, §13, §17; verificado en disco el 2026-10-31):

| Campo | Antes | Ahora | Línea del registro |
|---|---|---|---|
| `SUP-NOLOGIN-01` | `PENDING_OWNER_DECISION` | **`DECIDED_OWNER`** | `:251` |
| `DECIDED_OWNER` | 19 | **20** | §7 |
| `PENDING_OWNER_DECISION` | 8 | **7** | §7 |
| `OWNER_ACTIONS_REQUIRED_NOW` | 1 | **0** | `:454` |
| `CLOSED_DECISIONS_REOPENED` | 0 | **0** | §17 |

El bloque `§8.1 · SUP-NOLOGIN-01 — decisión registrada` (`:261`) existe con el alias
`S-01` y la fecha. **No queda ninguna lista de pendientes del owner que lo contenga.**

---

## §2 · Launch behavior

Lo que el producto **hace** en el lanzamiento, en booleanos:

```
PUBLIC_SUPPORT_FORM_WITHOUT_LOGIN          = false
PROMISE_HUMAN_SUPPORT_WITHOUT_LOGIN        = false
PUBLIC_TICKET_CREATION_WITHOUT_LOGIN       = false
ANONYMOUS_SUPPORT_CASE_CREATION            = false

ALLOWED_PUBLIC_FAQ                          = true
ALLOWED_PUBLIC_HELP_INFORMATION             = true
ALLOWED_PUBLIC_LEGAL_INFORMATION            = true
ALLOWED_PASSWORD_RECOVERY                   = ONLY_IF_REAL_CAPABILITY_EXISTS
                                            (hoy: NO existe → no se ofrece)
```

Y lo que ve cada tipo de persona:

| | Sin sesión | Con sesión |
|---|---|---|
| Ver FAQ | sí | sí |
| Ver ayuda informativa | sí (dentro de `_app`, con gate) | sí |
| Ver contenido legal | sí (rutas públicas; textos en preparación) | sí |
| Enviar formulario público de soporte | **no** | — |
| Crear ticket sin login | **no** | — |
| Esperar atención humana | **no** | comportamiento certificado existente, sin cambios |

**Leído estrictamente, A no es «quitar la ayuda».** Es quitar el *canal* y dejar la
*información*: FAQ, páginas de ayuda y rutas legales siguen públicas.

---

## §3 · Frontend surface mapping

Las ocho superficies de la taxonomía del gate, con las seis columnas exigidas.
`BACKEND_REQUIRED` responde a *«¿hace falta backend para que la conducta de lanzamiento
sea correcta?»*, no a *«¿hace falta backend para restaurar la función completa?»*.

| SURFACE | CURRENT_BEHAVIOR | EXPECTED_LAUNCH_BEHAVIOR | BACKEND_REQUIRED | CHANGE_REQUIRED | OWNER_DECISION_DEPENDENCY |
|---|---|---|---|---|---|
| **FAQ** (`/faq`) | 10 preguntas (`preserved-content.ts:471-520`); ninguna trata «no puedo entrar» | las mismas 10 + 1 entrada de acceso que diga que la recuperación por correo no está habilitada y que no hay canal escrito | **NO** | **YES** — copy aditivo, sin tocar diseño | A (la entrada describe justamente la ausencia de canal) |
| **Help center / help page** (`/soporte`, `/soporte/nuevo`, `/soporte/$id`) | `_app` + `InformationalSupportLayout` en bootstrap; `SupportUnavailable` en eligible; las tres dicen «todavía no está habilitado» y salen a `/faq` y `/legal/normas` | idéntica | **NO** para el copy; **YES** para que exista el canal (0 operaciones `support.*`/`ticket.*` en el contrato) | **NO** | D-SUP-01 (accesible antes de ser elegible) · A es coherente con el estado actual |
| **Login help** (`/entrar`) | `AuthForms.tsx:128` enlace «¿Olvidaste tu contraseña?» **siempre visible** hacia `/recuperar`; caja «¿Tenías cuenta en la versión anterior?» (`:132-136`, honesta) | ocultar el enlace mientras `auth.requestRecovery` no sea efectiva; conservar la caja de V1 tal cual | **NO** | **YES** — condicionar el render por capacidad | A |
| **Signup help** (`/crear-cuenta`) | `AuthForms.tsx:179-182` «Esta es una cuenta nueva. No recuperamos cuentas anteriores»; `:200-206` aviso de legal aún no publicado | idéntico | **NO** | **NO** | ninguna |
| **Forgot password** (`/recuperar`) | `AuthForms.tsx:240` subtítulo «Te enviaremos un enlace para crear una nueva contraseña»; botón «Enviar enlace» deshabilitado por `OperationalButton` (`:247`) | «La recuperación por correo todavía no está habilitada» + salidas a `/faq` y `/entrar`; restaurar el copy sólo con la capacidad efectiva | **NO** | **YES** — copy + gating | A |
| **Password recovery** (`/restablecer` + `/auth/callback`) | `AuthForms.tsx:278` «Elige una contraseña segura…»; botón deshabilitado (`:286`). `/auth/callback` nunca completa desde query params | «El restablecimiento todavía no está habilitado» + salida a `/entrar` y `/faq`; `/auth/callback` se queda genérico | **YES** para la función; **NO** para el copy | **YES** | A |
| **Contact support CTA** | **no existe en superficie pública.** «Ayuda y soporte» vive sólo en el menú de cuenta de `AppShell.tsx:67`, que sólo se monta bajo `_app` | que siga sin existir; la etiqueta «Ayuda y soporte» del menú autenticado es legítima porque no promete canal | **NO** | **NO** — y **no se debe añadir** | A + `OI-03`/`D-SUP-02` (un buzón público exigiría correo verificado) |
| **Unauthenticated error/help states** | `EligibilityGate.tsx:19-45`: NEED_ACCOUNT / NEED_PHOTO / ONBOARDING / NOT_AVAILABLE, las cuatro con `HelpExit` → `/faq`; `:69-76` loading/idle **sin** `HelpExit`; `CredentialsAlert` y `FailureAlert` honestos | idéntico; opcionalmente `HelpExit` también en loading/idle | **NO** | **NO** (observación menor, no defecto) | A |

**Anexo — el resto de superficies medidas** (12 en total; las 4 no listadas arriba):

| # | Superficie | Archivo | Estado |
|---|---|---|---|
| HS-04…HS-07 | `EligibilityGate` · los cuatro estados | `EligibilityGate.tsx:19-45` | honestos, sin cambio |
| HS-08 | `EligibilityGate` en `loading`/`idle` | `EligibilityGate.tsx:69-76` | honesto; falta `HelpExit` (transitorio) |
| HS-10 | `InformationalSupportLayout` | `layout/InformationalSupportLayout.tsx:41-48` | declara el hueco, no lo rellena |
| HS-12 | `CredentialsAlert` · `FailureAlert` | `AuthForms.tsx:19-28, 87-94` | honestos, sin cambio |

```
SURFACES_AUDITED          = 12   (8/8 de la taxonomía del gate + 4 estados del gate de elegibilidad)
SURFACES_REQUIRING_CHANGE = 4    (FAQ · Login help · Forgot password · Password recovery)
SURFACES_BLOCKED_BY_BACKEND = 0  (para la conducta de lanzamiento; ver §4)
SURFACES_BLOCKED_BY_LEGAL   = 0  (para la conducta de lanzamiento; ver §6)
```

**Por qué las tres de recuperación cuentan como promesa engañosa aunque el botón esté
gris.** `OperationalButton` deshabilitado es correcto, pero **el texto de encima sigue
prometiendo** («Te enviaremos un enlace», «Elige una contraseña segura») y en `/entrar`
hay un enlace que lleva a esa promesa. Un botón gris bajo una frase que promete entrega
no es honestidad: es una promesa con la mano atada. A obliga a corregir el texto, no
sólo el botón.

---

## §4 · Password recovery capability mapping

```
AUTH_REQUEST_RECOVERY   = BLOCKED_BY_BACKEND   (AVAILABLE_AFTER_BOUNDED_FIX · available:false · BACKEND_NOT_READY)
AUTH_COMPLETE_RECOVERY  = BLOCKED_BY_BACKEND   (idem)
EVIDENCE                = src/contracts/capabilities.json:75-94
ROOT_CAUSE_EN_CODE      = src/v2/auth/supabase-auth-session.ts:33-37
                          «el manifiesto declara callbackAllowlistConfigured:false,
                           así que el enlace de correo no tiene URL de retorno autorizada»
PASSWORD_RECOVERY_STATUS = BLOCKED_BY_BACKEND
ENABLED_BY_THIS_GATE    = NO
```

**Traducción de estado a conducta de frontend** (lo que el gate llama «no fingir»):

| Si el backend está… | El frontend puede… |
|---|---|
| `READY` (certificado) | exponer `/recuperar` y `/restablecer` como flujos reales |
| `BLOCKED_BY_BACKEND` **(hoy)** | mostrar sólo ayuda honesta y estado no disponible. **Prohibido** prometer envío de correo, «revisa tu spam», enlace de un solo uso o restablecimiento |
| `NOT_IMPLEMENTED` | lo mismo que hoy |

El estado **actual** es el de en medio. La decisión A no lo cambia: cambia lo que el
producto **dice** sobre él.

---

## §5 · Backend dependencies

Todo lo que este registro deja pendiente del lado servidor. **Nada de esto se ejecutó.**

| Pieza | Naturaleza | Quién | Gate |
|---|---|---|---|
| SMTP propio con entrega verificada **o** auto-confirmar con decisión explícita | configuración de proyecto (sólo el segundo caso es decisión del owner) | MORADO + owner | `C-06` |
| `Site URL` + allowlist de callbacks (`/auth/callback`, `/restablecer`) — hoy `callbackAllowlistConfigured: false` | configuración de proyecto | MORADO | `C-06` |
| Cableado de `auth.requestRecovery` / `auth.completeRecovery` en el adaptador | implementación | MORADO | `C-06` |
| Recertificación de la capacidad y de sus estados | verificación | VERDE | posterior a `C-06` |
| Grupo `support.*` / canal de tickets (para la opción B, diferida) | contrato + backend | — | no existe; `V2_SUPPORT_TICKETS_BACKEND_HANDOFF_R1` |

```
BACKEND_HANDOFF_REQUIRED = YES
BACKEND_HANDOFF_GATE_ID  = C-06  (fila de V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1.md:332,
                                  sin gate de implementación propio todavía)
BACKEND_WORK_STARTED     = NO
```

> «SMTP propio **o** auto-confirmar» contiene una elección con consecuencia de producto.
> No se resuelve aquí y **no se le atribuye al owner**: cuando MORADO la traiga con las
> dos opciones medidas, será una pregunta nueva con su propio packet.

---

## §6 · Legal dependencies

```
LEGAL_ROUTES_PUBLIC      = YES   (/legal/terminos, /privacidad, /normas, /seguridad)
LEGAL_CONTENT_APPROVED   = NO    (0 de 3 documentos; las 4 rutas muestran «en preparación»)
LEGAL_SURFACES_BLOCKED   = 0     para la conducta de lanzamiento de SUP-NOLOGIN-01
```

Medido en `src/routes/legal/$slug.tsx:16-40`: los cuatro documentos son estados
`pending` honestos; ninguno se publica como vigente.

**Dependencias que sí condicionan la decisión A:**

| Constreñimiento | Qué impide | Estado |
|---|---|---|
| `D-SUP-02` | publicar un correo de contacto sin buzón verificado → **ninguna** ruta puede ofrecer «Contáctanos» | vigente |
| `OD-S1` | prometer atención humana antes de tener operación y horarios de soporte | abierta |
| `OI-03` — buzón real | es **información** del owner, no una decisión; sin él, ni términos ni privacidad pueden publicarse con datos de contacto | `OWNER_INFORMATION_REQUIRED` (registro `:229`) |
| Derechos de privacidad | la política prometerá «el canal para ejercer tus derechos». **Ese canal no es el soporte** y no se satisface con un formulario de tickets | pendiente con la publicación legal |

**Regla que se deriva y queda escrita:** mientras A esté vigente y no exista canal, **no
se publica ningún texto legal que prometa un canal de contacto ya disponible**. La
redacción honesta («publicaremos aquí los datos del responsable y la información de
contacto») es la que hoy está en código y es correcta.

```
NEW_LEGAL_DECISION_REQUIRED = NO
LEGAL_BLOCKERS_RAISED       = 0
```

---

## §7 · Implementation handoff

Estados permitidos por superficie, y qué puede hacer cada quien **sin abrir un backend
inexistente**:

| Superficie | Handoff | Estado |
|---|---|---|
| FAQ | `COPY_CHANGE_REQUIRED` — entrada aditiva | READY |
| Login help | `VISIBILITY_CHANGE_REQUIRED` — condicionar el enlace por capacidad | READY |
| Forgot password | `COPY_CHANGE_REQUIRED` + gating | READY |
| Password recovery | `COPY_CHANGE_REQUIRED` + gating | READY |
| Help center / help page | `NO_CHANGE_REQUIRED` | — |
| Signup help | `NO_CHANGE_REQUIRED` | — |
| Contact support CTA | `NO_CHANGE_REQUIRED` (y prohibido añadirlo) | — |
| Estados sin sesión | `NO_CHANGE_REQUIRED` (`HelpExit` en loading: opcional) | — |

**Copy exacto de la entrada de FAQ** (misma forma `q`/`a` que las 10 existentes):

```
q: 'No puedo iniciar sesión. ¿Qué hago?'
a: 'Revisa que el correo esté escrito tal como lo usaste al crear la cuenta y que la
    contraseña no tenga espacios de más. La recuperación por correo todavía no está
    habilitada en esta versión: no podemos enviarte un enlace ni restablecer la
    contraseña desde aquí. Si venías de la versión anterior del sitio, esa cuenta no
    continúa: puedes crear una nueva. Tampoco hay por ahora un canal de contacto
    escrito; esta página y las preguntas frecuentes son la única ayuda disponible.'
```

**Copy de reemplazo para `/recuperar` y `/restablecer`** (condición: capacidad no
efectiva; se restaura el copy original cuando lo sea):

```
/recuperar     título:  'Recuperar acceso'
               subtítulo: 'La recuperación por correo todavía no está habilitada.'
               cuerpo:  'Todavía no podemos enviarte un enlace para cambiar tu
                        contraseña. Mientras tanto, revisa las preguntas frecuentes.'
               acciones: 'Preguntas frecuentes' → /faq · 'Volver a entrar' → /entrar

/restablecer   título:  'Nueva contraseña'
               subtítulo: 'El restablecimiento todavía no está habilitado.'
               acciones: 'Volver a entrar' → /entrar · 'Preguntas frecuentes' → /faq
```

**Lo que NO debe tocarse todavía:**

| No | Por qué |
|---|---|
| `src/contracts/**` | el contrato es de ingeniería; ninguna superficie lo necesita para A |
| `src/v2/auth/**` | cablear la recuperación exige `C-06`; hacerlo aquí sería activar recovery falso |
| `/auth/callback` | se queda genérico; completar desde query params sería un bypass de identidad |
| `src/proposals/support.ts` y las rutas `/soporte/**` | ya son honestas; el canal es opción B, diferida |
| Diseño visual de `/faq` | **no reabrir**: FAQ está aceptada visualmente; el cambio es una fila de copy |
| `EligibilityGate` | sus cuatro estados ya cumplen |

**Propietario propuesto** (preparado, **no asignado**):

| Trabajo | Propuesto |
|---|---|
| Copy y gating de Login help / Forgot password / Password recovery | **CODEX** |
| Entrada de `/faq` | **CODEX** |
| `auth.requestRecovery` / `completeRecovery` y configuración de Auth | **MORADO** |

```
CODEX_WORKLOAD   = NOT_EVIDENCED   (no existe registro de cola de CODEX en el repo)
CODEX_ASSIGNMENT = DEFERRED        (se aplica cuando quien secuencia CODEX abra hueco)
HANDOFF_PREPARED = YES
IMPLEMENTATION_HANDOFF_READY = YES
```

No se inventa una cola ni se declara «libre»: se entrega el handoff listo y la
asignación queda explícitamente sin hacer.

---

## §8 · Frozen / regression check

Este gate no escribió código. Verificado en disco:

```
FILES_MODIFIED_TODAY_UNDER_approved/src = 0     (find -newermt 2026-10-31)
NEWEST_FILE_IN_approved/src             = 2026-10-30
CODE_CHANGED                            = NO
APPROVED_CHANGED                        = NO
```

Superficies congeladas y su estado:

| Congelada | Regla | Estado |
|---|---|---|
| Diseño visual de `/faq` | no reabrir; ya aceptado | intacto — el cambio propuesto es una fila de datos, mismo componente |
| Superficies certificadas sin dependencia de `SUP-NOLOGIN-01` (Ahora, Personas, Salas, Perfil, Ajustes, Soporte frontend cerrado) | no tocar | intactas — 0 archivos modificados |
| Auth runtime | no modificar | intacto |
| Production | no modificar | no tocada |

```
FROZEN_REGRESSIONS      = 0
UNRELATED_FILES_CHANGED = 0
```

---

## §9 · Remaining blockers

Ninguno de estos es una decisión del owner pendiente; son trabajo o información.

| # | Bloqueante | Clase | Dueño | ¿Bloquea producir esto? |
|---|---|---|---|---|
| 1 | `C-06` — SMTP `UNKNOWN`, `callbackAllowlistConfigured:false`, recovery sin cablear | backend | MORADO | no; sólo bloquea que la recuperación funcione |
| 2 | `OI-03` — buzón real | **información** del owner | owner informa | no; nada se publica con un buzón sin verificar |
| 3 | `OD-S1` — operación y horarios de soporte | producto | — | no; A mantiene «sin promesa humana» |
| 4 | Textos legales 0/3 aprobados | legal | abogado | no; las rutas ya son honestas |
| 5 | `CODEX_WORKLOAD = NOT_EVIDENCED` | secuenciación | — | no; el handoff se entrega sin asignar |
| 6 | Observación menor HS-08 (`HelpExit` ausente en `loading`) | pulido | — | no; transitorio y ya honesto |

```
BLOCKS_PRODUCTION    = NO
BLOCKS_PUBLIC_SWITCH = NO
PRELAUNCH_UX_TRUTHFULNESS_GAP = 3   (Login help · Forgot password · Password recovery)
```

No es bloqueante de release por la definición vigente —no impide servir ni desplegar—
pero es la clase de defecto que el producto no debería publicar. A lo convierte en
**corregible sin backend**, que es exactamente lo que permitió cerrarlo.

---

## §10 · No mutaciones

```
CODE_CHANGED       = NO
APPROVED_CHANGED   = NO
BACKEND_CHANGED    = NO
PRODUCTION_CHANGED = NO
AUTH_CONFIG_CHANGED = NO
SQL_EXECUTED       = NO
DEPLOY             = NO
OWNER_SIGNED_FOR   = NO
```

Archivos escritos por este gate: **1 documento** (este). El registro maestro ya estaba
actualizado por la rev. 1 y se verificó, no se volvió a escribir.

---

## §11 · Salida

```
SUP_NOLOGIN_01 = "A"
OWNER_DECISION_STATUS = "DECIDED_OWNER"
OWNER_DECISION_REOPENED = "NO"
OWNER_DECISIONS_REQUIRED_NOW = 0

PUBLIC_SUPPORT_FORM_WITHOUT_LOGIN = "NO"
HUMAN_SUPPORT_PROMISED_WITHOUT_LOGIN = "NO"
PUBLIC_TICKET_CREATION_WITHOUT_LOGIN = "NO"
ANONYMOUS_SUPPORT_CASE_CREATION = "NO"

FAQ_PUBLIC = "YES"
HELP_PUBLIC = "YES"
LEGAL_PUBLIC = "YES"          (rutas públicas; texto aprobado: 0/3)

PASSWORD_RECOVERY_STATUS = "BLOCKED_BY_BACKEND"

SURFACES_AUDITED = 12
SURFACES_REQUIRING_CHANGE = 4
SURFACES_BLOCKED_BY_BACKEND = 0
SURFACES_BLOCKED_BY_LEGAL = 0

IMPLEMENTATION_HANDOFF_READY = "YES"

FROZEN_REGRESSIONS = 0
UNRELATED_FILES_CHANGED = 0

CODE_CHANGED = "NO"
PRODUCTION_CHANGED = "NO"
BACKEND_CHANGED = "NO"
DEPLOY = "NO"
```

```
VEREDICTO: V2_SUP_NOLOGIN_01_OWNER_DECISION_RECORD_AND_IMPLEMENTATION_HANDOFF_READY
```

**STOP.** No se ejecuta implementación ni cambio de Production sin un gate posterior.
