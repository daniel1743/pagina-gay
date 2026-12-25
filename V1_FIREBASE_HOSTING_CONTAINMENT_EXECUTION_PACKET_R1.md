# V1 · Firebase Hosting · Paquete de ejecución de la contención — R1

| campo | valor |
|---|---|
| Gate | `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_PACKET_R1` |
| Rol | AGENTE 4 VERDE — INDEPENDENT SECURITY / RELEASE VERIFIER |
| Modo | `READ_ONLY FINAL EXECUTION PACKET` |
| Input | `V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1` (ACCEPTED) |
| Operación | `CLEAN_TOMBSTONE_DEPLOY` |
| Ejecutado | 2026-10-30T15:30Z |
| **Estado** | **NO DESPLEGADO. NO AUTORIZADO. Paquete listo.** |

Este documento no repite recon. No extrae valores. No usa ventanas de offsets. No muta nada.

---

## 1. Identidad del candidato

```
INDEX_HTML_SHA256      = 04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe
ROBOTS_TXT_SHA256      = 9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058
CANDIDATE_TREE_SHA256  = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
```

| campo | valor |
|---|---|
| `CANDIDATE_DIRECTORY` | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V1_CONTAINMENT_VERIFIER\candidate` |
| `CANDIDATE_FILE_COUNT` | **2** |
| ficheros | `index.html` (448 B) · `robots.txt` (90 B) — **nada más** |
| bytes totales | 538 |

`CANDIDATE_TREE_SHA256` es el SHA-256 del manifiesto ordenado por ruta:

```
04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe  index.html
9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058  robots.txt
```

Verificado ahora con `sha256sum -c`: `index.html: OK` · `robots.txt: OK`.

### 1.1 Cambio de sitio del manifiesto (declarado)

En el preflight, el manifiesto vivía **dentro** de `candidate/`. Eso habría publicado **3** archivos
en vez de 2. Se movió, con **bytes idénticos**, a `V1_CONTAINMENT_VERIFIER/MANIFEST.candidate.sha256`
— por eso `CANDIDATE_TREE_SHA256` sigue siendo el mismo `198d2c36…` y `candidate/` contiene
exactamente lo que la autorización autoriza desplegar. Los dos archivos del sitio **no** cambiaron.

### 1.2 Scan del candidato (re-ejecutado)

```
JS_FILES                  = 0     (.js .mjs .cjs .jsx .ts)
SECRET_PATTERN_COUNT      = 0     (sk- · AIza · JWT · sb_secret_ · service_role · -----BEGIN)
AI_PROVIDER_LITERAL_COUNT = 0     (openai · deepseek · qwen · dashscope · anthropic)
CANDIDATE_SECRET_SCAN     = PASS
```

Un sitio estático de dos archivos, sin una línea de JavaScript, que no puede reintroducir un literal
porque no ejecuta nada.

---

## 2. Identidad del objetivo

```
FIREBASE_PROJECT_ID    = chat-gay-3016f
FIREBASE_HOSTING_SITE_ID = chat-gay-3016f
FIREBASE_HOSTING_TARGET  = NONE
```

### 2.1 site ID ≠ target alias — la diferencia, resuelta

| concepto | qué es | dónde vive | valor aquí |
|---|---|---|---|
| **Project ID** | el proyecto Firebase | `.firebaserc` → `projects.default` | `chat-gay-3016f` |
| **Site ID** | identificador **remoto** de un sitio de Hosting dentro del proyecto; el sitio por defecto tiene el mismo ID que el proyecto | lado servidor; se declara en `firebase.json` con `hosting.site` | `chat-gay-3016f` (sitio por defecto) |
| **Target alias** | **apodo local** que mapea un bloque `hosting` a un site ID, para desplegar varios sitios desde un mismo `firebase.json` | `.firebaserc` → `targets.<project>.hosting.<alias> = <siteId>` | **NONE** — no hay `targets` |

No son lo mismo: el site ID es remoto e inmutable; el alias es local y opcional. En este repo **no hay
alias**, porque hay un solo sitio. El paquete fija el **site ID explícito** (`"site": "chat-gay-3016f"`)
en vez de confiar en el default — así el despliegue no puede caer en otro sitio aunque alguien añada
uno más adelante.

**Límite declarado:** la consola podría contener sitios adicionales no declarados en el repo. Se
mitiga fijando `site`; se cierra del todo con `firebase hosting:sites:list --project chat-gay-3016f`
antes de desplegar (paso 0 del comando).

---

## 3. `firebase.json` efectivo — aislado del V1

El despliegue **no usa** el `firebase.json` del repo. Se usa una configuración propia, de 571 bytes,
que no hereda nada del V1:

```json
{
  "hosting": {
    "site": "chat-gay-3016f",
    "public": "candidate",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "headers": [
      {
        "source": "**",
        "headers": [
          { "key": "X-Content-Type-Options", "value": "nosniff" },
          { "key": "X-Frame-Options", "value": "DENY" },
          { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
        ]
      }
    ]
  }
}
```

```
CONFIG_BYTES    = 571
CONFIG_SHA256   = d5508032d9114ef2f2a457df170a066c37284f892801d22650ade61eaa2cd45f
encoding        = UTF-8 sin BOM · finales de línea LF (0x0D ausente) · salto final presente
JSON válido     = sí · rewrites = NO · redirects = NO
```

Medido dos veces con herramientas independientes (`node:crypto` y `sha256sum`): coinciden. El bloque
de arriba **es** el contenido del fichero, con `JSON.stringify(cfg, null, 2)` + `\n`.

> **Corrección declarada.** Un borrador previo de este paquete fijaba `445 B` / `245bbe23…` para esta
> configuración. Esos números salieron de un fichero escrito a mano que ya no existe en disco y
> **no se reproducen** desde el JSON publicado: al regenerar el texto con cualquier indentación
> razonable se obtienen 314 / 463 / 570 / 571 B, ninguno con ese hash. Un hash que el owner no puede
> reproducir es peor que ninguno: haría fallar el chequeo pre-ejecución o, peor, invitaría a saltarlo.
> Se sustituye por la serialización canónica de abajo, creada y medida ahora, y el fichero existe ya
> en el repo en vez de pedirse «escríbelo tú».

### 3.1 Qué se elimina a propósito

| campo del V1 | en el paquete | por qué |
|---|---|---|
| `public: "dist"` | `public: "candidate"` | aísla el contenido; `dist/` no se toca y el V1 no puede volver a publicarse por accidente |
| `rewrites: ** → /index.html` | **eliminado** | era el vector que servía el shell para cualquier ruta. Sin reescritura, una ruta inexistente da 404 y **no puede** devolver HTML con JS |
| `redirects` (28 entradas) | **eliminado** | son SEO de V1 (`/modal-mx`, `/chat/hablar-primero`, …). Se midió que no son imprescindibles para el tombstone; conservarlas solo añadiría superficie. **Consecuencia declarada en §6** |
| `headers` (3 bloques, incluido `X-Robots-Tag`) | **reducido a 3 cabeceras de seguridad** | el `X-Robots-Tag` de V1 era para `/anonymous-chat`; el `noindex` va ahora en el propio HTML |
| `firestore` / `storage` / `functions` / `emulators` | **ausentes** | el fichero sólo declara `hosting`: aunque alguien ejecutara `firebase deploy` sin `--only`, no habría otra cosa que desplegar |

**No se puede volver a publicar JS viejo con esta configuración**: el directorio público contiene dos
archivos, ninguno ejecutable, y no hay reescritura que pueda servir otro.

### 3.2 Dónde vive

`V1_CONTAINMENT_VERIFIER\firebase.tombstone.json`, **junto** a `candidate/`. La ruta `public` es
relativa al fichero de configuración, así que `public: "candidate"` resuelve al directorio correcto.

**Ya existe en el repo**, con esos 571 B y ese hash. No es producto ni código de la app: es un
artefacto de este gate, al lado del verificador y del candidato. El owner no tiene que escribirlo a
mano — sólo comprobar su hash. Si alguien lo edita, el chequeo pre-ejecución (§9) invalida la
autorización.

---

## 4. Comando exacto de despliegue

Alcance: **sólo Hosting**. **Sólo** el sitio `chat-gay-3016f`. Nada más.

```powershell
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\V1_CONTAINMENT_VERIFIER"

# 0. Un solo sitio declarado en el proyecto (si sale más de uno, PARAR)
firebase hosting:sites:list --project chat-gay-3016f

# 1. Comprobar la configuración (debe ser exactamente la del paquete)
Get-FileHash .\firebase.tombstone.json -Algorithm SHA256
#    → debe imprimir D5508032D9114EF2F2A457DF170A066C37284F892801D22650ADE61EAA2CD45F
#    Si no coincide: PARAR. La autorización no cubre otro fichero.

# 2. Verificar el candidato (2 archivos, hashes exactos)
Get-FileHash .\candidate\index.html -Algorithm SHA256   # → 04A4E1C6…68FAFE
Get-FileHash .\candidate\robots.txt -Algorithm SHA256   # → 9290FEC4…904058

# 3. Verificar el verificador (no debe haberse recompilado ni editado)
Get-FileHash .\verify-containment.mjs -Algorithm SHA256 # → 9B15B34E…D4C59F

# 4. DESPLEGAR — sólo hosting, sólo este sitio, sólo esta configuración
firebase deploy --only hosting --project chat-gay-3016f -c .\firebase.tombstone.json

# 5. Certificar
node .\verify-containment.mjs --expect=TOMBSTONE
```

### 4.1 Por qué este comando no puede tocar otra cosa

| riesgo | por qué no ocurre |
|---|---|
| Firestore / reglas | `--only hosting` + la configuración no contiene la sección `firestore` |
| Functions | `--only hosting` + la configuración no contiene `functions` |
| Storage | `--only hosting` + la configuración no contiene `storage` |
| Database | no hay sección `database` |
| Otro sitio de Hosting | `"site": "chat-gay-3016f"` fija el sitio; y el paso 0 lo confirma |
| Publicar el V1 otra vez | `public: "candidate"`; `dist/` queda fuera del despliegue |
| Sincronizar de más | `--only hosting` sin comodines |

### 4.2 Requisito de sesión

La CLI está instalada y disponible: **`firebase` 13.35.1**. El despliegue exige una sesión
autenticada del owner con permiso `firebasehosting.sites.update` sobre el proyecto. Si la sesión no
existe, el comando falla antes de mutar — cierre deseable.

---

## 5. Rutas reservadas de Auth

**`AUTH_RESERVED_ROUTES_PRESERVED = YES`** — con base estructural y empírica, no documental de
terceros:

| evidencia | medida hoy |
|---|---|
| Entradas `__/` en el despliegue de abril | **0** de 122 archivos (`.firebase/hosting.ZGlzdA.cache`) ⇒ los endpoints **no son contenido desplegado** |
| `/__/auth/handler` | 200 · `text/html` · **462 B** · `ce225ee3…b254` · contiene `fireauth.oauthhelper.widget.initialize()` |
| `/__/auth/action` | 200 · `text/html` · **442 B** · `c529139a…8c23` · contiene `fireauth.oob.OobHandler.initialize()` |
| `/__/firebase/init.json` | 200 · `application/json` · **348 B** · `ad1c9cdb…2f54` |

El argumento decisivo: el sitio **hoy** tiene una reescritura catch-all (`** → /index.html`) y aun así
el espacio reservado gana. Es decir, lo reservado tiene precedencia sobre contenido y reescrituras. El
tombstone **elimina** esa reescritura: se pasa de «catch-all que no intercepta» a «ningún catch-all».
No hay ningún mecanismo por el que quitar una reescritura pueda empezar a interceptar lo que hoy
atraviesa.

**Riesgo residual declarado:** no se puede *medir* el estado post-deploy sin desplegar. Por eso el
verificador comprueba `HOST_*_AUTH_HANDLER` explícitamente y **falla** si deja de ser `ce225ee3…`.
Si ese check falla, la contención tiene un coste de Auth que hoy no se espera.

No se usaron usuarios reales, ni login, ni reset.

---

## 6. Impacto de producto — separado de la seguridad

`SECURITY_CONTAINMENT_SAFETY`: **ALTA**. La operación elimina los tres literales y no puede
reintroducirlos.

`LEGACY_PRODUCT_IMPACT`: **PARTIAL** — el lado visible está medido; el lado no observable, no.

| dimensión | valor | base |
|---|---|---|
| `LEGACY_SITE_UI_IMPACT` | **HIGH / MEDIDO** | el shell de 22 493 B (app V1 completa) se sustituye por 448 B de redirección. Quien abra el hostname legacy ya no ve el producto, ve un salto a `chactivo.com` |
| `SEO_IMPACT` | **PARTIAL / UNKNOWN en alcance** | mecanismo definido: `noindex`, `canonical → chactivo.com`, meta-refresh 0 s; sin reescritura, las rutas profundas devuelven 404 y las 28 redirecciones SEO desaparecen. **Alcance no medible**: no se puede consultar el índice de Google desde este entorno |
| `EMAIL_ACTION_LINK_IMPACT` | **LOW / UNMEASURED** | `/__/auth/action` se conserva (§5), así que los enlaces ya emitidos seguirían resolviendo. No se puede medir cuántos hay en vuelo |
| `AUTH_HANDLER_IMPACT` | **NONE esperado / UNMEASURED** | `/__/auth/handler` se conserva; ningún flujo de la app actual lo usa (0 popup/redirect) |

Ninguna de estas filas se declara 0 impacto sin medida. Las tres marcadas UNMEASURED están
cubiertas por checks del verificador post-contención.

---

## 7. Rollback

```
ROLLBACK_TO_EXPOSED_BUILD = FORBIDDEN
```

El build de abril **no es un rollback**: es el incidente. Desplegarlo reintroduce la exposición
completa. Queda prohibido con independencia de quién lo pida y de la urgencia.

### 7.1 Rollback seguro definido

| campo | valor |
|---|---|
| `SAFE_ROLLBACK_ARTIFACT` | `dist/` **local actual** del repo — build V1 limpio, entry `index-8d2cd312.js`, 133 archivos, **0 literales** `sk-` |
| `SAFE_ROLLBACK_SHA256` | **`9726a74aadbcc5f1c9d5703bd8bde9cd04bed055689c5ed8bc7a06c258b059f7`** (SHA-256 del manifiesto `sha256  ruta` ordenado por ruta, 133 líneas) |
| `SAFE_ROLLBACK_COMMAND` | `firebase deploy --only hosting --project chat-gay-3016f` — **sin** `-c`, es decir, con el `firebase.json` del repo (`public: "dist"`) |
| `ROLLBACK_READY` | **YES** |

### 7.2 Lo que el owner debe saber antes de apoyarse en esto

1. Restaura **funcionalidad y limpieza**, no el estado de abril. `chactivo.com` y el hostname legacy
   volverían a servir dos apps iguales.
2. `dist/` es **generado y no versionado** (`approved/` aparte): si alguien ejecuta `npm run build`,
   el hash cambia y este rollback deja de estar fijado. Hay que recomputarlo justo antes de
   desplegar (`PRE-EXECUTION CHECK`, §9).
3. `SAFE_ROLLBACK_SHA256` mide hoy un artefacto con **0** literales, verificado. Es seguro para
   secretos; no certifica que ese build funcione contra el backend actual.

Alternativa de rollback mínimo (sin recuperar app): volver a desplegar el mismo tombstone. No cambia
nada, y por eso no es un rollback: es un no-op.

---

## 8. Verificador post-contención

```
VERIFIER_SHA256 = 9b15b34e73affb6288ae49308329e9624cab975cb109633b821372f3b1d4c59f
ruta            = V1_CONTAINMENT_VERIFIER\verify-containment.mjs   (11 297 B)
```

No se ha modificado. Se validó su sintaxis (`node --check`) y se ejecutó en negativo en el gate
anterior: `ACTIVE_SECRET_REFERENCES = 8`, `exit 1`.

Tras el despliegue debe devolver:

```
ACTIVE_SECRET_REFERENCES      = 0
ACTIVE_EXPOSED_HOSTS_WITH_SECRET = 0
VEREDICTO                     = PASS   (exit 0)
```

Cubre **los dos** hostnames (`chat-gay-3016f.web.app` y `chat-gay-3016f.firebaseapp.com`) y, además:

- `CANONICAL_HTML` / `CANONICAL_ENTRY` — `https://chactivo.com` sigue 200, >10 KB, con su entry JS
  válido (`69fec24b…`) y 0 literales: **no alterado**.
- `HOST_*_AUTH_HANDLER` — el espacio reservado sigue intacto.
- `HOST_*_LEGACY_*` — los cuatro bundles históricos no se sirven como JavaScript.

---

## 9. Pre-execution check (obligatorio, justo antes de autorizar)

Recalcular y comparar. **Si cualquiera cambia, la autorización no vale y no se ejecuta.**

| artefacto | hash esperado |
|---|---|
| `candidate\index.html` | `04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe` |
| `candidate\robots.txt` | `9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058` |
| manifiesto del candidato | `198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a` |
| `verify-containment.mjs` | `9b15b34e73affb6288ae49308329e9624cab975cb109633b821372f3b1d4c59f` |
| `firebase.tombstone.json` | `d5508032d9114ef2f2a457df170a066c37284f892801d22650ade61eaa2cd45f` |
| rollback `dist/` | `9726a74aadbcc5f1c9d5703bd8bde9cd04bed055689c5ed8bc7a06c258b059f7` |

```
OWNER_AUTHORIZATION_INVALID = YES  si alguna fila difiere
```

### 9.1 Cómo recalcular `dist/` (la trampa del método)

El hash del árbol **no** es el de la salida de `sha256sum dist/*`: `sha256sum` marca los binarios con
`*` y `find` prefija la ruta, y ambos detalles cambian el digest. El método fijado es: manifiesto con
una línea por fichero `\n`-terminada, `sha256␠␠ruta-relativa-con-`/``, ordenado por ruta, y SHA-256 de
ese manifiesto. Con ese método, hoy: **133 ficheros, 12 067 B de manifiesto, `9726a74a…`**.

El pipeline ingenuo lo demuestra: `find dist -type f | xargs sha256sum` da **`b8aa3993…`**, otro
digest, para el mismo árbol. Ninguno de los dos está «mal»; sólo fijan cosas distintas y el
pre-ejecución compara contra el método escrito aquí. Si tu número no es `9726a74a…`, revisa el
método antes de declarar inválida la autorización.

---

## 10. Paquete de autorización del owner

**No está autorizado.** Esta es la frase exacta que el owner tendría que emitir, y sólo vale para
estos hashes.

```
AUTORIZO V1 FIREBASE HOSTING CONTAINMENT R1

PROJECT = chat-gay-3016f
HOSTING_SITE = chat-gay-3016f
HOSTING_TARGET = NONE

OPERATION = CLEAN_TOMBSTONE_DEPLOY

CANDIDATE_TREE_SHA256 = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
INDEX_HTML_SHA256     = 04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe
ROBOTS_TXT_SHA256     = 9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058
VERIFIER_SHA256       = 9b15b34e73affb6288ae49308329e9624cab975cb109633b821372f3b1d4c59f
DEPLOY_CONFIG_SHA256  = d5508032d9114ef2f2a457df170a066c37284f892801d22650ade61eaa2cd45f

EXPECTED_FILES = index.html, robots.txt

ROLLBACK = SAFE_ROLLBACK_ARTIFACT = dist/ actual (133 archivos, 0 literales,
           tree sha256 9726a74aadbcc5f1c9d5703bd8bde9cd04bed055689c5ed8bc7a06c258b059f7);
           comando: firebase deploy --only hosting --project chat-gay-3016f
           ROLLBACK_READY = YES · ROLLBACK_TO_EXPOSED_BUILD = FORBIDDEN

POST_VERIFY = V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE
              (aceptación: exit 0 y ACTIVE_SECRET_REFERENCES = 0 en ambos hostnames)

VÁLIDA SÓLO PARA LOS HASHES DE ARRIBA. Si alguno cambia, esta autorización queda invalidada.
```

---

## 11. Sin salida de secretos

```
RAW_AI_SECRET_OUTPUT       = 0
RAW_SUPABASE_TOKEN_OUTPUT  = 0
OFFSET_WINDOW_EXTRACTION   = FORBIDDEN  (no se ha usado; ningún valor se ha leído)
```

En este gate no se abrió ningún bundle. Todo lo que aparece son hashes de **artefactos** (index.html,
robots.txt, manifiesto, config, verificador, dist) y ninguno de **valores**. Los hashes de credencial
que aparecen en el preflight no se repiten aquí: no hacen falta para autorizar nada.

---

## 12. Sin mutaciones

| campo | valor |
|---|---|
| `FIREBASE_CHANGED` | **NO** |
| `VERCEL_CHANGED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DNS_CHANGED` | **NO** |
| `CODE_CHANGED` | **NO** — ningún fichero de producto, `src/`, build ni `dist/` tocado. Cambios en el repo, todos artefactos de este gate: mover el manifiesto fuera del directorio de deploy (§1.1, bytes idénticos) y crear `V1_CONTAINMENT_VERIFIER\firebase.tombstone.json` (§3.2, 571 B) |
| `DEPLOY` | **NO** |

---

## OUTPUT

```
FIREBASE_PROJECT_ID = chat-gay-3016f
FIREBASE_HOSTING_SITE_ID = chat-gay-3016f
FIREBASE_HOSTING_TARGET = NONE

CANDIDATE_FILE_COUNT = 2

INDEX_HTML_SHA256     = 04a4e1c6b97c39f2869004ab4d7b88512319e16df75ca19830968ef76668fafe
ROBOTS_TXT_SHA256     = 9290fec401d9ccbf2241ab49a2905b3647f534532c30171b47a2730582904058
CANDIDATE_TREE_SHA256 = 198d2c3692ea7f3c11a8a3af4ebba927862532db71dc8962266fd11ea0a6309a
VERIFIER_SHA256       = 9b15b34e73affb6288ae49308329e9624cab975cb109633b821372f3b1d4c59f
DEPLOY_CONFIG_SHA256  = d5508032d9114ef2f2a457df170a066c37284f892801d22650ade61eaa2cd45f

CANDIDATE_SECRET_SCAN          = PASS
AUTH_RESERVED_ROUTES_PRESERVED = YES
LEGACY_PRODUCT_IMPACT          = PARTIAL
ROLLBACK_TO_EXPOSED_BUILD      = FORBIDDEN
ROLLBACK_READY                 = YES
EXACT_DEPLOY_COMMAND_READY     = YES
POST_CONTAINMENT_VERIFIER_READY = YES
OWNER_AUTHORIZATION_PACKET_READY = YES
EXECUTION_READY                = YES

RAW_AI_SECRET_OUTPUT = 0
RAW_SUPABASE_TOKEN_OUTPUT = 0

FIREBASE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

**VEREDICTO:** `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_PACKET_READY`

Tres matices que el veredicto no debe ocultar:

1. `LEGACY_PRODUCT_IMPACT = PARTIAL` — SEO y enlaces de email no medibles desde aquí.
2. `AUTH_RESERVED_ROUTES_PRESERVED = YES` es **estructural**, no medido post-despliegue; el
   verificador lo convierte en medida en cuanto se ejecute.
3. La configuración de despliegue fijada aquí (`d5508032…`) **no** es la que un borrador previo
   declaraba (`445 B` / `245bbe23…`). Aquel número no era reproducible desde el JSON publicado y se
   descartó antes de que nadie autorizara nada — no después (§3).

**STOP.**
