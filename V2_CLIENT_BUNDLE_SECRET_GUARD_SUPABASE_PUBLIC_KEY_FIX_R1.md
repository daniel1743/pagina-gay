# `V2_CLIENT_BUNDLE_SECRET_GUARD_SUPABASE_PUBLIC_KEY_FIX_R1`

**Fecha:** 2026-10-29
**Rol:** AGENTE 2 MORADO — SECURITY / BUILD GUARDS / AUTH COMPATIBILITY
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Frontend canónico:** `v2-integration/approved`
**Modo:** `LOCAL IMPLEMENTATION / SECURITY GUARD FIX ONLY`

**Alcance ejecutado:** se editó **un solo archivo de prueba**
(`src/test/assistant-server-truth-guards.test.ts`). Cero código de producción,
cero SQL, cero mutación de QA, cero Production, cero deploy, cero promoción de
capacidades, cero auth remota.

---

## 0. Veredicto en una tabla

| Medida | Antes (Gate H) | Ahora |
|---|---|---|
| Guarda del asistente | 1 de 37 en rojo | **38/38 en verde** |
| Suite completa | 808/809 | **810/810** |
| Negativos del gate §C detectados | **3 de 9** | **9 de 9** |
| Formas legítimas permitidas | 1 de 3 | **5 de 5** |
| Typecheck | 0 | **0** |
| Build Production | 0 | **0** |
| Archivos de cliente escaneados | 214 | **214** |

Lo que cambió no es «relajar la guarda»: es **sustituir una regla que no
discriminaba por una que sí**. La regla vieja dejaba pasar seis formas de
secreto real y rechazaba dos formas legítimas.

---

## 1. §A — Auditoría de la guarda actual

**Ubicación:** `src/test/assistant-server-truth-guards.test.ts`, bloque
`SUPERFICIE — sin clave de proveedor en el cliente`, prueba
`14_el_cliente_no_nombra_proveedores_ni_claves` (línea 759 en el original
preservado).

```ts
const offenders = files.filter((path) => {
  const source = readFileSync(path, 'utf8');
  return /openai|anthropic|deepseek|api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i.test(source);
});
```

**Qué protege.** La frontera servidor/cliente del asistente conversacional: el
paquete del landing (`V2_LANDING_CONVERSATIONAL_AI_SERVER_TRUTH_GUARDS_R1`)
prohíbe que un nombre de proveedor de IA o un nombre de clave de proveedor
aparezca en cualquier archivo que pueda acabar en el bundle. Barre
`src/**/*.{ts,tsx}` excluyendo `server/` y `test/` — hoy **214 archivos**.

**Por qué produce falso positivo.** La regla `api[_-]?key` con `/i` casa con la
cadena literal `apikey`, que es el **nombre de la cabecera** que GoTrue exige en
cada petición (`supabase-auth-session.ts:266`). Y la regla
`VITE_[A-Z_]*(KEY|SECRET|TOKEN)` casa con `VITE_SUPABASE_ANON_KEY`, que el
manifiesto congelado (`src/contracts/environment-manifest.json`) declara
explícitamente `kind: "public-client-key"` — una clave **pública por
arquitectura**, no un secreto. Ninguna de las dos es material de clave: la anon
key viaja al navegador en cualquier despliegue de Supabase por diseño.

**Qué no debía relajarse — y qué resultó estar mal medido.** El gate §C pide que
nueve negativos sigan fallando. Medido contra la regla original, **seis de los
nueve ya pasaban en verde** (es decir, la guarda **no** los detectaba):

| Negativo §C | Regla original |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | **no detectado** |
| `VITE_SUPABASE_SERVICE_ROLE_KEY` | detectado |
| `PRIVATE_API_KEY` | detectado |
| `API_SECRET` | **no detectado** |
| `ACCESS_TOKEN` | **no detectado** |
| `REFRESH_TOKEN` | **no detectado** |
| JWT real `eyJ…` | **no detectado** |
| `Authorization: Bearer <token>` | **no detectado** |
| VALOR de la anon key pegado como literal | detectado (por accidente: por la cabecera) |

La regla vieja solo miraba **nombres** `VITE_*` y la subcadena `api_key`. El
único JWT y el único bearer que podía ver eran los que además llevasen la
palabra `apikey` al lado.

---

## 2. §B — Solución aplicada

**Estrategia A, reforzada.** Se sanean del texto **dos literales exactos** y se
endurece el resto con patrones nuevos:

```ts
const PUBLIC_CLIENT_KEY_NAMES = ['VITE_SUPABASE_ANON_KEY'] as const;
const PUBLIC_CLIENT_KEY_HEADER = /\bapikey\b/gi;
const PUBLIC_KEY_LITERAL_VALUE = /\bapikey["']?\s*[:=]\s*["'`][^"'`]{16,}/i;

const CLIENT_SECRET_PATTERNS = [
  ['proveedor', /openai|anthropic|deepseek/i],
  ['clave-de-proveedor', /api[_-]?key/i],
  ['variable-de-entorno', /VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i],
  ['service-role', /service_role/i],
  ['identificador-secreto', /\b(?:ACCESS|REFRESH|PRIVATE|API|CLIENT|SUPABASE)[A-Z0-9_]*(?:KEY|SECRET|TOKEN)\b/],
  ['jwt', /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/],
  ['bearer-pegado', /\bBearer\s+[A-Za-z0-9._-]{20,}/],
];
```

**Por qué no la estrategia B literal.** «Allowlist acotada» sin más habría
significado **borrar** `VITE_[A-Z_]*(KEY|SECRET|TOKEN)` o hacerla condicional, y
con eso se pierde la única regla que hoy detecta `VITE_*_SECRET` de cualquier
otro proveedor. En su lugar, la excepción se aplica **saneando el texto** (el
nombre exacto desaparece antes de buscar) y la regla se conserva intacta para
todo lo demás. La excepción **no** alcanza a `*KEY`, `*TOKEN` ni `*SECRET`
genéricos: los nuevos patrones los buscan en mayúsculas y con prefijo conocido.

**Por qué la excepción es exacta y no difusa:**

- `VITE_SUPABASE_ANON_KEY` se elimina como **cadena completa**; `VITE_SUPABASE_SERVICE_ROLE_KEY` no la contiene y sigue disparando.
- `apikey` se elimina como **palabra** (`\b…\b`, insensible a mayúsculas); `API_KEY` no es la palabra `apikey` (lleva guion bajo en medio) y sigue disparando.
- El **valor** pegado bajo la cabecera sigue prohibido: `publicKeyLiteralValue` lo detecta aunque el nombre se haya saneado, y el patrón `jwt` lo vuelve a detectar por el material.
- `identificador-secreto` es **sensible a mayúsculas** a propósito: `refreshToken` (campo camelCase del adaptador, no material) pasa; `REFRESH_TOKEN` (nombre de variable de entorno) no.

---

## 3. §C — Negativos obligatorios, medidos

Ejecutado con la lógica exacta del test (`clientSecretFindings`):

| Debe seguir fallando | Resultado | Motivos |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | **BLOQUEADO** | `service-role`, `identificador-secreto` |
| `VITE_SUPABASE_SERVICE_ROLE_KEY` | **BLOQUEADO** | `variable-de-entorno`, `service-role` |
| `PRIVATE_API_KEY` | **BLOQUEADO** | `clave-de-proveedor`, `identificador-secreto` |
| `API_SECRET` | **BLOQUEADO** | `identificador-secreto` |
| `ACCESS_TOKEN` | **BLOQUEADO** | `identificador-secreto` |
| `REFRESH_TOKEN` | **BLOQUEADO** | `identificador-secreto` |
| JWT real `eyJ…` | **BLOQUEADO** | `jwt` |
| `Authorization: Bearer <token real>` | **BLOQUEADO** | `jwt`, `bearer-pegado` |
| Valor de la anon key hardcodeado | **BLOQUEADO** | `clave-publica-pegada`, `jwt` |

**9/9.** Los nueve están codificados en la prueba nueva
`14a_la_guarda_distingue_la_clave_publica_de_un_secreto`, así que la regresión
futura se detecta sola.

Además del test sintético, se midió contra el sistema de archivos real con dos
contrafactuales (archivo de cliente creado, medido y borrado):

```
src/v2/__scratch-guard-probe.ts: service-role
src/v2/__scratch-guard-probe.ts: variable-de-entorno, service-role, identificador-secreto
```

En ambos casos `14_el_cliente_no_nombra_proveedores_ni_claves` falló como
debía; el probe se eliminó y el árbol quedó limpio.

---

## 4. §D — Positivos permitidos

| Debe permitirse | Resultado |
|---|---|
| `VITE_SUPABASE_ANON_KEY` desde `import.meta.env` | **PERMITIDO** |
| Cabecera `apikey: anonKey` | **PERMITIDO** |
| Cabecera real del adaptador `{ apikey: anonKey, 'content-type': … }` | **PERMITIDO** |
| `` `Bearer ${init.bearer}` `` | **PERMITIDO** |
| `` `Bearer ${token}` `` (photo-ports) | **PERMITIDO** |

**5/5.** La condición del gate — «no haya material real hardcodeado» — se
verifica aparte: el valor pegado se bloquea por dos vías (§C, última fila).

---

## 5. §E — Reejecución

| Paso | Comando | Resultado |
|---|---|---|
| 1. Guarda específica | `vitest run src/test/assistant-server-truth-guards.test.ts` | **38/38** |
| 2. Suite del adaptador de auth | `vitest run src/test/auth-session-adapter.test.ts` | **39/39** |
| 3. Suite de guardas del servidor | incluida en el archivo del paso 1 | **38/38** |
| 4. Suite completa | `vitest run` | **810/810**, 61 archivos |
| 5. Typecheck | `tsgo --noEmit` | **exit 0** |
| 6. Build Production | `vite build` | **exit 0** |
| 7. Scan de bundle | `grep` sobre `.output/public` | ver abajo |

**Scan del bundle (`.output/public`):**

- `eyJ` → **0 archivos**. Cero JWTs reales.
- `SERVICE_ROLE` → **0**. Ningún nombre de variable privilegiada.
- `service_role` → **1** archivo (`assets/runtime-*.js`), y es la **prosa de evidencia** de una capacidad: *«Private original bucket read by the service_role only; … »*. No es material de clave. Es la misma ocurrencia ya medida en el Gate H.
- `apikey` → **1** archivo (el mismo `runtime`), como **nombre de cabecera** del adaptador. Es el uso legítimo que este gate autoriza.
- `VITE_SUPABASE_ANON_KEY` → **0** literales: el nombre se sustituye en build (`import.meta.env`), como el resto de `VITE_*`.

**Diff contra el original preservado** (`v2-integration/preserved/landing-conversational-ai-server-truth-guards-r1-20261029/…`): **un solo hunk**, +75/−4 líneas, únicamente el bloque `SUPERFICIE`. Nada más del archivo se movió — ni un import, ni otra prueba.

`src/test/assistant-server-truth-guards.test.ts` — 879 líneas,
`sha256 a671438f6a763317b95bfb85f5ef61ee1f9548e8f319fe5c70d7757b45b02a4c`.

---

## 6. Lo que NO se tocó

| Objeto | Estado |
|---|---|
| `src/v2/auth/**` (adaptador, caja, puertos) | **intacto** — no hizo falta |
| `src/contracts/**` (contrato congelado `2.0.0-design.2`) | **intacto** |
| Verdad de producto del asistente (`src/server/assistant/**`, `src/proposals/**`) | **intacto** |
| `capabilities.json` / promoción de capacidades | **intacto**: 0 capacidades promovidas |
| Proveedores de IA | **no conectados** |
| Usuarios de QA | **ninguno creado** |
| SQL remoto / QA / Production | **no ejecutado / no tocado** |
| Deploy | **no** |
| Paquete preservado de Gate F | **leído, no editado** (su copia conserva la regla vieja como registro histórico) |

---

## 7. Riesgos y límites (declarados, no supuestos)

- **R1 — La excepción existe sólo en la prueba.** La guarda es un test, no un plugin de build. Si mañana se elimina la prueba, la protección desaparece con ella; ya era así antes.
- **R2 — Saneamiento de `apikey` y material.** Al retirar la palabra, un valor pegado bajo esa cabecera se detecta por `clave-publica-pegada` y por `jwt`. Un valor de alta entropía **sin** forma de JWT y con nombre inocuo no se detecta — igual que antes; esa clase la cubre el escaneo de bundle (`eyJ` = 0), no el escaneo de fuentes.
- **R3 — `service_role` en prosa.** Hoy hay 0 ocurrencias en archivos de cliente. Si alguien escribe un comentario que mencione el literal, la prueba falla. Se acepta: en código de cliente esa palabra es una señal, y el arreglo es cambiar el comentario, no la guarda.
- **R4 — `identificador-secreto` sensible a mayúsculas.** `const secret = '…'` en minúsculas no se detecta. No es una regresión: la regla vieja tampoco lo detectaba.
- **R5 — Este gate no certifica auth.** Desbloquea el Gate H (la suite volvió a verde) pero `AUTH_REAL_E2E` sigue en `GAP`: no hay usuario de QA ni sesión remota medida.

---

## 8. OUTPUT

```
CLIENT_BUNDLE_SECRET_GUARD = PASS
SUPABASE_ANON_PUBLIC_KEY_ALLOWED = YES
SERVICE_ROLE_STILL_BLOCKED = YES
HARDCODED_USER_TOKEN_STILL_BLOCKED = YES
REAL_JWT_MATERIAL_STILL_BLOCKED = YES
AUTH_ADAPTER_SUITE = PASS
ASSISTANT_GUARD_SUITE = PASS
FULL_SUITE = PASS
TYPECHECK = PASS
BUILD = PASS
REMOTE_SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

**Números exactos:** guarda 38/38 · adaptador 39/39 · suite completa 810/810 (61 archivos) · typecheck exit 0 · build exit 0 · bundle con 0 `eyJ` y 0 `SERVICE_ROLE`.

---

## 9. Veredicto

**`V2_CLIENT_BUNDLE_SECRET_GUARD_SUPABASE_PUBLIC_KEY_FIX_READY`**

La guarda ya distingue una clave pública declarada por el contrato de un
secreto, y en el mismo movimiento **detecta seis negativos que antes no
detectaba**. El Gate H deja de estar bloqueado por esta prueba.

**STOP.**
