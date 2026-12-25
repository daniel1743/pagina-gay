# V2_P0_PHOTO_PRIVACY_REVEAL_FRONTEND_AND_PRESENCE_REVIEW_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 EXCLUSIVAMENTE
**Fecha:** 2026-10-29
**Estado:** cerrado. Se emiten los dos veredictos en §9 y el gate se detiene aquí.

---

## 0. Pre-flight obligatorio

| Requisito | Medido |
|---|---|
| Ruta física exacta de trabajo | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved` |
| Rama | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| Raíz del repositorio | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |

**Confirmación expresa:** no se ha abierto ni modificado ningún archivo del
`src/` legacy / V1 de la raíz del repositorio. Todas las escrituras de este gate
están bajo `v2-integration/approved/` (§6). Las modificaciones de V1 que muestra
`git status` en la raíz (`.gitignore`, `package.json`, `public/version.json`,
`src/components/…`, `src/pages/…`) son preexistentes al gate y no las ha tocado
este agente.

Nota de realidad del árbol: `v2-integration/approved/*` está **ignorado por Git**
(`v2-integration/.gitignore:7`) y `git ls-files v2-integration` devuelve **0
archivos**. El frontend canónico no tiene copia versionada, de modo que el diff
de este gate no es derivable de Git: la lista de §6 es la fuente.

---

## 1. Alcance y método

**Objetivo A** — recorrido `AUTH_CONFIRMATION → AGE_POLICY_AND_NORMS_ACCEPTANCE →
MANDATORY_PHOTO → ONBOARDING_COMPLETE → /ahora`, en su capa de FRONTEND.
**Objetivo B** — revisión (no activación) de presencia / «Disponibles ahora».

Método, en este orden:

1. Leer el contrato de diseño `2.0.0-design.2` (`src/contracts/models.ts`,
   `ports.ts`, `runtime.ts`, `capabilities.json`) sin modificarlo.
2. Leer las rutas y componentes reales y comprobar el cierre *fail-closed*
   (`src/v2/capability.ts`, `src/v2/availability.ts`).
3. Medir el estado inicial: `tsgo --noEmit` = 0, suite completa = **49 archivos /
   573 pruebas** verdes.
4. Corregir **sólo** defectos de representación del frontend (§2).
5. Re-medir: typecheck 0, suite completa **49 / 577** verdes.
6. Capturar evidencia visual con el Visual Review Harness por CDP (§7).
7. Emitir veredictos.

**Hecho estructural que enmarca todo el informe:** el manifiesto
`src/contracts/capabilities.json` (contrato `2.0.0-design.2`) declara **107
operaciones, 0 `CERTIFIED_AVAILABLE`, 0 con `available: true`**. En composición
de producción (`gatePorts(createUnavailablePorts())`) **toda** operación de foto,
presencia e incorporación devuelve `BACKEND_NOT_READY`. Por tanto lo que este gate
puede certificar es la **representación honesta** del recorrido, no su
operatividad. Ninguna captura de este informe es producción: todas son MODO
REVISIÓN (§7).

---

## 2. Defectos encontrados y corregidos (frontend)

Cuatro defectos reales. Ninguno era cosmético: los tres primeros decían algo falso
o dejaban al usuario en un callejón sin salida; el cuarto simulaba una aceptación
legal que nadie registraba.

### D-1 · «Aún no tienes foto» a quien ya está dentro (falso)

`/incorporacion/foto` sirve dos viajes distintos: la foto obligatoria de la
incorporación y el **cambio de foto desde `/perfil`** (`perfil.tsx:52`, «Cambiar
foto principal»). En el segundo caso la pantalla decía:

- H1: «Tu foto de perfil» · subtítulo: **«Es obligatoria para entrar.»**
- Cuerpo: **«Aún no tienes foto.» · «Sin foto no puedes entrar en Chactivo.»**

A alguien ya elegible se le informaba de que no podía entrar sin una foto que ya
tenía. **Corregido**: la pantalla deriva el contexto de `onboarding.getState`
(`stage === 'complete'`), que ya se leía bajo el mismo scope —no añade ninguna
lectura— y usa copia de cambio (`CHANGE_COPY` en `PhotoPipeline.tsx:41-44`):
«Vas a cambiar tu foto.» / «Tu foto actual sigue siendo la que ven los demás hasta
que guardes la nueva.», subtítulo «La foto actual sigue visible hasta que guardes
la nueva.».

Los estados `selected`, `uploading`, `processing` y `failed` **no** cambian: subir,
procesar y fallar se cuentan igual en los dos viajes (mismo componente, misma
verdad). Sólo se sustituyen los dos estados donde la copia de incorporación sería
falsa.

### D-2 · Tras activar una foto nueva, destino equivocado (falso)

`continueToOnboarding` navegaba **siempre** a `/incorporacion`. Quien cambiaba la
foto desde `/perfil` aterrizaba en una incorporación ya completa. **Corregido**:
`finish()` navega a `/perfil` en contexto de cambio y a `/incorporacion` en
incorporación; el botón se rotula «Guardar» / «Continuar» según el contexto.

### D-3 · Estados `processing` y `ready` sin explicación (callejón sin salida)

Con el servicio de foto sin certificar, `Actualizar` (processing) y
`Continuar`/`Guardar` (ready) se pintaban apagados **sin decir por qué**. Un
control apagado sin motivo se lee como un fallo de la página. **Corregido**: una
nota por estado, enlazada con `aria-describedby` al control que de verdad toca en
ese estado:

| Estado | Nota cuando falta la capacidad |
|---|---|
| `empty` / `selected` / `failed` | «Esta opción se habilitará cuando el servicio de fotos esté disponible.» (en el botón **y** en el `<input type=file>` etiquetado) |
| `processing` | «Actualizar se habilitará cuando el servicio de fotos esté disponible.» |
| `ready` | «Continuar»/«Guardar se habilitará cuando el servicio de fotos esté disponible.» |

Además, el botón de `ready` ahora **siempre** se renderiza (antes podía
desaparecer dejando una foto lista sin ninguna acción). Regla resultante: no hay
estado con sólo un botón apagado, ni estado sin botón.

### D-4 · La casilla de normas parecía aceptable y no registraba nada (legal)

`/incorporacion` mostraba «He leído y acepto las normas de la comunidad» como
casilla operable, y al marcarla **desaparecía** el aviso «Falta aceptar las
normas.». Nada se persistía: `2.0.0-design.2` no expone ninguna operación que
registre esa aceptación (hueco ya fichado como T-B-07). Una aceptación legal
simulada es peor que una ausente. **Corregido**:

- `NORMS_RECORDABLE = false` con el porqué escrito en el propio archivo.
- Casilla `disabled` con estilo no clicable (`FormControls.tsx`, nueva prop
  `disabled` con la razón documentada: «An acceptance that no certified operation
  can record is off, not merely unchecked.»).
- El paso «Las normas de la comunidad» **nunca** se marca como completado, y el
  bloque «Falta aceptar las normas.» se muestra siempre, con «La aceptación
  quedará registrada cuando el servicio de incorporación esté habilitado.»

### Mejora de accesibilidad incluida en el mismo viaje

`BlurredAvatar` con `kind: 'none'` envolvía el avatar en `role="img"` con nombre
vacío: un lector de pantalla anunciaba «imagen» sin etiqueta. Ahora es
`aria-hidden="true"`. Con foto real, el `role="img"` y el `alt` los sigue poniendo
`Blurred`, que es quien conoce el `alt` del contrato.

---

## 3. Matriz — estados de la foto (Objetivo A)

`PASS` = representación correcta y medida. `BLOCKED` = el frontend está listo pero
el hecho no es observable porque el backend/contrato no lo expone; **no es un
defecto de frontend**.

| # | Estado | Qué debe ocurrir | Resultado | Evidencia |
|---|---|---|---|---|
| 1 | **Sin foto** (`empty`) | Dice que falta; ofrece elegir; cifras desde `photo.getRules` | **PASS** | `a4`, `a5`; nota + `aria-describedby` (`presentation-flows`) |
| 2 | **Archivo elegido** (`selected`) | Valida tipo/tamaño/píxeles **en local**; no sube nada solo | **PASS** | test «uploads bytes and activates only server ready result; never from file selection» |
| 3 | **Subiendo** (`uploading`) | Estado explícito mientras `photo.upload` está en vuelo | **PASS** | `upload.pending → 'uploading'`; cubierto por test (CDP no mueve el selector de archivos) |
| 4 | **Procesando** (`processing`) | Reanudable: `photo.getOperation` sobre el `operationId` persistido | **PASS** | `a6`; efecto `inspect()` sobre `existingId` |
| 5 | **Lista** (`ready`) | Sólo una foto que el **servidor** marcó `ready`; activa con `expectedPhotoVersion` | **PASS** | `a7`, `a8`; test que exige `expectedPhotoVersion` |
| 6 | **Error de operación** (`failed`) | Mensaje real + «Elegir otra foto» / «Reintentar» | **PASS** | copy `failed` + `FormAlert` |
| 7 | **Servicio no disponible** (lectura) | Error nunca vacío, con reintento real | **PASS** | `a9` («No se pudo cargar» + «Reintentar») |
| 8 | **Servicio no certificado** (acciones) | Controles apagados **con motivo**, `aria-describedby` | **PASS** | §2 D-3; 3 tests |
| 9 | **Cambio de foto** (actor ya elegible) | Copia de cambio; guarda y vuelve a `/perfil` | **PASS** | `a10`, `a11`; 2 tests nuevos |
| 10 | **Acceso directo por ruta** | Sin bypass visual: el negocio vive bajo `_app` + `EligibilityGate` | **PASS** | `EligibilityGate` envuelve toda ruta de negocio; variante `onboarding` en `/incorporacion*`; test `does not render business data for %s` |
| 11 | **Presentación desenfocada** | Blob por handle opaco; URL revocada al cambiar identidad o desmontar | **PASS** | test «reads blur by handle and revokes its blob URL…» |
| 12 | **Original nunca accidental** | Se pide sólo tras acción explícita y permiso | **PASS** | `b1`/`b3` medido: `dialog: 0`, `hasOpenButton` sólo con `granted` |
| 13 | **Revocación (lado dueño)** | Revocar devuelve de inmediato al estado protegido | **PASS** | `RequestActions.tsx:31` → `bumpScope()` + `refresh()` |
| 14 | **Revocación en vivo (lado espectador)** | Si el dueño revoca, el original abierto se cierra solo | **BLOCKED** | `realtime.reveal` = `NOT_IMPLEMENTED_YET` (`capabilities.json`); no existe stream que propagar |
| 15 | **Bloqueo invalida el reveal** | Tras bloquear, ninguna presentación permite el original | **PASS (representación)** | `BlockAction` → `refresh()`; si el servidor devuelve `canOpenOriginal:false`/`kind:'none'` el modal desmonta y el blob se revoca (`open` depende de la identidad `scopeRevision:photoVersion:handle`) |
| 16 | **Bloqueo invalida en vivo** | Sin recarga, lo abierto deja de ser válido | **BLOCKED** | depende de 14 + de un trigger de invalidación en servidor (ya fichado como G6 en el informe de QA) |
| 17 | **Cambio de foto no deja la anterior visible** | Nueva versión ⇒ la anterior deja de mostrarse | **PASS** | `finish()` → `bumpScope()`; identidad de blob incluye `photoVersion` |
| 18 | **Detección IA de rostro/persona** | — | **FUERA DE ALCANCE** | `FUTURE_PRODUCT_RULE` (instrucción explícita del gate) |

**No hay ningún FAIL en la capa de frontend.** Los dos `BLOCKED` son ausencia de
backend/contrato, no defectos de representación.

### Privacidad explicada al usuario (medido en el DOM real, `a5`)

La pantalla de foto publica los cuatro hechos, en texto, no en iconos:

1. «Pedimos una foto porque aquí cada cuenta es una persona.»
2. «Tu foto original es privada.» · «Los demás ven una versión desenfocada. Tú decides a quién mostrarla.»
3. «No se publica sola.» · «Nada de tu foto se muestra completa sin que tú lo permitas.»
4. «Si alguien quiere verla completa, te lo pedirá.» · «Puedes aceptar o no, y quitarlo cuando quieras.»

Aplicado a los dos viajes: en cambio de foto el subtítulo añade «La foto actual
sigue visible hasta que guardes la nueva.» y en `ready` «Al guardar, la anterior
deja de mostrarse.»

### Accesibilidad (AA) — lo medido, y sólo lo medido

- `role="status"` con `aria-live="polite"` en el título del paso.
- `aria-describedby` en el control apagado **y** en el `<input type=file>`
  etiquetado (un botón `disabled` no es enfocable; el lector no debe depender de él).
- `role="img"` + `alt` del contrato para la foto desenfocada; `aria-hidden` para el
  hueco sin foto.
- Sin overflow horizontal a 390 px (medido: `docWidth = viewport = 390` en `/ahora` y
  en `/incorporacion/foto`; las demás capturas de 390 se revisaron a ojo).
- `a1`/`a2`: la casilla de normas apagada se distingue del texto normal por opacidad
  **y** por `cursor-not-allowed`, no sólo por color.
- **No medido en este gate:** ratios de contraste WCAG y navegación completa por
  teclado en móvil real. Se declaran como no cubiertos, no como aprobados.

---

## 4. Objetivo B — Presencia / «Disponibles ahora» (REVIEW, sin activación)

### 4.1 Lo que existe (medido)

| Pieza | Archivo | Estado |
|---|---|---|
| Controles de lease manuales (sin latido falso ni TTL inventado) | `src/components/v2/PresenceControls.tsx` | Implementado; hoy muestra «La presencia en salas se activará cuando el servicio esté certificado.» |
| Superficie de sala | `src/routes/_app/chat/salas/$threadId.tsx:85` | Monta `PresenceControls`; además suscribe `{kind:'presence'}` (línea 76) y muestra «Presencia no disponible» si el stream falla |
| Panel «Disponibles ahora» | `src/routes/_app/ahora.tsx:132` | **Oculto** tras `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`: se pinta sólo si `useCapability('presence.join').allowed` (línea 196) |
| Punto «en línea» | `PresenceAvatar` (`ahora.tsx:30`) | Sólo con `presence === 'online'` del servidor; nunca inferido; texto accesible «En línea» |
| Gate de capacidad | `src/v2/capability.ts` | `presence.join` / `.heartbeat` / `.leave` → `NOT_IMPLEMENTED_YET`, `available:false`, `evidence:null` |
| Stream | `realtime.presence` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`; falta «Privacy flags, TTL, in_private_with suppression and cleanup» |
| Rutas | `/ahora`, `/chat/salas/$threadId` | Las dos únicas superficies de presencia en el producto |

No hay ninguna otra ruta que pinte presencia (`/personas` **no** la usa), y no hay
flag de entorno que la encienda: el único interruptor es el manifiesto del
contrato.

### 4.2 Estado visual actual (capturable, no activable)

- Producción: panel «Disponibles ahora» **no existe** en `/ahora`; en la sala sólo
  la frase honesta de `PresenceControls` y, si el stream falla, el aviso
  «Presencia no disponible». Probado: `presence_panel_is_not_rendered_while_presence_is_uncertified`
  y (nuevo) `presence_controls_say_the_service_is_pending_instead_of_a_control_that_cannot_work`.
- MODO REVISIÓN (harness, que enciende todo con evidencia ficticia): `c1`/`c2`
  muestran el panel con «En línea»; `c4` muestra «Activar presencia». **Esto es
  evidencia visual del diseño, no una activación.**

### 4.3 Qué falta exactamente para reactivar

1. **Ingeniería de contrato** — pasar en `src/contracts/capabilities.json`
   `presence.join`, `presence.heartbeat`, `presence.leave` y `realtime.presence` a
   `CERTIFIED_AVAILABLE` con `available:true` y `evidence` no nulo. **El frontend
   no puede hacerlo**: `2.0.0-design.2` es contrato de ingeniería (AGENTS.md) y
   este gate prohíbe inventar backend.
2. **Backend** — proyección segura de lease/heartbeat sobre `room_presence`; hoy
   consta como «Policy OR and prefs lookup leak».
3. **Backend** — supresión por elección del usuario (`showOnlineStatus`), por
   bloqueo y por `in_private_with`; TTL y limpieza.
4. **Datos del resumen** — `ahora.getSummary.people` debe llegar poblado con
   presencia ya evaluada en servidor. Sin esto el panel saldría «Nadie disponible
   ahora» aun con `presence.join` certificada (falso vacío).
5. **Nada más en frontend.** Con (1)–(4) los componentes ya pintan el resultado:
   no hay trabajo de UI pendiente identificado.

### 4.4 ¿Puede volver sin romper privacidad / foto / incorporación?

**Sí, en lo que respecta al frontend.** Las dos superficies de presencia viven bajo
`_app` (actor elegible) y el panel está condicionado a una capacidad; no hay ruta
pública, ni estado de presencia en `/incorporacion*`, ni acoplamiento con el
pipeline de foto o con el gate de elegibilidad. El riesgo real no es de
composición de UI sino de **datos**: que el servidor publique presencia de alguien
bloqueado, de un perfil oculto o dentro de un privado. Eso se resuelve en (2)–(3),
no en el cliente.

---

## 5. Estado del recorrido completo `AUTH_CONFIRMATION → … → /ahora`

| Paso | Representación | Resultado |
|---|---|---|
| `auth_confirmation` | «Confirma tu correo para continuar.» | **PASS** |
| `age_policy` | Atestación 18+ + normas (casilla apagada, §2 D-4) | **PASS (con hueco declarado T-B-07)** |
| `photo` | §3 | **PASS** |
| `processing` | «Tu foto se está procesando.» | **PASS** |
| `onboarding.complete` | Sólo con `canComplete && photoVersion`; `bumpScope()` al completar | **PASS** |
| Llegada a `/ahora` | `WithRules` + paneles con estado propio | **PASS** |
| **Hueco transversal** | `onboarding.acceptPolicyAge` y `onboarding.complete` no están certificadas ⇒ hoy el recorrido no avanza en producción | **BLOCKED (contrato, no frontend)** |

---

## 6. Archivos tocados (lista exacta)

Todos bajo `v2-integration/approved/`. Ninguno del `src/` legacy de la raíz.

**Código de producto (5)**

| Archivo | Cambio |
|---|---|
| `src/components/v2/PhotoPipeline.tsx` | `CHANGE_COPY`, prop `changing`, `finish()` con destino por contexto, nota por estado + `aria-describedby`, botón de `ready` siempre presente |
| `src/routes/incorporacion/foto.tsx` | Título/subtítulo según `onboarding.getState.stage === 'complete'` |
| `src/components/v2/PhotoPresentation.tsx` | Hueco sin foto `aria-hidden` (deja de ser `role="img"` sin etiqueta) |
| `src/components/v2/ui/FormControls.tsx` | Prop `disabled` en `Checkbox` con estilo y razón documentadas |
| `src/routes/incorporacion/index.tsx` | `NORMS_RECORDABLE = false`; casilla apagada; paso de normas nunca «completado»; aviso permanente |

**Pruebas (2)**

| Archivo | Cambio |
|---|---|
| `src/test/presentation-flows.test.tsx` | Mock de capacidad por operación (`denied`); **+3 pruebas**: copia de cambio, guardar→`/perfil`, `ready` sin capacidad con nota + `aria-describedby` |
| `src/test/resource-state-integrity.test.tsx` | **+1 prueba**: `PresenceControls` dice que el servicio está pendiente y no invoca `presence.*` |

**Harness de revisión, sólo dev (2)**

| Archivo | Cambio |
|---|---|
| `src/review/fixtures.ts` | Nuevo parámetro `photoOp: 'processing' \| 'ready'` para poder ver `ready` sin subir un archivo |
| `src/review/screens.ts` | 4 pantallas nuevas: `onb-upload-processing`, `onb-upload-ready`, `onb-change`, `onb-change-ready` |

**Evidencia (nueva, 22 archivos)**

`evidence/photo-privacy-reveal-r1/`: `capture.mjs`, `probe.mjs` y 20 PNG (§7).

**No tocado:** `src/contracts/**` (contrato de diseño), `src/v2/**` (gates,
runtime, registros), `scripts/review-harness-plugin.ts`, cualquier backend, SQL,
Firebase, Supabase, monetización, OPIN o Esencias.

---

## 7. Pruebas y evidencia

### 7.1 Pruebas automatizadas

| Medición | Antes | Después |
|---|---|---|
| `tsgo --noEmit` (`node_modules/@typescript/native-preview-win32-x64/lib/tsgo.exe`) | exit 0 | **exit 0** |
| Suite completa (`node node_modules/vitest/vitest.mjs run`) | 49 archivos / 573 pruebas | **49 archivos / 577 pruebas, todas en verde** |

Pruebas nuevas y por qué existen:

1. `no dice «aún no tienes foto» a quien sólo viene a cambiarla` — D-1.
2. `guarda la foto nueva y vuelve al perfil, no a la incorporación` — D-2 (y
   verifica que **no** se navega a `/incorporacion`).
3. `explica por qué no se puede continuar en vez de dejar la foto lista sin acción`
   — D-3, con `photo.activate` apagada y el resto encendidas: es el único modo de
   reproducir el estado intermedio real.
4. `presence_controls_say_the_service_is_pending_instead_of_a_control_that_cannot_work`
   — Objetivo B: la frase honesta y **cero** invocaciones `presence.*`.

Se conservan intactas las pruebas previas que ya cubrían lo correcto (original sólo
tras acción explícita, revocación de blob, `expectedPhotoVersion`, picker apagado
con nota) y la prueba del panel de presencia oculto.

### 7.2 Evidencia visual (MODO REVISIÓN, `/__review`)

20 capturas por CDP (`Emulation.setDeviceMetricsOverride`, sin `--window-size`, que
en Windows recorta) en 390×844 y 1280×900, sobre **rutas reales del router**:

- **A · incorporación y foto:** `a1`–`a11` — edad y normas, aviso de foto
  obligatoria, sin foto (390/1280), procesando, lista (390/1280), error, cambiar
  foto (elegir y lista).
- **B · privacidad y reveal:** `b1`–`b5` — perfil desenfocado, reveal pendiente
  (390/1280), reveal concedido, ajustes de privacidad.
- **C · presencia:** `c1`–`c4` — `/ahora` (390/1280) con «Disponibles ahora»,
  `/personas`, sala con «Activar presencia».

Sondas sobre el DOM real, no sobre el HTML fuente:

| Sonda | Medición |
|---|---|
| `b3` · reveal concedido | `hasOpenButton: true`, `dialog: 0`, `imgs: 4` → hay botón, **la original no se pide sola** |
| `b1` · sin permiso | `hasOpenButton: false` |
| `a5` · pantalla de foto | los hechos de privacidad presentes; `h1: ["Tu foto de perfil"]`; `docWidth 390 = viewport 390` |
| `a10` · cambio de foto | «Es obligatoria para entrar.» **ausente**; `h1: ["Cambiar tu foto"]` |
| `c4` · sala | controles de presencia presentes en revisión |
| overflow 390 | `docWidth 390 = viewport 390` |

**Límite declarado:** el harness enciende todas las capacidades para poder ver el
diseño. Por eso las capturas muestran los controles **encendidos**; su estado real
de producción (apagado con nota) está cubierto por pruebas, no por captura. Una
captura de producción no es posible sin certificar el backend, y provocar ese
estado a mano sería simular lo que el gate prohíbe.

---

## 8. URL real de localhost (entregable obligatorio)

Servidor de desarrollo real levantado sobre el frontend canónico
`v2-integration/approved` (Vite 8.1.5, `vite dev`, puerto fijo 4390, host
`127.0.0.1`), **sigue en ejecución** para el ciclo de demostración:

- **Aplicación (composición de producción, fail-closed):** <http://127.0.0.1:4390/>
  — responde `200`.
- **Visual Review Harness (MODO REVISIÓN):** <http://127.0.0.1:4390/__review>
  — responde `200`.
- Formato de pantalla directa:
  `http://127.0.0.1:4390/__review?embed=1&path=/incorporacion/foto&stage=photo&theme=light`
  (parámetros disponibles: `stage`, `photoOp`, `photo`, `plan`, `res`, `notif`, `theme`, `motivo`).

Reproducir la evidencia: `node evidence/photo-privacy-reveal-r1/capture.mjs http://127.0.0.1:4390`
(dentro de `v2-integration/approved`).

---

## 9. Veredictos

### 9.1 Presencia

**`PRESENCE_FRONTEND_READY_FOR_OWNER_REACTIVATION_REVIEW`**

Motivo: las dos superficies de presencia existen, están bajo el gate de
elegibilidad, respetan el *fail-closed* y saben decir que el servicio no está; el
estado visual está capturado (`c1`–`c4`) y probado. La reactivación **no** es un
trabajo de frontend: depende de que ingeniería certifique `presence.join`,
`presence.heartbeat`, `presence.leave` y `realtime.presence` en el manifiesto, y de
que el backend publique lease/heartbeat con supresión (bloqueos, `in_private_with`,
`showOnlineStatus`) y `ahora.getSummary.people` poblado (§4.3). **No se ha
habilitado nada**: 0/107 disponibles.

### 9.2 Foto / privacidad / reveal

**`PHOTO_FRONTEND_READY_FOR_FULL_QA_CERTIFICATION`**

Motivo: los 18 estados del recorrido tienen representación correcta y medida (§3),
sin ningún FAIL de frontend; los cuatro defectos reales están cerrados y cubiertos
por pruebas nuevas (§2, §7.1); el original nunca se pide solo y la revocación del
dueño vuelve de inmediato al estado protegido.

Dos estados siguen **BLOCKED** y hay que leerlos como tales, no como aprobados:
revocación en vivo hacia el espectador (14) y bloqueo invalidando un reveal ya
abierto (16). Ambos requieren `realtime.reveal` y el trigger de invalidación, que
el manifiesto declara `NOT_IMPLEMENTED_YET` y que el informe
`V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFICATION_R1.md` ya registra como G1/G6. Del
mismo modo, la certificación funcional del **viaje completo** sigue bloqueada por
`photo_activate`/tablas de reveal ausentes en QA (G1/G2): este veredicto es sobre
la capa de frontend, que es la que este gate tenía mandato de revisar.

---

## 10. Fuera de alcance, declarado

- Producción, SQL, Firebase, Supabase remoto: no se tocaron.
- Detección IA de rostro/persona: **no implementada** (`FUTURE_PRODUCT_RULE`).
- OPIN, Esencias, monetización, eliminación de superficies: no se tocaron.
- No se abrió ningún otro gate. **Fin.**
