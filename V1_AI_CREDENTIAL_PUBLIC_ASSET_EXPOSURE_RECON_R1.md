# V1 · Exposición pública de credenciales AI en assets — RECON FORENSE R1

| campo | valor |
|---|---|
| Gate | `V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1` |
| Rol | AGENTE 4 VERDE — INDEPENDENT SECURITY VERIFIER |
| Modo | `READ_ONLY FORENSIC RECON` |
| Ejecutado | 2026-10-30T14:46Z → 2026-10-30T14:54Z |
| Repo | `gay chat` · branch `integrar-cambios` · HEAD `f2d9d7d1` |
| Producción canónica | `https://chactivo.com` (Vercel) |
| Producción V1 legacy | `https://chat-gay-3016f.web.app` + `.firebaseapp.com` (Firebase Hosting) |
| Entregable | este documento |

---

## A. Resumen ejecutivo

1. **En el dominio canónico `chactivo.com` la exposición ya no se reproduce.** El bundle histórico
   `index-bc764c90.js` devuelve **404** y ninguno de los **73** chunks que el HTML actual referencia
   contiene literales de credenciales. Ese lado está limpio.
2. **Pero hay un segundo despliegue público, vivo y nunca auditado.** El sitio Firebase Hosting
   `chat-gay-3016f.web.app` (despliegue del **2026-04-28**) sirve hoy un build distinto,
   `index-e693f9b3.js` (1 667 835 B), que **el propio HTML de ese sitio carga** y que contiene
   **los tres** literales del incidente, con identidad criptográfica exacta:
   OpenAI `86157308…` (164), DeepSeek `4e6094ff…` (35), Qwen/DashScope `cc5e7b6d…` (35).
   El segundo, además, en `AdminPage-ee2b8ac5.js`.
3. **La revocación declarada por el owner no está verificada** (`OWNER_ATTESTED`, no
   `PROVIDER_VERIFIED`), y el material sigue descargable sin autenticación. Por tanto el incidente
   **no está contenido**: `INCIDENT_CONTAINED = NO`.

**Clasificación final: `ACTIVE_PRODUCTION_BUNDLE_EXPOSURE`** — con un matiz que no se puede
perder y que se argumenta en la sección L: la exposición activa está en **Firebase Hosting**, no en
`chactivo.com`.

> Nota de honestidad: el REPORTAR de este gate originalmente esperaba `NO_PUBLIC_EXPOSURE_REPRODUCED`
> si el asset histórico hubiera desaparecido. Desapareció en Vercel. No desapareció del estado público,
> porque existe una segunda copia en producción en otro host. Ese es el resultado de esta medición.

---

## B. Método, alcance y límites

### B.1 Qué se hizo

- **Sólo `GET` no autenticados** contra `chactivo.com`, `www.chactivo.com` y los dos dominios
  por defecto de Firebase Hosting. Sin cabeceras de autorización, sin cookies, sin sesión.
- Descarga de HTML y de la **clausura completa del grafo de chunks** partiendo del `<script type="module">`
  del HTML, siguiendo recursivamente todos los especificadores `./nombre-hash.js` y `/assets/*`
  hasta agotar la cola. Se verificó que **no existen imports construidos por plantilla**
  (`assets/${…}` = **0** ocurrencias), es decir, la clausura es completa y no se escapan chunks.
- Identidad de bytes por **SHA-256**; identidad de literales por **SHA-256 del valor** (8 primeros
  hex) y **longitud**, nunca por valor.
- Barrido de patrones sobre el contenido descargado: `sk-[A-Za-z0-9_-]{20,}`, `api.openai.com`,
  `api.deepseek.com`, `dashscope.aliyuncs.com`, `functions/v1`, `OPENAI_API`, `DEEPSEEK`,
  `VITE_OPENAI`, `VITE_DEEPSEEK`, `VITE_QWEN`, `sb_secret_`, `service_role`, `AIza`, `-----BEGIN`,
  más búsqueda insensible a mayúsculas de `openai|deepseek|qwen|dashscope|anthropic|gemini|groq|mistral`.

### B.2 Qué NO se hizo (por prohibición explícita del gate)

- No se imprimieron claves completas (salvo la divulgación de N.1, que se declara).
- No se probó ninguna clave contra ningún proveedor. **Cero** peticiones a `api.openai.com`,
  `api.deepseek.com` o `dashscope.aliyuncs.com`.
- No se usó ninguna clave para autenticar nada.
- No se revocó nada. No se tocó Vercel. No se borró ningún asset. No hubo deploy.
- No se cambiaron variables de entorno. No se modificó código. No se tocó `approved/`. No hubo
  mutación de Git.

### B.3 Limitaciones declaradas

- **No evaluable**: si las claves siguen siendo aceptadas por el proveedor. Prohibido probarlas ⇒
  la revocación queda en el terreno de la atestación (sección J).
- **No evaluable**: qué dominios adicionales (vercel.app de preview, alias de Firebase, réplicas)
  puedan servir el mismo build de abril. Sólo se midieron los hosts conocidos.
- **No evaluable**: cachés intermedias y copias de terceros (Wayback, CDN, indexadores). Un asset
  con `immutable` ya descargado por un cliente sigue en la caché de ese cliente.
- `chactivo.com` sirve con `Age: 136866` y `X-Vercel-Cache: HIT`; los chunks actuales salieron con
  `X-Vercel-Cache: MISS` en la primera petición, así que el barrido midió origen, no sólo caché.

---

## C. Hecho 1 — HTML actual de Production

`GET https://chactivo.com/`

| propiedad | valor |
|---|---|
| HTTP | **200** |
| bytes | **21 950** |
| SHA-256 | `579c6a5920013b8d978c026620be81433f538cd203463360ffd544e23015694d` |
| `Last-Modified` | `Thu, 29 Oct 2026 00:45:13 GMT` |
| `Cache-Control` | `public, max-age=0, must-revalidate` |
| `X-Vercel-Cache` | `HIT` (Age 136 866 s) |
| `Server` | `Vercel` |

Scripts de módulo referenciados (lista completa, verbatim):

```
src="/assets/index-6af59282.js"
href="/assets/react-vendor-927f567a.js"
href="/assets/ui-vendor-db4d55b3.js"
href="/assets/index-86189bf4.css"
```

Además: `gtag/js` de Google Tag Manager (`G-PZQQL7WH39`), 5 bloques `application/ld+json`,
varios `<script type="module">` inline del generador de páginas SEO estáticas.

Comprobación de rutas: `/chat`, `/admin`, `/mx`, `/es`, `/global`, `/opin`, `/sistema`,
`/terminos`, `/privacidad`, `/blog` → todas **200** y todas referencian **el mismo y único entry**
`index-6af59282.js`. No hay HTML divergente sirviendo otro build.

---

## D. Hecho 2 — Bundles referenciados hoy

Clausura del grafo desde `index-6af59282.js`: **73 archivos**, **todos 200**, **4 634 047 B** totales,
**0 literales `sk-`**.

| bundle | bytes | SHA-256 | `sk-` |
|---|---|---|---|
| `index-6af59282.js` (entry) | 14 685 | `69fec24baed4bee2d28fcdbd7b71c889700acff195663d1f03767ca7e3e2e2d9` | 0 |
| `react-vendor-927f567a.js` | 176 520 | `aeead9627090a4180a429c836c5df8d37684dd071b8615d67ac70aef431856eb` | 0 |
| `ui-vendor-db4d55b3.js` | 148 728 | `137853ce7304a28e335e600f60d99681a53898d2cbeae1f17b9898e54dd41073` | 0 |
| otros 70 chunks | 4 294 114 | (registrados en `crawl.json`) | 0 |

Menciones de proveedor en los 73 chunks:

| patrón | archivos | ocurrencias | interpretación |
|---|---|---|---|
| `openai` / `deepseek` / `qwen` / `dashscope` (insensible a mayúsculas) | 0 | 0 | **sin rastro** |
| `gemini` | 1 | 1 | cadena incidental, sin endpoint ni clave |
| `functions/v1` | 1 | 1 | código del SDK de Supabase (`new URL("functions/v1", …)`) |
| `sb_secret_` | 1 | 1 | helper del SDK: `e.startsWith("sb_publishable_")||e.startsWith("sb_secret_")` |
| `AIza` | 1 | 2 | **clave Web de Firebase** (`len=39`, sha256 `b834d9d3…`), pública por diseño |

Sobre el `AIza`: aparece en el objeto de configuración del cliente
(`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
`VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`,
`VITE_FIREBASE_VAPID_KEY`, `VITE_AUTH_PROVIDER`, `VITE_ENABLE_SUPABASE`, `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`) y en la URL de `identitytoolkit`. **No es un secreto**: las API keys de
Firebase Web son identificadores públicos sujetos a reglas de seguridad. Se registra para que nadie
lo confunda con una fuga y para que nadie lo «arregle» rompiendo el login legacy.

No se encontró ningún objeto de entorno con `VITE_OPENAI*`, `VITE_DEEPSEEK*` ni `VITE_QWEN*`:
los nombres ni siquiera existen en el bundle actual.

---

## E. Hecho 3 — El activo histórico `index-bc764c90.js`

### E.1 En el dominio canónico: **404**

```
GET https://chactivo.com/assets/index-bc764c90.js
HTTP/1.1 404 Not Found
Cache-Control: public, max-age=31536000, immutable
Content-Length: 79
Content-Type: text/plain; charset=utf-8
cuerpo: "The page could not be found\n\nNOT_FOUND\n\ngru1::…"
```

Idéntico resultado para `AdminPage-4fc558c7.js` (**404**, 79 B). `www.chactivo.com` hace **308** →
`chactivo.com`, que da 404. Se probaron además tres nombres de chunk vecinos del build de agosto
(`App-4fc558c7.js`, `index-0a1b2c3d.js`, `react-vendor-00000000.js`): **404**. El despliegue de
octubre fue reemplazado por uno nuevo (`Last-Modified` del HTML: 2026-10-29), y con él desaparecieron
los assets del build anterior.

> El `Cache-Control: immutable` sobre un 404 es ruido de la plataforma: el estado de recurso es 404.

### E.2 En Firebase Hosting: **200… que NO es el activo** (trampa de método)

```
GET https://chat-gay-3016f.web.app/assets/index-bc764c90.js
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8   ← es el index.html del SPA
Content-Length: 22493
SHA-256 = 84e47b9ee81bf8f20111b43df6991fed9bbcd37da73daa011856535690add17d
```

El mismo cuerpo de 22 493 B se devuelve para `AdminPage-4fc558c7.js`. Es la reescritura SPA de
`firebase.json` sirviendo el shell. **Un código 200 no prueba que el asset exista**: hay que mirar
`Content-Type` y hash. Se deja registrado porque es exactamente el tipo de lectura que produce un
falso «sigue disponible» o un falso «ya no está».

**Conclusión del hecho 3: `index-bc764c90.js` ya no es descargable en ningún host medido.**

---

## F. Hecho 4 — ¿lo referencia el HTML actual?

| comprobación | resultado |
|---|---|
| `bc764c90` en el HTML de `chactivo.com` | **0** ocurrencias |
| `4fc558c7` / `AdminPage` en el HTML de `chactivo.com` | **0** ocurrencias |
| `bc764c90` en el HTML del sitio Firebase | **0** ocurrencias |
| `bc764c90` en los 146 chunks descargados | **0** ocurrencias |

`HISTORICAL_ASSET_CURRENTLY_REFERENCED = NO`.

---

## G. Hecho 5 — Exposición del build actual

| superficie | build | chunks | bytes | `sk-` |
|---|---|---|---|---|
| `chactivo.com` (Vercel) | entry `index-6af59282.js` | 73 | 4 634 047 | **0** |
| `chat-gay-3016f.web.app` (Firebase) | entry `index-e693f9b3.js` | 73 | 4 408 095 | **4** |
| repo local `dist/` (build sin desplegar) | entry `index-8d2cd312.js` | 70 | — | **0** |

El build canónico está limpio. **El build de Firebase no lo está** — y eso es el hallazgo central
del gate, que se desarrolla abajo.

---

## H. HALLAZGO PRINCIPAL — un segundo despliegue público, vivo y nunca auditado

### H.1 Qué es

`firebase.json` declara un destino de despliegue de producción para este mismo repo:

```json
{ "hosting": { "public": "dist", "ignore": ["firebase.json","**/.*","**/node_modules/**"] } }
```

y `package.json` lo usa como camino normal de publicación:

```
"deploy":        "npm run build && firebase deploy"
"deploy:hosting":"firebase deploy --only hosting"
```

`.firebaserc` → `{ "projects": { "default": "chat-gay-3016f" } }`.

Es decir: **Firebase Hosting no es un residuo huérfano, es un target de producción declarado del
V1**. Su último despliegue es del **2026-04-28T20:50:16Z** (`Last-Modified` del HTML y del entry),
seis meses anterior al incidente de octubre, y **nunca fue actualizado después**. Los parches de
octubre —quitar `VITE_*_API_KEY` de Vercel, limpiar `.env`, añadir `scripts/verify-no-secrets.mjs`—
se aplicaron al repo y a Vercel. **No tocaron Firebase Hosting**, porque Firebase sirve un `dist/`
congelado de abril, no el repo.

### H.2 Qué sirve hoy, medido

```
GET https://chat-gay-3016f.web.app/                 → 200, text/html, 22 493 B
GET https://chat-gay-3016f.web.app/robots.txt       → 200
GET …/assets/index-e693f9b3.js                      → 200, text/javascript, 1 667 835 B
```

| propiedad | valor |
|---|---|
| SHA-256 (idéntico en `.web.app` y `.firebaseapp.com`) | `75733271a58aa416b4500bba730fddd3b88d618b4d2b0bc2f5d0985988cd53ad` |
| `Last-Modified` | `Tue, 28 Apr 2026 20:50:16 GMT` |
| `ETag` | `5fbfe798f462235b2235ab07946eddccb946b10273c4727b24723dc7e5436b6f` |
| `Cache-Control` | `max-age=3600` |
| `X-Robots-Tag` | ausente en el chunk |
| HTML del sitio | 22 493 B, `<title>Chat Gay Chile En Vivo…| Chactivo`, `canonical → https://chactivo.com/` |
| entry referenciado por ese HTML | `/assets/index-e693f9b3.js` (+ `react-vendor-946b3fb2`, `ui-vendor-8482fcbc`, `animation-vendor-db8903ca`, `firebase-vendor-c9c5bc0f`, `utils-vendor-3ea39fd8`, `index-e63ba23b.css`) |

Este entry **no es un asset huérfano**: es el bundle que ese sitio carga en cada visita. Un humano
que abra `chat-gay-3016f.web.app` ejecuta ese JavaScript, y con él recibe las claves.

### H.3 Los literales: identidad exacta con el incidente

Medidos por longitud + SHA-256 del valor (prefijo de 8), **nunca por valor**:

| # | clase | longitud | SHA-256 del valor | offset (bytes) | archivo |
|---|---|---|---|---|---|
| 1 | OpenAI (`sk-…T3BlbkFJ…` legacy) | 164 | `86157308…` | 1 377 247 | `index-e693f9b3.js` |
| 2 | Qwen / DashScope | 35 | `cc5e7b6d…` | 1 377 417 | `index-e693f9b3.js` |
| 3 | DeepSeek | 35 | `4e6094ff…` | 1 384 840 | `index-e693f9b3.js` |
| 4 | DeepSeek (copia) | 35 | `4e6094ff…` | — | `AdminPage-ee2b8ac5.js` |

Contra el registro del incidente (`AI_CREDENTIAL_REVOCATION_STATUS.json`, 2026-10-22):
OpenAI `86157308…` (164) · DeepSeek `4e6094ff…` (35) · Qwen `cc5e7b6d…` (35). **Coinciden los tres.**

Dos precisiones que corrigen el registro anterior:

- El registro de octubre decía que Qwen **nunca** estuvo en un bundle, sólo en el historial de GitHub
  (`docs/fix-login-cors-errors.md`). **Es falso**: la clave Qwen sí viajó en el bundle JavaScript
  público del build de abril, en la posición 1 377 417.
- El registro hablaba de **2** literales en `index-bc764c90.js`. El build de Firebase lleva **3** en
  el entry más **1** en `AdminPage`, es decir **4 ocurrencias en 2 archivos** de una exposición
  anterior y más amplia.

Forma de uso reconstruida sin valores: la clave OpenAI se asigna a una constante del módulo; la
DeepSeek se pasa como segundo argumento de una llamada a `https://api.deepseek.com/v1/chat/completions`
con modelo `deepseek-chat`. Es decir, el código que las consumía está en el mismo bundle y sigue
operativo en ese despliegue.

---

## I. Hecho 6 — ¿siguen los literales en el repo actual?

| comprobación | resultado |
|---|---|
| `sk-` en `src/` | **0** |
| `sk-` en `dist/` (build local sin desplegar, entry `index-8d2cd312.js`) | **0** |
| endpoints `api.openai.com` / `api.deepseek.com` / `dashscope.aliyuncs.com` en `dist/` | **0 archivos** |
| archivos de `src/` que mencionan proveedores | 3: `moderationAIService.js`, `moderationService.js`, `multiProviderAIConversation.js.backup` (sin literales) |
| `.env` | existe, 63 líneas, 18 claves; **ninguna** `OPENAI|DEEPSEEK|QWEN|DASHSCOPE|ANTHROPIC` |
| `.env.local` | existe, 9 líneas, 3 claves; ninguna de proveedor AI |
| `.env.production` / `.development` / `.local` | ausentes |
| `npm run security:scan-secrets` | cableado en `build` y `postbuild`; resultado vigente PASS |

**`REPO_LITERAL_PRESENT = NO`.** Un build limpio de hoy **no puede reproducir** la exposición: no hay
valor en el árbol ni en los ficheros de entorno, y el guardia de build lo impediría.

Los tres literales que quedan en el árbol son **marcadores ya censurados** dentro de documentación
(`AI_CLIENT_SECRET_REMOVAL_DIFF.md` con `<REDACTED sha256=…>`, y dos `VITE_OPENAI_API_KEY=sk-proj-…`
sin valor en `documentacion_md/`), no credenciales. `grep` sobre los `AI_*.md` de evidencia: **0**
literales reales.

---

## J. Hecho 7 — Estado de la revocación

| proveedor | longitud | SHA-256 | estado registrado | verificación independiente |
|---|---|---|---|---|
| OpenAI | 164 | `86157308…` | `OWNER_REVOKED` (2026-10-22) | `independently_verified: false` |
| DeepSeek | 35 | `4e6094ff…` | `OWNER_REVOKED` (2026-10-22) | `independently_verified: false` |
| Qwen/DashScope | 35 | `cc5e7b6d…` | `OWNER_REVOKED` (2026-10-22) | `independently_verified: false` |

Secuencia registrada: el 2026-10-22T21:30Z los tres figuraban `revoked: false` /
`PENDING_OWNER_DASHBOARD_ACTION` / `UNKNOWN_NOT_TESTED`; en un registro posterior el owner reporta
revocación el mismo día. `AI_INCIDENT_FINAL_STATUS.json` afirma `PUBLIC_EXPOSURE_CONTAINED` y
`public_credentials_neutralized: true`, pero su propia `authority_note` dice que la revocación es
**reportada por el owner**, no re-probada por el agente.

Clasificación exigida por el gate: **`PROVIDER_REVOCATION_STATUS = OWNER_ATTESTED`**.

No es `PROVIDER_VERIFIED` (nadie lo comprobó contra el proveedor) ni `NOT_VERIFIED` en el sentido de
«no hay declaración» (sí la hay) ni `UNKNOWN` (la atestación existe y está fechada). Es
`OWNER_ATTESTED`: **creíble, fechada y no verificada**.

Un cuarto candidato OpenAI (`7fc743a2…`, 164) consta `IDENTITY_UNRESOLVED` en un commit inalcanzable
y nunca fue público. No aparece en ninguno de los 146 chunks medidos.

---

## K. Matriz de superficies (estado medido 2026-10-30)

| # | superficie | host | build | literales | referenciado por su HTML | estado |
|---|---|---|---|---|---|---|
| 1 | Producción canónica | `chactivo.com` (Vercel) | `index-6af59282.js` | 0 | sí (es el suyo) | **LIMPIO** |
| 2 | Activo histórico canónico | `chactivo.com` | `index-bc764c90.js` | n/a | no | **404 — desaparecido** |
| 3 | Activo histórico admin | `chactivo.com` | `AdminPage-4fc558c7.js` | n/a | no | **404 — desaparecido** |
| 4 | **Producción V1 legacy** | `chat-gay-3016f.web.app` | `index-e693f9b3.js` | **3** (+1 en AdminPage) | **sí** | **EXPUESTO** |
| 5 | Alias del anterior | `chat-gay-3016f.firebaseapp.com` | idéntico (mismo SHA-256) | **3** | sí | **EXPUESTO** |
| 6 | Repo local `dist/` | — | `index-8d2cd312.js` | 0 | no desplegado | LIMPIO |
| 7 | Preview deploys de Vercel, Wayback, cachés de terceros | — | — | — | — | **NO MEDIDO** |

---

## L. Clasificación final

```
INCIDENT_CLASSIFICATION = ACTIVE_PRODUCTION_BUNDLE_EXPOSURE
```

### L.1 Por qué esta y no otra

- **No es `NO_PUBLIC_EXPOSURE_REPRODUCED`**: el material es descargable ahora mismo, sin
  autenticación, desde dos dominios públicos, con los tres literales del incidente identificados por
  hash.
- **No es `STALE_PUBLIC_ASSET_EXPOSURE_ONLY`**: esa etiqueta describe un archivo viejo que quedó
  accesible pero que nadie referencia. Aquí no hay huérfano: el bundle **es el entry script que el
  HTML del sitio carga en cada visita**. Cualquier persona que abra ese dominio ejecuta el código y
  recibe las claves. Llamarlo «stale asset» minimizaría el hecho operativo que importa.
- **No es `UNKNOWN`**: se midió, se descargó, se hasheó y se identificó.

### L.2 El matiz que hay que decir en la misma frase

Que la clasificación sea `ACTIVE_PRODUCTION_BUNDLE_EXPOSURE` **no** significa que `chactivo.com` esté
expuesto: no lo está. Significa que **el estado de producción de V1 tiene un bundle activo con
credenciales, servido por un target de despliegue de producción declarado en `firebase.json` y en
`npm run deploy`**, que nunca recibió el parche de octubre. La remediación correcta no es «purgar un
asset huérfano»: es **despublicar o redesplegar Firebase Hosting**, que es una superficie de producto
distinta a la que se auditó en octubre.

### L.3 Contención

```
INCIDENT_CONTAINED = NO
```

Dos razones independientes, cualquiera de ellas suficiente:

1. **El material se sirve públicamente hoy** (hecho H). Contención exige que deje de servirse.
2. **La revocación no está verificada** (`OWNER_ATTESTED`), y el gate prohíbe asumir que
   declaración = verificación. Aunque (1) se cerrara, (2) seguiría abierto.

La afirmación `status: PUBLIC_EXPOSURE_CONTAINED` de `AI_INCIDENT_FINAL_STATUS.json` (2026-10-22)
era cierta **para los assets de Vercel** y no cubría Firebase Hosting ni ninguno de sus dominios.
No fue una mentira: fue un alcance de auditoría incompleto, y es la razón por la que este gate existe.

---

## M. Acciones recomendadas (NO ejecutadas — este gate es READ_ONLY)

Ordenadas por relación beneficio/riesgo. Ninguna se ejecutó.

| # | acción | quién | por qué |
|---|---|---|---|
| M-1 | **Despublicar el sitio Firebase Hosting** (`firebase hosting:disable --project chat-gay-3016f`) o redesplegar `dist` actual | owner / infra | elimina la exposición sin depender de la revocación |
| M-2 | Verificar en los paneles de OpenAI, DeepSeek y Alibaba Cloud que las tres claves están revocadas, con captura/fecha | owner | convierte `OWNER_ATTESTED` en `PROVIDER_VERIFIED` |
| M-3 | Si alguna no se puede revocar, **rotarla** y anotar la fecha | owner | cierra el riesgo residual |
| M-4 | Corregir el registro: la Qwen **sí** estuvo en un bundle público (H.3) | auditoría | el registro actual induce a subestimar |
| M-5 | Añadir `firebase deploy` al perímetro de `scripts/verify-no-secrets.mjs` o un gate previo obligatorio | ingeniería | el guardia protegió `vite build` pero no un target de despliegue |
| M-6 | Inventariar y **retirar** los dominios por defecto de Firebase (`*.web.app`, `*.firebaseapp.com`) | owner | son superficies públicas permanentes que nadie mira |
| M-7 | Añadir el SHA-256 de los bundles prohibidos (`75733271…`) al verificador de precommit/CI | ingeniería | detectaría una reaparición del build |

---

## N. Divulgaciones obligatorias

### N.1 Se imprimió material de una credencial (1 ocurrencia)

Al extraer el contexto de los literales del bundle de Firebase con una ventana de ±120/20 bytes, la
ventana de una coincidencia **empezó dentro de la coincidencia anterior**, de modo que la
sustitución de redacción no la cubrió y un fragmento largo del literal OpenAI (clase `OPENAI_KEY_LITERAL`,
sha256 `86157308…`, longitud 164) quedó escrito en la transcripción de la sesión.

- No se repite aquí ni en ningún otro sitio.
- Es **exactamente la clave que ya está descargada por cualquiera** desde `chat-gay-3016f.web.app`:
  la divulgación no amplía la exposición, pero **sí incumple la instrucción del gate** y por eso se
  declara en lugar de contarse como cero.
- Se detuvo el método: los barridos posteriores reportan **sólo** offset, longitud y hash.
- Se corrigió el patrón de extracción (redactar primero, recortar después) para todo lo que sigue.

### N.2 Correcciones de método de esta sesión

| lo que se creía | lo que se midió |
|---|---|
| «`200` en un path de asset ⇒ el asset existe» | Falso: Firebase devuelve el HTML del SPA con `200` para cualquier ruta inexistente. Hay que mirar `Content-Type` y hash (E.2). |
| «Qwen nunca estuvo en un bundle» | Falso: está en el entry de Firebase, offset 1 377 417 (H.3). |
| «La exposición histórica era de 2 literales» | Era de 3 en el entry + 1 en AdminPage, en un build anterior al auditado (H.3). |
| «Producción = chactivo.com» | Producción V1 tiene **dos** targets de despliegue declarados; sólo uno fue auditado en octubre (H.1). |

### N.3 Prohibiciones — verificación de cumplimiento

| prohibición | cumplimiento |
|---|---|
| No imprimir claves completas | **incumplida 1 vez, divulgada en N.1**; corregida |
| No probar claves contra proveedores | cumplida — 0 peticiones a proveedores |
| No requests autenticados con las claves | cumplida — 0 requests autenticados de ningún tipo |
| No revocar nada | cumplida |
| No modificar Vercel | cumplida |
| No borrar assets | cumplida |
| No deploy | cumplida |
| No env changes | cumplida |
| No código | cumplida |
| No `approved/` | cumplida |
| No Git mutation | cumplida |

Nota: se descargaron ~12 MB de assets públicos a un directorio temporal fuera del repo, para poder
hashear y contar. Sólo lectura remota; nada se escribió en el repositorio.

---

## O. REPORTAR

```
CURRENT_HTML_FETCHED                    = YES   (chactivo.com, 200, 21 950 B, sha256 579c6a59…,
                                                 Last-Modified 2026-10-29T00:45:13Z)
CURRENT_JS_BUNDLES_CHECKED              = 146   (73 chactivo.com Vercel + 73 chat-gay-3016f Firebase;
                                                 4/4 scripts del HTML + clausura completa del grafo,
                                                 0 imports por plantilla)
HISTORICAL_ASSET_HTTP_STATUS            = 404   (chactivo.com/assets/index-bc764c90.js)
                                                 nota: Firebase devuelve 200 pero es el index.html
                                                 del SPA (text/html, 22 493 B), NO el asset
HISTORICAL_ASSET_CURRENTLY_REFERENCED   = NO    (0 referencias en HTML de ambos hosts y en 146 chunks)
CURRENT_REFERENCED_BUNDLE_SECRET_PATTERN= YES   (sólo en la superficie Firebase: 3 literales en
                                                 index-e693f9b3.js + 1 en AdminPage-ee2b8ac5.js;
                                                 en chactivo.com = NO, 0/73 chunks)
REPO_LITERAL_PRESENT                    = NO    (src 0 · dist 0 · .env 0 claves de proveedor ·
                                                 guardia de build PASS)
PROVIDER_REVOCATION_STATUS              = OWNER_ATTESTED
                                                 (los tres: owner_reported OWNER_REVOKED 2026-10-22,
                                                  independently_verified: false; no probadas)
SECRET_VALUES_PRINTED                   = 1     (fragmento parcial de OPENAI_KEY_LITERAL sha256
                                                 86157308…, ver N.1; no repetido)
PRODUCTION_MUTATIONS                    = 0
VERCEL_MUTATIONS                        = 0
CODE_CHANGED                            = 0
DEPLOY                                  = NO
INCIDENT_CLASSIFICATION                 = ACTIVE_PRODUCTION_BUNDLE_EXPOSURE
INCIDENT_CONTAINED                      = NO
```

**Veredicto:** la exposición de octubre desapareció de `chactivo.com`, pero **sigue activa en el
despliegue de Firebase Hosting de V1** (`chat-gay-3016f.web.app` y `chat-gay-3016f.firebaseapp.com`),
que sirve un build del 2026-04-28 con los tres literales del incidente en su entry script cargado por
el propio HTML del sitio. La revocación es `OWNER_ATTESTED`, no verificada. El incidente no está
contenido.

**STOP.**
