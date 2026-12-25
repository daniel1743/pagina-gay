# V2_MAGIC_CIAN_OWNER_VISUAL_REVIEW_BATCH_AHORA_FAQ_SSR_R1

**AGENTE 1 CIAN** · INDEPENDENT VISUAL QA / OWNER PREVIEW · MODO **READ_ONLY VISUAL REVIEW**
REPO `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` · CANONICAL `v2-integration/approved`
MAGIC AUTHORITY `153402f9-85c7-42cb-8795-d1f302b1e31c.zip` · SHA-256 `c4d20d79…69085fe` (verificado)

Un solo gate, tres superficies, **8 capturas**. Sin auditoría general, sin nuevas prioridades, sin tocar código.

---

## §0. Lo que el owner tiene que mirar

### AHORA · delta visible **MEDIUM**
`http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete&audit=full`

1. «Continuar donde ibas»: tarjetas más altas, con el **último mensaje real** y el **contador de no leídos** (el «2» de Camila).
2. El **punto verde de presencia** aparece junto al avatar en la fila de Valentina.
3. «Disponibles ahora» ya se ve: cuatro personas con avatar, punto verde, nombre y comuna.
4. Lo que queda: **los nombres se cortan con puntos suspensivos** en escritorio (`Mati…`, `Vale…`, `Andr…`). Es el único delta corregible.
5. Lo que falta (Esencias, OPIN para ti) es contrato, no diseño.

Capturas: `_EVIDENCE/magic-ahora-390x844.png` · `v2-ahora-390x844.png` · `magic-ahora-1440x900.png` · `v2-ahora-1440x900.png`

### FAQ · delta visible **HIGH**
`http://127.0.0.1:4390/faq`

1. Cabecera oscura de Chactivo con «FAQ» activo, «Entrar» y «Crear cuenta».
2. Hero: etiqueta «Ayuda», «Preguntas frecuentes» y el subtítulo.
3. Tres CTA apilados en móvil: «Crear cuenta gratis», «Iniciar sesión», «Ver normas».
4. Panel agrupado «Dudas frecuentes — 10 respuestas» con acordeón.
5. Responsive: sin desbordamiento horizontal en 390 ni en 1440.

Capturas: `_EVIDENCE/v2-faq-390x844.png` · `v2-faq-1440x900.png`

### SSR ERROR · delta visible **HIGH**
`http://127.0.0.1:4394/ssr-error.html`

1. Cabecera con logo Chactivo cargado y «Ir al inicio».
2. Tarjeta centrada: icono de aviso, «Esta página no cargó», mensaje y nota.
3. «Reintentar» recarga de verdad (comprobado con marca en memoria).
4. «Ir al inicio» apunta a `/`.
5. Sin desbordamiento: 844 px de alto en móvil y 900 en escritorio, entra justo.

Capturas: `_EVIDENCE/ssr-390x844.png` · `ssr-1440x900.png`

---

## §1. Método

- V2 servido en `127.0.0.1:4390` y capturado por el arnés `/__review` (router real + fixtures en memoria).
- Magic servido en `127.0.0.1:4410` desde el ZIP autoritativo; login demo y **navegación por
  `history.pushState` + `popstate`**, porque la sesión del prototipo vive en memoria y un `Page.navigate`
  la pierde (una captura se perdió así y se repitió).
- SSR servido en `127.0.0.1:4394` desde `.visual-qa/ssr-preview/`, con el HTML **re-renderizado** hoy
  desde `renderErrorPage()` — fuera de `approved/`.
- Viewports: `390x844` y `1440x900`, por CDP con `Emulation.setDeviceMetricsOverride`, `deviceScaleFactor 1`.
- Sólo se capturó lo que el gate pidió: 4 Ahora (Magic/V2 × móvil/escritorio), 2 FAQ y 2 SSR.

---

## §2. AHORA

### A1 · Continuar donde ibas

| Elemento | Magic | V2 medido | Veredicto |
|---|---|---|---|
| Tarjetas más altas y presentes | 4 filas | 5 tarjetas en 2 columnas (2 solicitudes + 3 chats) | MATCH |
| Último mensaje real | «¿Te tinca el sábado?…» | «Hola, ¿cómo va tu día?» · «¡Bien! Recién salgo del trabajo.» | MATCH |
| Hora / fecha | «hace 1 h» | «22 oct» en solicitudes; las conversaciones no llevan marca | FIXTURE |
| Contador de no leídos | píldora azul «2» | píldora azul «2» en Camila | MATCH |
| Punto de presencia junto al avatar | sí | sí, en la fila de Valentina (`bg-success` junto al avatar) | MATCH |

La fecha «22 oct» no es un defecto: `ago()` devuelve el día cuando el dato supera las 24 h, y el fixture
se genera con fecha del 22/10. En runtime mostraría la hora.

### A2 · Disponibles ahora

- **AHORA_AVAILABLE_NOW_VISIBLE = YES.** Medido en los dos viewports: 4 tarjetas con punta de presencia,
  nombre y comuna (Matías, Valentina, Andrés, Felipe).
- **PRESENCE_CAPABILITY_IN_REVIEW = ALLOWED.** El bloque sólo existe si `useCapability('presence.join').allowed`;
  el shim de `/__review` certifica todo salvo lo que se liste en `?deny=` (aquí no se negó nada).
- Composición: tira horizontal con desplazamiento en móvil y rejilla de 4 columnas en escritorio, como pide el gate.
- **Delta corregible AH-1:** en 1440 la columna mide 340 px y las tarjetas 112 px, así que nombre y comuna
  se recortan (`Mati…`, `Vale…`, `Andr…`, `Santi…`, `Provid…`). Magic muestra el nombre completo porque usa
  filas verticales, no tarjetas. Se corrige en `src/routes/_app/ahora.tsx` (ancho mínimo de tarjeta o filas).

### A3 · Caso «en línea» vacío

**ONLINE_FILTER_EMPTY_STATE = NOT_TESTABLE**, y no se inventaron datos para provocarlo:

- `res=normal` → 2 de 4 personas en línea (índices 0 y 3 del fixture).
- `audit=full` → 7 de 20 en línea.
- `res=empty` → 0 elementos: ahí sí hay estado de vacío (ResourceView pinta «Nadie disponible ahora»), pero
  es otra condición, no la del filtro.

Queda un hueco **latente**, leído en el código y no medido: el filtro `x.presence === 'online'` se aplica
**dentro** del render, después de que `ResourceView` decidió que había datos. Una respuesta poblada sin nadie
en línea pintaría un `<ul>` vacío, sin mensaje. No se registra como delta medido; queda anotado para cuando
el fixture pueda servir ese estado.

### A4 · URL del owner

`http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete&audit=full`
→ **HTTP 200**, sin login, con `audit=full` leído por `visualQaFull` (`location.pathname === '/__review'` +
`search.get('audit') === 'full'`).

**AHORA_OWNER_VISIBLE_DELTA = MEDIUM.** Las tres piezas del cambio ya se ven; lo que resta es un defecto de
ancho (AH-1) y dos secciones que dependen del contrato.

---

## §3. FAQ

**MAGIC_COMPARISON_TYPE = NEAREST_PUBLIC_SHELL** — el prototipo no tiene FAQ, así que la referencia es su
shell público (cabecera oscura + hero + CTA), no una página equivalente.

| Comprobación | Medido |
|---|---|
| Cabecera oscura | `rgb(11, 16, 32)`, con «FAQ» activo, «Entrar» y «Crear cuenta» |
| Hero | «Ayuda» + `h1` «Preguntas frecuentes» + subtítulo |
| CTAs | 3: «Crear cuenta gratis» (primario), «Iniciar sesión», «Ver normas» |
| Panel agrupado | «Dudas frecuentes» · **10 respuestas** · 10 `<details>` |
| Móvil | 3 CTA apilados a ancho completo; alto 2477 px |
| Escritorio | 2126 px; sin desbordamiento horizontal en ninguno de los dos |

**FAQ_OWNER_VISIBLE_DELTA = HIGH** (superficie pública nueva, completa y con jerarquía propia).
**FAQ_CORRECTABLE_DELTAS_REMAINING = 0.**

---

## §4. SSR ERROR FALLBACK

Renderizado con `node .visual-qa/ssr-preview/render.mjs` (7 209 bytes) desde `src/lib/error-page.ts` y
servido por `.visual-qa/ssr-preview/serve.mjs` en `127.0.0.1:4394`, **fuera de `approved/`**.

| Comprobación | Resultado |
|---|---|
| Logo responde | **HTTP 200** (`/favicon-chactivo.svg`) |
| Logo visible | `naturalWidth 920 × 1290`, `complete: true` |
| Reintentar funciona | `onclick="location.reload()"`; comprobado con marca en memoria: tras el clic `window.__retryMark` quedó `undefined` → recargó de verdad |
| Enlace de inicio | «Ir al inicio» → `href="/"`; la raíz de la app responde **200** en `:4390` |
| Sin desbordamiento | 390: 844 px de alto · 1440: 900 px; `scrollWidth == innerWidth` |
| Contenido | «Esta página no cargó» + mensaje + dos acciones + nota |

Nota del instrumento, no del producto: en el servidor de preview la raíz (`/`) devuelve la misma página
estática; en el host real ese `href` lleva a la landing.

**Observación (no se cuenta como delta):** la cabecera del fallback es clara, mientras el shell público de
V2 (landing, `/faq`) usa cabecera azul oscuro. Es una página autónoma, sin el CSS de la app; queda a criterio
del owner si prefiere igualarla.

**SSR_OWNER_VISIBLE_DELTA = HIGH · SSR_CORRECTABLE_DELTAS_REMAINING = 0.**

---

## §5. Validación (una sola vez)

| Paso | Comando | Resultado |
|---|---|---|
| Typecheck | `./node_modules/.bin/tsgo.exe --noEmit` | **PASS** (exit 0) |
| Build | `node scripts/prepare-public-sitemap.mjs && ./node_modules/.bin/vite.exe build` | **PASS** — `✓ built in 4.82s`, Nitro OK |

Se ejecutaron una vez para las tres superficies. Nada de esto escribió fuente: sólo artefactos generados
(`.output/`, `dist/`).

---

## §6. Servidores e integridad

| Servidor | Estado |
|---|---|
| V2 `127.0.0.1:4390` | **RUNNING** · HTTP 200 |
| SSR `127.0.0.1:4394` | **RUNNING** (proceso `node` mínimo, sin presión de memoria) |
| Magic `127.0.0.1:4410` | detenido después de capturar |

Para levantarlos otra vez:

```
# SSR (fuera de approved/)
node .visual-qa/ssr-preview/render.mjs
node .visual-qa/ssr-preview/serve.mjs        # http://127.0.0.1:4394/ssr-error.html
```

`CODE_CHANGED = NO` · `APPROVED_CHANGED_BY_THIS_GATE = NO` · `BACKEND_CHANGED = NO` ·
`SUPABASE_CHANGED = NO` · `PRODUCTION_CHANGED = NO` · `DEPLOY = NO`.
La única escritura fuera de `approved/` es el HTML re-renderizado en `.visual-qa/ssr-preview/`, que es
material de revisión.

---

## §7. OUTPUT

```
AHORA_OWNER_VISIBLE_DELTA = MEDIUM
AHORA_REVIEW_URL = http://127.0.0.1:4390/__review?embed=1&path=/ahora&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete&audit=full
AHORA_REVIEW_AUDIT_FULL_USED = YES
AHORA_AVAILABLE_NOW_VISIBLE = YES
PRESENCE_CAPABILITY_IN_REVIEW = ALLOWED
ONLINE_FILTER_EMPTY_STATE = NOT_TESTABLE
AHORA_CORRECTABLE_RUNTIME_VISUAL_GAP = NO (no medido; hueco latente del filtro, ver §2-A3)
AHORA_CORRECTABLE_DELTAS_REMAINING = 1
AHORA_FREEZE_RECOMMENDATION = NO

FAQ_OWNER_VISIBLE_DELTA = HIGH
FAQ_REVIEW_URL = http://127.0.0.1:4390/faq
FAQ_CORRECTABLE_DELTAS_REMAINING = 0
FAQ_FREEZE_RECOMMENDATION = YES

SSR_OWNER_VISIBLE_DELTA = HIGH
SSR_REVIEW_URL = http://127.0.0.1:4394/ssr-error.html
SSR_CORRECTABLE_DELTAS_REMAINING = 0
SSR_FREEZE_RECOMMENDATION = YES

TYPECHECK = PASS
BUILD = PASS
V2_PREVIEW_SERVER_STATUS = RUNNING
SSR_PREVIEW_STATUS = RUNNING
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
VEREDICTO: V2_MAGIC_CIAN_OWNER_VISUAL_REVIEW_BATCH_AHORA_FAQ_SSR_READY
STOP.
```
