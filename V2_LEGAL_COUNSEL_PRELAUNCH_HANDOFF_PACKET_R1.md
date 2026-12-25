# V2 · PAQUETE DE HANDOFF JURÍDICO PREVIO AL LANZAMIENTO (R1)

**Gate:** `V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1`
**Rol:** AGENTE 3 NARANJA — LEGAL GOVERNANCE / DOCUMENTATION
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL. NO backend. NO Production. NO deploy. NO git add / commit / push.
NO se modifica `v2-integration/approved`. NO se tocan contratos ni textos legales.
NO se reabre ninguna decisión del owner. NO se inventa ninguna respuesta jurídica.
NO se piden datos personales sensibles.
```

**Qué es este documento.** Un paquete para entregar a un abogado. No resuelve
nada: ordena la evidencia, separa lo que ya está decidido por el owner de lo que
sólo puede decidir un jurista, y deja **una sola lista de 15 preguntas** en lugar
de 2.000 líneas de historial técnico.

**Qué NO es.** No es un dictamen, no es un texto legal y no es una autorización
para publicar. `LEGAL_READY = NO` al final, y con motivo.

---

## §0 · EXECUTIVE_SUMMARY

### §0.1 · El estado en cinco líneas

1. **Las decisiones de producto están cerradas.** `OWNER_DECISIONS_PENDING = 0`.
   Lo que falta del lado del owner son **datos** (identificación fiscal,
   domicilio publicable) y **un buzón**, no decisiones.
2. **La redacción está bloqueada en 8 bloques por datos del owner**, en 4
   documentos legales, más 4 bloqueos por capacidad inexistente y 1 por medición.
3. **Hay 5 preguntas que bloquean publicación** (`LEGAL_P0_BLOCKER`), y una de
   ellas —la baja de cuenta— está en `COUNSEL_DEPENDENT` y no se puede mover sin
   respuesta jurídica.
4. **Una contradicción medida sigue abierta**: la build V1 que se sirve carga
   Google Analytics 4; la medición «0 cookies» se hizo sobre V2 y no cubre esa build.
5. **El inventario de proveedores está a medias por falta de consola**, no por
   falta de conocimiento del owner: 8 proveedores identificados, **2** con región
   verificable en el repositorio.

### §0.2 · Los cinco números que el abogado debe ver primero

| N.º | ASUNTO | POR QUÉ ES EL PRIMERO |
|---|---|---|
| 1 | **Quién es el responsable publicado** (`LR-01`) | Sin sujeto no hay documento: los 8 bloques dependen de esto |
| 2 | **Menores** (`LR-07`) | Es la materia más sensible y la única con una promesa de borrado que hoy no se cumple |
| 3 | **Baja de cuenta** | `COUNSEL_DEPENDENT`: decide si es requisito de lanzamiento o deuda posterior |
| 4 | **Cookies / GA4** | La build servida contradice una afirmación ya certificada |
| 5 | **Base jurídica de cada tratamiento** (`LR-02`) | 22 categorías de datos sin calificación jurídica |

### §0.3 · Lo que este paquete demuestra y lo que no

| AFIRMACIÓN | ESTADO |
|---|---|
| «Las decisiones de producto están tomadas» | **DEMOSTRADO** — `OWNER_DECISIONS_PENDING = 0` |
| «Los textos están listos salvo el nombre del responsable» | **FALSO** — 11 materias `LR-01..LR-11` siguen exigiendo revisión |
| «El producto no usa cookies» | **CIERTO EN V2, NO VERIFICADO EN LA BUILD SERVIDA** (§3) |
| «La baja de cuenta funciona» | **FALSO** — `accountDeletion` no existe en el contrato y `AMD-13` bloquea el efecto |
| «La moderación mínima está decidida» | **CIERTO Y SIN CONSTRUIR** — 0 operaciones de moderación en 102 (§7) |

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
PRODUCT_POLICY_APPROVED ≠ LEGAL_LANGUAGE_FINAL
```

---

## §1 · OWNER_IDENTITY — `COUNSEL_01`

### §1.1 · Lo que el owner declaró

| CAMPO | VALOR | ESTADO |
|---|---|---|
| `RESPONSABLE` | Daniel Falcón | `OWNER_DECLARED` |
| `LEGAL_FORM` | persona natural / titular del servicio | **`PROVISIONAL`** |
| `CITY_COUNTRY` | Santiago de Chile, Chile | `OWNER_DECLARED` |
| `COMPANY_CONSTITUTED` | `NO` | `OWNER_DECLARED` |
| `PUBLIC_TAX_ID` | — | **`COUNSEL_PENDING`** |
| `FULL_PUBLIC_ADDRESS` | — | **`COUNSEL_PENDING`** |
| `CONSUMER_JURISDICTION` | ley del domicilio del responsable, con los tribunales que la norma obligue a reconocer (`D-LEG-02 = B`) | `OWNER_APPROVED`, **redacción bloqueada** |
| `PRIVACY_CONTACT` | ver §4 | `PENDING_SETUP` |

Evidencia: `V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_R2.md` §1-§2 ·
`V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md:74-80,177-192`.

### §1.2 · Pregunta para el abogado

> **`Q-01`** — Sin sociedad constituida, ¿qué identificación del titular debe
> publicarse en los términos, la política y las normas, y qué parte puede
> quedar sólo a disposición de la autoridad?

### §1.3 · Evidencia disponible

| HECHO | FUENTE |
|---|---|
| No hay persona jurídica: el sujeto es una persona física | owner, `COMPANY_CONSTITUTED = NO` |
| Sin sociedad no hay «denominación social» | `..._TECHNICAL_RECONCILIATION_R2.md:40-44` |
| La ley aplicable apunta a Chile por domicilio, no por nacionalidad | `D-LEG-02 = B` · contract `:177` |
| El texto ya prohíbe excluir la competencia de tribunales | contract `:190-192` |

### §1.4 · Por qué se necesita

`LR-01` en `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md:333`:
«**Sin sujeto no hay documento**». Ocho bloques de tres documentos esperan este
dato (`BLOCKED_BY_OWNER_DATA = 8`).

### §1.5 · Impacto de publicación

```
B1 (términos) §1 · B2 (privacidad) §1 §4.3 §8.2 §14 · B3 (normas) §14
```

Los tres documentos legales no pueden publicarse sin esta respuesta.

### §1.6 · Bloquea lanzamiento

```
BLOCKS_LAUNCH = YES
```

**Con una precisión que evita dos errores opuestos:** el **dato** es del owner; la
**decisión de qué se publica de ese dato** es del abogado. No se pide RUT, no se
inventa domicilio y **no se asume que la identificación fiscal deba ser pública**:
eso es exactamente lo que se pregunta.

---

## §2 · PROVIDERS_PROCESSORS — `COUNSEL_02`

### §2.1 · Regla de evidencia aplicada

Un proveedor entra **sólo** si el repositorio demuestra configuración o uso real.
Se rechazaron dos atajos: una dependencia en `package.json` **sin ninguna
importación**, y una mención en documentación **sin código ni configuración**.
Lo que falta del inventario es **consola**, no conocimiento del owner.

### §2.2 · Tabla apta para revisión jurídica

| # | `PROVIDER` | `CURRENT_STATE` | `PURPOSE` | `DATA_CATEGORIES` | `REGION_IF_VERIFIED` | `EVIDENCE` | `LIKELY_DISCLOSURE_REQUIRED` | `COUNSEL_QUESTION` |
|---|---|---|---|---|---|---|---|---|
| 1 | **Supabase** (`uvggszuvxdrdbaaedqyr`) | `CURRENT_V2` + `CURRENT_PRODUCTION` | Postgres, Auth (GoTrue), Storage de fotos, Realtime | cuenta, perfil, mensajes, fotos y metadatos | **`us-east-2`** ✅ | `CHACTIVO_SUPABASE_ENVIRONMENTS.json:16-20` · `approved/src/contracts/runtime.ts:107` · `approved/src/server/photo/handler.ts:109,114,125` | `YES` | ¿Basta el encargado con región conocida, o exige cláusula de transferencia? |
| 2 | **Firebase / Google Cloud** (`chat-gay-3016f`) | `CURRENT_PRODUCTION` (V1) | Firestore, Auth, Storage, Functions, FCM | cuenta, identidad, contenido de chat, fotos, token de dispositivo | **`us-central1`** ✅ (sólo Functions) | `.firebaserc:3` · `firebase.json:1-18` · `src/config/firebase.js:78` · `functions/index.js:13,1843,2183` | `YES` | Firestore/Storage/FCM no tienen región declarada en el repo (§2.4) |
| 3 | **Google Analytics 4** (`G-PZQQL7WH39`) | `CURRENT_PRODUCTION` (V1) | Medición de uso | navegación, identificador de cliente, IP **anonimizada**, cookies `_ga` | **no consta** | `index.html:187,193-198` | `YES` | Ver §3: contradicción con «0 cookies» |
| 4 | **Google Fonts** | `LEGACY` — **retirado de V2** | Tipografía | IP y cabeceras | **no consta** | `index.html:12-16` (V1) · V2 autoaloja: `approved/public/fonts/` · medido 0 peticiones (`V2_COOKIES…_RECONCILIATION_R1.md:69`) | `NO` si se sirve V2 | Ninguna, si V2 es la build servida |
| 5 | **Cloudinary** (`dw9xypbzs`) | `LEGACY` (activos vivos) | Subida y entrega de imágenes; sirve fotos de perfil históricas | imágenes y fotos de personas | **no consta** | `src/components/baul/TarjetaEditor.jsx:35-36,484` | `YES` | Residencia desconocida **y** preset sin firma (`tarjetas_baul`) |
| 6 | **DiceBear API** | `LEGACY` (V1) | Avatares por URL | **nombre de usuario como `seed`** | **no consta** | `src/components/admin/ChangeIdentityModal.jsx:20-27` | `COUNSEL_REVIEW` | ¿Un `seed` con el nombre de usuario es dato personal publicado a un tercero? |
| 7 | **Vercel** (`pagina-gay.`) | `CURRENT_PRODUCTION` | Entrega del sitio; registra peticiones | registros técnicos de acceso (IP) | **no consta** en el repo | `vercel.json:1-6` · `.vercel/project.json:1` | `COUNSEL_REVIEW` | Logs de CDN: ¿encargado, responsable o ambos? |
| 8 | **DeepSeek / OpenAI** vía Edge Function `ai-moderate` | `CONDITIONAL` | Moderación de la banda ambigua: el texto **sale al modelo** | contenido de mensajes | **no consta** | `supabase/functions/ai-moderate/index.ts:5,14,21` · `src/services/moderationAIService.js:33,685` | **`YES` si está activo** | Contenido íntimo enviado a un modelo externo (§7) |

**Estados usados:** `CURRENT_PRODUCTION` · `CURRENT_V2_LOCAL` · `LEGACY` ·
`CONDITIONAL` · `PLANNED_NOT_ACTIVE` · `UNKNOWN`. Ningún proveedor entra en
`CURRENT_V2_LOCAL` porque V2 no está desplegado; ninguno en `PLANNED_NOT_ACTIVE`
porque no hay un proveedor declarado y no usado.

### §2.3 · Pregunta para el abogado

> **`Q-04`** — Con 8 encargados, 2 con región verificable y 6 sin región en el
> repositorio, ¿qué cláusulas de transferencia internacional y qué nivel de
> detalle por proveedor debe contener la política **antes** de publicarse?

### §2.4 · Lo que se sabe y lo que no

| HECHO | FUENTE |
|---|---|
| Ningún proveedor entra por dependencia npm sin importaciones | `@vercel/speed-insights` (`package.json:48`), `@google/generative-ai` (`:31`) — cero importaciones |
| `browser-image-compression` no es proveedor: comprime en el navegador | §3.3 del reconcilio técnico |
| No hay proveedor de correo, ni Sentry/Datadog, ni captcha, ni pasarela de pago, ni Cloudflare | §3.4 del reconcilio técnico (búsquedas sin resultado) |
| Firestore, Storage y FCM no declaran región | `firebase.json:1-18` |
| La región de Cloudinary, GA4, Vercel y los modelos **no consta** | búsquedas sin resultado |

### §2.5 · `UNKNOWN` explícito, y no disimulado

```
REGION_VERIFIED           = 2 de 8
REGION_UNKNOWN            = 6 de 8
AI_PROVIDER_ACTIVE        = UNKNOWN   (requiere consola; el cliente sí llama)
SERVED_BUILD              = NOT_VERIFIABLE_OFFLINE
```

**No se rellena ninguna región por inferencia.** Una dependencia npm no
demuestra que un proveedor procese datos; una mención documental tampoco.

---

## §3 · COOKIES_ANALYTICS — `COUNSEL_03`

### §3.1 · La contradicción, en tres frases

1. **V2, medido, es `ESSENTIAL_ONLY`:** cero cookies, cero `localStorage`, cero
   `sessionStorage`, cero analítica, y una sola transferencia a un tercero
   (Google Fonts) que **ya se eliminó** (`V2_COOKIES_RETENTION_ACCOUNT_DELETION_RECONCILIATION_R1.md:32-48,61,69`).
2. **La build V1 que despliegan Vercel y Firebase sí carga GA4:** `gtag` con
   `send_page_view: true` y `cookie_flags: "SameSite=None;Secure"`
   (`index.html:187,193-198`), lo que crea `_ga` y `_ga_<ID>`.
3. **Ninguna de las dos cosas resuelve cuál se sirve.** `LIVE_BUILD =
   NOT_VERIFIABLE_OFFLINE` (`..._TECHNICAL_RECONCILIATION_R2.md` §5).

### §3.2 · Evidencia técnica, sin adornos

| BUILD | COOKIES | ANALÍTICA | MEDICIÓN |
|---|---|---|---|
| **V2** (`approved/`) | `document.cookie` vacío · `localStorage` `[]` | ninguna | **medida** con CDP sobre el dev server |
| **V1** (raíz → `dist`) | `_ga`, `_ga_G-PZQQL7WH39` | GA4 activo, IP anonimizada | **no medida**; leída del código |

**Lo que esto no prueba:** que la build servida cree esas cookies hoy. Prueba
que **el código que se desplegaría sí lo haría**. La diferencia entre «el código
lo haría» y «el sitio lo hace» es exactamente la medición que falta.

### §3.3 · La pregunta jurídica

> **`Q-05`** — Si la build servida carga GA4 con IP anonimizada, ¿qué figura de
> consentimiento o de información exige la norma aplicable, y cambia la respuesta
> si finalmente se sirve V2, que no carga analítica alguna?

### §3.4 · Lo que este paquete **no** hace

```
NO resuelve el modelo de consentimiento.
NO inventa la necesidad de un banner.
NO elige entre opt-in y opt-out.
NO declara «0 cookies» en ningún texto.
```

**Dependencia de lanzamiento:** el apartado de cookies del `B2` no se publica
hasta saber qué build se sirve. Es una medición de ingeniería, no una decisión
jurídica — pero la pregunta jurídica no se puede contestar sin ella.

---

## §4 · PRIVACY_CONTACT_CHANNEL — `COUNSEL_07`

### §4.1 · Estado

| CAMPO | VALOR |
|---|---|
| `HUMAN_RESPONSIBLE` | Daniel Falcón |
| `REAL_PERSON` | `YES` |
| `ACTIVE` | `YES` |
| `CHANNEL` | **`PENDING_SETUP`** |
| `SPECIFIC_ADDRESS` | **no inventada** |

`D-SUP-02` sigue vigente: **no se publica un canal hasta que exista un buzón
verificado y atendido.** Sin buzón no hay derecho ejercitable
(`LR-08`, `..._CONTRACT_R1.md:340`).

### §4.2 · Opciones, sin elegir por el owner

| OPCIÓN | VENTAJA | COSTE | RIESGO |
|---|---|---|---|
| `A` · **correo dedicado** | verificable, archivable, fácil de publicar | hay que crearlo y atenderlo | el correo personal queda fuera; requiere disciplina de plazo |
| `B` · **formulario web** | no expone dirección, deja traza en el producto | es una capacidad más que construir y mantener | un formulario caído es un canal inexistente |
| `C` · **ambos** | cubre el caso de quien no quiere usar el formulario | doble superficie que atender | incoherencia si uno de los dos no responde |

**No se crea ningún correo, no se inventa ninguna dirección y no se elige por el
owner.** Lo que sí se puede decir es lo que la norma suele exigir: un canal
**publicado, atendido y con plazo**. El plazo concreto es `Q-12`.

### §4.3 · Pregunta para el abogado

> **`Q-12`** — ¿Qué debe publicarse exactamente —dirección de correo, formulario
> o ambos— y qué plazo de respuesta hay que comprometer por escrito?

```
CLASIFICACIÓN PRIMARIA = OWNER_SETUP_REQUIRED
```

El abogado fija la forma y el plazo; el owner crea el buzón. **Son dos actos
distintos y no se pueden sustituir entre sí.**

---

## §5 · ACCOUNT_DELETION — `COUNSEL_04`

### §5.1 · Lo decidido (no se reabre)

| DECISIÓN | CONTENIDO | FUENTE |
|---|---|---|
| `D-ACCDEL-01 = A` | la baja vuelve a V2 **como flujo propio**, no vía soporte | `..._DECISIONS_APPLIED_R1.md:29` |
| `D-ACCDEL-02 = 7 DÍAS` | ventana **cancelable**, no plazo de retención | `..._DECISIONS_APPLIED_R1.md:20` |
| `D-ACCDEL-03` | lápida (`tombstone`); decisión de ingeniería | `V2_ACCOUNT_DELETION_TOMBSTONE_DECISION_TECHNICAL_PACKET_R1.md:219-226` |
| `D-LEG-05 = B` | menor confirmado: **owner/admin confirma**, no quien denunció | `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md:247` |
| `D-MOD-06` | moderación **24 meses**; lecturas de contexto **12 meses** | contract `:151` |
| `legal_hold` | prevalece sobre toda otra clase | contract `:152,157-160` |

### §5.2 · Lo que está roto, medido

| HECHO | EVIDENCIA |
|---|---|
| `accountDeletion` **no está en el contrato V2**: `excluded` · `NOT_NEEDED_V2` · `available: false` | `approved/src/contracts/capabilities.json:1087` |
| El frontend está **fail-closed**: sin ruta, sin botón, sin plazo en pantalla | `..._DECISIONS_APPLIED_R1.md:176` |
| **`AMD-13`: dos claves ajenas impiden el efecto** de la decisión sobre la cuenta de un menor | `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md:254,257,280` |
| El borrado físico de la foto **no existe**: el objeto sobrevive a la baja | `V2_PRIVACY_POLICY_DRAFT_R1.md:108,513` |
| La promesa de borrado **no se publica** hasta que exista y esté certificada | `V2_PRIVACY_POLICY_DRAFT_R1.md:513` |

**`D-ACCDEL-01 = A` y `NOT_NEEDED_V2` no pueden ser verdaderos a la vez.** Una
decisión aprobada dice que la baja es una capacidad propia de V2; el contrato
dice que no se promete ninguna implementación.

### §5.3 · La pregunta que decide si es P0

> **`Q-10`** — ¿Puede abrirse el servicio con la baja **por petición** durante una
> ventana inicial, o la existencia de un mecanismo de baja en autoservicio es
> requisito para tratar datos personales desde el primer día?

### §5.4 · Estado y consecuencia

```
R03_P0 = COUNSEL_DEPENDENT
```

| RESPUESTA | CONSECUENCIA |
|---|---|
| «La baja puede ser por petición al inicio» | `R-03` queda `NO` y baja al backlog; `D-ACCDEL-01 = A` sigue **sin implementar** y así se declara |
| «Debe existir en el switch» | `R-03` pasa a **P0** y **PRODUCTION_BLOCKER** el mismo día, sin nueva evidencia técnica: `AMD-13` ya está medido |

En ningún caso se cierra `R-03` por decisión de ingeniería.

---

## §6 · MINORS — `COUNSEL_05`

### §6.1 · Qué promete hoy el producto, palabra por palabra

| DOCUMENTO | PROMESA | ESTADO |
|---|---|---|
| `V2_COMMUNITY_NORMS_DRAFT_R1.md:89` | «El servicio **no** tiene un sistema que detecte automáticamente … **No prometemos que una situación así se detecte automáticamente.** Lo que sí prometemos es que una denuncia de este tipo **se atiende con prioridad**» | coherente |
| `..._NORMS_DRAFT_R1.md:91` | «**Si se sospecha** que una cuenta es de un menor. La cuenta se **suspende preventivamente** y una **persona** la revisa … **El sistema no cierra cuentas por sí solo**» | coherente con `D-MOD-05 = A` |
| `..._NORMS_DRAFT_R1.md:93` | «**Si se confirma** … Se **cierra** y se **eliminan sus datos personales**, incluida la foto … **No se esperan los 7 días**» | **promesa sin medio** |
| `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md:70` | idéntico | **promesa sin medio** |
| `..._CONTRACT_R2.md:224-240` | `SUSPECTED_MINOR` → suspensión → revisión humana; `CONFIRMED_MINOR` → cierre + **eliminación de la foto original y su derivado** | procedimiento decidido `D-LEG-04` |

### §6.2 · Verificación contra las cuatro fuentes que el gate exige

| FUENTE | VERIFICACIÓN |
|---|---|
| **Decisiones del owner** | `D-LEG-04` (procedimiento) y `D-LEG-05 = B` (quién confirma, no quien denuncia) — **vigentes, no se tocan** |
| **Borradores legales** | `B3` §3.5, `B4` §2.11, `B2` §12 — tres textos, una sola política |
| **`AMD-13`** | dos FK impiden el efecto del cierre sobre la cuenta de un menor → **la promesa de borrado no se puede cumplir hoy** |
| **Borrado de derivados** | `D-PHOTO-DERIV-01` fue **rebajada a ingeniería** (`V2_OWNER_DECISIONS_REMAINING_PACKET_R1.md:227`), pero el texto promete borrar **«la foto original y su derivado»**: el texto nombra un objeto cuyo ciclo de vida es una decisión de ingeniería pendiente |

### §6.3 · Lo que no puede escribirse

| FRASE PROHIBIDA | HECHO QUE LA CONTRADICE | FUENTE |
|---|---|---|
| «Eliminamos los datos de una cuenta de menor de inmediato» | hoy el objeto de almacenamiento sobrevive; la **política** es inmediata, la **capacidad** no está certificada | contract `:291` (`9.15`) |
| «activación de remoción inmediata» ante menores | **prohibida por `D-MOD-05 = A`**: la acción automática no existe | contract `:216` |
| «solo la usamos para verificar mayoría de edad» | es falso: **se atesta**, no se verifica | contract `:216` |

### §6.4 · Pregunta para el abogado

> **`Q-09`** — Con 18+ por atestación pura (sin verificación documental), ¿qué
> obligaciones de diligencia, de conservación y de comunicación a autoridades
> recaen sobre el responsable cuando **confirma** un menor, y qué debe decir el
> texto sin prometer detección automática ni un borrado que hoy no se ejecuta?

```
LR-07 = "la materia más sensible del paquete"   (contract R2:306)
```

**No se cambia la política y no se inventan plazos de retención.**

---

## §7 · MODERATION — `COUNSEL_06`

### §7.1 · La frontera ya decidida (canónica, no se reinterpreta)

`D-MOD-05 = A`, `OWNER_APPROVED`, **aprobada «para P0»**
(`V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:39,190`):

```
AUTOMÁTICO PRE-PUBLICACIÓN        = { allow, review, block }
ACCIÓN AUTOMÁTICA POST-PUBLICACIÓN = FORBIDDEN
CIERRE DE CUENTA AUTOMÁTICO        = FORBIDDEN
DECISIÓN FINAL                     = HUMANO
SIN CLASIFICADOR O AMBIGUO         = review  (fail-closed)
```

`B` no se implementa en P0 (queda P1 propuesto, no aprobado). `C` está
descartada de forma permanente: contradice `D-05`, `D-07` y «la IA no sanciona».

### §7.2 · Lo medido: la frontera no tiene implementación en el contrato

| COMPROBACIÓN | RESULTADO |
|---|---|
| Grupos de `capabilities.json` | `rules, auth, onboarding, profiles, people, ahora, opinLive, opinReplies, requests, privateChat, rooms, presence, notifications, preferences, safety, photo, additional, excluded, push, album` — **ningún `moderation`** |
| Operaciones de moderación | **0 de 102** |
| `safety.report` | **entrada** de la denuncia; no decide nada · `AVAILABLE_AFTER_BOUNDED_FIX` · `available: false` |
| `opin.create` · `opin.addComment` | el propio contrato declara `moderation` entre lo que **falta** |
| Sustrato | `reports` y `moderation_actions` existen como tablas; **ninguna operación las expone** |

### §7.3 · La separación que el abogado debe ver

| ID | ALCANCE | P0 | ESTADO |
|---|---|---|---|
| **`R-04A` MINIMUM_LAUNCH_MODERATION** | `allow`/`review`/`block` pre-publicación · `review` por defecto · una persona decide · atención prioritaria de denuncias de menores · ninguna acción automática sobre cuentas | **`YES`** | `NOT_IMPLEMENTED_IN_CONTRACT` |
| **`R-04B` FULL_MODERATION_SYSTEM** | 5 roles · caso de 6 estados · 14 acciones · escalón de apelación · consola del supervisor · 91/91 local | **`NO`** | `READY_NOT_EXECUTED` (0 ejecuciones remotas) |

**Lo que el abogado decide no es `R-04B`.** Lo que decide es si la frontera de
`R-04A` —ya aprobada como P0— es suficiente como estándar de diligencia para
publicar contenido de adultos, y qué debe decir el texto sobre ella.

### §7.4 · Pregunta para el abogado

> **`Q-15`** — ¿La frontera `allow / review / block` pre-publicación, con decisión
> humana y sin acción automática sobre cuentas, satisface la diligencia exigible
> para un servicio de contenido generado por usuarios entre adultos, o exige algún
> elemento adicional antes de lanzar?

### §7.5 · Un dato que el abogado necesita y que no está cerrado

La banda ambigua puede estar saliendo a un **modelo externo** (§2, proveedor 8).
Si `ai-moderate` está desplegado con claves, **el contenido de los mensajes se
procesa fuera** — es a la vez una cuestión de encargados (`Q-04`) y de base
jurídica (`Q-03`). Verificarlo exige consola.

---

## §8 · RETENTION — `LR-03`

### §8.1 · Siete clases, un plazo

| CLASE | PLAZO | FUENTE |
|---|---|---|
| `R-CLASS-MODERATION` | **24 meses** medidas/casos · **12 meses** lecturas de contexto | `D-MOD-06` · contract `:151` |
| `R-CLASS-LEGAL_HOLD` | **indefinido mientras subsista**; prevalece | contract `:152,157-160` |
| `R-CLASS-IDENTITY` · `R-CLASS-CONTENT` · `R-CLASS-TECHNICAL` · `R-CLASS-SUPPORT` · `R-CLASS-ARCHIVE` | **`PENDING`** | contract `:147-155` |

```
CLASES_DE_RETENCION = 7 · con plazo = 1 · sin plazo = 5 · indefinida = 1
PLAZOS_NUMERICOS_NUEVOS = 0
```

### §8.2 · La regla que impide publicar una tabla a medias

> «Ninguna tabla de retención se publica hasta que la clase tenga **plazo
> aprobado** y exista **purga que lo ejecute**. Publicar el plazo sin la purga es
> peor que no publicarlo» — contract `:165`.

**Hoy ninguna de las 5 clases sin plazo tiene purga en el contrato.**

### §8.3 · Pregunta para el abogado

> **`Q-06`** — ¿Qué plazo mínimo y máximo es defendible para cada una de las 5
> clases sin plazo, y qué debe publicarse mientras el plazo no exista?

**No se inventa ningún plazo.** `D-07 = B` fija clases, no números.

---

## §9 · PUBLICATION_BLOCKERS — `COUNSEL_08`

### §9.1 · La matriz

| ASUNTO | CLASE | BLOQUEA PUBLICACIÓN | BLOQUEA PRODUCTION | QUIÉN |
|---|---|---|---|---|
| `LR-01` Sujeto responsable e identificación publicable | **`LEGAL_P0_BLOCKER`** | **SÍ** — 8 bloques en 3 archivos | **SÍ** | abogado + dato del owner |
| `LR-07` Menores (promesa de cierre y borrado) | **`LEGAL_P0_BLOCKER`** | **SÍ** | **SÍ** | abogado |
| Baja de cuenta (`R-03`) | **`LEGAL_P0_BLOCKER`** · `COUNSEL_DEPENDENT` | **SÍ** (si el texto promete baja) | depende de la respuesta | abogado |
| Cookies / GA4 (`R-02` técnico → §3) | **`LEGAL_P0_BLOCKER`** | **SÍ** (apartado de cookies) | **SÍ** si se sirve V1 | abogado + medición |
| `LR-02` Base jurídica de 22 categorías | **`LEGAL_P0_BLOCKER`** | **SÍ** | **SÍ** | abogado |
| `LR-09` Encargados y transferencias | `LEGAL_PRELAUNCH_USEFUL` | sí, si no se puede calificar | no | abogado + consola |
| `LR-03` Plazos de conservación | `LEGAL_PRELAUNCH_USEFUL` | no (la tabla no se publica) | no | abogado |
| `LR-04` Encuentros fuera de plataforma | `LEGAL_PRELAUNCH_USEFUL` | sí, redacción | no | abogado |
| `LR-05` Licencia de contenido | `LEGAL_PRELAUNCH_USEFUL` | sí, redacción | no | abogado |
| `LR-06` Ley aplicable | `LEGAL_PRELAUNCH_USEFUL` | sí, redacción | no | abogado |
| `LR-10` Preaviso de cambios materiales | `POST_LAUNCH_SAFE` | no | no | abogado (puede ir después) |
| `LR-11` Comunicación a autoridades | `POST_LAUNCH_SAFE` | no | no | abogado (puede ir después) |
| `LR-08` Canal de derechos (`OI-03`) | **`OWNER_SETUP_REQUIRED`** | sí, si el texto lo promete | no | owner |
| Borrado físico de foto y derivado (`R-09` del paquete legal) | **`ENGINEERING_DEPENDENCY`** | sí, la promesa | sí | ingeniería |
| `AMD-13` dos FK | **`ENGINEERING_DEPENDENCY`** | condicional | condicional | ingeniería |
| Moderación mínima (`R-04A`) | **`ENGINEERING_DEPENDENCY`** | sí, `B3` §3.5 | **sí** | ingeniería + producto |
| Build servida (medición de cookies) | **`ENGINEERING_DEPENDENCY`** | sí | no | ingeniería |

### §9.2 · Los tres estados de bloqueo que no son intercambiables

| ESTADO | SIGNIFICADO | CUÁNTOS |
|---|---|---|
| `BLOCKED_BY_OWNER_DATA` | falta un dato que sólo el owner tiene | **8** bloques en 3 archivos (`B1` 3 · `B2` 4 · `B3` 1) + `B4` con **0** |
| `BLOCKED_PENDING_IMPLEMENTATION` | falta una capacidad que no existe | **4** (`R-09` foto, `R-11`, exportación, `R-03`) |
| `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` | falta medir el entorno real | **1** (edad) |
| `BLOCKED_PENDING_FRONTEND` | la ruta autoritativa no sirve el texto | **1** (normas) |

**Un bloqueo no se resuelve escribiendo.** Rellenar un bloque con un dato
plausible es peor que dejarlo vacío.

### §9.3 · Lo que va a poder resolverse después del lanzamiento

```
POST_LAUNCH_SAFE = LR-10 (preaviso) · LR-11 (autoridades)
```

Nada más. Todo lo demás o bloquea la publicación o bloquea Production, y las dos
cosas no son lo mismo: **bloquear publicación** impide publicar el documento
legal; **bloquear Production** impide operar.

---

## §10 · COUNSEL_QUESTIONS — `COUNSEL_09`

**15 preguntas. Ni una más** — cada una enmarca varias materias `LR-*` para no
enviar el historial técnico completo.

---

**`Q-01` · Identificación publicable del responsable** — `LR-01` · `COUNSEL_01`

- **Pregunta:** sin sociedad constituida, ¿qué identificación del titular debe publicarse (nombre, forma, ciudad/país, domicilio completo, identificación fiscal) y qué parte puede quedar sólo a disposición de la autoridad?
- **Por qué importa:** sin sujeto no hay documento; 8 bloques de 3 documentos dependen de esto.
- **Decisión vigente:** `D-LEG-02 = B` (ley del domicilio) · `COMPANY_CONSTITUTED = NO` · `D-LEG-01` cerrada.
- **Restricción técnica:** el repositorio no contiene RUT ni domicilio y **no se van a inventar**.
- **Formato de respuesta:** por campo — `PUBLICAR` / `NO PUBLICAR` / `SÓLO A DISPOSICIÓN DE AUTORIDAD`, con la frase exacta si aplica.

---

**`Q-02` · Ley aplicable y tribunales** — `LR-06` · `COUNSEL_01`

- **Pregunta:** ¿basta la ley del domicilio del responsable (Chile) con reconocimiento de los tribunales del usuario, o hay consumidores en otras jurisdicciones que obliguen a otra redacción?
- **Por qué importa:** una sumisión mal redactada priva al consumidor de su norma imperativa.
- **Decisión vigente:** `D-LEG-02 = B`, sin arbitraje como vía principal.
- **Restricción técnica:** ninguno; la redacción está bloqueada sólo por el dato de `OI-01`.
- **Formato:** confirmar / precisar la cláusula, con la frase propuesta.

---

**`Q-03` · Base jurídica de cada tratamiento** — `LR-02` · §2 · §8

- **Pregunta:** ¿qué base jurídica corresponde a cada una de las 22 categorías de datos, y alguna exige consentimiento explícito separado?
- **Por qué importa:** es una **calificación jurídica**, no una decisión de producto; sin ella la política no se puede publicar.
- **Decisión vigente:** ninguna — el owner no puede decidir esto.
- **Restricción técnica:** una de las categorías (contenido de mensajes) puede estar saliendo a un modelo externo (§2 #8).
- **Formato:** tabla `categoría → base jurídica → ¿consentimiento separado?`.

---

**`Q-04` · Encargados y transferencias internacionales** — `LR-09` · §2

- **Pregunta:** con 8 encargados, 2 con región verificable y 6 sin región en el repositorio, ¿qué cláusulas y qué nivel de detalle por proveedor debe publicar la política?
- **Por qué importa:** es el bloque que más se publica y el que más se puede incumplir por omisión.
- **Decisión vigente:** ninguna; `OI-02` se reconstruyó del repo, no se preguntó al owner.
- **Restricción técnica:** 6 regiones son `UNKNOWN` y no se rellenan por inferencia.
- **Formato:** por proveedor — `CLÁUSULA REQUERIDA` / `NO REQUERIDA`, y el nivel de detalle publicable.

---

**`Q-05` · Cookies y analítica** — §3

- **Pregunta:** si la build servida carga GA4 con IP anonimizada, ¿qué información o consentimiento exige la norma aplicable, y cambia si se sirve V2, que no carga analítica?
- **Por qué importa:** hay una afirmación certificada («0 cookies») que sólo es cierta para V2.
- **Decisión vigente:** `D-PRIV-01` aprobada y aplicada (autohospedaje de tipografía).
- **Restricción técnica:** `LIVE_BUILD = NOT_VERIFIABLE_OFFLINE`; la medición falta.
- **Formato:** `EXIGE BANNER: SÍ/NO` · `EXIGE INFORMACIÓN: SÍ/NO` · qué frase publicar.

---

**`Q-06` · Plazos de conservación** — `LR-03` · §8

- **Pregunta:** ¿qué plazo mínimo y máximo es defendible para cada una de las 5 clases sin plazo?
- **Por qué importa:** el plazo es el núcleo de la minimización y tiene consecuencias fiscales y probatorias.
- **Decisión vigente:** `D-07 = B` (siete clases, sin números) · `D-MOD-06` (24/12 meses) intacta.
- **Restricción técnica:** ninguna clase sin plazo tiene purga implementada.
- **Formato:** por clase — `PLAZO: <n> meses` o `INDEFINIDO POR <motivo>`.

---

**`Q-07` · Encuentros fuera de plataforma** — `LR-04`

- **Pregunta:** ¿cómo se redacta la cláusula de encuentros presenciales sin que se convierta en una exención de responsabilidad?
- **Por qué importa:** es donde una redacción mal hecha se lee como «no respondemos de nada».
- **Decisión vigente:** el bloque `D` del contrato se conserva; prohíbe formular encuentros como inmunidad.
- **Restricción técnica:** ninguna.
- **Formato:** frase propuesta + qué no puede decir.

---

**`Q-08` · Licencia de contenido** — `LR-05`

- **Pregunta:** ¿la licencia cerrada de `D-LEG-01` basta como está redactada, o requiere precisión sobre duración y derivados?
- **Por qué importa:** la amplitud de derechos sobre contenido del usuario no se puede dejar implícita.
- **Decisión vigente:** `D-LEG-01` cerrada con lista de permitido/prohibido; **la redacción sigue exigiendo revisión**.
- **Restricción técnica:** depende de si `D-07` fija plazos posteriores a la baja (extensión `B`, condicional).
- **Formato:** aprobar la lista / proponer redacción.

---

**`Q-09` · Menores** — `LR-07` · §6

- **Pregunta:** con 18+ por atestación pura, ¿qué diligencia, conservación y comunicación a autoridades exige la norma al confirmar un menor, y qué debe decir el texto sin prometer detección automática ni un borrado que hoy no se ejecuta?
- **Por qué importa:** es la materia más sensible del paquete y la única con una promesa de borrado incumplida.
- **Decisión vigente:** `D-LEG-04` (suspensión → revisión humana → cierre sin ventana) y `D-LEG-05 = B` (confirma owner/admin).
- **Restricción técnica:** `AMD-13` impide el efecto; el borrado de la foto no existe; el derivado depende de una decisión de ingeniería.
- **Formato:** procedimiento confirmado + qué frases pueden publicarse y cuáles no.

---

**`Q-10` · Baja de cuenta como requisito de lanzamiento** — §5

- **Pregunta:** ¿puede abrirse el servicio con baja por petición durante una ventana inicial, o el autoservicio es requisito desde el primer día?
- **Por qué importa:** decide si `R-03` es P0 o deuda posterior, y hoy está en `COUNSEL_DEPENDENT`.
- **Decisión vigente:** `D-ACCDEL-01 = A` (flujo propio en V2) · `D-ACCDEL-02 = 7 DÍAS` (ventana cancelable).
- **Restricción técnica:** `accountDeletion` **no existe** en el contrato (`NOT_NEEDED_V2`); `AMD-13` bloquea dos FK.
- **Formato:** `REQUISITO DE LANZAMIENTO: SÍ/NO` + plazo máximo admisible si es «no».

---

**`Q-11` · Borrado de foto y derivados** — §5 · §6

- **Pregunta:** ¿la promesa de eliminación exige borrar el objeto de almacenamiento y sus derivados, y en qué plazo, para poder publicar la frase?
- **Por qué importa:** hoy el objeto **sobrevive** a la baja y el texto dice que se elimina.
- **Decisión vigente:** `D-PHOTO-DERIV-01` rebajada a ingeniería; `R-09` (paquete legal) bloquea la redacción.
- **Restricción técnica:** no existe mecanismo de borrado del objeto; el derivado es una decisión de ingeniería pendiente.
- **Formato:** `OBLIGATORIO: SÍ/NO` + plazo + qué se puede publicar mientras no exista.

---

**`Q-12` · Canal de privacidad** — `LR-08` · `OI-03` · §4

- **Pregunta:** ¿qué debe publicarse —correo dedicado, formulario web o ambos— y qué plazo de respuesta hay que comprometer?
- **Por qué importa:** sin buzón operativo no hay derecho ejercitable.
- **Decisión vigente:** `D-SUP-02`: no se publica un canal hasta que exista un buzón verificado y atendido.
- **Restricción técnica:** ninguno; es `OWNER_SETUP_REQUIRED`.
- **Formato:** `CANAL: CORREO / FORMULARIO / AMBOS` + `PLAZO: <n> días`.

---

**`Q-13` · Preaviso de cambios materiales** — `LR-10`

- **Pregunta:** ¿qué plazo de preaviso debe comprometerse al modificar términos, política o normas?
- **Por qué importa:** un plazo inventado crea una obligación que el producto no puede cumplir.
- **Decisión vigente:** ninguna; depende de `D-LEG-02` y de la norma aplicable.
- **Restricción técnica:** el producto ya tiene versionado de documentos (`D-LEG-03 = A`), lo que permite ejecutar cualquier plazo razonable.
- **Formato:** `PLAZO: <n> días` + canal de aviso admisible.

---

**`Q-14` · Comunicación a autoridades** — `LR-11`

- **Pregunta:** ¿en qué supuestos y con qué procedimiento debe comunicarse a una autoridad, y quién decide?
- **Por qué importa:** el contrato de moderación **prohíbe** que el sistema lo haga por iniciativa propia; la política legal la decide el responsable.
- **Decisión vigente:** moderación humana final; ninguna acción automática sobre cuentas.
- **Restricción técnica:** el sistema no tiene esa capacidad, y por decisión no debe tenerla.
- **Formato:** supuestos + quién decide + qué se registra.

---

**`Q-15` · Estándar de diligencia de la moderación mínima** — §7

- **Pregunta:** ¿la frontera `allow`/`review`/`block` pre-publicación, con decisión humana y sin acción automática sobre cuentas, satisface la diligencia exigible para contenido generado por usuarios entre adultos, o exige algún elemento adicional antes de lanzar?
- **Por qué importa:** `R-04A` es **P0** por decisión del owner y **no está construida**; si el estándar exige más, hay que saberlo antes de escribirla.
- **Decisión vigente:** `D-MOD-05 = A` para P0; `B` no se implementa en P0; `C` descartada de forma permanente.
- **Restricción técnica:** 0 operaciones de moderación en 102; el clasificador externo no está verificado.
- **Formato:** `SUFICIENTE: SÍ/NO` + elementos adicionales exigibles, si los hay.

---

## §11 · WHAT_COUNSEL_DOES_NOT_NEED_TO_DECIDE

Estas materias están **cerradas por decisión del owner** y no se reabren. El
abogado las recibe como hechos, y su trabajo es **redactar**, no redecidir.

| DECISIÓN | CONTENIDO | QUÉ **SÍ** PUEDE PEDIR EL ABOGADO |
|---|---|---|
| `D-01` | 18+ por **atestación pura**, sin verificación documental | que la redacción no afirme «no guardamos tu edad» sin medición |
| `D-02` | `/legal/normas` es la ruta canónica; `/normas-comunidad` redirige | nada: es implementación |
| `D-07` | retención por **siete clases**, sin números | los números (`Q-06`) |
| `D-LEG-01` | licencia cerrada, sin uso promocional | revisión de redacción (`Q-08`) |
| `D-LEG-03` | constancias de aceptación: tres campos visibles | nada de fondo |
| `D-LEG-04` | menores: suspensión → revisión humana → cierre sin ventana | revisión de redacción (`Q-09`) |
| `D-LEG-05` | confirma owner/admin, **no** quien denunció | nada de fondo |
| `D-ACCDEL-01` | baja como flujo propio de V2 | **sólo el momento** (`Q-10`) |
| `D-ACCDEL-02` | ventana de **7 días**, cancelable | nada de fondo |
| `D-MOD-05` | frontera pre-publicación `allow`/`review`/`block` | si basta como estándar (`Q-15`) |
| `D-IDENTITY-PROVIDER` | identidad en **Supabase** | nada |
| `LEG-PREM-01` · `LEG-HET-01` | `DEFER` — fuera de alcance | nada |
| `O10` | publicidad: `REPLACE` | nada |

```
OWNER_DECISIONS_REOPENED = 0
NEW_OWNER_DECISIONS_REQUIRED = 0
```

**Y una advertencia explícita para quien lea el paquete:** que una decisión esté
aprobada **no significa que su texto esté aprobado**.
`PRODUCT_POLICY_APPROVED ≠ LEGAL_LANGUAGE_FINAL`. Las 11 materias `LR-01..LR-11`
siguen abiertas **aun con todas las decisiones tomadas**.

---

## §12 · NEXT_ACTIONS

### §12.1 · Del abogado (en este orden)

| # | ACCIÓN | DESBLOQUEA |
|---|---|---|
| 1 | responder `Q-01`, `Q-03`, `Q-05`, `Q-09`, `Q-10` | los 5 `LEGAL_P0_BLOCKER` |
| 2 | responder `Q-02`, `Q-04`, `Q-06`, `Q-07`, `Q-08`, `Q-13`, `Q-15` | las 7 redacciones pendientes |
| 3 | responder `Q-11`, `Q-12`, `Q-14` | dos dependencias de ingeniería y una de owner |
| 4 | revisar los `[[LEGAL_REVIEW]]` de `B2` (19), `B3` (6) y `B4` (5) | publicación de los tres documentos |

### §12.2 · Del owner (ninguno de estos es una decisión)

| # | ACCIÓN | DESBLOQUEA |
|---|---|---|
| 1 | crear y atender el buzón (§4) | `OI-03`, `LR-08` |
| 2 | entregar identificación fiscal y domicilio **publicable** cuando el abogado diga qué se publica | `OI-01`, 8 bloques |
| 3 | abrir consola de 5 proveedores para las regiones | `OI-02`, `LR-09` |
| 4 | verificar en los paneles la revocación de las 3 claves de IA | `R-16` |

### §12.3 · De ingeniería (referenciadas, no resueltas aquí)

| # | ACCIÓN | BLOQUEA |
|---|---|---|
| 1 | borrado físico de foto y derivado | la promesa del §12 de `B2` |
| 2 | `AMD-13`: `profile_id` nullable + 2 FK | el efecto de `D-LEG-05 = B` |
| 3 | moderación mínima en el contrato (`R-04A`) | `B3` §3.5 y la operación del servicio |
| 4 | medir cookies sobre la **build servida** | el apartado de cookies |

### §12.4 · Lo que nadie debe hacer

```
NO publicar ningún texto legal todavía.
NO rellenar un bloque BLOCKED_BY_OWNER_DATA con un dato plausible.
NO cerrar R-03 por decisión de ingeniería.
NO declarar LEGAL_READY porque las decisiones estén tomadas.
```

---

## §13 · Salida

```
LEGAL_COUNSEL_PACKET_CREATED            = YES
COUNSEL_QUESTIONS_TOTAL                 = 15
LEGAL_P0_BLOCKERS                       = 5    (Q-01 Q-03 Q-05 Q-09 Q-10)
  · LEGAL_PRELAUNCH_USEFUL              = 7    (Q-02 Q-04 Q-06 Q-07 Q-08 Q-13 Q-15)
  · POST_LAUNCH_SAFE                    = 1    (Q-14)
  · ENGINEERING_DEPENDENCY              = 1    (Q-11)
  · OWNER_SETUP_REQUIRED                = 1    (Q-12)
OWNER_SETUP_ITEMS                       = 4    (buzón · identificación fiscal/domicilio
                                                publicable · consolas de proveedores ·
                                                verificación de revocación de claves IA)
COUNSEL_PENDING_ITEMS                   = 17   (15 preguntas + PUBLIC_TAX_ID +
                                                FULL_PUBLIC_ADDRESS)
ENGINEERING_DEPENDENCIES_REFERENCED     = 4    (borrado de foto/derivado · AMD-13 ·
                                                R-04A moderación mínima · medición de build)
NEW_OWNER_DECISIONS_REQUIRED            = 0
OWNER_DECISIONS_REOPENED                = 0
LEGAL_COUNSEL_REVIEW_REQUIRED           = YES
PROVIDERS_IDENTIFIED                    = 8    (región verificable en 2)
BLOCKED_BY_OWNER_DATA_BLOCKS            = 8    (B1 3 · B2 4 · B3 1 · B4 0)
MATERIAS_DE_REVISION_JURIDICA           = 11   (LR-01 .. LR-11)
APPROVED_TREE_CHANGED                   = NO
LEGAL_TEXT_MODIFIED                     = NO
SQL_EXECUTED                            = NO
PRODUCTION_CHANGED                      = NO
DEPLOY                                  = NO
LEGAL_READY                             = NO

VEREDICTO: V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_READY
```

**STOP.**
