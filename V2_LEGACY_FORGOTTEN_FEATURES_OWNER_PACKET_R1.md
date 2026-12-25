# V2 · FUNCIONES LEGACY OLVIDADAS — PAQUETE DEL OWNER (R1)

**Gate:** `V2_LEGACY_FORGOTTEN_FEATURES_OWNER_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGACY REVIEW / OWNER DECISIONS
**Modo:** `DOCUMENTATION ONLY` · `READ_ONLY`
**Fecha:** 2026-10-29

```
NO SQL. NO backend. NO Production. NO deploy.
NO reactivar funciones. NO cambiar rutas. NO implementar nada.
NINGUNA OPCIÓN ELEGIDA POR EL AGENTE.
```

```
FEATURES_REVIEWED                = 9
OWNER_DECISIONS_REQUIRED         = 0   (fue 3; cerradas el 2026-10-29 — §7)
KEEP_CANDIDATES                  = 3
REPLACE_CANDIDATES               = 2
DEFERRED                         = 3
RETIRE_CANDIDATES                = 1
UNVERIFIED                       = 0
P0_BLOCKERS_CREATED              = 0
```

> **Estado del paquete.** La versión original de este documento abría **tres**
> decisiones (`LEG-PREM-01`, `LEG-HET-01`, `O10`). El owner las aprobó el
> **2026-10-29** y están aplicadas en **§7**; las fichas de §2 y las preguntas de §4
> se conservan tal como se redactaron, con la resolución marcada al lado.

**El hallazgo que ordena el paquete:** **tres de las nueve ya fueron decididas por el
owner el 2026-10-27** y están registradas con fecha en
`CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md` — `R2` (canales destacados),
`R4` (foro anónimo) y `R5` (rondas). No se reabren. La cuarta decisión de ese
registro, `R6` (salud mental / foro psicológico), **no es una de las nueve**:
pertenece a otra función y no se cuenta aquí (§7-B). **Ninguna es P0.**

---

## §0 · Método: qué se leyó, y la regla

**Regla aplicada al pie de la letra:** nada se clasifica por memoria. Cada campo de
§2 apunta a un archivo y una línea que se abrió en este gate. Cuando no hubo
evidencia, el campo lo dice.

| Fuente | Qué se extrajo |
|---|---|
| `v2-integration/approved/src/v2/legacy-routes.json` (59 líneas, leído entero) | 13 reglas `gone` y 31 `redirect` |
| `v2-integration/approved/src/v2/legacy-routes.ts:69` | el matcher: `if (rule.kind === 'gone') return { status: 410 };` |
| `src/App.jsx` (rutas V1, líneas 386-670) | estado real de cada ruta |
| `src/config/rooms.js` (leído entero) | consolidación de salas y estado de `gaming` / `hetero-general` |
| `src/services/{forumService,featuredAdsService,socialService}.js` | si hay persistencia real o sólo presentación |
| `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md` | `R1–R8` (cerradas) y `O1–O12` (abiertas) |
| `CHACTIVO_V1_FORGOTTEN_FEATURES_INDEX_R1.md` | la ficha previa de cada función (F-01…F-26) |
| `v2-integration/approved/src/{contracts,proposals,routes}` | si V2 tiene equivalente |

**Dos greps negativos que importan:** `grep -rn "410"` en `src/`, `public/` y
`functions/` de V1 devuelve **cero** resultados — el 410 sólo existe en V2. Y
`grep -rniE "\bpase\b"` en `src/` de V1 devuelve **cero** — «Pase» no está en el
código legacy (ver §3-C).

---

## §1 · Las nueve, en una tabla

| # | Función | Legacy | Ruta V1 | Ruta V2 | Fit V2 | Owner |
|---|---|---|---|---|---|---|
| 1 | Chat anónimo | `YES` (informativa, sin chat) | `ACTIVE` | redirect → `/entrar` | KEEP | sin decisión pendiente |
| 2 | Foro anónimo | `YES` (código completo, sin importador) | redirect | redirect → `/chat/salas` | REPLACE | cerrada `R4` |
| 3 | Premium / Pase | `YES` (sin cobro) | `ACTIVE` (noindex) | redirect → `/` | DEFER | **`LEG-PREM-01` = DEFER** |
| 4 | Publicidad / canales destacados | `YES` (activa, viva) | `ACTIVE` | `NO_ROUTE` | REPLACE | `R2` + **`O10` = REPLACE** |
| 5 | Vertical `/hetero` | `YES` (viva) | `ACTIVE` | **`410`** | DEFER | **`LEG-HET-01` = DEFER** |
| 6 | Eventos / rondas | `YES` (cadena cortada) | `NO_ROUTE` | **`410`** | DEFER | cerrada `R5` |
| 7 | Gaming / videochat | `YES` (landing SEO) | redirect | **`410`** | RETIRE | sin feature |
| 8 | Favoritos / seguimiento | `YES` (viva, máx. 15) | `ACTIVE` | parcial (sólo OPIN) | KEEP | ingeniería |
| 9 | Salas por intención | `YES` (archivadas con aviso) | `HIDDEN` | redirect genérico | KEEP | sin feature |

---

## §2 · Fichas

### 1 · Chat anónimo

```
LEGACY_EXISTS            = YES  — pero NO es un chat
V2_EQUIVALENT            = NONE (contenido cubierto por /faq y /legal/normas)
CURRENT_ROUTE_STATE      = V1 ACTIVE · V2 redirect → /entrar
BUSINESS_VALUE           = LOW
PRODUCT_FIT_V2           = KEEP (archivada; el contenido no se pierde)
OWNER_DECISION_REQUIRED  = NO — no hay nada que decidir: no era un chat
```
**Evidencia.** Ruta viva: `src/App.jsx:627`. Página: `src/pages/AnonymousChatPage.jsx`
— sus dos únicas acciones son `handleRegister` y `handleLogin`, ambas a `/auth`
(`:35-42`), más un «quick escape» a Google (`:44-48`). **Sin maquinaria de chat**:
`grep -niE "socket|sendMessage|onSnapshot|addDoc|messages"` sólo devuelve un icono
de lucide y un `<MessageSquare>`. SEO: `public/robots.txt:38` (`Allow:
/anonymous-chat`) y `public/sitemap.xml:86` (fuera del sitemap «mientras se
mantiene»). En V2: `legacy-routes.json:29` → `/entrar`.

> **Corrección a la ficha previa.** El índice V1 la llamaba «Sala de Apoyo Anónima …
> Pública, sin chat real» (F-03). Medido: **no es una sala, es una página
> informativa**. No hay nada que reactivar; hay texto que puede alimentar `/faq`.
>
> **Corrección de conteo (2026-10-29).** Esta ficha se clasificó primero como
> «cerrada por `R6`». **No lo está**: `R6` decide «salud mental / foro psicológico =
> `DEFER_INDEFINITE`», que es **otra función, fuera de las nueve**. La razón para no
> preguntar aquí es más simple y no necesita registro: **no había chat**, así que no
> hay función que devolver.

---

### 2 · Foro anónimo

```
LEGACY_EXISTS            = YES — código completo, CERO importadores
V2_EQUIVALENT            = NONE
CURRENT_ROUTE_STATE      = V1 redirect → /chat/principal · V2 redirect → /chat/salas
BUSINESS_VALUE           = HIGH (única superficie de apoyo entre pares que existió)
PRODUCT_FIT_V2           = REPLACE (el formato sirve; el anonimato choca)
OWNER_DECISION_REQUIRED  = NO — cerrada por R4 (RECOVER_LATER, 2026-10-27)
```
**Evidencia.** Página de 366 líneas con estructura completa: 5 categorías
(`AnonymousForumPage.jsx:12`), listado, filtro, orden, modal de creación y detalle
(`:143-148`). **No tiene importador**: `grep -rn "AnonymousForumPage" src/` no
devuelve nada fuera de su propio archivo; las rutas redirigen
(`src/App.jsx:629-632`). **Y tiene capa de datos real**:
`src/services/forumService.js:11-12` (`forum_threads`, `forum_replies`).

**El detalle que decide el «cómo», no el «si»:** el foro **no era anónimo en la
base**. `forumService.js:23` lanza `'Debes estar autenticado para usar el foro'` y
`:40` guarda `author_id: actor.id` — el id real del perfil — mientras muestra
«Usuario Anónimo #xxxx». Es decir: **pseudónimo en pantalla, identificado en la
base**. Eso es exactamente lo compatible con registro obligatorio; el anonimato
real no lo es. Apagado el 2026-03-06 y marcado «TEMPORAL» (`sitemap.xml:82`,
`robots.txt:52-53`). En V2: `legacy-routes.json:27-28` → `/chat/salas`.

> **Valor recuperable, con las cuatro etiquetas del gate:** `CONTENT_FORMAT = YES`
> (cinco categorías de apoyo entre pares), `READ_ONLY = YES` (el corpus de
> `forum_threads` puede leerse sin reabrir escritura), `ARCHIVE = YES`, `NONE = NO`.
> **Lo que no vuelve:** el anonimato real y la entrada sin cuenta.

---

### 3 · Premium / Pase

```
LEGACY_EXISTS            = YES (página informativa; NUNCA cobró)
V2_EQUIVALENT            = NONE para monetización; el vocabulario «plan/pase» vive
                           sólo en una propuesta no implementada
CURRENT_ROUTE_STATE      = V1 ACTIVE (noindex, tras auth) · V2 redirect → /
BUSINESS_VALUE           = UNKNOWN (precio nunca definido; cero cobros)
PRODUCT_FIT_V2           = DEFER
OWNER_DECISION_REQUIRED  = NO — resuelta el 2026-10-29: `LEG-PREM-01 = DEFER` (§7-A)
```
**Evidencia.** `PremiumPage.jsx` es una lista de seis beneficios (`:18-25`) con un
botón que abre «Premium en preparación: el checkout y las funciones de pago todavía
no están habilitados … no realiza ningún cobro» (`:29-33`). Precio:
«El precio se definirá cuando exista checkout» (`:136`) y «no se debe interpretar
esta pantalla como una oferta activa» (`:169`). `noindex, nofollow` (`:50-52`).
En V2 no hay ruta: `legacy-routes.json:32` → `/`.

**«Pase» no existe en V1.** Cero apariciones de la palabra en `src/`. El término es
de **V2**: `src/proposals/album.ts:6` (`ViewerPlan = 'free' | 'premium'`), `:35-43`
(`canUseAlbumPass`, `passBalance`), `AlbumPanel.tsx:66,91` («Pase de Álbum») y
`capabilities.json:1061` («Premium-owner Album Pass transaction»). Pero esa
capacidad es `socialAlbum = NOT_IMPLEMENTED_YET` (`capabilities.json:1056-1062`).

> **Lo que este paquete NO concluye:** que Chactivo vaya a ser gratis. El legacy no
> cobró porque no había checkout, no porque el producto decidiera no cobrar. La
> pregunta se abrió como `LEG-PREM-01` y **el owner la cerró el 2026-10-29**:
> `DEFER`, con `FREE_FOREVER = NO` y `PREMIUM_MODEL_DEFINED = NO` (§7-A).

---

### 4 · Publicidad / canales destacados

```
LEGACY_EXISTS            = YES — y está VIVA en V1
V2_EQUIVALENT            = NONE
CURRENT_ROUTE_STATE      = V1 ACTIVE (dentro de /chat/:roomId) · V2 NO_ROUTE
BUSINESS_VALUE           = UNKNOWN como negocio; MEDIUM como atención
PRODUCT_FIT_V2           = REPLACE (retirado como producto legacy; superficie futura abierta)
OWNER_DECISION_REQUIRED  = NO — resuelta el 2026-10-29: `O10 = REPLACE` (§7-C)
```
**Evidencia de que existe y funciona.** Columna montada en el chat real:
`ChatPage.jsx:37` (import), `:8248-8252` (render), `:8570` (disparador móvil), y
`ChatPage` es la ruta `/chat/:roomId` (`App.jsx:625`). Servicio:
`featuredAdsService.js:19` (`featured_ads`), con Firestore, Supabase y respaldo
local `src/data/featuredChannels.json`. Métrica de clic:
`featuredAdsService.js:305-308` (`record_featured_ad_click`). Panel:
`AdminFeaturedAdsPanel.jsx:30`.

**¿Era monetizable de verdad?** El inventario dice: **anuncios de terceros con
enlace externo** (Telegram, X), programación por fecha (`startsAt`/`endsAt`) y
contador de clics. Lo que **no** hay: precio, cobro, contrato, inventario de
slots — `grep -niE "precio|pago|cobr|contrato|inventario|slot"` en el panel y el
servicio devuelve **cero**. Es una superficie de promoción con métrica, no un
sistema comercial.

**Ya decidido:** `R2` (2026-10-27) — «Canales destacados» = publicidad, no feature
social, clasificado `ADVERTISING_LEGACY`, **no se diseña sistema publicitario
nuevo** (`D-MIG-06`). **`O10` quedó abierto** — conservar el histórico en sólo
lectura o descartarlo — y el owner lo cerró el **2026-10-29** como **`REPLACE`**
(§7-C): «Canales destacados» se retira como producto legacy, la monetización futura
queda **permitida** y las cuatro superficies (`PROMOTED_ROOMS`, `EVENTS`,
`SPONSORED_PLACEMENT`, `ADVERTISING`) quedan abiertas **sin diseñarse**.
`D-MIG-06` advierte además que `featured_participants` **no** es publicidad
(personas destacadas) y su clasificación (`O12`) queda fuera de esta función.

---

### 5 · Vertical `/hetero`

```
LEGACY_EXISTS            = YES — y V1 la sigue sirviendo hoy
V2_EQUIVALENT            = NONE
CURRENT_ROUTE_STATE      = V1 ACTIVE (excluida de indexación) · V2 410
BUSINESS_VALUE           = LOW
PRODUCT_FIT_V2           = DEFER
OWNER_DECISION_REQUIRED  = NO — resuelta el 2026-10-29: `LEG-HET-01 = DEFER` (§7-B)
CODE_DECISION_WITHOUT_OWNER_RECORD = YES (fue) → RESOLVED_BY_OWNER_DECISION
```
**Ver §3-A.** Es el único caso de las nueve donde el código eliminó una superficie
que **funciona**, y no había registro de que el owner lo decidiera. Desde el
**2026-10-29** sí lo hay: `DEFER` (§7-B) — no vuelve en P0 y el 410 puede quedarse
por ahora, sin registrar retiro permanente.

---

### 6 · Eventos / rondas

```
LEGACY_EXISTS            = YES, pero inalcanzable (cadena cortada)
V2_EQUIVALENT            = NONE
CURRENT_ROUTE_STATE      = V1 NO_ROUTE · V2 410
BUSINESS_VALUE           = MEDIUM
PRODUCT_FIT_V2           = DEFER
OWNER_DECISION_REQUIRED  = NO — cerrada por R5 (DEFER, 2026-10-27)
```
**Evidencia de la cadena cortada, eslabón por eslabón.** `scheduledEvents.js:11-20`
define rondas rotando cada 3 h en `principal`. `EventsCalendar` sólo se importa en
`ChatLandingPage.jsx:19,270`; y `ChatLandingPage` sólo se importa en
`ChatSecondaryPage.jsx:16`, cuya ruta `/chat-secondary/:roomId` **redirige**
(`App.jsx:626`). El otro camino — `EventosModal` en `LobbyPage.jsx:1292` — queda
interceptado antes por la lista de «próximamente» (`LobbyPage.jsx:148-156`), y el
modal es un estado vacío explícito: «No hay eventos publicados … No mostramos
anuncios, fiestas o fechas de ejemplo como si fueran actividades confirmadas»
(`EventosModal.jsx:22-26`). `EventReminderPopup` **no tiene importadores**.
El lado admin sí existe (`AdminEventosPanel.jsx`, `eventosService.js`). En V2:
`legacy-routes.json:11` (`gone`), y en V1 nunca hubo ruta `/eventos`.

> **Nota de honestidad:** el producto ya escribió la posición ética («no inventar
> agenda»). Eso no requiere decisión; lo que R5 difirió es si las rondas vuelven.

---

### 7 · Gaming / videochat

```
LEGACY_EXISTS            = YES como landing SEO; NO como función
V2_EQUIVALENT            = NONE
CURRENT_ROUTE_STATE      = V1 HIDDEN (redirect) · V2 410
BUSINESS_VALUE           = LOW
PRODUCT_FIT_V2           = RETIRE
OWNER_DECISION_REQUIRED  = NO — no hay función detrás (condición 4)
```
**Evidencia.** Rutas en V1: `/gaming`, `/video-chat-gay` → `/chat/principal`,
marcadas «⏸️ TEMPORAL: gaming oculto» (`App.jsx:456-459`); `/chat/gaming` igual
(`:623-624`). La sala `gaming` existe **desactivada y bloqueada** (`rooms.js:17,79-88`).
`GamingLandingPage.jsx` es una landing, no una sala. `D-MIG-09` #4 y #5
(2026-10-27) ya concluyeron «nada que recuperar» y «no hubo videollamada». En V2:
`legacy-routes.json:9-10,12` (`gone`).

> **Lo que queda declarado:** el 410 de `/gaming` comparte con `/hetero` la ausencia
> de registro del owner — pero **no comparte la naturaleza**: aquí no se apaga nada
> que funcione. Por eso no se cuenta como decisión.

---

### 8 · Favoritos / seguimiento

```
LEGACY_EXISTS            = YES — viva en V1
V2_EQUIVALENT            = PARCIAL: favoritos de OPIN sí; favoritos de personas NO
CURRENT_ROUTE_STATE      = V1 ACTIVE (dentro de la app) · V2 NO_ROUTE propio
BUSINESS_VALUE           = LOW
PRODUCT_FIT_V2           = KEEP (como dependencia de función futura)
OWNER_DECISION_REQUIRED  = NO — depende de un contrato que no existe (condición 4)
```
**Evidencia.** `socialService.js:2292-2306` (máximo 15, `arrayUnion`), `:2319-2330`
(quitar), `:2607-2610` (listar), con rama Supabase vía
`supabasePrivateChatService`. UI: `FavoritesModal.jsx`. En V2 el equivalente
existe **sólo para OPIN** — `capabilities.json:317,328` (`opin.setFavorite`,
`opin.listFavorites`) —, y para personas está declarado pendiente en dos sitios:
`personas.tsx:20-23` (`PENDING_FILTERS`: «Favoritos», «Siguiendo», «Interés mutuo») y
`ChatShell.tsx:281` (««Favoritos» del prototipo no existe en el contrato y no se
pinta»).

> No se pregunta al owner: no hay contrato que lo sostenga. El día que Personas
> gane esos campos, es una tarea de ingeniería.

---

### 9 · Salas por intención

```
LEGACY_EXISTS            = YES — existieron y se archivaron con aviso explícito
V2_EQUIVALENT            = rooms.list (salas genéricas, sin semántica de intención)
CURRENT_ROUTE_STATE      = V1 HIDDEN (aviso de archivo) · V2 redirect → /chat/salas
BUSINESS_VALUE           = MEDIUM
PRODUCT_FIT_V2           = KEEP
OWNER_DECISION_REQUIRED  = NO
```
**El maestro la dejó `UNVERIFIED`. Ya hay evidencia, y no es memoria.** Cuatro
superficies funcionaron como destinos separados y hoy renderizan un aviso de
archivo: `conversas-libres` (`App.jsx:465-486`), `global` (`:524-538`), `amistad`
(`:566-588`) y `quedar-ya` (`:594-615`), todas con `NoindexRouteNotice` y textos
como «La antigua sala amistad ya no existe como superficie independiente»
(`:571-574`). La consolidación está fechada en el propio código:
`rooms.js:3-5` — «CONSOLIDACIÓN DE SALAS 2026-02-10 · SOLO SALA PRINCIPAL activa …
Las demás salas permanecen cerradas **hasta nueva decisión manual**». Y la
segmentación por intención sobrevive como texto de sala: `ChatPage.jsx:119`
(«¿Buscas nuevos amigos? ¡Este es el lugar!»). En V2 todas caen en el catch-all
`/chat/:roomId → /chat/salas` (`legacy-routes.json:52-57`) y la sala se elige en una
lista («Elige una sala», `ChatShell.tsx:183`) sobre `rooms.list`
(`capabilities.json:460`).

> **Cómo se cierra el `UNVERIFIED`:** la función existió (rutas + avisos + fecha de
> consolidación). Lo que **no** se puede afirmar es que hubiera un modelo formal de
> «intención» — no hay campo, ni contrato, ni tabla. La «nueva decisión manual» que
> el código esperaba ya está resuelta por arquitectura: V2 lista salas; nombrarlas
> por intención es contenido, no una decisión pendiente.

---

## §3 · Las cinco atenciones especiales

### A · `/hetero` — el 410 existe, y no tiene registro

| Comprobación | Resultado |
|---|---|
| ¿El 410 existe? | **SÍ, en V2.** `legacy-routes.json:13-16` marca `gone` `/hetero`, `/hetero/chat`, `/hetero/amistad` y **`/chat/hetero-general`**; `legacy-routes.ts:69` devuelve `{ status: 410 }`. Test que lo fija: `seo-redirect-preservation.test.ts:131-135` |
| ¿Existe en V1? | **NO.** `grep -rn "410" src/ public/ functions/` = 0 resultados |
| ¿V1 la sigue sirviendo? | **SÍ.** `App.jsx:390-395` renderiza `<HeteroLandingPage variant="home|chat|amistad" />`; la sala `hetero-general` está `enabled: true` (`rooms.js:11,45-53`); hay navegación viva (`ChatBottomNav.jsx:462-476,542-543`, `ChatSidebar.jsx:115,372-376`), captación (`GuestUsernameModal.jsx:65,80,231`) y un rol «Hetero Curioso» (`profileRoles.js:61`) |
| ¿Hay registro del owner? | **NO** al medir este gate. `grep -rni "hetero"` en `docs` y raíz devuelve sólo auditorías y un plan de implementación de 2026-03-20. `R1–R8` y `O1–O12` no la mencionan. La ficha F-26 dice `NEEDS_OWNER_RECALL`. **Hoy sí lo hay:** `LEG-HET-01 = DEFER`, 2026-10-29 (§7-B) |

```
CODE_DECISION_WITHOUT_OWNER_RECORD = YES (fue) → RESOLVED_BY_OWNER_DECISION 2026-10-29
OWNER_RECORD                        = LEG-HET-01 = DEFER (§7-B)
```

**Lo que esto significaba, sin adornos:** alguien decidió en V2 que un segmento entero
—tres landings y una sala activa— responde 410, y **no constaba que el owner lo
decidiera**. El código tomó la decisión; el registro no la tenía. No es que el owner
la hubiera borrado: es que nunca constaba que la cerrara.

**Lo que el owner resolvió el 2026-10-29, y lo que NO resolvió:** resolvió el
**estado** — `/hetero` no vuelve en P0, el 410 puede permanecer por ahora, y **no se
registra retiro permanente**; la reevaluación futura queda permitida. **No** ratificó
la eliminación del segmento, y por eso la ficha no se cierra como `RETIRE`: se cierra
como `DEFER`. La diferencia importa el día que se revise: `DEFER` deja la puerta
abierta y la evidencia de §3-A sigue siendo la que la abre.

### B · Publicidad — sí era una superficie, no un nombre bonito

Lo medido está en §2-4. Las cuatro formas que el gate pedía evaluar **sin diseñar**:

| Forma | ¿Encaja? | Por qué, con la evidencia en la mano |
|---|---|---|
| `EVENTS` | débil | `EventosModal.jsx:22-26` ya prohíbe publicar «anuncios, fiestas o fechas de ejemplo» sin organizador verificable |
| `PROMOTED_ROOMS` | posible | V2 ya lista salas (`rooms.list`); destacar una es un atributo de sala, no un sistema |
| `SPONSORED_PLACEMENT` | abierta como superficie futura | `O10 = REPLACE` (2026-10-29) permite monetización futura; **no se diseña** |
| `ADVERTISING` | abierta como superficie futura | ídem; el producto legacy «Canales destacados» queda `RETIRED` |

> **Cómo conviven `R2` y `O10`, sin contradicción.** `R2` (2026-10-27) cerró el
> presente: no se diseña un sistema publicitario nuevo. `O10` (2026-10-29) deja
> abierto el futuro: la monetización está permitida. Ninguna de las dos autoriza
> trabajo hoy — las cuatro formas se nombran y no se diseñan.

**No se recomienda copiar el nombre «Canales destacados»**: `D-MIG-06` lo declara
incorrecto, `D6-1` advierte que se confunde con `featured_participants`, que no es
publicidad, y `O10` lo declara `RETIRED` como producto legacy.

### C · Premium / Pase — legacy y modelo de negocio son dos cosas

Separadas, como pedía el gate:

| | Legacy | Futuro |
|---|---|---|
| Qué era | una página informativa con seis beneficios y un botón que decía «todavía no» (`PremiumPage.jsx:29-33,169`) | — |
| Cobró | **nunca**: sin precio (`:136`), sin checkout, sin pasarela | — |
| «Pase» | **no existe en V1** (0 apariciones) | vocabulario de V2 en una propuesta no implementada (`proposals/album.ts:6,35-43`) |
| Estado | `is_premium` existe como campo protegido en V1 (`protect_profile_system_fields`) | el plan como modelo de datos **no está decidido** |

**Lo que este paquete no hace:** inferir gratuidad. Que no cobrara no es una
decisión de producto; es la ausencia de un checkout. Y lo que el owner resolvió el
2026-10-29 **tampoco** es gratuidad: `DEFER` con `FREE_FOREVER = NO` (§7-A).

### D · Chat / Foro anónimo — la regla de V2 no se contradice

La decisión vigente de V2 es **no hay participación anónima activa**. Ninguna de las
dos funciones la contradice si se recupera sólo lo que queda:

| | Chat anónimo | Foro anónimo |
|---|---|---|
| ¿Era anónimo de verdad? | No aplica: **no era un chat** (0 maquinaria) | **No en la base**: `forumService.js:23,40` exige sesión y guarda `author_id`; anonimato sólo en pantalla |
| Valor recuperable | `CONTENT_FORMAT` (explica normas y límites; ya está en `/faq`) | `CONTENT_FORMAT` + `READ_ONLY` + `ARCHIVE` |
| Lo que no vuelve | nada que se pierda | entrada sin cuenta y anonimato real |
| ¿Contradice el registro obligatorio? | no | **no**, si se mantiene el autor registrado y el seudónimo en pantalla |

### E · Salas por intención — de `UNVERIFIED` a verificado, con su límite

Cerrado en §2-9. El límite, declarado: hay evidencia de **destinos separados con
nombre de intención y fecha de consolidación**; **no hay** evidencia de un modelo
formal de intención (campo, tabla o contrato). No se inventa que lo hubiera.

---

## §4 · Lo que el owner tenía que decidir — 3, ninguna P0 *(cerradas el 2026-10-29)*

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Las tres eran de producto, posteriores al lanzamiento, y **no bloqueaban nada**.│
│ El owner las aprobó el 2026-10-29; el registro completo está en §7.            │
│ Los bloques A/B/C se conservan tal como se enviaron: es el historial.          │
│ `P0_OWNER_DECISIONS` sigue en 0.                                               │
└──────────────────────────────────────────────────────────────────────────────┘
```

```
LEG-PREM-01 · ¿V2 sale sin planes, o el plan vuelve?
QUESTION       El legacy tenía una página Premium que nunca cobró y hoy V2 no tiene
               ni ruta. ¿El producto sale gratis y decide después, o define plan?
A              Salir sin planes; decidir el modelo con tracción — cero cambio hoy
B              Suscripción (como insinuaba /premium) — exige checkout, pasarela,
               precio, condiciones y una cláusula de consumo para el legal
C              Pase por transacción (el vocabulario de `proposals/album.ts`)
               — exige saldo, autoridad de servidor y tabla de pases
RECOMMENDATION A — ninguna de las dos otras es implementable sin un tercero de pago
IMPACT         A no publica precios ni promesas; B/C entran en LC-04 y en el copy
WHAT IT BLOCKS hoy: nada
DEFAULT_IF_UNDECIDED  V2 sin planes (es lo que ya hace)
RESOLUTION      owner · 2026-10-29 → DEFER · FREE_FOREVER = NO
                PREMIUM_MODEL_DEFINED = NO · P0_PREMIUM = NO
```

```
LEG-HET-01 · ¿Se ratifica el 410 de /hetero, o se reabre el segmento?
QUESTION       V2 responde 410 a /hetero, /hetero/chat, /hetero/amistad y
               /chat/hetero-general; V1 los sigue sirviendo. No hay registro de
               que esa decisión fuera del owner.
A              Ratificar el retiro — el producto es una sola comunidad; el 410 se
               queda y el segmento se documenta como retirado
B              Reabrir el segmento — tres landings + sala; exige moderación,
               posicionamiento y decidir si «Hetero Curioso» sigue como rol
C              Mantenerlo como está (V1 vivo, V2 410) — es el estado actual y es
               el único que deja dos productos diciendo cosas distintas
RECOMMENDATION A o B — pero decidir: C no es una opción, es la ausencia de decisión
IMPACT         A cierra una contradicción de producto; B reabre superficie y SEO
WHAT IT BLOCKS hoy: nada técnico — bloquea que el registro diga la verdad
DEFAULT_IF_UNDECIDED  C (V1 sirve, V2 mata) — el estado que este gate encontró
RESOLUTION      owner · 2026-10-29 → DEFER · P0_REACTIVATION = NO
                PERMANENT_RETIREMENT = NO · CURRENT_410 = TEMPORARILY_ACCEPTED
```

```
O10 · Publicidad · ¿se conserva el histórico de anuncios?
QUESTION       `D-MIG-06` ya cerró el sistema («no se diseña publicidad nueva»),
               pero dejó abierta esta pregunta y sólo esta.
A              Descartarlo — los anuncios vencidos no tienen valor; `click_count`
               era métrica de campaña
B              Conservarlo en sólo lectura — útil si algún día se reclama algo
RECOMMENDATION A, salvo que exista un motivo comercial o legal que este gate no ve
IMPACT         Ninguno sobre el producto; toca la copia de datos y el apagado de
               `card-media` (D-MIG-06 avisa que hay anuncios con media alojada)
WHAT IT BLOCKS hoy: nada
DEFAULT_IF_UNDECIDED  A — no se migra
RESOLUTION      owner · 2026-10-29 → REPLACE · LEGACY_HIGHLIGHTED_CHANNELS = RETIRED
                FUTURE_MONETIZATION = ALLOWED (PROMOTED_ROOMS · EVENTS ·
                SPONSORED_PLACEMENT · ADVERTISING quedan abiertas, sin diseñar)
```

**Nada más se pregunta, y las nueve quedan sin decisión pendiente derivada de este
gate.** Foro anónimo (`R4`), rondas (`R5`), publicidad (`R2` + `O10`), premium
(`LEG-PREM-01`), `/hetero` (`LEG-HET-01`): decididas. Chat anónimo, gaming, favoritos
y salas por intención nunca fueron preguntas del owner — no había función que
devolver, no había contrato o no había nada que decidir.

---

## §5 · Efecto sobre el registro canónico

```
REGISTER_CANONICO            = V2_OWNER_DECISIONS_REMAINING_PACKET_R1.md
OWNER_PENDING_REAL           = 7   (sin cambios)
P0_OWNER_DECISIONS           = 0   (sin cambios)
DELTA_DE_ESTE_PAQUETE        = 3   (LEG-PREM-01 · LEG-HET-01 · O10) — todas CERRADAS
DELTA_ABIERTO                = 0
```

Las tres quedaron **fuera del perímetro** del registro canónico mientras estaban
abiertas, y se cerraron **antes** de entrar en él: no hubo que añadirlas para
tacharlas. El registro sigue en **7 pendientes y 0 P0**, y el agente no lo edita.
Si alguna vez se reabren (`DEFER` lo permite en las dos primeras), se registran
entonces, con fecha y con la evidencia de §3-A en la mano.

---

## §6 · Verificación

| Comprobación | Resultado |
|---|---|
| Funciones revisadas | **9 / 9** |
| Clasificaciones sin archivo y línea | **0** |
| Campos dejados en `UNVERIFIED` | **0** — el único que lo estaba (salas por intención) se cerró con evidencia |
| Decisiones del owner reabiertas | **0** (`R2`, `R4`, `R5` citadas, no preguntadas; `R6` no pertenece al conjunto de nueve — §7-D) |
| Decisiones aplicadas (2026-10-29) | **3** (`LEG-PREM-01`, `LEG-HET-01`, `O10`) |
| Conteo corregido | **sí**: 3/9 ya decididas, no 4/9 (§7-D) |
| Funciones reactivadas | **0** |
| Rutas modificadas | **0** |
| Diseño de funciones nuevas | **0** — sólo se evaluaron formas ya nombradas por el gate (§3-B) |
| Precio, plan, checkout o pase creados | **0** |
| SQL ejecutado | **NO** |
| Producción modificada | **NO** |
| Deploy | **NO** |
| Archivos de código editados | **0** |

---

## §7 · OWNER DECISIONS APPLIED — 2026-10-29

```
DOCUMENTATION ONLY. Ninguna decisión de este bloque cambia código, rutas ni datos.
Se registra lo que el owner aprobó; no se implementa nada.
```

### §7-A · `LEG-PREM-01 = CLOSED_DEFER`

| Campo | Valor |
|---|---|
| Decisión | **`DEFER`** |
| `FREE_FOREVER` | **`NO`** |
| `PREMIUM_MODEL_DEFINED` | **`NO`** |
| `P0_PREMIUM` | **`NO`** |
| Efecto | no se diseña Premium ahora; no se afirma gratuidad permanente; no se crea precio, checkout, plan ni Pase |
| Ficha afectada | §2-3 (`PremiumPage.jsx`, `legacy-routes.json:32`) |

Lo que **no** autoriza: ni un precio, ni una pasarela, ni reabrir `/premium`, ni
prometer en copy que el producto será gratis. El vocabulario `free`/`premium` de
`proposals/album.ts:6` sigue siendo una propuesta, no un modelo aprobado.

### §7-B · `LEG-HET-01 = CLOSED_DEFER`

| Campo | Valor |
|---|---|
| Decisión | **`DEFER`** |
| `P0_REACTIVATION` | **`NO`** |
| `PERMANENT_RETIREMENT` | **`NO`** |
| `CURRENT_410` | **`TEMPORARILY_ACCEPTED`** |
| Efecto | `/hetero` no vuelve en P0; el 410 puede permanecer por ahora; **no** se registra eliminación permanente; reevaluación futura permitida |
| Ficha afectada | §2-5 y §3-A (`legacy-routes.json:13-16`, `legacy-routes.ts:69`) |

**Precisión que el gate anterior dejó abierta y esta decisión resuelve a medias, a
propósito:** el 410 **no** queda ratificado como permanente. Queda *temporalmente
aceptado*. Es la diferencia entre «el segmento se retiró» y «el segmento está
aparcado», y el registro debe decir lo segundo.

### §7-C · `O10 = CLOSED_REPLACE`

| Campo | Valor |
|---|---|
| Decisión | **`REPLACE`** |
| `LEGACY_HIGHLIGHTED_CHANNELS` | **`RETIRED`** |
| `FUTURE_MONETIZATION` | **`ALLOWED`** |
| Superficies futuras abiertas | `PROMOTED_ROOMS` · `EVENTS` · `SPONSORED_PLACEMENT` · `ADVERTISING` — nombradas y **no diseñadas** |
| Ficha afectada | §2-4 y §3-B (`featuredAdsService.js`, `ChatPage.jsx:8248`) |

**No se recupera «Canales destacados» como producto legacy.** Las cuatro superficies
quedan permitidas como direcciones futuras; ninguna autoriza trabajo hoy. `R2`
(2026-10-27) sigue vigente en lo que prohibía — diseñar un sistema publicitario
nuevo — y `O10` no lo deroga: abre el futuro sin construir el presente.

### §7-D · Corrección del conteo — `COUNTING_INCONSISTENCY_CORRECTED = YES`

**Lo que estaba mal.** La versión previa del paquete decía «tres de las nueve ya
fueron decididas» y a continuación enumeraba **cuatro** claves — `R2`, `R4`, `R5`,
`R6` — y una ficha (chat anónimo) se marcaba «cerrada por `R6`».

**La evidencia, y por qué `R6` sobra:**

| Clave | Qué decide (texto del registro) | ¿Es una de las nueve? |
|---|---|---|
| `R2` | «Canales destacados» = publicidad, `ADVERTISING_LEGACY` | **SÍ** → #4 |
| `R4` | Foro anónimo de apoyo = `RECOVER_LATER` | **SÍ** → #2 |
| `R5` | Rondas temáticas = `DEFER` | **SÍ** → #6 |
| `R6` | «Salud mental / foro psicológico» = `DEFER_INDEFINITE` | **NO** — no está entre las nueve |

`R6` y `R3` (estados 24 h) pertenecen a `D-MIG-07`, que trata **funciones distintas**
de las que revisa este gate. Contarlas aquí inflaba el conjunto.

**Conteo corregido:**

```
OWNER_ALREADY_DECIDED = 3 / 9   (R2 · R4 · R5)
                        (era 4/9 — el cuarto era R6, fuera del conjunto)
MOTIVO_DEL_NO_PREGUNTAR_EN_CHAT_ANONIMO = no había chat (0 maquinaria), no R6
```

La ficha #1 no cambia de clasificación —sigue `KEEP`, sin decisión pendiente— pero
**su justificación cambia**: no la cierra un registro del owner, la cierra el hecho
medido de que nunca fue un chat.

---

## §8 · Salida

```
FEATURES_REVIEWED            = 9
OWNER_DECISIONS_REQUIRED     = 0
KEEP_CANDIDATES              = 3   (chat anónimo · favoritos · salas por intención)
REPLACE_CANDIDATES           = 2   (foro anónimo · publicidad)
DEFERRED                     = 3   (premium · hetero · eventos/rondas)
RETIRE_CANDIDATES            = 1   (gaming)
UNVERIFIED                   = 0
P0_BLOCKERS_CREATED          = 0

LEG_PREM_01                  = CLOSED_DEFER
LEG_HET_01                   = CLOSED_DEFER
O10                          = CLOSED_REPLACE

OWNER_DECISIONS_REQUIRED_FROM_THIS_PACKET = 0
OWNER_ALREADY_DECIDED        = 3   (foro R4 · rondas R5 · publicidad R2)  ← 3/9, no 4/9
COUNTING_INCONSISTENCY_CORRECTED = YES
CODE_DECISION_WITHOUT_OWNER_RECORD = 1 → RESOLVED_BY_OWNER_DECISION (/hetero)
DECISIONS_TAKEN_BY_AGENT     = 0
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO

VEREDICTO: V2_LEGACY_FORGOTTEN_FEATURES_OWNER_DECISIONS_APPLIED
```

**Historial — estado al redactar el paquete, antes de la decisión** (se conserva):

```
OWNER_DECISIONS_REQUIRED = 3 · REPLACE_CANDIDATES = 1 · RETIRE_CANDIDATES = 2
VEREDICTO (original): V2_LEGACY_FORGOTTEN_FEATURES_OWNER_PACKET_READY
```

**STOP.**
