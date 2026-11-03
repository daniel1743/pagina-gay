# V1 · Verificación de revocación en proveedores y cierre del incidente — R1

| campo | valor |
|---|---|
| Gate | `V1_AI_PROVIDER_REVOCATION_VERIFICATION_AND_INCIDENT_CLOSURE_PACKET_R1` |
| Rol | AGENTE 4 VERDE — INDEPENDENT SECURITY / INCIDENT CLOSURE VERIFIER |
| Modo | `READ_ONLY / DOCUMENTATION + EXTERNAL VERIFICATION PREP` |
| Fecha | 2026-10-30 |
| Input | execution receipt · execution packet · recon R1 |

```
FIREBASE_HOSTING_CONTAINMENT = FROZEN_100
INCIDENT_CONTAINED           = YES
```

No se toca Firebase otra vez. No se usa ninguna clave. No se hace ninguna llamada a proveedor.

---

## A. Inventario de claves (sin valores)

| id | proveedor | longitud | fingerprint SHA-256 | localización histórica | refs públicas hoy | owner att. | verif. proveedor |
|---|---|---|---|---|---|---|---|
| `KEY-01` | OpenAI | 164 | `86157308…` | `index-e693f9b3.js` @1 377 247 | **0** | SÍ (2026-10-22) | **NO** |
| `KEY-02` | DeepSeek | 35 | `4e6094ff…` | `index-e693f9b3.js` @1 384 840 · **también** `AdminPage-ee2b8ac5.js` | **0** | SÍ (2026-10-22) | **NO** |
| `KEY-03` | Qwen / DashScope | 35 | `cc5e7b6d…` | `index-e693f9b3.js` @1 377 417 | **0** | SÍ (2026-10-22) | **NO** |

`HISTORICAL_KEYS = 3` · `PUBLIC_REFERENCE_COUNT = 0` (medido hoy por el verificador de contención).

**Excluida y por qué:** existe un cuarto candidato OpenAI (`7fc743a2…`, 164) marcado
`IDENTITY_UNRESOLVED`, en un blob de git de un commit inalcanzable (`MIGRACION-OPENAI-2025-12-22.md`).
Nunca estuvo en ningún chunk público. **No entra en el recuento de 3** y no requiere acción de
proveedor. Que siga sin resolver es deuda de otro registro, no de éste.

**No confundir:** el entorno del operador tiene una clave DeepSeek distinta (`a0cdad79…`, 35) que
**no** es la expuesta. No debe revocarse ni rotarse por error: si está en uso, es la sustitución, no
el problema. Consta en `AI_CREDENTIAL_REVOCATION_STATUS.json` y no se ha usado, impreso ni
transmitido.

---

## B. Cómo verificar sin la clave — por proveedor

Ninguno de estos caminos se ejecutó: los tres exigen sesión autenticada del owner, que este contexto
no tiene. Se documentan para que el owner las recorra.

### B.1 OpenAI — `KEY-01`

| pantalla | URL | qué se mira |
|---|---|---|
| API keys | `https://platform.openai.com/api-keys` | ¿sigue listada la clave? ¿"Last used" anterior al 2026-10-22? |
| **Audit Logs** | `Organization Settings → Audit Logs` (requiere Admin key + auditoría habilitada) | evento `api_key.deleted` con fecha ≈ 2026-10-22 |
| Usage / Billing | `https://platform.openai.com/usage` · `.../settings/billing/usage` | picos en 2026-04-28 → 2026-10-30 |

**Urgente, y es el motivo de que este documento no se pueda aparcar:** la retención por defecto de
audit logs es **30 días**. La revocación atestada es del **2026-10-22**; el evento se pierde hacia el
**2026-11-21**. Quedan ~22 días. Si la auditoría no estaba habilitada antes del evento, no habrá
registro nunca — en ese caso `AUTHORITATIVE_PROVIDER_EVIDENCE` es inalcanzable y el techo es
`OWNER_ATTESTATION`.

### B.2 DeepSeek — `KEY-02`

| pantalla | URL | qué se mira |
|---|---|---|
| API keys | `https://platform.deepseek.com/api_keys` | presencia/ausencia de la entrada; fecha de creación; último uso |
| Usage / Balance | panel de uso y saldo en el mismo panel | consumo dentro de la ventana |

DeepSeek **no expone API de gestión ni de revocación de claves**: se borra a mano en consola y el
borrado es irreversible. Por tanto la única evidencia posible es la pantalla o una captura de ella.
Nota de precisión: está documentado que **una sola revocación cubre las dos ocurrencias públicas**
(entrada + `AdminPage`), porque es la misma clave.

### B.3 DashScope / Qwen — `KEY-03`

| pantalla | URL | qué se mira |
|---|---|---|
| Key Management | `https://bailian.console.aliyun.com/` → 密钥管理 → API-Key | entrada, fecha de creación, borrado |
| International | `https://modelstudio.console.alibabacloud.com/` → Key Management | idem, si la cuenta es internacional |
| ActionTrail (si hay RAM audit) | consola de Alibaba Cloud | evento de borrado de credencial |

Las claves DashScope son **32 caracteres hex con prefijo `sk-`** (35 en total, consistente con
`KEY-03`). El detector de GitGuardian las reconoce como tipo propio.

### B.4 Clasificación de la evidencia disponible hoy

| clase | estado |
|---|---|
| `AUTHORITATIVE_PROVIDER_EVIDENCE` | **0 de 3** — inalcanzable desde este contexto |
| `OWNER_ATTESTATION` | **3 de 3** — fechada 2026-10-22, no reproducida |
| `INFERRED` | contención del vector público (medida, no inferida) |
| `UNAVAILABLE` | audit logs de los tres, saldo/uso de los tres |

---

## C. Matching sin secreto — y un límite que conviene reconocer

El gate enumera formas de relacionar la credencial histórica con una entrada del dashboard. Una de
ellas **ya no está disponible**, y decirlo evita perder tiempo:

> **El emparejamiento por sufijo o por valor es imposible.** Tras la contención, el plaintext no
> existe en ningún sitio accesible: **0** referencias públicas (medido), **0** en `src/`, **0** en
> `dist/` (133 archivos), **0** en `.env`/`.env.local`. Y ningún proveedor vuelve a mostrar una clave
> completa después de crearla. Nadie —tampoco el owner— puede leer la cola de estas claves hoy.

Quedan tres caminos, en orden de fuerza:

| # | método | fuerza | condición |
|---|---|---|---|
| 1 | evento de borrado (`api_key.deleted` / consola DashScope) con fecha ≈ 2026-10-22 | **AUTHORITATIVE** si existe | auditoría habilitada; ventana de 30 d en OpenAI |
| 2 | ausencia de la entrada en la lista de claves activas + el owner recuerda haberla borrado | OWNER_OBSERVED | captura de pantalla mejor que memoria |
| 3 | "last used" de las claves restantes: ninguna usada después de 2026-10-22 | INFERRED | sólo descarta, no identifica |

**Último recurso, y con condiciones.** Si el owner conservase el valor en un fichero local, podría
calcular en su equipo el prefijo SHA-256 y compararlo con `86157308` / `4e6094ff` / `cc5e7b6d`. Este
gate **prohíbe pegar secretos en la terminal**, así que sólo valdría leerlo desde fichero, sin teclearlo
ni pegarlo, y el único dato que saldría de ahí son 8 caracteres hex. Se marca `OPTIONAL_LOW_PRIORITY`:
con el método 1 o 2 basta.

Si nada de lo anterior es concluyente:

```
MATCH_STATUS = UNVERIFIED
```

**Al owner no se le pide revelar la clave.** En ningún caso.

---

## D. Estado por proveedor

```
PROVIDER = OpenAI
HISTORICAL_KEY = KEY-01
DASHBOARD_ENTRY_FOUND = UNKNOWN
STATUS = UNKNOWN
REVOCATION_TIMESTAMP = UNKNOWN   (atestado 2026-10-22, sin evidencia de proveedor)
LAST_USE = UNKNOWN
POST_REVOCATION_USAGE = UNKNOWN
EVIDENCE_LEVEL = OWNER_ATTESTATION

PROVIDER = DeepSeek
HISTORICAL_KEY = KEY-02
DASHBOARD_ENTRY_FOUND = UNKNOWN
STATUS = UNKNOWN
REVOCATION_TIMESTAMP = UNKNOWN
LAST_USE = UNKNOWN
POST_REVOCATION_USAGE = UNKNOWN
EVIDENCE_LEVEL = OWNER_ATTESTATION

PROVIDER = DashScope / Qwen
HISTORICAL_KEY = KEY-03
DASHBOARD_ENTRY_FOUND = UNKNOWN
STATUS = UNKNOWN
REVOCATION_TIMESTAMP = UNKNOWN
LAST_USE = UNKNOWN
POST_REVOCATION_USAGE = UNKNOWN
EVIDENCE_LEVEL = OWNER_ATTESTATION
```

Los tres bloques son idénticos porque la medición es idéntica: **cero evidencia de proveedor para los
tres**. No es un defecto de la plantilla; es el resultado.

---

## E. Ventana de compromiso

| hito | valor | base |
|---|---|---|
| `FIRST_KNOWN_PUBLIC_EXPOSURE` | **2026-04-28T20:50:16Z** | `Last-Modified` del HTML y del entry del build de abril; `mtime` máximo del caché `.firebase` 2026-04-28T20:49:17Z |
| exposición previa en historial de git | fecha desconocida | el registro de octubre sitúa Qwen en el historial de GitHub; nunca se dató |
| `LAST_PUBLIC_EXPOSURE` | **2026-10-30T15:40** | tombstone desplegado y certificado |
| duración en Firebase | **~184 días** | de lo anterior |

### E.1 Exposición ≠ uso ≠ abuso ≠ facturación

| estado | valor | por qué |
|---|---|---|
| `EXPOSED` | **YES / PROBADO** | el entry del sitio público cargaba los tres literales; medido, con hashes |
| `USED` | **UNKNOWN** | no hay evidencia de uso por terceros. **No se afirma** |
| `ABUSED` | **UNKNOWN** | sin logs de proveedor no se puede distinguir del anterior |
| `BILLED` | **UNKNOWN** | sin acceso a facturación |

Lo único cierto es que estuvieron **legibles** durante ~6 meses en un hostname de Firebase y en
historial de git. Que un bundle esté público no implica que alguien lo encontrara, y este documento no
va a insinuar lo contrario. El daño a asumir es el peor caso, no el observado — pero se nombran por
separado precisamente para no confundirlos.

---

## F. Facturación y uso

Búsqueda en el repo de evidencia local de consumo o anomalía: **0 ficheros**. No hay series de uso,
ni facturas, ni exportaciones de proveedor en el árbol.

```
BILLING_ANOMALY_STATUS = UNKNOWN
POST_REVOCATION_USAGE_ANOMALIES = UNKNOWN
```

Qué mirar, si el owner lo quiere cerrar de verdad: gasto acumulado en **2026-04-28 → 2026-10-30** en
los tres paneles. En DeepSeek y DashScope el consumo sale de **saldo prepago**, así que un abuso
aparecería como saldo consumido sin proyecto que lo justifique. En OpenAI aparecería como uso del
modelo sin correspondencia con el producto.

Cualquier anomalía sería `ANOMALY_REQUIRES_REVIEW`, no prueba de ataque: **no se atribuye consumo a
un tercero sin evidencia**.

---

## G. Cierre del incidente

```
HOSTING_VECTOR_STATUS   = CLOSED
CREDENTIAL_STATUS       = OWNER_ATTESTED_ONLY
PROVIDER_VERIFIED_REVOKED = 0/3
```

La regla de cierre exige `CLOSED` **sólo si** las tres credenciales son `VERIFIED_REVOKED` o
`DELETED`. No lo son — no por contradicción del owner, sino porque **nadie lo ha comprobado**.

```
FINAL_INCIDENT_STATUS = CONTAINED_PENDING_REVOCATION_VERIFICATION
```

### G.1 Un defecto del registro que este gate saca a la luz

Auditando los artefactos del incidente, los que existen en disco **dicen lo contrario de lo que se
recuerda**:

| fichero | fecha | qué afirma |
|---|---|---|
| `AI_CREDENTIAL_REVOCATION_RECEIPT.json` | 2026-10-22 19:26 | `revoked_at = null` para **las cuatro** credenciales |
| `AI_CREDENTIAL_REVOCATION_STATUS.json` | 2026-10-22 18:55 | `revoked = false` · `PENDING_OWNER_DASHBOARD_ACTION` · `incident_contained = false` |
| `AI_INCIDENT_FINAL_STATUS.json` | 2026-10-22 19:28 | `status = PUBLIC_EXPOSURE_CONTAINED` **dos minutos después**, con `authority_note` que reconoce que la revocación es reportada por el owner |

Consecuencias, sin adornos:

1. **Ningún artefacto machine-readable afirma `revoked = true`.** La revocación del 2026-10-22 existe
   como testimonio del owner, recogido en prosa en el recon. En disco sólo hay `false` y `null`.
2. `AI_INCIDENT_FINAL_STATUS.json` declaró contención **cuando era falsa**: el recon midió después
   `INCIDENT_CONTAINED = NO`, con el build de abril sirviendo 200. El campo se escribió 2 minutos
   después de un recibo que decía `revoked_at = null`, y sin medición que lo sostuviera.
3. Cualquiera que lea esos tres ficheros hoy concluye «no revocado, no contenido». Ese es ahora el
   registro operativo, y contradice la realidad (contenido sí, revocado sin verificar).

Esto no invalida la contención —la certificamos hoy— pero sí invalida el expediente. Los ficheros no
se tocan en este gate (`CODE_CHANGED = NO`): se registra la discrepancia para que quien cierre el
incidente la corrija con conocimiento, no por accidente.

---

## H. Preservación forense

Se conserva y **no se toca**:

| artefacto | hash / estado |
|---|---|
| `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_R1.md` | recibo de ejecución |
| `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_PACKET_R1.md` | packet autorizado |
| `V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1.md` | recon |
| `V1_CONTAINMENT_VERIFIER/verify-containment.mjs` | `9b15b34e…d4c59f` |
| `candidate/index.html` · `robots.txt` | `04a4e1c6…` · `9290fec4…` |
| `firebase.tombstone.json` | `d5508032…` |
| fingerprints del build legacy | `75733271…` (identity) · `5fbfe798…` (gzip/ETag) · `4b2c74a7…` · `84e47b9e…` |
| `.firebase/hosting.ZGlzdA.cache` | intacto, 122 entradas, abril |

```
FORENSIC_BUILD_STATUS = EVIDENCE_ONLY_DO_NOT_DEPLOY
```

No se guardan copias nuevas de secretos. **No se vuelve a desplegar el build comprometido**, ni para
«comprobar», ni en staging, ni en un hostname temporal: desplegarlo sería reconstruir el incidente.

---

## I. Handoff de gobernanza (para NARANJA)

```
SEC-FB-HOSTING    = CLOSED / FROZEN_100
SEC-AI-REVOCATION = OPEN — OWNER_ATTESTED, PROVIDER_UNVERIFIED (0/3)
SEC-AI-USAGE      = UNKNOWN (sin evidencia en ninguna dirección)
```

Aislado de `identity`, `public switch`, `photo processor`, `support` y `legal`: no comparte artefactos
ni criterios de cierre con ninguno de ellos.

---

## OWNER_ACTION_REQUIRED = YES

Instrucciones mínimas. Sin secretos, sin capturas que los muestren, sin tocar ninguna clave.

| # | proveedor | pantalla | qué anotar |
|---|---|---|---|
| 1 | OpenAI | `platform.openai.com/api-keys` | ¿aparece la clave? fecha de "last used" |
| 2 | OpenAI | **Org Settings → Audit Logs** — **antes del 2026-11-21** | evento `api_key.deleted` y su fecha |
| 3 | OpenAI | `platform.openai.com/usage` | consumo en 2026-04-28 → 2026-10-30 |
| 4 | DeepSeek | `platform.deepseek.com/api_keys` | ausencia/presencia de la entrada, fecha |
| 5 | DeepSeek | panel de uso/saldo | saldo consumido en la ventana |
| 6 | DashScope | `bailian.console.aliyun.com` → 密钥管理 → API-Key | entrada y fecha de borrado |
| 7 | DashScope | consola de uso | consumo en la ventana |

Con eso basta: **no hace falta enviarme nada sensible**. Basta con responder, por proveedor, a tres
preguntas —¿sigue existiendo la entrada?, ¿cuándo se borró?, ¿hubo uso después del 2026-10-22?— y el
cierre pasa de `OWNER_ATTESTED_ONLY` a `VERIFIED_REVOKED`.

---

## NO MUTATIONS

| campo | valor |
|---|---|
| `FIREBASE_CHANGED` | **NO** |
| `VERCEL_CHANGED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DNS_CHANGED` | **NO** |
| `CODE_CHANGED` | **NO** |
| `DEPLOY` | **NO** |

Único fichero escrito: este informe.

---

## OUTPUT

```
HISTORICAL_KEYS = 3

PUBLIC_REFERENCE_COUNT = 0

HOSTING_VECTOR_STATUS = CLOSED

OPENAI_REVOCATION    = OWNER_ATTESTED
DEEPSEEK_REVOCATION  = OWNER_ATTESTED
DASHSCOPE_REVOCATION = OWNER_ATTESTED

PROVIDER_VERIFIED_REVOKED = 0/3

POST_REVOCATION_USAGE_ANOMALIES = UNKNOWN

FORENSIC_BUILD_STATUS = EVIDENCE_ONLY_DO_NOT_DEPLOY

FIREBASE_CONTAINMENT_FROZEN_100 = YES

FINAL_INCIDENT_STATUS = CONTAINED_PENDING_REVOCATION_VERIFICATION

OWNER_ACTION_REQUIRED = YES

RAW_SECRET_OUTPUT = 0
SECRET_TEST_CALLS = 0

FIREBASE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

**VEREDICTO:** `V1_AI_PROVIDER_REVOCATION_VERIFICATION_AND_INCIDENT_CLOSURE_READY`

Dos cosas que no deben perderse del informe:

1. **Hay una fecha límite.** El evento de borrado de OpenAI se pierde hacia el **2026-11-21** por
   retención de 30 días. Pasada esa fecha, la evidencia autoritativa deja de existir y el techo será
   `OWNER_ATTESTED` para siempre.
2. **El expediente del incidente dice lo contrario de lo que sabemos.** Los JSON del 2026-10-22
   afirman `revoked = false` / `revoked_at = null` y uno declara contención cuando era falsa. Se
   documenta aquí en vez de corregirlo a escondidas.

**STOP.**

---

# ADENDA · pasada de cierre 2026-10-31 — AGENTE 4 VERDE

Este informe ya existía con fecha **2026-10-30**. No se reescribe: se le añade la pasada de hoy, que
**vuelve a medir** todo lo medible del gate y **corrige dos afirmaciones** del cuerpo anterior. Donde
el `OUTPUT` de arriba y esta adenda discrepen, **manda la adenda**.

Evidencia: `V1_AI_PROVIDER_REVOCATION_VERIFICATION_AND_INCIDENT_CLOSURE_PACKET_R1_EVIDENCE/`
(cuatro JSON, ninguno contiene un valor de credencial).

## 1. Resumen ejecutivo

| hecho | estado | base |
|---|---|---|
| Contención de Firebase Hosting | **INTACTA** — 17/17 checks PASS, exit 0, tombstone `04a4e1c6…` 448 B en los dos hosts | medición de hoy, no recuerdo |
| Regresión de la contención | **0** | 17/17 sin cambio de hash servido |
| Artefactos congelados del repositorio | **8/8 preservados** | SHA-256 recalculado hoy |
| Revocación verificada contra proveedor | **0/3** | sin sesión ni credencial de administración |
| Referencias **activas** a credenciales históricas en lo servido | **0** | guard de build + entry canónico 0 literales |
| Bundles legacy con los literales | **ya no se sirven (404)** — nuevo respecto al 2026-10-22 | `GET` sin autenticar, hoy |
| Literal Qwen en historial público de GitHub | **sigue recuperable (200)** | blobs API, hoy |
| Estado del incidente | **`CONTAINED_PENDING_PROVIDER_VERIFICATION`** | 0/3 verificados |

## 2. Estado previo de la contención de Firebase (GREEN-01)

Verificador ejecutado tal cual, sin editar y sin mutar:

```
node V1_CONTAINMENT_VERIFIER/verify-containment.mjs --expect=TOMBSTONE --json
→ exit 0 · verdict PASS · failures [] · 17 checks
```

| host | estado | bytes | SHA-256 | entry JS | literales |
|---|---|---|---|---|---|
| `chat-gay-3016f.web.app` | `TOMBSTONE` 200 | 448 | `04a4e1c6b97c39f2…` | ninguno | 0 |
| `chat-gay-3016f.firebaseapp.com` | `TOMBSTONE` 200 | 448 | `04a4e1c6b97c39f2…` | ninguno | 0 |

- Los 4 bundles legacy (`index-e693f9b3.js`, `AdminPage-ee2b8ac5.js`, `index-bc764c90.js`, `AdminPage-4fc558c7.js`) → **404** en ambos hosts, `text/html`, hash `a5209717…`.
- `/__/auth/handler` → **200**, `ce225ee3bd2a8ad9…` — espacio reservado conservado.
- `CANONICAL_HTML` 200, 21 950 B, entry `index-6af59282.js`, **0** literales `sk-`; `CANONICAL_ENTRY` 200, `application/javascript`, **0** literales.
- `ACTIVE_SECRET_REFERENCES = 0`.

El hash servido es **idéntico** al que certificó la ejecución del 2026-10-30: no hay deriva. **No se tocó Firebase, ni una llamada de escritura.**

## 3. Verificación proveedor por proveedor (GREEN-02 · GREEN-03 · GREEN-04)

| proveedor | clave histórica (prefijo SHA-256) | evidencia de proveedor disponible hoy | llamada a API de proveedor | clave probada | clasificación |
|---|---|---|---|---|---|
| OpenAI | `86157308…` | **ninguna** — sin sesión de owner, sin admin key | 0 | **NO** | **BLOCKED** |
| DeepSeek | `4e6094ff…` | **ninguna** — no publica endpoint de gestión; sólo consola | 0 | **NO** | **BLOCKED** |
| DashScope / Qwen | `cc5e7b6d…` | **ninguna** — gestión sólo en consola; sin credenciales RAM | 0 | **NO** | **BLOCKED** |

Lo único que existe sigue siendo la **atestación del owner del 2026-10-22**, que ya estaba registrada y que este gate **no re-verifica ni contradice**. Clase de evidencia: `OWNER_ATTESTATION`, techo declarado del expediente. `provider_key_id: null` en los tres — no se inventa un id.

No se ha abierto ningún panel, no se ha usado ninguna clave, no se ha ejecutado ningún comando contra un proveedor. La ausencia de acceso **no** se interpreta en ninguna dirección.

## 4. Evidencia y marcas de tiempo (de esta pasada)

| # | medición | método | marca | artefacto |
|---|---|---|---|---|
| 1 | Contención de Firebase | `verify-containment.mjs --expect=TOMBSTONE --json`, sólo `GET` | 2026-10-31T01:05Z | `firebase-containment-2026-10-31.json` |
| 2 | Activos servidos por `chactivo.com` | `GET` sin autenticar a 3 URLs, SHA-256 del cuerpo | 2026-10-31T01:10:21Z | `served-assets-2026-10-31.json` |
| 3 | Artefactos congelados locales | `sha256` de 8 ficheros + `sha256sum -c` del manifiesto | 2026-10-31T01:11:59Z | `frozen-artifacts-2026-10-31.json` |
| 4 | Alcanzabilidad de blobs en GitHub | `GET /git/blobs/{sha}`, cuerpo **cancelado sin leer** | 2026-10-31T01:12:11Z | `github-blob-reachability-2026-10-31.json` |

### 4.1 Corrección nº 1 — los bundles legacy ya no se sirven

| URL | 2026-10-22 (certificado) | **2026-10-31 (medido hoy)** |
|---|---|---|
| `chactivo.com/assets/index-bc764c90.js` | 200, `4504e615…`, con OpenAI + DeepSeek | **404**, 79 B `text/plain` |
| `chactivo.com/assets/AdminPage-4fc558c7.js` | 200, `f5ca3350…`, con DeepSeek | **404**, 79 B `text/plain` |

El despliegue del switch SEO sustituyó el conjunto de activos: los bytes con los literales **ya no son descargables** desde el dominio. Esto **mejora** el estado que certificaba el expediente y no contradice nada de lo anterior: la contención ya se sostenía sin depender de ello.

### 4.2 Corrección nº 2 — el literal Qwen **sí** sigue público en GitHub

El cuerpo anterior (§A, columna «refs públicas hoy» = 0, y §C «el plaintext no existe en ningún sitio accesible») **es falso para `KEY-03`**. Medido hoy con el endpoint correcto:

| blob | contenido | HTTP hoy |
|---|---|---|
| `b3dd9538…` (`documentacion_md/04-auth-usuarios/fix-login-cors-errors.md`) | literal Qwen `cc5e7b6d…` | **200 — recuperable sin credencial** |
| `b7867367…` (`MIGRACION-OPENAI-2025-12-22.md`, commit inalcanzable) | cuarto candidato `7fc743a2…` | **404** |

Trampa del instrumento, registrada para que nadie la repita: un primer sondeo usó `contents?ref=<blob sha>` y devolvió 404 para el blob Qwen. Ese endpoint recibe rama/tag/commit, **no** un SHA de blob. El 404 era del instrumento, no del repositorio. Corregido con `git/blobs/{sha}`.

Consecuencia: el literal Qwen es público **como texto histórico**, y sigue siéndolo porque la contención es la revocación, no el borrado del historial. Reescribir historia está fuera de alcance y **no** lo hace este gate.

## 5. Proveedores bloqueados / no verificables

```
OPENAI         = BLOCKED   (sin sesión de owner; admin key no disponible)
DEEPSEEK       = BLOCKED   (la consola es el único canal; no hay API de gestión)
DASHSCOPE_QWEN = BLOCKED   (consola Alibaba; sin credenciales RAM)
PROVIDERS_VERIFIED = 0/3
```

Regla aplicada al pie de la letra: **la falta de acceso al panel no significa que la clave siga activa**. Se clasifica `BLOCKED`/`UNVERIFIED`; no se infiere `NO` ni `YES`. Tampoco se ejecuta ninguna comprobación de validez enviando una petición.

## 6. Confirmación de redacción de secretos (GREEN-05 / redaction)

| comprobación | resultado |
|---|---|
| Valores de credencial impresos | **0** |
| Valores escritos en el informe o en la evidencia | **0** |
| Llamadas a proveedor con credencial histórica | **0** |
| Claves históricas probadas | **NO** — ninguna, en ningún momento |
| Secretos recuperados de historial de git | **NO** |
| Secretos restaurados desde backup | **NO** |
| Claves nuevas creadas o rotadas | **NO** |
| Salida del chequeo de activos servidos | sólo URL, status, Content-Type, bytes, SHA-256 y **conteo** de formas `sk-` — ningún valor |
| Salida del chequeo de GitHub | sólo código HTTP; cuerpo cancelado sin leer |

`RAW_SECRET_OUTPUT = 0` · `SECRET_TEST_CALLS = 0` · `KEYS_ROTATED = 0`.

## 7. Chequeo de regresión de artefactos congelados

Local, recalculado hoy — **8/8 preservados**:

| artefacto | esperado | hoy |
|---|---|---|
| `V1_CONTAINMENT_VERIFIER/verify-containment.mjs` | `9b15b34e…` | **OK** |
| `candidate/index.html` | `04a4e1c6…` | **OK** |
| `candidate/robots.txt` | `9290fec4…` | **OK** |
| `firebase.tombstone.json` | `d5508032…` | **OK** |
| `MANIFEST.candidate.sha256` | árbol `198d2c36…` | **OK** · `sha256sum -c` → 2/2 OK |
| `.firebase/hosting.ZGlzdA.cache` | 122 entradas, abril | **OK** — 122 líneas, mtime 2026-04-28T20:50:10Z |
| `V1_FIREBASE_HOSTING_CONTAINMENT_EXECUTION_R1.md` | presente, intacto | **OK** |
| `V1_AI_CREDENTIAL_PUBLIC_ASSET_EXPOSURE_RECON_R1.md` | presente, intacto | **OK** |

Servido: **17/17** checks del verificador, 0 fallos, hash del tombstone sin cambio.
`FROZEN_ELEMENTS_PRESERVED = 17/17` (servido) · `8/8` (local) · `FIREBASE_CONTAINMENT_REGRESSION = 0`.

## 8. Decisión de cierre del incidente (GREEN-06)

```
HOSTING_VECTOR_STATUS = CLOSED / FROZEN_100
CREDENTIAL_STATUS     = OWNER_ATTESTED_ONLY
PROVIDERS_VERIFIED    = 0/3
INCIDENT_STATUS       = CONTAINED_PENDING_PROVIDER_VERIFICATION
```

Regla de cierre: `INCIDENT_CLOSED` sólo si las tres aparecen `REVOKED`/`DELETED` con evidencia de proveedor. **No es el caso.** No porque el owner mienta — nadie ha comprobado lo contrario — sino porque **nadie lo ha comprobado**. Se declara contenido y pendiente, que es lo que se puede sostener.

Nota de vocabulario: el cuerpo anterior escribía `CONTAINED_PENDING_REVOCATION_VERIFICATION`; es el mismo estado con otro nombre. Aquí se usa el del gate.

## 9. Acciones restantes del owner

Sin secretos, sin capturas que los muestren.

| # | proveedor | pantalla | qué anotar |
|---|---|---|---|
| 1 | OpenAI | `platform.openai.com/api-keys` | ¿sigue listada? fecha de "last used" |
| 2 | OpenAI | Org Settings → **Audit Logs** — **antes del 2026-11-21** | evento `api_key.deleted` y fecha |
| 3 | OpenAI | `platform.openai.com/usage` | consumo 2026-04-28 → 2026-10-30 |
| 4 | DeepSeek | `platform.deepseek.com/api_keys` | entrada ausente/presente y fecha |
| 5 | DeepSeek | uso/saldo | saldo consumido en la ventana |
| 6 | DashScope | `bailian.console.aliyun.com` → 密钥管理 → API-Key | entrada y fecha de borrado |
| 7 | DashScope | consola de uso | consumo en la ventana |

Con tres respuestas por proveedor —¿existe la entrada?, ¿cuándo se borró?, ¿hubo uso después del 2026-10-22?— el estado pasa de `OWNER_ATTESTED_ONLY` a `VERIFIED_REVOKED`. **La fecha límite del punto 2 sigue viva**: la retención de audit logs de OpenAI es de 30 días y el evento atestado es del 2026-10-22.

## 10. Mutaciones

| campo | valor |
|---|---|
| `FIREBASE_CHANGED` | NO |
| `PRODUCTION_CHANGED` | NO |
| `DNS_CHANGED` / `VERCEL_CHANGED` | NO |
| `CODE_CHANGED` | NO |
| `DEPLOY` | NO |
| `GIT_COMMIT` / `GIT_PUSH` | NO |
| `SECRETS_ROTATED` | NO |
| ficheros escritos por esta pasada | este informe (adenda) + 4 JSON de evidencia |

## 11. OUTPUT

```
OPENAI_REVOCATION_VERIFIED         = BLOCKED
DEEPSEEK_REVOCATION_VERIFIED       = BLOCKED
DASHSCOPE_QWEN_REVOCATION_VERIFIED = BLOCKED

PROVIDERS_VERIFIED = 0/3

ACTIVE_SECRET_REFERENCES = 0

OLD_KEYS_TESTED      = NO
SECRET_VALUES_PRINTED = NO

FIREBASE_CONTAINMENT_STATUS   = FROZEN_100
FIREBASE_CONTAINMENT_REGRESSION = 0
FROZEN_ELEMENTS_PRESERVED      = 17/17
FROZEN_ARTIFACTS_PRESERVED     = 8/8

UNRELATED_FILES_CHANGED = 0

INCIDENT_STATUS      = CONTAINED_PENDING_PROVIDER_VERIFICATION
OWNER_ACTION_REQUIRED = YES

FIREBASE_CHANGED   = NO
PRODUCTION_CHANGED = NO
DEPLOY             = NO

VEREDICTO: V1_AI_PROVIDER_REVOCATION_VERIFICATION_AND_INCIDENT_CLOSURE_PACKET_READY
STOP.
```

Dos cosas para el owner, sin adornos:

1. **La contención sigue de pie, y hoy está mejor**: los bundles con los literales ya devuelven 404 en `chactivo.com`.
2. **La revocación sigue sin verificar, 0/3**, y el literal Qwen **sí** es recuperable del historial público de GitHub. No cambia la clasificación —la contención es la revocación, no el borrado— pero no se puede decir que el texto haya desaparecido. El expediente anterior lo decía; queda corregido aquí.

**STOP.**
