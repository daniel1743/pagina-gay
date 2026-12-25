# Corrección del aviso persistente de bienvenida · Agent 3

**Checkpoint:** `CHACTIVO_V2_AGENT3_TOAST_FIX_ONLY`
**Fecha:** 2026-10-25 · **Estado:** corrección **aceptada** por el owner (`toast_fix: ACCEPTED`, `further_visual_changes: FORBIDDEN`)

---

## Veredicto

**`WELCOME_CONFIRMATION_TOAST_EPHEMERAL_VERIFIED`**

La confirmación de mi saludo ya no es un estado permanente de la sala: es un aviso efímero de **3000 ms** que se retira solo, sin dejar hueco, sin mover el scroll del hilo y sin poder apilarse. El saludo real sigue registrado en el estado inyectado cuando el aviso desaparece.

No se ha tocado nada fuera del aviso de confirmación y sus pruebas directas.

---

## 1. Archivos cambiados

| Archivo | SHA-256 | Qué cambia |
|---|---|---|
| `src/components/v2/social/SocialWelcomeLayer.tsx` | `f4c6bae1479558eba99300d27ed577e67949daa67d732ddd5ea479250f3c8eb8` | La confirmación pasa a ser efímera: clave de confirmación, estado `retiredConfirmation` y un único temporizador por confirmación activa. |
| `src/test/social-welcome-ui.test.tsx` | `79e6b25469783d44fcea6facfc0b734c266a00e5f671d7d965563e322f3dff77` | 7 pruebas del ciclo de vida del aviso (aparición, plazo, retirada sin rastro, saludo persistente, no apilado, reemplazo con reinicio del plazo, `aria-live`). |

Sin otros archivos modificados. `WelcomeCards.tsx` no cambia de diseño: la tarjeta `WelcomeSentCard` es la misma pieza visual de siempre (`role="status"` + `aria-live="polite"`, `WelcomeCards.tsx:22`).

## 2. Plazo exacto

```
WELCOME_CONFIRMATION_VISIBLE_MS = 3000   // src/components/v2/social/SocialWelcomeLayer.tsx:31
```

Un solo temporizador por confirmación activa (`SocialWelcomeLayer.tsx:64-72`). Al cumplirse, `retiredConfirmation` toma la clave del recién llegado y la sección entera sale del DOM (`SocialWelcomeLayer.tsx:132`, `:160`).

## 3. Comportamiento exigido → implementación

| Exigencia | Cómo se cumple |
|---|---|
| Aparecer inmediatamente tras el saludo correcto | La confirmación deriva del estado inyectado (`welcome_sent` + `greetedByMe`), que cambia en el mismo tick de la acción. Medido: **+271 ms** desde el clic (incluye el render completo). |
| Permanecer ~3000 ms | `WELCOME_CONFIRMATION_VISIBLE_MS = 3000`. |
| Desaparecer automáticamente | El temporizador fija `retiredConfirmation`; no requiere interacción. Medido: retirada entre **+3016 ms** y **+3126 ms**. |
| Cero espacio residual | Retirada la confirmación, el `content` es `null` y el componente devuelve `null`: no queda sección, borde ni padding. Medido: alto de la capa **79 px → 0 px**. |
| No alterar el scroll permanente del hilo | La sección vive **encima** del contenedor con scroll; su retirada no reescribe `scrollTop`. Medido: `scrollTop` constante en 0 antes, durante y después. |
| No apilar confirmaciones | Una sola tarjeta se deriva del estado; clics repetidos no crean instancias (`varios clics no apilan confirmaciones`). |
| Una confirmación nueva reemplaza a la anterior | Cambia la clave → se reinicia el plazo, nunca conviven dos (`una nueva confirmación reemplaza a la anterior y reinicia el plazo`). |
| El saludo real sobrevive al aviso | Sólo se olvida el aviso visual (`retiredConfirmation`), no el registro: `room.kind` sigue en `welcome_sent` (`el saludo real permanece registrado aunque el aviso desaparezca`). |
| `aria-live` adecuado | `role="status"` + `aria-live="polite"` en la tarjeta. |
| `prefers-reduced-motion` | No se añade animación ni transición: no hay movimiento que reducir. |

## 4. Resultados de las pruebas exigidas

**Suite del workspace** (2026-10-25, `vitest run`):

```
Test Files  22 passed (22)
Tests      242 passed (242)     // 235 previas + 7 del ciclo de vida del aviso
```

**Typecheck:** `tsgo --noEmit` → **exit 0**, sin diagnósticos.

**Evidencia en el servidor real** (`http://127.0.0.1:4173`, Chrome headless vía CDP, escritorio 1280×900 y móvil 390×844):

```
BEFORE  state=welcome_opportunity  h=126  confirm=false  scrollTop=0  overflowX=false
clic «Saludar a Daniel»
T+271ms  state=welcome_sent        h=79   confirm=true   role=status  aria-live=polite  scrollTop=0
T+3126ms state=null                h=0    confirm=false  scrollTop=0  overflowX=false
consola: 0 errores · red: 0 fallos · desbordes: 0 (390 y 1280)
```

Móvil 390×844, mismo flujo: aparece con `h=79`, desaparece a `h=0`, `scrollWidth == clientWidth == 390`; al volver a 1280, `scrollWidth == clientWidth == 1280`. Sin desbordes.

Escenarios revisados en barrido (`opportunity`, `sent`, `aggregated`, `received`, `first`, `no_greeter`, `rate_limited`, `ineligible_newcomer`, `restricted`): **sólo** la confirmación de mi propia acción (`welcome_sent` con `greetedByMe: true`, es decir el flujo tras pulsar «Saludar») es efímera. Las tarjetas sembradas de `sent`/`aggregated` (informan de saludos de otros, `greetedByMe: false`), la oportunidad, la bienvenida recibida y la primera interacción conservan su comportamiento.

## 5. Integridad

| Comprobación | Resultado |
|---|---|
| `SOURCE_351_MANIFEST_SHA256` recalculado hoy sobre `v2-integration/approved` | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` — **coincide**, 351 archivos |
| `FULL_TREE_DIGEST` | `9d73fb29b971e0ffcb7d5f6add7d867b9466e37d558415c230828e3033aca595`, 38321 archivos |
| Archivo más reciente del canónico | `2026-10-22T19:45:35.908Z` — nada tocado hoy |
| **Agent 1** (paquete preservado) | Sin escrituras de Agent 3. El paquete muestra actividad de su propio pipeline (`2026-10-25T13:28:48Z`), ajena a este gate; el SQL de Agent 1 sigue `DESIGN_ONLY_NOT_EXECUTED` |
| **Agent 2** (workspace `chactivo-v2-agent2-contracts-20261025`) | Sin escrituras de Agent 3. El workspace **no** contiene `src/v2/social` ni `src/components/v2/social`; su actividad es de su propio pipeline |
| Backend / contratos / canónico V2 | Sin cambios |
| Commits / pushes / deploys | Ninguno |

## 6. Escenario exacto para la revisión visual

Servidor ya en marcha: `http://127.0.0.1:4173/__review`

1. En la barra lateral, sección **«Bienvenida activa · Agent 3»**, elegir **«Daniel entra · nadie lo saludó»**.
2. En el marco, pulsar **«👋 Saludar»** (o el botón con etiqueta accesible *Saludar a Daniel*).
3. Observar:
   - la tarjeta **«Le diste la bienvenida a Daniel»** aparece de inmediato;
   - se retira sola al cabo de ~3 s;
   - no queda franja, borde ni espacio vacío;
   - el hilo no salta de posición;
   - al pulsar varias veces «Saludar» no se apilan avisos.
4. Para comprobar que el saludo permanece: el registro sigue vigente en el estado inyectado (la traza `DEV_REVIEW_ONLY` cuenta `welcome_sent` una sola vez).
5. La escena **«Camila saluda a Daniel»** (estado `sent` sembrado, sin acción mía) muestra la tarjeta informativa del agregado y **no** es un aviso efímero: informa de saludos ajenos, no confirma una acción mía. El aviso efímero se comprueba en el paso 2.

---

## 7. Evidencia preservada

| Archivo | Contenido |
|---|---|
| `docs/agent3/evidence/ephemeral-confirmation-check.json` | Verificación CDP de esta corrección: `"ok": true`, 1 tarjeta, `aria-live="polite"`, capa ausente tras el plazo, altura 0, `welcome_sent` todavía en la traza, 0 errores de consola |
| `docs/agent3/evidence/vitest-full.log` | Suite completa final: 22 archivos · **242 pruebas** OK |
| `docs/agent3/evidence/typecheck.log` | `tsgo --noEmit` → `EXIT:0`, sin diagnósticos |

Los tres viven también en el paquete preservado
(`v2-integration/preserved/agent3-social-onboarding-20261025/`).

---

**Parada.** Corrección aceptada por el owner y preservada con el resto de la
función. No se avanza a más trabajo social, ni a integración, ni a backend, y no
se permiten más cambios visuales.
