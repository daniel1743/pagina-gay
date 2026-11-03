# V2 · PACKET CONSOLIDADO DE DECISIONES DEL OWNER PENDIENTES (R1)

**Gate:** `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / POLICY / REGISTRO DE DECISIONES DEL OWNER
**Modo:** `READ_ONLY / CONSOLIDATION ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Frontend canónico:** `v2-integration/approved` · contrato `2.0.0-design.2`
**Naturaleza:** documento de registro. **No decide nada.** Sólo ordena, clasifica y cuenta.

```
OWNER_DECISIONS_PENDING        = 7
OWNER_DATA_PENDING             = 3     (OI-01, OI-02, OI-03)
ENGINEERING_DECISIONS_PENDING  = 2
LEGAL_COUNSEL_ITEMS_PENDING    = 5

NO SQL. NO backend mutation. NO Production. NO deploy.
NINGUNA DECISIÓN EXISTENTE HA CAMBIADO.
NINGUNA DECISIÓN HA SIDO TOMADA POR EL AGENTE.
```

> **Actualización del 2026-10-29.** El owner resolvió **`D-LEG-05 = B`**
> (`OWNER_APPROVED`). `OWNER_DECISIONS_PENDING` pasa de **8 a 7** y
> `LEGAL_COUNSEL_ITEMS_PENDING` de **4 a 5** por `LC-05` (la necesidad de los
> `legal_hold` que la decisión exige poder distinguir). Detalle:
> `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`. Los recuentos de este encabezado son
> los vigentes; §D y §H.5 conservan además su forma original, marcada como tal.

> **Cómo leer esto.** Una sola fuente para lo que sigue abierto de verdad. Todo lo
> que un documento anterior marca `PENDING` y ya está decidido aparece en §A como
> **marcador desactualizado**, con su sitio exacto, para que nadie lo confunda con
> un hueco. Lo que es de ingeniería no sube al owner (§E, §F). Lo que es un dato
> no es una decisión (§G).

---

# §0 · Método y auditoría de fuentes

## 0.1 · Las fuentes nombradas: existen seis de siete

| Fuente nombrada | ¿Existe? | Qué aporta | Estado |
|---|---|---|---|
| `V2_PRESENCE_OWNER_DECISION_PACKET_R1.md` | **SÍ** | `P-01`, `P-02`, `P-03` · `PRESENCE_OWNER_DECISIONS_PENDING = 3` | vigente |
| `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md` | **SÍ** | `S-01` · `SUPPORT_OWNER_DECISIONS_PENDING = 1` | vigente |
| `V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md` | **SÍ** | confirma `D-MOD-06` intacta y `D-07 = B`; `RETENTION_PURGE = MISSING` (ingeniería, no decisión) | vigente |
| `V2_MODERATION_STAFF_QA_AMENDMENT_PACKAGE_R2_PREPARATION` | **NO** | — | **no existe ningún archivo con ese nombre.** Su contenido está en `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R2.md` §5 (`AMD-04`) y en `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md` |
| `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md` | **SÍ** | `D-ACCDEL-03` (§2.1, §6.3), `D-LEG-05` (§3) | vigente |
| `V2_ACCOUNT_DELETION_TOMBSTONE_DECISION_TECHNICAL_PACKET_R1.md` | **NO** | — | **no existe.** Lo citan el preflight `:276` y el diseño `:282`. Su contenido se reconstruye desde `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md` §7 y `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md` §2.1 |
| `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` | **SÍ** | las 7 decisiones legales aplicadas; `OWNER_DECISIONS_PENDING = 0`; `OWNER_DATA_PENDING = 3` | vigente |

**Dos fuentes nombradas no existen en disco.** No se sustituyen por invención: se
declaran, y cada decisión que citaban se reconstruye desde el documento que las
cita. `D-ACCDEL-03` se clasifica en §E con esa base.

## 0.2 · Fuentes adicionales que el barrido encontró

El encargo dice «cualquier documento vigente que marque `OWNER_DECISION=PENDING`,
`BLOCKED_BY_OWNER_DECISION` u `OWNER_APPROVAL_REQUIRED`». El barrido devolvió
veintitrés archivos; los que contienen marcadores **vivos** y no estaban en la
lista son:

| Fuente | Marcador | Qué añade |
|---|---|---|
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md` | `OWNER_DECISION_PENDING_COUNT = 4` | cuatro filas: `BLK-LEG-A-01..03`, `BLK-DEPLOY-02` |
| `V2_SUPPORT_NOVEDADES_PWA_ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md` | 3 × `OWNER_DECISION_REQUIRED` | una decisión nueva (`PW-01`); dos duplicados de `S-01` |
| `ASSISTANT_CANONICAL_ANSWER_STRATEGY_DECISION_R1.md` | `OWNER_APPROVAL_REQUIRED` | `AS-01` |
| `ASSISTANT_PROVIDER_SELECTION_DECISION_R1.md` | `OWNER_APPROVAL_REQUIRED` | `AS-02` |
| `ASSISTANT_TURN_RATE_STORE_DECISION_R1.md` | `OWNER_APPROVAL_REQUIRED` | `AS-03` → reclasificado a ingeniería (§F.2) |
| `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R2.md` | `BLOCKED_BY_OWNER_DECISION` (`:268`) | es `D-LEG-05`, **no** una decisión nueva — **resuelta el 2026-10-29 (`B`)** |
| `CHATACTIVO_CHAT2_01_MASTER_PRODUCT_FLOW_AUDIT.md` · `CHATACTIVO_CHAT2_MACROCONTEXTO_…_2026-10-20.md` | `OWNER_APPROVAL_REQUIRED` | sello de un paquete archivado del 2026-10-20; **no es decisión vigente** (§A.3) |

## 0.3 · Las cuatro clases, definidas antes de usarlas

| Clase | Qué es | Quién resuelve |
|---|---|---|
| `OWNER_DECISION` | Dos o más comportamientos **vivos** e incompatibles, sin decisión previa. No hay criterio técnico que elija entre ellos | Daniel |
| `ENGINEERING_DECISION` | La decisión es sobre cómo, no sobre qué. No cambia comportamiento visible ni política, y ya tiene una regla de producto que la enmarca (p. ej. fail-closed) | ingeniería / Agent 2, con el contrato `design.2` |
| `TECHNICAL_DERIVATION` | No es una decisión: es una consecuencia obligada de decisiones ya cerradas | ingeniería, y **no se pregunta** |
| `OWNER_DATA` | No hay opciones A/B/C: son hechos que sólo el owner tiene | Daniel, como dato |
| `LEGAL_COUNSEL` | La respuesta depende de una norma, no de una preferencia de producto | revisión jurídica |

---

# §A · Lo que está cerrado y no vuelve a aparecer

## A.1 · Las decisiones nombradas en el encargo

| ID | Qué quedó decidido | Evidencia | Reabierta |
|---|---|---|---|
| `D-01` | `A` — atestación 18+ pura, sin verificación documental; no afirmar «no guardamos edad» hasta medir Production | `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md:30` | **NO** |
| `D-02` | `A` — `/legal/normas` canónica; `/normas-comunidad` deja de presentarse como vigente | ídem `:31` · contract legal `R2` §8 | **NO** |
| `D-07` | **`B`** — retención **por clases, sin números**; `D-MOD-06` intacta | ídem `:32`, `§A.3`, `§D` | **NO** |
| `D-LEG-01` | `A` + extensión mínima de `B` sólo si `D-07` fija plazos; sin licencia promocional | ídem `:33` | **NO** |
| `D-LEG-02` | `B` — ley del domicilio del responsable; redacción bloqueada hasta `OI-01` | ídem | **NO** |
| `D-LEG-03` | `A` — documento, versión y fecha consultables en ajustes | ídem | **NO** |
| `D-LEG-04` | `C` procedimiento + `A` resultado; `CONFIRMED_MINOR_GRACE_PERIOD = NONE` | ídem + `§C` | **NO** |
| `D-MOD-01..07` | `B / B / B / B / A / B / A` — las siete recomendaciones, sin cambios | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:35-41` | **NO** |
| `D-ACCDEL-01` | `A` — baja self-service | `V2_LEGAL_OWNER_DECISION_PACKET_R1.md:28` · `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md` | **NO** |
| `D-ACCDEL-02` | `7 días` cancelables | ídem | **NO** |
| `D-SUP-01` | Soporte informativo accesible antes de la elegibilidad completa | `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md` §A.2 | **NO** |
| `D-SUP-02` | No publicar `soporte@chatactivo.cl` hasta que el buzón exista y esté monitoreado | ídem | **NO** |
| `D-PWA-01` | PWA core sí; promoción / install prompt iOS **fuera de P0** | `V2_COOKIES_RETENTION_ACCOUNT_DELETION_RECONCILIATION_R1.md:20` | **NO** |

**Y las demás ya `OWNER_APPROVED`**, cerradas en sus propios gates y no tocadas
por este: `D-PRIV-01`, `D-LAUNCH-01..05`, `D-MOD-06`, las 13 decisiones de
OPIN/Esencias, `X-1`, `X-2`, `X-4`, `AUTH-1/2/3`, `ST-01..12`, `US-*`, `RM-*`,
`TK-*`, `AD-*`, `OM-*`, cookies `ESSENTIAL_ONLY`.

```
CLOSED_DECISIONS_REOPENED = 0
```

## A.2 · Censo de marcadores desactualizados

Ninguno de estos es una decisión abierta. Se listan con su línea exacta porque
un lector que los encuentre debe saber que el documento está vencido y este no.

| Documento y línea | Dice | Por qué está vencido | Se toca en este gate |
|---|---|---|---|
| `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md:140` | `D-07` (**PENDING**) | `D-07 = B` se aplicó el 2026-10-29 (`§A.3` legal) | **NO** — se registra aquí |
| `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md:65` | «`D-07` sigue `PENDING`» | ídem | **NO** |
| `V2_COOKIES_RETENTION_ACCOUNT_DELETION_OWNER_DECISION_PACKET_R1.md:11` | `D-07` (`PENDING`) | ídem | **NO** |
| `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISION_PACKET_R1.md:374-380` | 7 filas con `PENDING` | las 7 están `OWNER_APPROVED` | **NO** |
| `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md` §0 | «19 eventos canónicos» | el conjunto canónico es **21** | **NO** (cifra, no decisión) |
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md:592-621` | `BLK-LEG-A-01`, `BLK-LEG-A-02` | sus 10 decisiones están aplicadas | **NO** |
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md:624-639` | `BLK-LEG-A-03` marcada `OWNER_DECISION_PENDING` | **no es una decisión**: son 3 datos → §G | **NO** |
| `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md:844-858` | `BLK-DEPLOY-02` (locales y FAQ) | resuelta por `D-LAUNCH-05` + el gate de SEO, que ya sirve `/faq`, `/es`, `/br`, `/mx`, `/ar` y las cuatro de ciudad (§A.4) | **NO** |

La regla del packet legal lo dice literal y este packet la adopta: *«Si alguna de
estas trece aparece marcada `PENDING` en un documento anterior, ese documento
está desactualizado, no este.»*

## A.3 · Los dos documentos archivados del 2026-10-20

`CHATACTIVO_CHAT2_01_MASTER_PRODUCT_FLOW_AUDIT.md:1108` y
`CHATACTIVO_CHAT2_MACROCONTEXTO_PARA_DANIEL_Y_CHATGPT_2026-10-20.md:2422`
terminan en `OWNER_APPROVAL_REQUIRED`. Son **el mismo** paquete archivado (el
segundo contiene el primero entre `BEGIN_ARCHIVED_SOURCE_02`), y su aprobación
era del prototipo de Magic Patterns, no de V2. La autoridad visual del programa
es `magic-approved.zip` y el frontend canónico es `v2-integration/approved`.
**No es una decisión pendiente**: es un documento histórico. Se cuenta como
`HISTORICAL_ARCHIVED = 2`, no como fila.

## A.4 · `BLK-DEPLOY-02`, verificada como cerrada antes de descartarla

No se descarta por comodidad. La fila pedía una opción entre replicar, redirigir
aceptando la pérdida o mantener V1 sirviendo esas rutas. El estado medido:

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `/faq` existe en V2 | **SÍ**, 10 preguntas de V1, responde 200 | `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_IMPLEMENTATION_R1.md:141` |
| `/es`, `/br`, `/mx`, `/ar` existen | **SÍ**, en sitemap y en rutas, 200 | ídem `:213`, `:253`, `:275` |
| Rutas de ciudad V1 conservadas | **SÍ** | ídem `:295` |
| Variantes regionales con producto | `POST_LAUNCH_OPTIMIZATION`, clasificado por el propio gate | `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_AUDIT_R1.md:343-345` |
| Verificación en preview | sirviendo el worker real, `verify:release` guard | `V2_SEO_REDIRECT_PRESERVATION_PREVIEW_VERIFICATION_R1.md` |

`STATIC_MINIMUM_SEO_AND_USER_HELP_SURFACE` está admitido por `D-LAUNCH-05` y ya
está implementado. **`BLK-DEPLOY-02` no está pendiente: está superada por
implementación.** Si el owner quiere producto regional completo, eso es P1 y no
bloquea el switch; no se convierte en decisión de este packet.

---

# §B · Presencia — las tres decisiones abiertas

Fuente: `V2_PRESENCE_OWNER_DECISION_PACKET_R1.md`. Reescritas sin perder la
diferencia entre opciones, con el `TECHNICAL_IMPACT` que aquel packet no incluía
y que este gate ha medido en el código.

## `P-01` — ¿Vuelve la disponibilidad declarada (`availability`)?

**QUESTION.** El prototipo pinta `{comuna} · {availability}` en el panel de
personas. V2 no tiene ese campo: `ProfileVM` es
`id, displayName, bio, city, photo, presence` + 6 flags
(`approved/src/contracts/models.ts:52-57`), y `ProfilePatch` sólo admite
`displayName`, `bio`, `city` (`:60`). ¿Se recupera?

**OPTIONS.**

| | Opción | Qué implica |
|---|---|---|
| **A** | **No recuperarla** | Cero cambio de contrato. El panel pierde la segunda línea del prototipo y muestra sólo ciudad (o menos, según `P-03`) |
| **B** | **Texto libre por persona** | Campo nuevo en `ProfileVM` y en el patch; reglas de longitud en `app.getRules`; **texto libre escrito por usuarios → necesita moderación**; clase de retención `R-CLASS-CONTENT`, que hoy **no tiene plazo** y por `D-07 = B` no se puede purgar |
| **C** | **Vocabulario cerrado** | No hay texto libre, pero hay que **fijar el vocabulario** (decisión nueva encadenada) y el panel se convierte en un filtro de intención: «Disponibles ahora» dejaría de ser «en línea» |

**RECOMMENDATION — A.** Nunca la C: convierte una lista de presencia en un
directorio de intenciones, y eso es otro producto. La B es la correcta **más
adelante**, en su propio gate, porque el texto libre obliga a moderación y a un
plazo de retención que hoy no existe.

**PRODUCT_IMPACT.** `A` mantiene «Disponibles ahora» como lo que es. `B` y `C`
prometen una señal que el backend no produce y que ninguna capability declara.

**PRIVACY_IMPACT.** `A` cero. `B` introduce texto libre de contenido íntimo sin
plazo de purga y sin productor de moderación. `C` introduce categorías de
intención —incluida la disponibilidad sexual— perfiladas y filtrables.

**TECHNICAL_IMPACT.** `A` = 0. `B` exige revisión del contrato `design.2`
(campo + patch + operación o extensión de `profile.updateOwn`), reglas en
`app.getRules`, y una capability nueva: **ninguna de las 102 la cubre**. `C`
exige además fijar el vocabulario en el contrato.

```
OWNER_DECISION=PENDING
```

## `P-02` — Alcance de la presencia: global o por sala

**QUESTION.** El lease certificado exige sala (`presence_join(p_room_id, …)`,
`presence_leases.room_id NOT NULL`), pero `person_card` agrega **cualquier**
lease vivo del perfil sin mirar la sala (`V2_P0_ART06_PROFILE_PRIVACY_R1.sql:120-122`).
¿Qué significa «disponible»?

**OPTIONS.**

| | Opción | Qué implica |
|---|---|---|
| **A** | **Agregación global de los leases de sala** | Visible si está en **cualquier** sala pública; `/ahora` lista a quienes están en salas. **Consecuencia que hay que decir entera: para aparecer en «Disponibles ahora» hay que entrar a una sala** |
| **B** | **Estricta por sala** | Sólo se ve a quien está en mi sala. `/ahora` desaparece o cambia de significado: sin sala no hay panel |
| **C** | **Lease global separado** | Tabla o tipo de lease nuevo, independiente de la sala |

**RECOMMENDATION — A.** Es la única que **no cuesta SQL**: el comportamiento ya
está implementado así. La B es defendible y es la más conservadora en privacidad,
pero se lleva por delante el panel de `/ahora` tal como está diseñado.

**PRODUCT_IMPACT.** `A` conserva `/ahora`. `B` lo elimina o lo reduce a la sala
actual. `C` conserva `/ahora` y añade un estado de presencia desconectado de la
navegación, con dos fuentes de verdad.

**PRIVACY_IMPACT.** `A` revela que alguien está en **alguna** sala, nunca en cuál.
`B` no revela nada fuera de la sala compartida. `C` revela disponibilidad
declarada sin contexto de sala, que es la lectura más expositiva.

**TECHNICAL_IMPACT.** `A` = 0 SQL; ya es el comportamiento de `person_card`. `B`
exige una proyección filtrada por sala (operación nueva o parámetro nuevo) y que
`/ahora` reciba la sala del espectador; hoy `/ahora` no la tiene. `C` exige
esquema nuevo y una operación de lease global; además `person_card` tendría que
elegir entre dos fuentes.

```
OWNER_DECISION=PENDING
```

## `P-03` — ¿La ciudad se sigue mostrando en el panel de `/ahora`?

**QUESTION.** El prototipo pinta `{comuna ?? city} · {availability}`. V2 pinta
sólo ciudad en el panel (`approved/src/routes/_app/ahora.tsx:142`) y también en
`/personas`, con nota de honestidad. ¿Se queda?

**OPTIONS.**

| | Opción | Qué implica |
|---|---|---|
| **A** | **Mantener en el panel** | Se conserva la línea del prototipo; el panel publica ciudad a quien está en «Disponibles ahora» |
| **B** | **Quitar del panel; conservar en `/personas` y en el perfil** | El panel pasa a nombre + avatar; la ciudad sigue disponible donde hay contexto para verla |
| **C** | **Quitar en todas partes** | La ciudad deja de ser dato de perfil visible; afecta a `/personas`, al perfil y a la futura edición |

**RECOMMENDATION — B.** El panel es el sitio con menos contexto y más exposición:
una lista de personas «disponibles» con su ciudad. `/personas` y el perfil sí dan
contexto. La C no se recomienda porque retira un dato que el perfil ya declara y
que el usuario elige.

**PRODUCT_IMPACT.** `A` fiel al prototipo. `B` una línea menos en el panel, sin
pérdida funcional. `C` cambia el modelo de perfil, no sólo el panel.

**PRIVACY_IMPACT.** `A` es la más expositiva: agrega disponibilidad + ciudad.
`B` separa las dos señales. `C` elimina la señal, con coste de producto.

**TECHNICAL_IMPACT.** `B` = **borrar un literal** (`{x.city && …}` en
`ahora.tsx:142`); cero backend. `A` = 0. `C` exige tocar `ProfileVM`/`ProfilePatch`
y `/personas`: contrato, no copy.

```
OWNER_DECISION=PENDING
```

> Las tres bloquean la **reactivación de Presence**, no el lanzamiento ni ningún
> trabajo de hoy. `F-P-01` y las sustituciones de copy siguen ejecutables.

---

# §C · Soporte — la única decisión abierta

## `S-01` — ¿Hay canal para quien **no puede iniciar sesión**?

**QUESTION.** Un ticket exige sesión: el autor sale del token. Pero quien no
puede entrar —contraseña olvidada, correo perdido, cuenta bloqueada por un factor
que no controla— es quien más necesita hablar con alguien, y hoy **no tiene
ningún camino**: `/soporte` está detrás de `_app` y exige elegibilidad, no hay
correo publicado (`D-SUP-02`) y la recuperación de contraseña resuelve sólo el
caso normal. ¿Se acepta el hueco y se dice, o se abre un canal?

**OPTIONS.**

| | Opción | Qué implica |
|---|---|---|
| **A** | **Aceptar el hueco y decirlo** | El copy, en el punto donde la persona se atasca, dirige a recuperación de contraseña y a `/faq`; **no promete un canal que no existe**. Cero infraestructura nueva. Quien no encaja en recuperación no tiene a quién escribir, y eso está dicho en la UI, no escondido |
| **B** | **Formulario público con correo de contacto** | Recoge el correo de alguien **cuya identidad no se ha verificado**, exige buzón verificado y monitoreado (`D-SUP-02`), y abre un canal de respuesta **por correo** con su propia retención, anti-abuso y privacidad. Es un producto aparte |
| **C** | **Publicar el correo como respaldo ahora** | **Prohibido por `D-SUP-02`** mientras no haya buzón verificado y monitoreado. Canal sin autoría, sin estados y sin política escrita |

**RECOMMENDATION — A.** `B` no es una pantalla, es un segundo canal: obliga a
decidir quién responde, cómo se verifica a la persona, qué se conserva y por
cuánto. `C` produce exactamente el fallo que `D-SUP-02` evita: alguien escribe,
nadie contesta, y la persona concluye que el producto la ignoró. **No se inventa
ningún buzón ni ningún formulario en este packet.**

**PRODUCT_IMPACT.** `A` carencia declarada. `B` cobertura completa a cambio de
un canal que hay que atender. `C` contradice una decisión cerrada.

**PRIVACY_IMPACT.** `A` cero. `B` PII nueva, de identidad no verificada, con
retención no definida por `R-CLASS-SUPPORT` (que asume una cuenta) y fuera del
hilo que el sistema sabe proteger. `C` el correo queda en una bandeja personal,
fuera de toda política y de toda auditoría.

**TECHNICAL_IMPACT.** `A` = copy en `EligibilityGate` (la tarea `F-S-01`, única
ejecutable hoy). `B` = endpoint público sin sesión, captcha/anti-abuso, buzón,
respuestas por correo y tabla con retención: **nada de eso existe**. `C` = 0 código,
incumple una decisión.

```
OWNER_DECISION=PENDING
```

**Duplicados absorbidos.** `V2_SUPPORT_NOVEDADES_PWA_ADMIN_HIDDEN_FRONTEND_RECONCILIATION_R1.md:46`
(«¿el gate de elegibilidad debe ofrecer una salida de ayuda?») y `:47` («¿se
publica un correo de respaldo?») son `S-01` vista desde el frontend y su opción C.
No se cuentan dos veces.

---

# §D · `D-LEG-05` — formalización

Sólo una de sus tres preguntas originales sigue abierta, y la otra que quedaba ya
está decidida desde otra puerta. Se formaliza **sólo la que sigue viva**.

| Pregunta original | Estado real | Por qué |
|---|---|---|
| **El rango de edad** | **Derivada. Cerrada** | `D-01 = A`: el servicio es 18+. Un menor confirmado es < 18. No hay número que inventar; la app no guarda fecha de nacimiento porque la edad se atestigua |
| **El efecto** (inmediato / tombstone / diferido 30 días) | **Cerrada** | `D-LEG-04 = C + A` y `CONFIRMED_MINOR_GRACE_PERIOD = NONE`: cierre de la cuenta y eliminación de datos personales **sin ventana** (`V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` §C) |
| **El alcance** (¿sólo la cuenta o también el contenido publicado?) | **No es del owner** | Depende de qué sea «dato personal» del menor en cada norma → `LC-02`, revisión jurídica (§H.4) |
| **Quién confirma y ordena el borrado irreversible** | **CERRADA — `B`** *(2026-10-29)* | `D-LEG-05 = OWNER_APPROVED`: `owner` o `admin`, **nunca** quien abrió la revisión |

## `D-LEG-05` — ¿Qué rango confirma un menor y ordena el cierre?

**QUESTION.** El flujo cautelar ya existe y está validado: `moderation_open_minor_review`
abre medida cautelar + revisión + alerta + auditoría; `moderation_dismiss_minor`
exige **dos personas distintas** y libera el hold. Falta la pieza irreversible:
quién puede **confirmar** y ordenar el cierre con borrado. Un `support` no puede;
un `moderator` decide casos, no borra cuentas. ¿Dónde está el escalón?

**OPTIONS** — compatibles con el vocabulario y la jerarquía ya aplicados
(`support` 1 · `moderator` 2 · `supervisor` 3 · `admin` 4 · `owner` 5):

| | Opción | Qué implica | Compatible con lo cerrado |
|---|---|---|---|
| **A** | **Sólo `owner`** | Una persona. Máxima restricción; coherente con `D-MOD-07 = A` (el original histórico sólo el owner) | **Sí**, pero concentra una acción irreversible en una sola persona y contradice el espíritu de «dos personas» que ya usa la revisión |
| **B** | **`owner` o `admin`, y nunca quien abrió la revisión** | Se apoya en el CHECK de dos personas distintas que **ya existe** en `minor_reviews`, y en `D-MOD-01 = B` (`admin` es autoridad nombrada) y `D-MOD-02 = C` (casos críticos con dos personas) | **Sí**, sin tocar ninguna decisión |
| **C** | **`owner`, `admin` o `supervisor`** | Añade el rol que revisa a moderadores (`D-MOD-03 = B`) | **Sí**, pero amplía a un rol más una acción irreversible que ninguna sanción de ese rol alcanza: un `supervisor` puede `ban`, no puede borrar una cuenta |
| **D** | Cualquier `moderator` | — | **No.** Contradice `D-MOD-02 = B`: un moderador no pasa de `restrict` ≤ 7 días; borrar una cuenta excede cualquier sanción de su escalón |

**RECOMMENDATION — B.** No rompe `D-MOD-01..07`: usa el escalón que `D-MOD-01 = B`
ya nombró como autoridad operativa, reutiliza el mecanismo de dos personas que ya
está en la tabla y deja `support` y `moderator` fuera por rango, no por confianza.
La A es defendible si el owner prefiere concentrar; la C sólo si prevé operar sin
`admin` disponible.

**PRODUCT_IMPACT.** `A`/`B`/`C` no cambian el flujo hasta la confirmación. Cambian
quién puede ejecutarla y, por tanto, el tiempo de exposición de una cuenta de
menor que ya está suspendida cautelarmente.

**PRIVACY_IMPACT.** Ninguna de las tres amplía datos visibles. `A` reduce el número
de personas con acceso a la acción irreversible; `C` lo amplía.

**TECHNICAL_IMPACT.** Una RPC nueva (`moderation.minor.confirm`), su capability y
su permiso por rango; el esquema ya soporta el resto (`account_holds`,
`minor_reviews` con CHECK de dos personas, `moderation_audit`). **La decisión
existe desde el 2026-10-29; no se escribe hasta que existan `R-09` y `AMD-13`.**

```
OWNER_DECISION=OWNER_APPROVED
OPTION_APPLIED=B
CONFIRMED_MINOR_CONFIRMATION=OWNER_OR_ADMIN
SEPARATION_OF_DUTIES=ENFORCED_BY_CONTRACT
DECIDED_AT=2026-10-29
RECORD=V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md
```

**Aplicada el 2026-10-29.** La opción **B** era la recomendada y la eligió el
owner; no la eligió el agente. Las opciones **A** y **C** quedan como historia del
packet y **no** se reabren. Lo que sigue sin ser del owner: el borrado físico
(`R-09`), las dos claves ajenas que hoy impiden el efecto (`AMD-13`) y la lista de
obligaciones que un `legal_hold` debe tener para contar como «estrictamente
necesario» (`LC-05`).

---

# §E · `D-ACCDEL-03` — clasificación

**La pregunta, literal** (`V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md:155`):
*¿la baja borra el perfil o lo deja como tombstone para sostener la evidencia de
moderación 24 meses?*

## E.1 · Qué está ya decidido alrededor

| Decisión cerrada | Consecuencia |
|---|---|
| `D-MOD-06 = B` | `moderation_cases`, `account_sanctions`, `moderation_appeals`, `moderation_audit` se conservan **24 meses** |
| `D-07 = B` | retención por clases; la de moderación es la única con número |
| `D-ACCDEL-01/02` | la baja existe y tiene 7 días cancelables |
| Precedencia ya fijada | `legal_hold > baja > borrado de foto > purga` |

Dos de las tres opciones del packet citado (`A` hard-delete con `CASCADE` y `B`
tombstone) **no son las únicas**, y una de ellas está prohibida por lo ya decidido:

| Opción | Efecto sobre la evidencia 24 m | ¿Admisible? |
|---|---|---|
| Hard-delete con `CASCADE` | **se lleva la evidencia** | **NO** — incumple `D-MOD-06 = B`. El propio diseño lo declara (`§2.1`: el cascade «se lleva la evidencia de moderación por delante») |
| `on delete set null` + `target_id` huérfano declarado | se conserva la evidencia, se pierde la atribución | **Sí** — es lo que ya hace `minor_reviews` (`AMD-06`) |
| Tombstone pseudonimizado | se conserva evidencia **y** atribución 24 m | **Sí**, pero conserva más dato personal después de una baja y exige justificación jurídica y decirlo en la política |

## E.2 · Clasificación

```
D-ACCDEL-03 = TECHNICAL_DERIVATION
```

**Por qué no es del owner.** La parte que parecía una elección de producto ya
está decidida: la evidencia de moderación se conserva 24 meses (`D-MOD-06`) y la
baja borra identidad y contenido (`D-ACCDEL-01`). Bajo esas dos decisiones,
**`CASCADE` queda excluido** y las dos opciones restantes son implementaciones
equivalentes en política: una conserva atribución, la otra no. Elegir entre
`set null` y tombstone no cambia ninguna promesa al usuario salvo una frase de la
política, y esa frase depende de la norma, no de una preferencia.

**Quién resuelve qué.**

| Pieza | Clasificación | Resuelve |
|---|---|---|
| `on delete set null` desde `profiles` a las tablas de moderación; `target_id` huérfano declarado | `TECHNICAL_DERIVATION` | **Ingeniería / Agent 2**, en la implementación de `execute`. No se pregunta |
| Si la atribución de 24 meses **exige** conservar un marcador pseudonimizado | `LEGAL_COUNSEL` → `LC-03` | revisión jurídica |
| Qué puede decir la política de privacidad sobre ese marcador | `LEGAL_COUNSEL` → `LC-03` | revisión jurídica |
| Si el consejo exige atribución, la elección entre tombstone y otra forma | `OWNER_DECISION` **condicional** | Daniel — **sólo si `LC-03` la abre** |

**Consecuencia práctica.** `D-ACCDEL-03` **no bloquea** la implementación de la
baja ordinaria con `set null`: el diseño puede escribirse hoy con esa pieza. Lo
que no puede escribirse sin `LC-03` es la frase de la política que describa qué
queda. No se cuenta como decisión del owner.

---

# §F · `AUTH_ENV_QA_OVERRIDE` — clasificación

## F.1 · Qué es

`approved/src/contracts/runtime.ts:107` fija `EXPECTED_SUPABASE_URL` con el ref de
**Production** y `validatePublicEnvironment` (`:109-119`) lo compara con dos
literales. El cliente **no puede** apuntar a QA: no es configuración, es
imposibilidad de código. El diseño de un override declarado está entregado
(`V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md`, `READY`) y **no implementado**.
`V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md:176` lo marca `PENDING_DECISION`.

```
AUTH_ENV_QA_OVERRIDE = ENGINEERING_DECISION
```

**Por qué no sube al owner.** No cambia comportamiento visible en Production ni
una política de producto: cambia **de dónde sale el ref esperado** para que un
build de QA pueda certificarse sin abrir la puerta a un proyecto cualquiera. Ya
tiene tres reglas que la enmarcan y no se tocan: la guarda de rol
(`payload.role !== 'anon'`), el rechazo de claves `sb_secret_*` y la
cerradura `autoConnect = false` con `BACKEND_NOT_READY`. El propio diseño fija el
resolver: *«este diseño no puede implementarse por decisión de un agente: requiere
aprobación de ingeniería»* (`§6`), porque `validatePublicEnvironment` vive en
`src/contracts/`, que `AGENTS.md` declara de ingeniería.

**Quién resuelve.** Ingeniería / Agent 2, con revisión de contrato sólo si cambia
la firma o el significado de retorno —el diseño la mantiene—. La autorización
para **ejecutar** (correr QA) es operativa; por sí sola no convierte el asunto en
decisión del owner.

**Lo que sí es del owner, y ya está decidido:** que QA sea el único entorno de
prueba (`V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`) y que el
cliente sea fail-closed. Ambas reglas son el marco, no están en discusión.

## F.2 · `AS-03` — reclasificado junto a él

`ASSISTANT_TURN_RATE_STORE_DECISION_R1.md` está marcado
`OWNER_APPROVAL_REQUIRED`, pero su propio criterio es técnico: número de piezas y
acoplamiento, con la regla de fail-closed ya fija (*store inaccesible ⇒
`unavailable`*). No cambia ninguna política visible; el propio documento concluye
que «no decidir todavía es racional» mientras el asistente esté apagado.

```
AS-03 = ENGINEERING_DECISION   (store del cupo de turnos)
```

Cualquier compromiso de gasto con un proveedor es aprobación operativa de
facturación, no política de producto.

```
ENGINEERING_DECISIONS_PENDING = 2   (AUTH_ENV_QA_OVERRIDE · AS-03)
TECHNICAL_ITEMS_WRONGLY_ESCALATED_TO_OWNER = 0   (en este packet)
```

**Nota honesta:** dos documentos anteriores sí las escalaron
(`AUTH_SESSION_FRONTEND_HANDOFF_R1.md:176` y `ASSISTANT_TURN_RATE_STORE_DECISION_R1.md`).
Este packet las devuelve a ingeniería. Eso es `TECHNICAL_ITEMS_DEESCALATED = 2`,
no una decisión nueva del owner.

---

# §G · Datos del owner — no son decisiones

## G.1 · Los tres datos

`OWNER_DATA_PENDING = 3`. Fijado por `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` §E y
por el propio registro maestro (`BLK-LEG-A-03`: *«no son decisiones: son datos que
nadie puede inventar»*).

| ID | Dato | Qué queda sin redactar | ¿Se inventa? |
|---|---|---|---|
| `OI-01` | Responsable del tratamiento: denominación, forma jurídica, domicilio, identificación fiscal | `B1` §1 y §16 · `B2` §1 | **NO** |
| `OI-02` | Proveedores y región de alojamiento (hosting, BD, storage, correo, avisos) | `B2` §4.3 | **NO** |
| `OI-03` | Canal de contacto publicable y **monitoreado** | `B1` §18 · `B2` §8.2 y §14 · `B3` §14 | **NO** — además está condicionado por `D-SUP-02` |

Ocho bloques en cuatro documentos. **Ninguno se rellena aquí**, ni con un ejemplo,
ni con «pendiente de designación», ni con un proveedor «habitual».

## G.2 · Elementos que se parecen a una decisión y no lo son

| Elemento | Por qué no se cuenta | Clasificación |
|---|---|---|
| `R-CLASS-SUPPORT`, `R-CLASS-CONTENT`, `R-CLASS-IDENTITY`, `R-CLASS-TECHNICAL`, `R-CLASS-ARCHIVE` sin plazo (17 categorías) | `D-07 = B` lo decidió así: un plazo sólo se publica con revisión jurídica **y** mecanismo ejecutable | `LEGAL_COUNSEL` → `LC-01` |
| `RETENTION_PURGE = MISSING` | No hay purgador. Es trabajo, no permiso | `ENGINEERING_PENDING`, fuera de este registro |
| `R-09` — el borrado real de la foto no existe | Bloqueo técnico declarado por el packet legal; la política depende de que exista | `ENGINEERING_PENDING` |
| `OD-S1` — quién atiende soporte y en qué horario | El packet de soporte lo dice: «no es una decisión de este contrato». No bloquea construir nada; bloquea **lanzar** con copy de disponibilidad | `OWNER_OPERATIONAL_FACT` — no entra en los contadores |
| `OD-S5` — categoría de `report_status_changed` | Resuelto en la taxonomía canónica (categoría `system`, 21 eventos / 8 categorías / 10 intents) | `CLOSED_BY_CANONICAL_TAXONOMY` |
| `BLK-LEG-A-03` del registro maestro | Es la misma fila que `OI-01..03` con otro nombre | `DUPLICATE_OF_G.1` |
| `AUTH_SESSION_QA_CERTIFIABLE = NO` | Consecuencia de `AUTH_ENV_QA_OVERRIDE`, no una decisión aparte | `DEPENDENT_ON_ENGINEERING` |

---

# §H · Registro consolidado

## H.1 · Decisiones del owner pendientes (7)

> **`D-LEG-05` salió de esta tabla el 2026-10-29.** Era la única que bloqueaba
> backend; el owner eligió la **`B`** y su estado es `OWNER_APPROVED` (§D). Las
> siete filas que quedan son las pendientes **vigentes**. Su texto de opciones no
> se toca: la diferencia entre alternativas es lo que permite decidir.

Ordenadas por §I. `OPTIONS` conserva la diferencia entre alternativas: no se
resume una opción hasta convertirla en otra.

| ID | DOMAIN | QUESTION | OPTIONS | RECOMMENDATION | BLOCKS | OWNER_DECISION |
|---|---|---|---|---|---|---|
| `P-02` | Presencia | ¿La presencia es global agregada o estricta por sala? | **A** agregación global de leases de sala · **B** estricta por sala (desaparece `/ahora`) · **C** lease global separado (esquema nuevo) | **A** | Reactivación de Presence · `/ahora` | `PENDING` |
| `P-01` | Presencia · perfil | ¿Vuelve `availability`? | **A** no recuperar · **B** texto libre (moderación + retención pendiente) · **C** vocabulario cerrado (filtro de intención) | **A** (nunca **C**) | Reactivación de Presence · contrato `design.2` | `PENDING` |
| `S-01` | Soporte | ¿Hay canal para quien no puede iniciar sesión? | **A** aceptar el hueco y decirlo · **B** formulario público + correo (producto aparte) · **C** publicar el correo (prohibido por `D-SUP-02`) | **A** | Copy de `/soporte` y del gate de elegibilidad (`F-S-01`) | `PENDING` |
| `P-03` | Presencia · copy | ¿La ciudad se muestra en el panel de `/ahora`? | **A** mantener en el panel · **B** quitar del panel, conservar en `/personas` y perfil · **C** quitar en todas partes (contrato) | **B** | Panel de `/ahora` (un literal) | `PENDING` |
| `PW-01` | PWA · iOS | ¿Se activa ventana sin chrome en iOS (`apple-mobile-web-app-capable` + barra de estado)? | **A** añadirlo · **B** dejarlo como está (el manifiesto ya declara `display: standalone`, que es lo que usa Android) · **C** retirar `display: standalone` del manifiesto (afecta también a Android) | **B** — sin coste y sin efecto en lo que ya funciona | Nada bloqueante: la PWA funciona sin el meta | `PENDING` |
| `AS-01` | Asistente · producto | ¿Qué estrategia responde: sólo texto aprobado o generación acotada? | **A-texto** (hoy: párrafo exacto de la KB) · **A-id** (el modelo elige un id, con abstención explícita) · **B** piezas combinatorias acotadas · **C** generación con validadores (única con riesgo de inventar) | **A-id** | Activación del asistente (hoy apagado, fail-closed). **No bloquea el lanzamiento** | `PENDING` |
| `AS-02` | Asistente · proveedor | ¿Qué familia de proveedor, y con qué retención de contenido? | **1** Anthropic clase pequeña · **2** OpenAI clase pequeña · **3** Google Flash · **4** DeepSeek · **5** modelo abierto autoalojado. Criterio de primer orden: **sin retención** | **1**, con **2** como segunda | Activación del asistente. **No bloquea el lanzamiento** | `PENDING` |

## H.2 · Decisiones de ingeniería (2) — no se piden al owner

| ID | DOMAIN | QUESTION | OPTIONS | RECOMMENDATION | BLOCKS | RESUELVE |
|---|---|---|---|---|---|---|
| `AUTH_ENV_QA_OVERRIDE` | Runtime · QA | ¿Cómo elige el build el proyecto Supabase sin abrir la puerta a uno cualquiera? | **A** ref desde el manifest con `env` declarado · **B** constante por build · **C** mantener imposibilidad de código | **A** (diseño `READY`, no implementado) | Certificación de sesión **desde el cliente contra QA** | ingeniería / Agent 2 |
| `AS-03` | Asistente · cupo | ¿Dónde vive el store de turnos? | **B** Postgres · **C** Redis/KV gestionado · **D1** sólo capa de borde, sin presupuesto de producto | **C** con **B** condicionada | Activación del asistente | ingeniería |

## H.3 · Derivaciones técnicas (2) — no se preguntan

| ID | Qué es | Resuelve |
|---|---|---|
| `D-ACCDEL-03` | `on delete set null` + `target_id` huérfano; **`CASCADE` excluido** por `D-MOD-06` | ingeniería / Agent 2 |
| Rango de edad del menor confirmado | `< 18`, derivado de `D-01 = A` | no se pregunta |

## H.4 · Revisión jurídica (5) — no son decisiones de producto

| ID | Punto | Qué espera |
|---|---|---|
| `LC-01` | Plazos de retención de las 17 categorías sin número | tabla aprobada **y** mecanismo que la ejecute (`D-07 = B`) |
| `LC-02` | Menor confirmado: alcance del borrado más allá de la cuenta (contenido publicado) y licitud de lo que se conserva | revisión jurídica |
| `LC-03` | Licitud y necesidad de conservar un marcador pseudonimizado tras la baja (atribución 24 m) y qué puede decir la política | revisión jurídica |
| `LC-04` | Revisión final de los tres textos obligatorios antes de publicar —y, si `AS-02` elige proveedor, su tratamiento de datos | `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES` |
| `LC-05` | **Añadido el 2026-10-29 por `D-LEG-05`.** Qué obligaciones son «estrictamente necesarias» para que un `legal_hold` prevalezca sobre el borrado de un menor confirmado | lista cerrada de `reason_code`; hoy `legal_holds.reason_code` es texto libre y la regla no es ejecutable |

## H.5 · Contadores

```
OWNER_DECISIONS_PENDING        = 7    (P-01, P-02, P-03, S-01, PW-01, AS-01, AS-02)
OWNER_DATA_PENDING             = 3    (OI-01, OI-02, OI-03)
ENGINEERING_DECISIONS_PENDING  = 2    (AUTH_ENV_QA_OVERRIDE, AS-03)
LEGAL_COUNSEL_ITEMS_PENDING    = 5    (LC-01 … LC-05)
TECHNICAL_DERIVATIONS          = 3    (D-ACCDEL-03, rango del menor, AMD-13)
HISTORICAL_ARCHIVED            = 2    (los dos CHATACTIVO del 2026-10-20)
OWNER_DECISIONS_APPLIED_SINCE  = 1    (D-LEG-05 = B, 2026-10-29)
```

> El recuento original de este bloque era `8 / 3 / 2 / 4 / 2 / 2`. Cambió el
> 2026-10-29 por `D-LEG-05`: una decisión sale, entra `LC-05` y entra `AMD-13`
> —dos claves ajenas que impiden ejecutar el efecto y que son trabajo de
> ingeniería, no una pregunta—. Las dos filas de `TECHNICAL_DERIVATIONS` previas
> siguen igual.

---

# §I · Orden por lo que bloquea

Ninguna decisión se toma aquí. Este es el orden en que conviene preguntarlas,
porque cada nivel hace que el siguiente sea utilizable.

| Nivel | Qué bloquea | Decisiones | Cuántas |
|---|---|---|---|
| **1 · QA inmediato** | La certificación de sesión de extremo a extremo desde el cliente contra QA | *(ninguna del owner: `AUTH_ENV_QA_OVERRIDE` es de ingeniería)* | 0 |
| **2 · Backend** | La operación irreversible y lo que la rodea | *(ninguna: `D-LEG-05 = B` aplicada el 2026-10-29; el backend espera `R-09`, `AMD-13` y `LC-05`, que no son decisiones)* | 0 |
| **3 · Frontend** | El panel de `/ahora` y el copy de ayuda: lo que se pinta en cuanto se reabra Presence o se escriba el texto de soporte | `P-02` · `P-01` · `S-01` · `P-03` | 4 |
| **4 · Production** | El switch público | *(ninguna: `BLK-DEPLOY-02` está superada por implementación; los textos esperan `OI-01..03` + `LC-01..04`, que no son decisiones)* | 0 |
| **5 · No bloqueante** | Nada del lanzamiento | `PW-01` · `AS-01` · `AS-02` | 3 |

**Lectura.** Tras la aplicación de `D-LEG-05 = B`, **ninguna** decisión del owner
bloquea backend ni bloquea Production por sí sola: lo que bloquea el switch son
tres datos y una revisión jurídica, y lo que bloquea el backend de menores es
trabajo de ingeniería (`R-09`, `AMD-13`) y una lista que fija el consejo (`LC-05`).
De las cuatro del nivel 3, tres (`P-01`, `P-02`, `P-03`) bloquean la
**reactivación de Presence**, que no está en el camino crítico del lanzamiento, y
`S-01` bloquea una frase del copy de soporte que sí se publica: no se puede
escribir a medias, pero se escribe en un solo sitio —el punto donde la persona se
atasca— y no bloquea nada más.

---

# §J · Verificación

| Comprobación | Resultado | Cómo se comprobó |
|---|---|---|
| `CLOSED_DECISIONS_REOPENED` | **0** | tabla §A.1 contra `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` y `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md` |
| `DUPLICATE_DECISIONS` | **0** | duplicados absorbidos y declarados: `BLK-LEG-A-01/02` (superseded), `BLK-LEG-A-03` = `OI-01..03`, `BLK-DEPLOY-02` (superada), dos marcadores de PWA = `S-01`, `AMD-04` = `D-LEG-05` |
| `OWNER_DECISIONS_PENDING` | **7** | §H.1 — `D-LEG-05` aplicada el 2026-10-29 (`OWNER_APPROVED = B`, §D) |
| `OWNER_DECISIONS_APPLIED_SINCE` | **1** | `D-LEG-05` → `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md` |
| `OWNER_DATA_PENDING` | **3** | §G.1 — `OI-01`, `OI-02`, `OI-03`, ninguno rellenado |
| `ENGINEERING_DECISIONS_PENDING` | **2** | §F |
| `LEGAL_COUNSEL_ITEMS_PENDING` | **5** | §H.4 — `LC-05` añadido por `D-LEG-05` |
| `TECHNICAL_ITEMS_WRONGLY_ESCALATED_TO_OWNER` | **0** | §F: dos documentos previos sí las escalaron; este packet las devuelve (`TECHNICAL_ITEMS_DEESCALATED = 2`) |
| Decisiones tomadas por el agente | **0** | ninguna fila de §H.1 tiene opción elegida |
| Fuentes nombradas inexistentes | **2** | §0.1, declaradas y reconstruidas, no inventadas |
| `SQL_EXECUTED` | **NO** | — |
| `PRODUCTION_CHANGED` | **NO** | — |
| `CODE_MODIFIED` | **NO** | 0 archivos de `v2-integration/approved` tocados |
| `DEPLOY` | **NO** | — |
| `LEGAL_TEXT_PUBLISHED` | **NO** | — |
| `PRESENCE_ACTIVATED` | **NO** | — |
| `OPIN` / `ESENCIAS` | **ocultos, sin cambios** | — |

---

# Veredicto

`V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_READY`

Siete decisiones del owner, tres datos, dos de ingeniería, cinco puntos de revisión
jurídica y tres derivaciones técnicas. Lo que parecía una cola larga se reduce
porque la mayor parte de los marcadores `PENDING` que quedan en el repositorio
están **vencidos**: los siete de moderación, los diez legales y los cuatro del
registro maestro apuntan a decisiones ya aplicadas el 2026-10-29.

Tres cosas conviene no perder. La primera: **ninguna decisión del owner bloquea ya
backend ni Production** —`D-LEG-05` se aplicó el 2026-10-29 como `B` y lo que queda
son trabajo y consejo (`R-09`, `AMD-13`, `LC-05`)—. La segunda: `D-ACCDEL-03` y
`AUTH_ENV_QA_OVERRIDE` **no son del owner** —el primero se deriva de `D-MOD-06`, el
segundo es del contrato de ingeniería—, y subirlos habría sido exactamente el error
que este packet evita. La tercera: dos de las fuentes nombradas en el encargo no
existen en disco, y lo que citaban se reconstruyó desde quien las cita, no desde la
imaginación.

**STOP. NO SQL. NO Production. NO deploy.**
