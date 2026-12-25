# V1 · Firebase Hosting · Preflight de contención de la exposición de credenciales AI — R1

| campo | valor |
|---|---|
| Gate | `V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1` |
| Rol | AGENTE 4 VERDE — INDEPENDENT SECURITY / RELEASE VERIFIER |
| Modo | `READ_ONLY FORENSIC + LOCAL CONTAINMENT REHEARSAL` |
| Input | `V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1.md` |
| Ejecutado | 2026-10-30T15:00Z → 2026-10-30T15:20Z |
| Repo | `gay chat` · `integrar-cambios` · HEAD `f2d9d7d1` |
| Entregable | este documento + `V1_CONTAINMENT_VERIFIER/verify-containment.mjs` |

---

## A. Resumen

1. **La superficie Firebase existe, es una sola y está viva.** Proyecto `chat-gay-3016f`, un único
   sitio de Hosting (el por defecto, sin `site` ni `target` declarados), servido en los dos dominios
   por defecto: `chat-gay-3016f.web.app` y `chat-gay-3016f.firebaseapp.com`. Ambos sirven **el mismo
   despliegue del 2026-04-28**, byte a byte idéntico entre sí.
2. **La exposición se reprodujo por tercera vía independiente**: `.firebase/hosting.ZGlzdA.cache`
   —el cache de subida de la CLI de Firebase que quedó en el repo— registra 122 archivos subidos el
   **2026-04-28T20:49:17Z**, incluidos `index-e693f9b3.js` y `AdminPage-ee2b8ac5.js`. Es la huella
   local del mismo despliegue que hoy sigue público. No es un incidente remoto sin traza: se desplegó
   desde esta máquina.
3. **No se encontró ninguna dependencia dura** que obligue a mantener el sitio. La app de
   `chactivo.com` no usa OAuth popup/redirect, no envía emails de reset, y su login va por
   `identitytoolkit` con la API key pública — nada de eso pasa por Hosting. Quedan **tres
   dependencias UNKNOWN** que no se pueden resolver sin consola (enlaces de acción de email, usuarios
   legacy, indexación SEO).
4. **Contención recomendada: Option C — tombstone mínimo**. Dos archivos estáticos, sin JavaScript,
   sin secretos, con manifiesto de hashes, que redirigen a `https://chactivo.com`. Elimina la
   exposición en minutos, **conserva** el espacio reservado `/__/auth/*` (probado: el deploy de abril
   subió 0 entradas `__/` y el helper sigue vivo hoy), no toca `chactivo.com` y tiene rollback
   trivial.
5. **El verificador post-contención está escrito y probado en negativo**: ejecutado hoy contra el
   estado actual **falla** con `ACTIVE_SECRET_REFERENCES = 8`. Un verificador que no falla cuando
   debe no verifica nada.

**No se ejecutó ninguna mutación.** `FIREBASE_CHANGED = NO`.

---

## PHASE A — Firebase Hosting target recon

| campo | valor medido | fuente |
|---|---|---|
| `FIREBASE_PROJECT_ID` | **`chat-gay-3016f`** | `.firebaserc` → `projects.default` |
| `HOSTING_SITE_ID` | **`chat-gay-3016f`** (sitio por defecto del proyecto) | `firebase.json` sin `site`; `.firebaserc` sin `targets` |
| `HOSTING_TARGET` | **ninguno** (`targets: <ninguno>`) | `.firebaserc` |
| `public` | `dist` | `firebase.json` |
| `ignore` | `["firebase.json","**/.*","**/node_modules/**"]` | `firebase.json` |
| `rewrites` | `[{"source":"**","destination":"/index.html"}]` (SPA catch-all) | `firebase.json` |
| `redirects` | **28** entradas (`/modal-mx`, `/chat/hablar-primero`, `/chat/santiago`, …) | `firebase.json` |
| `headers` | **3** bloques (`X-Robots-Tag` para `/anonymous-chat`, seguridad para `**`) | `firebase.json` |
| `cleanUrls` / `trailingSlash` / `i18n` / `appAssociation` | ausentes | `firebase.json` |
| Otros servicios del proyecto | `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `functions` (`source: functions`) | `firebase.json` |
| Scripts de despliegue | `deploy` = `npm run build && firebase deploy` · `deploy:hosting` = `firebase deploy --only hosting` · `deploy:rules` = `firebase deploy --only firestore:rules` | `package.json` |
| Ficheros de config Firebase en el árbol | `firebase.json`, `.firebaserc`, `.firebase/hosting.ZGlzdA.cache` | `find` |
| Sitios adicionales declarados | **ninguno** | repo |
| Sitios adicionales en la consola | **UNKNOWN** — no enumerable sin credenciales; comando: `firebase hosting:sites:list --project chat-gay-3016f` | limitación |

**Evidencia de procedencia del despliegue vivo** — `.firebase/hosting.ZGlzdA.cache` (`ZGlzdA` = base64
de `dist`):

| dato | valor |
|---|---|
| entradas | **122 archivos** |
| `mtime` máximo | **2026-04-28T20:49:17Z** (`santiago/index.html`) |
| `mtime` mínimo | 2025-12-18T15:49:22Z (`terminos-condiciones.html`) |
| chunks JS | **73** |
| `assets/index-e693f9b3.js` | presente, hash `5fbfe798f462235b…` |
| `assets/AdminPage-ee2b8ac5.js` | presente, hash `adf3194d46502f55…` |
| `assets/index-bc764c90.js` (el de Vercel) | **ausente** |
| entradas `__/` subidas | **0** |

El hash del cache **coincide con el `ETag`** que sirve Firebase hoy. Y ese ETag resulta ser el
SHA-256 de la **representación gzip**, no del cuerpo decodificado — ver PHASE B.

---

## PHASE B — Current public surface

Medición con `Accept-Encoding: identity` para que el hash sea del cuerpo, no del transporte.

| host | HTTP | content-type | HTML bytes | HTML sha256 | entry | entry sha256 (identity) | refs JS |
|---|---|---|---|---|---|---|---|
| `chat-gay-3016f.web.app` | 200 | `text/html; charset=utf-8` | 22 493 | `84e47b9e…d17d` | `/assets/index-e693f9b3.js` | `75733271…53ad` | 6 |
| `chat-gay-3016f.firebaseapp.com` | 200 | `text/html; charset=utf-8` | 22 493 | `84e47b9e…d17d` | `/assets/index-e693f9b3.js` | `75733271…53ad` | 6 |

Los dos dominios son el mismo despliegue: HTML idéntico, entry idéntico.

### B.1 La trampa del 200, resuelta

| petición | HTTP | content-type | cuerpo | veredicto |
|---|---|---|---|---|
| `/assets/index-bc764c90.js` en Firebase | 200 | **`text/html`** | 22 493 B = shell | **no es el asset** (fallback SPA) |
| `/assets/index-e693f9b3.js` en Firebase | 200 | `text/javascript` | 1 667 835 B | **es el bundle** |
| `/assets/index-bc764c90.js` en `chactivo.com` | **404** | `text/plain` | 79 B | no existe |

### B.2 Dos hashes para el mismo cuerpo

| representación | bytes | sha256 |
|---|---|---|
| cuerpo decodificado (`identity`) | 1 667 835 | `75733271a58aa416b4500bba730fddd3b88d618b4d2b0bc2f5d0985988cd53ad` |
| cuerpo comprimido (`gzip`) | 514 756 | `5fbfe798f462235b2235ab07946eddccb946b10273c4727b24723dc7e5436b6f` (= `ETag`) |

`Vary: x-fh-requested-host, accept-encoding`. El ETag de Firebase es el hash de **lo que envía en el
cable**, no del archivo. Consecuencia operativa: el verificador fija ambos, y comprueba con
`identity` para que el número no dependa del transporte.

### B.3 Recuento de patrones secretos por proveedor (valores nunca impresos)

| archivo | provider | longitud | sha256 del valor | ocurrencias |
|---|---|---|---|---|
| `index-e693f9b3.js` @1 377 247 | OpenAI | 164 | `86157308…` | 1 |
| `index-e693f9b3.js` @1 377 417 | Qwen/DashScope | 35 | `cc5e7b6d…` | 1 |
| `index-e693f9b3.js` @1 384 840 | DeepSeek | 35 | `4e6094ff…` | 1 |
| `AdminPage-ee2b8ac5.js` | DeepSeek | 35 | `4e6094ff…` | 1 |

**Referenciado por el HTML servido: SÍ.** El entry está en el `<script type="module" src>` del shell
que devuelven ambos dominios. No es un archivo huérfano.

### B.4 Espacio reservado de Firebase (dependencia de Auth)

| ruta | HTTP | content-type | bytes | sha256 | qué es |
|---|---|---|---|---|---|
| `/__/auth/handler` | 200 | text/html | **462** | `ce225ee3…b254` | **helper real** de OAuth (`handler.js`) |
| `/__/auth/action` | 200 | text/html | **442** | `c529139a…8c23` | **helper real** de enlaces de email (`action.js`) |
| `/__/firebase/init.json` | 200 | application/json | **348** | `ad1c9cdb…2f54` | auto-config del proyecto |

Los cuerpos son distintos del shell (462/442/348 B ≠ 22 493 B) y contienen
`fireauth.oauthhelper.widget.initialize()` y `fireauth.oob.OobHandler.initialize()`. **No son el
fallback SPA**: son el espacio reservado de Firebase, servido por Hosting.

`init.json` expone la configuración web pública: `projectId`, `authDomain`, `storageBucket`,
`messagingSenderId`, `measurementId`, `apiKey` (39 chars, `b834d9d3…`), `appId` (41 chars,
`569c900a…`). Son identificadores públicos por diseño, no secretos.

---

## PHASE C — Dependencias reales del Hosting

| # | dependencia potencial | evidencia medida | clasificación |
|---|---|---|---|
| 1 | Login de producción (`chactivo.com`) | REST a `identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=…` (`src/contexts/AuthContext.jsx:90`). No pasa por Hosting. | **NOT_REQUIRED** |
| 2 | OAuth popup / redirect | `signInWithPopup`/`signInWithRedirect`/`GoogleAuthProvider`: **0** en `src/` y **0** en los 73 chunks vivos. | **NOT_REQUIRED** |
| 3 | Emails de acción de Auth (reset, verificación) | Ningún código de la app los envía (`sendPasswordResetEmail`, `sendOobCode`: **0** en todo el repo). Pero los envíos desde la consola usan `https://chat-gay-3016f.firebaseapp.com/__/auth/action`, que existe y funciona. | **UNKNOWN** |
| 4 | Usuarios legacy / marcadores | Docs de abril (`SISTEMA_VERIFICACION_COMPLETO.md`, `IMPACTO_BLAZE_…`) llaman a `https://chat-gay-3016f.web.app` «URL activa». No hay forma de medir tráfico. | **UNKNOWN** |
| 5 | Indexación SEO del dominio | `robots.txt` responde 200; el shell declara `canonical → https://chactivo.com/`. No se puede consultar el índice de Google desde este entorno. | **UNKNOWN** |
| 6 | `/__/firebase/init.json` | Sólo lo consumen apps servidas desde Hosting. Tras un tombstone, nada. | **NOT_REQUIRED** |
| 7 | Firestore / Storage / Functions / reglas | Servicios distintos de `hosting`; `firebase hosting:disable` no los toca. | **NOT_REQUIRED** |
| 8 | Enlaces desde `chactivo.com` | **0** ocurrencias de `web.app`/`firebaseapp` en el HTML de producción. | **NOT_REQUIRED** |
| 9 | Assets externos servidos desde el dominio | El deploy de abril son 122 archivos propios; ningún consumidor externo medible. | **NOT_REQUIRED** |

**`FIREBASE_HOSTING_REQUIRED = UNKNOWN`** — ninguna dependencia **REQUIRED** demostrada; quedan tres
UNKNOWN (3, 4, 5) que sólo se cierran con consola + analítica, no desde el repo.

**`DEPENDENCIES_FOUND = 6`** con incidencia real sobre la decisión: 3 `UNKNOWN` (email action links,
usuarios legacy, SEO) + 3 `NOT_REQUIRED` medidos (OAuth popup, init.json, identitytoolkit).

---

## PHASE D — Opciones de contención

| criterio | **A · DISABLE** | **B · CLEAN REDEPLOY** | **C · TOMBSTONE** |
|---|---|---|---|
| Operación | `firebase hosting:disable --project chat-gay-3016f` | `npm run build` + `firebase deploy --only hosting` | sustituir `dist/` por 2 archivos + `firebase deploy --only hosting` |
| `TIME_TO_CONTAIN` | **minutos** (1 comando) | 15–40 min (build + deploy) | **minutos** (2 archivos + deploy) |
| Superficie mutable | 1 flag de proyecto | build completo (122+ archivos) | 2 archivos estáticos |
| `RISK` | **MEDIO** | **MEDIO-ALTO** | **BAJO** |
| Elimina los literales | SÍ (todo desaparece) | SÍ (build limpio) | SÍ (sin JS) |
| `SEO_IMPACT` | ALTO: 122 URLs → 404 | ALTO: republica un duplicado del producto | BAJO: `noindex` + `canonical` + meta-refresh |
| `AUTH_IMPACT` | **ALTO**: mata `/__/auth/handler` y `/__/auth/action` ⇒ enlaces de reset enviados quedan muertos | NINGUNO | **NINGUNO**: el espacio reservado no depende del contenido desplegado |
| `LEGACY_USER_IMPACT` | ALTO: el sitio deja de existir | MEDIO: vuelve un V1 posiblemente desincronizado | BAJO: redirige al producto canónico |
| `ROLLBACK` | `hosting:enable` + deploy de un build limpio. **El contenido de abril es irrecuperable** (sólo quedan hashes) | redeploy del build anterior — **no disponible** | `npm run build` + `deploy --only hosting` |
| `CUSTOM_DOMAIN_IMPACT` | cualquier dominio custom conectado también cae | conservado | conservado |
| `REQUIRES_BUILD` | NO | **SÍ** | NO |
| `REQUIRES_FIREBASE_MUTATION` | SÍ | SÍ | SÍ |
| `SECRET_REINTRODUCTION_RISK` | NULO | BAJO (guardia `verify-no-secrets`) | **NULO** (0 archivos JS, manifiesto fijado) |
| Clasificación | **PARTIAL** | **PARTIAL** | **SAFE** |

### Recomendación

**Option C — tombstone mínimo desplegado sobre el sitio por defecto `chat-gay-3016f`.**

Y por qué no las otras, en una línea cada una:

- **A** elimina la exposición con el menor esfuerzo humano, pero rompe los enlaces de acción de los
  emails de Auth **que ya se hayan enviado** y destruye el único rollback posible. No se descarta:
  es el paso siguiente, **después** de confirmar en consola que no hay enlaces de reset en vuelo.
- **B** reintroduce un duplicado completo del producto V1 sobre el mismo proyecto, apuntando al
  mismo Firestore, con un `dist/` local que **no** reproduce ni el build vivo de Vercel
  (`index-6af59282.js`) ni el de abril (`index-e693f9b3.js`) — el `dist/` del repo hoy es
  `index-8d2cd312.js`, un tercer build. Republicar algo cuya fidelidad no se puede certificar es
  peor que no publicar nada.

La opción C cumple las seis prioridades del gate en orden: elimina la exposición (1), no rompe Auth
ni legacy (2), muta dos archivos (3), tiene rollback trivial (4), no puede reintroducir credenciales
(5) y no toca `chactivo.com` (6).

---

## PHASE E — Clean build rehearsal

### E.1 Lo que NO se hizo

No se ejecutó `npm run build`: no hace falta para un tombstone de dos archivos estáticos, y el
`dist/` local no es comparable con ninguna de las dos producciones. No se tomó nada de `.env`
histórico. No se usó ninguna clave.

### E.2 Estado de partida verificado

```
CURRENT_SOURCE_SECRET_LITERALS = 0     (src/: 0 coincidencias de sk-[A-Za-z0-9_-]{20,})
BUILD_OUTPUT_SECRET_LITERALS   = 0     (dist/ local, entry index-8d2cd312.js)
AI_PROVIDER_LITERAL_SCAN       = PASS  (openai|deepseek|qwen|dashscope: 0 en dist/)
```

### E.3 Candidato construido y preservado

Construido en un directorio temporal fuera del repo y **preservado** en
`V1_CONTAINMENT_VERIFIER/candidate/` con su manifiesto, para que el paquete de autorización sea
ejecutable tal cual:

| archivo | bytes | sha256 |
|---|---|---|
| `index.html` | 448 | `04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe` |
| `robots.txt` | 90 | `9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058` |

```
CANDIDATE_TREE_SHA256 = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
```
(sha256 del `MANIFEST.sha256` ordenado por ruta: `04a4e1c6…  index.html` · `9290fec4…  robots.txt`;
verificado con `sha256sum -c`: `index.html: OK`, `robots.txt: OK`)

Contenido: `noindex` + `canonical → https://chactivo.com/` + `<meta http-equiv="refresh">` + un
enlace estático. Cero JavaScript. `robots.txt` con `Allow: /` (un `Disallow` bloquearía el
`noindex`, que es justo lo contrario de lo que se quiere).

### E.4 Scan del candidato

| patrón | resultado |
|---|---|
| `sk-[A-Za-z0-9_-]{20,}` | **0** |
| `AIza[A-Za-z0-9_-]{10,}` | **0** |
| `openai\|deepseek\|qwen\|dashscope` (insensible) | **0** |
| archivos `.js` | **0** |
| reaparición de hashes del incidente (`75733271…`, `4b2c74a7…`, `5fbfe798…`, `84e47b9e…`) | **0** |

**`LOCAL_CANDIDATE_SECRET_SCAN = PASS`.**

### E.5 Dos efectos que el owner debe conocer antes de autorizar

1. `firebase deploy --only hosting` **sincroniza el sitio entero**: los 122 archivos de abril se
   borran. Es el objetivo, pero conviene saberlo.
2. Los 28 `redirects` y los 3 bloques de `headers` de `firebase.json` **se siguen aplicando** en el
   nuevo deploy (son configuración, no contenido). Por eso el tombstone no requiere tocar
   `firebase.json` y conserva las cabeceras de seguridad.

---

## PHASE F — Owner authorization packet

Texto exacto que el owner debe autorizar. Sin placeholders.

```
AUTORIZO V1 FIREBASE HOSTING CONTAINMENT R1

firebase_project      = chat-gay-3016f
hosting_site          = chat-gay-3016f   (sitio por defecto; firebase.json no declara site ni
                                          target, .firebaserc no declara targets)
public_domains        = chat-gay-3016f.web.app
                        chat-gay-3016f.firebaseapp.com

operation             = CLEAN_TOMBSTONE_DEPLOY  (Option C del preflight R1)
operation_scope       = SOLO hosting. No incluye firestore:rules, ni storage:rules, ni functions,
                        ni borrado de proyecto, ni cambios de DNS, ni dominios custom.

candidate_tree_sha256 = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
candidate_files       = index.html  04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe
                        robots.txt  9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058

command               = (1) vaciar dist/ y copiar los dos archivos de V1_CONTAINMENT_VERIFIER/candidate/
                            encima, comprobando su sha256 con `sha256sum -c ../MANIFEST.candidate.sha256`
                        (2) firebase deploy --only hosting --project chat-gay-3016f
                        (3) node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE

rollback              = npm run build && firebase deploy --only hosting --project chat-gay-3016f
                        → restaura un build V1 ACTUAL Y LIMPIO (0 literales medidos en dist/).
                          NO restaura el build de abril: sus artefactos no existen en ningún
                          lugar accesible (sólo quedan hashes en .firebase/hosting.ZGlzdA.cache).

acceptance            = verify-containment.mjs termina con exit 0 y ACTIVE_SECRET_REFERENCES = 0
                        en los dos dominios, y chactivo.com sigue 200 con su entry intacto.

NO autoriza           = hosting:disable · borrado del proyecto Firebase · cambios en reglas
                        Firestore/Storage · redeploy de functions · cambios de DNS · tocar Vercel
                        o chactivo.com · rotar o revocar claves (eso es otra autorización).
```

---

## POST-CONTENCIÓN VERIFIER

Escrito y probado: **`V1_CONTAINMENT_VERIFIER/verify-containment.mjs`** (Node ESM, cero
dependencias, sólo `GET` no autenticados, nunca imprime un valor de credencial).

Comprueba, por cada dominio Firebase:

| check | qué exige |
|---|---|
| `HOST_*_STATE` | el HTML servido es el tombstone (`04a4e1c6…`) o el sitio está 404/410/503 — **nunca** un shell de app |
| `HOST_*_EXPECTATION` | el estado coincide con el esperado declarado en la CLI |
| `HOST_*_ENTRY` | el entry referenciado no es JS o no coincide con ningún hash del incidente |
| `HOST_*_ENTRY_SECRETS` | 0 literales `sk-`; y si aparece alguno, se clasifica por prefijo sha256 |
| clausura de chunks | recorre todo el grafo, hasta 300 archivos, sin recontar el entry |
| `HOST_*_LEGACY_*` | `index-e693f9b3.js`, `AdminPage-ee2b8ac5.js`, `index-bc764c90.js`, `AdminPage-4fc558c7.js` **no se sirven como JavaScript** |
| `HOST_*_AUTH_HANDLER` | el helper de Auth sigue siendo `ce225ee3…` (o está ausente de forma coherente si el sitio se deshabilitó) |
| `CANONICAL_HTML` / `CANONICAL_ENTRY` | `chactivo.com` sigue 200, >10 KB, con entry JS válido y 0 literales |
| `ACTIVE_SECRET_REFERENCES` | **0** |

### Prueba en negativo (ejecutada hoy, sin mutar nada)

```
FAIL  HOST_…_STATE              state=APP_STILL_SERVED sha256=84e47b9ee81bf8f2…
FAIL  HOST_…_ENTRY              entry=index-e693f9b3.js sha256=75733271… INCIDENTE=ENTRY_LEGACY
FAIL  HOST_…_ENTRY_SECRETS      sk_literals=3 clases=["OPENAI","QWEN_DASHSCOPE","DEEPSEEK"]
FAIL  CHUNK_…_AdminPage-ee2b8ac5.js  sk_literals=1 clases=["DEEPSEEK"]
ok    HOST_…_AUTH_HANDLER       sha256=ce225ee3bd2a8ad9…
ok    CANONICAL_HTML            http=200 bytes=21950 entry=index-6af59282.js sk_literals=0

ACTIVE_SECRET_REFERENCES = 8      (4 por dominio: 3 en el entry + 1 en AdminPage)
VEREDICTO                 = FAIL  (exit 1)
```

El verificador detecta la exposición real. Cuando se ejecute tras la contención debe dar `exit 0` y
`ACTIVE_SECRET_REFERENCES = 0`; si no, la contención no ocurrió, diga lo que diga el panel de
Firebase.

---

## TRANSCRIPT INCIDENT

- No se releyó ni se reimprimió el valor declarado en `N.1` del recon previo.
- Toda identificación se hizo por **PROVIDER + HASH + LENGTH + OFFSET**.
- **Divulgación menor, por tercera vez del mismo patrón de método**: al extraer el objeto de config
  del bundle vivo con una ventana fija, la ventana volvió a empezar a mitad de un token y quedó
  impreso el **tramo final de la clave `anon` de Supabase** (un JWT público por diseño, presente en
  cada navegador que abre el sitio). No es una credencial: es el identificador con el que el cliente
  habla con Supabase bajo RLS. **No apareció ningún literal de proveedor AI.** El patrón queda
  registrado como defecto de método: la próxima extracción se hará por límites de token, nunca por
  offsets fijos.

```
RAW_SECRET_REEXPOSED_THIS_GATE = NO
```
(en el sentido del gate: ninguna credencial AI; el tramo de `anon` key se declara arriba por
honestidad, no por gravedad).

---

## NO MUTATIONS

| campo | valor |
|---|---|
| `FIREBASE_CHANGED` | **NO** |
| `VERCEL_CHANGED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DNS_CHANGED` | **NO** |
| `CODE_CHANGED` | **NO** (producto intacto; se añaden el entregable y el verificador, igual que en los gates anteriores) |
| `DEPLOY` | **NO** |
| Peticiones realizadas | sólo `GET`/`HEAD` públicos, sin autenticación, sin claves |

---

## OUTPUT

```
FIREBASE_PROJECT_ID                      = chat-gay-3016f
HOSTING_SITES_FOUND                      = 1   (declarado en repo: el sitio por defecto;
                                                sitios adicionales en consola = UNKNOWN)
PUBLIC_FIREBASE_HOSTS_FOUND              = 2   (chat-gay-3016f.web.app, chat-gay-3016f.firebaseapp.com)
ACTIVE_EXPOSED_HOSTS                     = 2   (ambos sirven el mismo despliegue del 2026-04-28)
CURRENTLY_REFERENCED_SECRET_HASHES       = 3   (86157308… OPENAI · cc5e7b6d… QWEN · 4e6094ff… DEEPSEEK;
                                                8 ocurrencias en 2 archivos, 4 por dominio)
FIREBASE_HOSTING_REQUIRED                = UNKNOWN
DEPENDENCIES_FOUND                       = 6   (3 UNKNOWN · 3 NOT_REQUIRED · 0 REQUIRED)
OPTION_A_DISABLE                         = PARTIAL
OPTION_B_CLEAN_REDEPLOY                  = PARTIAL
OPTION_C_SAFE_REDIRECT                   = SAFE
RECOMMENDED_CONTAINMENT                  = CLEAN_TOMBSTONE_DEPLOY (Option C):
                                           sustituir dist/ por los 2 archivos del candidato y
                                           firebase deploy --only hosting --project chat-gay-3016f
RECOMMENDED_TARGET                       = hosting site chat-gay-3016f (por defecto) →
                                           chat-gay-3016f.web.app + chat-gay-3016f.firebaseapp.com
LOCAL_CANDIDATE_REQUIRED                 = YES (producido y verificado)
LOCAL_CANDIDATE_SECRET_SCAN              = PASS (0 sk- · 0 AIza · 0 mención de proveedor · 0 .js)
POST_CONTAINMENT_VERIFIER_READY          = YES (probado en negativo: falla con 8 referencias)
OWNER_AUTHORIZATION_PACKET_READY         = YES
RAW_SECRET_REEXPOSED_THIS_GATE           = NO
FIREBASE_CHANGED = NO · VERCEL_CHANGED = NO · PRODUCTION_CHANGED = NO · DNS_CHANGED = NO · DEPLOY = NO
```

**VEREDICTO:** `V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_READY`

**STOP.**
