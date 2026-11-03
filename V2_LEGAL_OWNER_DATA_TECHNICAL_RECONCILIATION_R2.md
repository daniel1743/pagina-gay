# V2 · RECONCILIACIÓN TÉCNICA DE LOS DATOS DEL OWNER (R2)

**Gate:** `V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_R2`
**Rol:** AGENTE 3 NARANJA — LEGAL GOVERNANCE / TECHNICAL DATA MAPPING
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29

```
NO SQL. NO Production. NO deploy. NINGÚN TEXTO LEGAL MODIFICADO.
OI-02 NO SE PREGUNTA AL OWNER: se reconstruye con evidencia del repo.
NINGUNA REGIÓN INVENTADA. NINGÚN PROVEEDOR AÑADIDO POR DEPENDENCIA O POR MENCIÓN.
```

---

## §0 · Qué respondió el owner, y qué NO se hace con ello

`OI-01` llega **completo pero provisional**. `OI-03` llega con responsable humano y
**sin canal**. `OI-02` no se pregunta: este gate lo reconstruye del repositorio.

```
NO se pide ni se registra RUT.
NO se publica ni se infiere domicilio particular.
NO se infiere identificación fiscal.
La forma «persona natural / titular del servicio» es PROVISIONAL hasta revisión jurídica.
```

---

## §1 · `OI-01` — responsable, registro provisional

| CAMPO | VALOR | ESTADO |
|---|---|---|
| `RESPONSABLE` | Daniel Falcón | `OWNER_DECLARED` |
| `CONDITION` | persona natural / titular del servicio | **`PROVISIONAL`** — pendiente de revisión jurídica |
| `LOCATION` | Santiago de Chile, Chile | `OWNER_DECLARED` |
| `COMPANY_CONSTITUTED` | `NO` | `OWNER_DECLARED` |
| `PUBLIC_TAX_ID` | — | **`LEGAL_COUNSEL_PENDING`** |
| `FULL_PUBLIC_ADDRESS` | — | **`LEGAL_COUNSEL_PENDING`** |

**Lo que esto implica para la redacción y no decide aquí:** sin sociedad constituida no
hay «denominación social»; el sujeto es una persona física. El texto de `B1` §1 y `B2`
§1 tendrá que decir *quién* ejerce como titular, y `D-LEG-02 = B` (ley del domicilio)
apunta a Chile — pero **cuánto** de su domicilio e identificación es publicable lo fija
el abogado, no este paquete. Hasta entonces `OI-01` **no está utilizable como texto**.

---

## §2 · `OI-03` — canal

| CAMPO | VALOR | ESTADO |
|---|---|---|
| `HUMAN_CONTACT_PERSON` | Daniel Falcón | `OWNER_DECLARED` |
| `REAL_PERSON_MONITORED` | `YES` | `OWNER_DECLARED` |
| `OWNER_ACTIVE` | `YES` | `OWNER_DECLARED` |
| `LEGAL_PRIVACY_CHANNEL` | — | **`PENDING_SETUP`** |

**No hay dirección concreta, y no se inventa ninguna.** `D-SUP-02` sigue vigente: no se
publica un canal hasta que exista un buzón verificado y atendido. El responsable humano
ya está resuelto; lo que falta es la infraestructura del buzón, y eso es del owner.

---

## §3 · `OI-02` — inventario de proveedores reconstruido

### §3.1 · Regla de evidencia aplicada

Un proveedor entra **sólo** si el repositorio demuestra **configuración o uso real**.
Se rechazaron explícitamente dos atajos: una dependencia en `package.json` sin ninguna
importación, y una mención en documentación sin código ni configuración.

| CLASE | SIGNIFICADO |
|---|---|
| `CURRENT_PRODUCTION` | Hay configuración de despliegue y código que la usa en la app que despliega `vercel.json` (V1). |
| `CURRENT_V2` | Sólo en el árbol canónico `v2-integration/approved`, con uso demostrado en ese árbol. |
| `LEGACY_ACTIVE` | Código o activos de V1 **aún servidos** por la build V1: histórico que sigue tratando datos hoy. |
| `CONDITIONAL` | El cliente y el servidor existen; **si el secreto y el despliegue están activos no se puede verificar sin red**. |

### §3.2 · Inventario

| # | `PROVIDER` | CLASE | `PURPOSE` | `DATA_CATEGORY` | `REGION_OR_COUNTRY_IF_VERIFIABLE` | `SOURCE_FILE` `SOURCE_LINE` | `LEGAL_DISCLOSURE_CANDIDATE` |
|---|---|---|---|---|---|---|---|
| 1 | **Supabase** (`uvggszuvxdrdbaaedqyr`) | `CURRENT_V2` + `CURRENT_PRODUCTION` | Base de datos Postgres, autenticación (GoTrue), Storage de fotos, Realtime | cuenta, perfil, mensajes, fotos y metadatos | **`us-east-2`** ✅ | `CHACTIVO_SUPABASE_ENVIRONMENTS.json:16-20` · `v2-integration/approved/src/contracts/runtime.ts:107` · `approved/src/server/photo/handler.ts:109,114,125` · `supabase/.temp/project-ref` | **`YES`** |
| 2 | **Firebase / Google Cloud** (`chat-gay-3016f`): Firestore, Auth, Storage, Cloud Functions, FCM | `CURRENT_PRODUCTION` (V1) | Datos de producto y de chat, identidad, fotos, notificaciones push | cuenta, identidad, contenido de chat, fotos, token de dispositivo | **`us-central1`** ✅ para Functions; Firestore/Storage/FCM **no consta** | `.firebaserc:3` · `firebase.json:1-18` · `src/config/firebase.js:78` · `functions/index.js:13,1843,1943,2183` · `storage.rules` | **`YES`** |
| 3 | **Google Analytics 4** (`G-PZQQL7WH39`) | `CURRENT_PRODUCTION` (V1) | Medición de uso: `page_view`, eventos, propiedades de usuario | navegación, identificador de cliente, IP **anonimizada** (`anonymize_ip: true`), cookies `_ga` | **no consta** (servicio global) | `index.html:187` · `index.html:193-198` · `vite.config.js:147,187` | **`YES`** |
| 4 | **Google Fonts** (`fonts.googleapis.com`, `fonts.gstatic.com`) | `CURRENT_PRODUCTION` (V1) — **no** en V2 | Tipografía Inter | IP y cabeceras del navegador en cada carga | **no consta** (servicio global) | `index.html:12-16` · V2 ya no lo usa: `v2-integration/approved/public/fonts/inter-latin-var.woff2` | `COUNSEL_REVIEW` |
| 5 | **Cloudinary** (`dw9xypbzs`, preset `tarjetas_baul`) | `LEGACY_ACTIVE` | Subida y entrega de imágenes; sirve además fotos de perfil históricas | imágenes y fotos de personas | **no consta** | `src/components/baul/TarjetaEditor.jsx:35-36,484` · activos vivos en `res.cloudinary.com/dw9xypbzs/.../profile-photos/...` | **`YES`** |
| 6 | **DiceBear API** (`api.dicebear.com`) | `LEGACY_ACTIVE` | Avatares por URL | **nombre de usuario como parámetro `seed`** | **no consta** | `src/components/admin/ChangeIdentityModal.jsx:20-27` · `AdminTopParticipantsPanel.jsx:200,240` | `COUNSEL_REVIEW` |
| 7 | **Vercel** (`pagina-gay.`) | `CURRENT_PRODUCTION` | Entrega del sitio; registra peticiones (incluye IP) en su infraestructura | registros técnicos de acceso | **no consta** en el repo | `vercel.json:1-6` · `.vercel/project.json:1` | `COUNSEL_REVIEW` |
| 8 | **DeepSeek / OpenAI** vía Edge Function `ai-moderate` | `CONDITIONAL` | Moderación de la banda ambigua de mensajes: el texto sale al modelo | **contenido de mensajes** | **no consta** | `supabase/functions/ai-moderate/index.ts:5,14,21` · `src/services/moderationAIService.js:33,685` · `AI_LEGACY_CLIENT_PATH_CLASSIFICATION.json:13` | **`YES` si está activo** |

**Ocho proveedores. Dos con región verificable. Seis sin región en el repositorio —
ninguno se rellena por inferencia.**

### §3.3 · Descartados: existen en el repo pero **no tratan datos**

| CANDIDATO | POR QUÉ NO ENTRA |
|---|---|
| `@vercel/speed-insights` | Dependencia declarada (`package.json:48`) y **cero importaciones** en todo el árbol. Telemetría **no activa** |
| `@google/generative-ai` (Gemini) | Dependencia (`package.json:31`) y **cero importaciones**. La clave ya se había retirado (`.env`: *«VITE_GEMINI_API_KEY»* comentada) |
| `browser-image-compression` | Comprime **en el navegador**. No es un proveedor: no hay procesado de imagen externo |
| `@dicebear/core` / `@dicebear/collection` | Generan SVG en el cliente. La entrada del inventario #6 es la **API remota**, no la librería |
| Exportación a otro backend por Supabase Edge | Sólo existe `supabase/functions/ai-moderate`; no hay más funciones desplegables |
| Cloudflare / worker propio | **No hay** `wrangler.toml`, `_worker.js` ni `_headers` en el repo |

### §3.4 · Búsquedas sin ningún resultado (evidencia de ausencia)

Se buscó, sin hallar nada, en `src/`, `functions/`, `scripts/`, `supabase/`, `index.html`
y los `.json` de configuración:

```
resend · sendgrid · mailgun · postmark · nodemailer · smtp · brevo · amazon-ses
gtag (otro) · plausible · umami · posthog · mixpanel · hotjar · clarity · logrocket
sentry · datadog · newrelic
recaptcha · hcaptcha · turnstile · cdn.jsdelivr · unpkg · cdnjs
stripe · mercadopago · cloudinary (en V2) · imgix · sharp
firebase/analytics · getAnalytics · logEvent          ← Firebase Analytics no se usa
```

**Conclusión medida:** no hay proveedor de correo transaccional integrado, ni analítica
distinta de GA4, ni monitorización de errores de terceros, ni pasarela de pago, ni captcha.
El correo de autenticación lo envía **Supabase Auth**; **si tiene un SMTP propio
configurado no consta en el repositorio** y no se puede afirmar ni negar.

---

## §4 · Hallazgos que la política tendrá que resolver (no se resuelven aquí)

**F-1 · GA4 contradice la medición «0 cookies».** El paquete de cookies midió
`ESSENTIAL_ONLY` con 0 cookies **sobre el árbol V2**, que no carga GA. La build V1 sí:
`index.html:187` inyecta `gtag` con `send_page_view: true` y `cookie_flags:
"SameSite=None;Secure"`, lo que crea `_ga` y `_ga_<ID>`. **Mientras V1 sea la build
servida, «0 cookies» es falso.** Es una contradicción de medición, no de redacción, y
bloquea el apartado de cookies hasta saber qué build se sirve.

**F-2 · Google Fonts sólo en V1.** V2 autoaloja Inter
(`approved/public/fonts/inter-latin-var.woff2`, `inter-latin-ext-var.woff2`). Si el
switch a V2 se completa, este proveedor desaparece del inventario; mientras V1 sirva,
cada visitante envía su IP a Google.

**F-3 · Cloudinary usa un preset de subida sin firma.** `upload_preset: 'tarjetas_baul'`
en `TarjetaEditor.jsx:36` permite subir sin autenticación contra la cuenta. Dos
consecuencias que no son de este gate pero deben constar: residencia de datos
desconocida y superficie de abuso.

**F-4 · La moderación puede estar enviando mensajes a un modelo externo.** `ai-moderate`
lee `DEEPSEEK_API_KEY` y `OPENAI_API_KEY` y el cliente lo llama en la banda ambigua
(`moderationAIService.js:33,685`). Si los secretos están puestos en Producción, **el
contenido de los mensajes se procesa fuera**. Los comentarios de `.env` registran la
retirada de las claves `VITE_*` el 2026-10-22 «rotadas server-side only», lo que apunta a
que el camino servidor sigue vivo. Verificarlo exige consola o despliegue: **no se puede
desde el repositorio**.

**F-5 · Supabase en V1 es condicional; en V2 es requisito.** En V1 el cliente se activa
por bandera (`VITE_ENABLE_SUPABASE` en `src/config/supabase.js:12-22`) y el proveedor de
identidad por defecto sigue siendo Firebase. En V2 la URL de Producción es requisito
literal (`approved/src/contracts/runtime.ts:107`). El inventario es el mismo; lo que
cambia es cuándo empieza a tratar datos.

**F-6 · El bucket declarado `avatars` es público — y no existe.** La migración
`supabase/migrations/202608270004_rls_storage_realtime.sql:438` declara
`('avatars','avatars', true, …)` sin política `select`, es decir lectura pública. La
reconciliación contra el backend vivo ya había medido que **ese bucket no existe en
ningún backend** (`V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1.md:178`).
Se registra como discrepancia repo↔backend, **no** como hecho de Producción. Los otros
tres buckets (`card-media`, `chat-public`, `chat-private`) son privados (`:439-441`).

---

## §5 · Qué build sirve cada host — condición para leer el inventario

El inventario de §3 es el de **V1 más V2**, no el de uno solo. Cuál se sirve hoy **no se
puede verificar sin red**:

| HOST | QUÉ DESPLIEGA | EVIDENCIA |
|---|---|---|
| Vercel (`pagina-gay.`) | Build de la raíz → `dist` (V1, Vite) | `vercel.json:1-6` · `.vercel/project.json:1` |
| Firebase Hosting | El mismo `dist` | `firebase.json:12-13` |
| V2 (`approved`) | **Ninguna configuración de despliegue en el repo**; el baseline se empujó como *Preview* | ausencia de `vercel.json`/worker en `approved/` |

Señal adicional, no concluyente: `public/version.json` registra `gitHash f2d9d7d1`
(build del 2026-10-25) — es el archivo de la build V1; `approved/` no tiene ninguno.

```
LIVE_BUILD = NOT_VERIFIABLE_OFFLINE
```

Consecuencia práctica: **la lista de `OI-02` depende de esa respuesta.** Si se sirve V1,
son ocho proveedores. Si se sirve V2, caen Google Fonts, GA4, Cloudinary y DiceBear, y
queda Supabase + Firebase histórico + Vercel + el modelo de moderación.

---

## §6 · Lo que falta, separado por quién lo resuelve

| FALTA | QUIÉN |
|---|---|
| `PUBLIC_TAX_ID` y `FULL_PUBLIC_ADDRESS` utilizables en texto | **abogado** (`LEGAL_COUNSEL_PENDING`) |
| Confirmar «persona natural / titular» como forma definitiva | **abogado** |
| Buzón real, verificado y atendido | **owner** (`PENDING_SETUP`) |
| Región de Cloudinary, Firestore/Storage/FCM, GA4, Vercel, modelos | **owner con consola** — no el owner de memoria: consulta técnica |
| Confirmar si `ai-moderate` está desplegado y con claves | **ingeniería / consola** |
| Marcas `[[LEGAL_REVIEW]]` de B1/B2/B3 | **abogado** |
| Medición de cookies sobre la build servida | **ingeniería** |
| Re-medir `avatars` contra el backend vivo | **ingeniería** (read-only) |

**Cero preguntas nuevas al owner sobre OI-02.** Lo que falta del inventario no es
conocimiento del owner: es información de consola.

---

## §7 · Salida

```
OI_01_OWNER_IDENTITY            = COMPLETE_PROVISIONAL
OI_01_TAX_ID                    = COUNSEL_PENDING
OI_01_PUBLIC_ADDRESS            = COUNSEL_PENDING
OI_02_PROVIDER_INVENTORY        = PARTIAL      (8 proveedores: identificación completa;
                                                 región verificable en 2 de 8;
                                                 activación CONDITIONAL en 1)
OI_02_NEW_OWNER_QUESTIONS       = 0
OI_03_HUMAN_RESPONSIBLE         = Daniel Falcón
OI_03_CHANNEL                   = PENDING_SETUP
LIVE_BUILD                      = NOT_VERIFIABLE_OFFLINE
CONTRADICTIONS_FOUND            = 1            (F-1: GA4 vs «0 cookies»)
PROVIDERS_WITH_VERIFIABLE_REGION= 2            (Supabase us-east-2 · Firebase Functions us-central1)
PROVIDERS_REJECTED              = 6            (dependencia o mención sin uso)
SENSITIVE_PERSONAL_DATA_REQUESTED = NO
LEGAL_COUNSEL_REVIEW_REQUIRED   = YES
LEGAL_READY                     = NO
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO

VEREDICTO: V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_READY
```

**STOP.**
