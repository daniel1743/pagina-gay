# V2 · Sesión de autenticación — plan de ejecución QA

**Archivo:** `V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md`
**Gate:** `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1`
**Clase:** `HANDOFF` + `DESIGN_ONLY` · **no ejecutado**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production mutation. NO deploy.**
> Este documento no ha provocado ni una sola petición a QA ni a Production.

---

## §1 · El recorrido completo, tal como lo impone el presente

```
signIn ──► session ──► bearer ──► auth.getState ──► photo runtime
                                                    │
                    legal acceptance ◄──────────────┤
                    onboarding       ◄──────────────┤
                    signOut          ◄──────────────┘
```

El estado de partida es **cero**: `createUnavailablePorts()` responde
`BACKEND_NOT_READY` a las seis operaciones `auth.*` y a las tres `onboarding.*`.
Nada de lo que sigue está implementado. Lo que sigue es el mapa que la
implementación debe respetar para que la certificación sea posible.

Declaración medida de cada operación (`capabilities.json`):

| Operación | Clasificación | `available` | `reasonCode` |
|---|---|---|---|
| `auth.getState` | `AVAILABLE_AFTER_BOUNDED_FIX` | `false` | `BACKEND_NOT_READY` |
| `auth.signIn` | `AVAILABLE_AFTER_BOUNDED_FIX` | `false` | `BACKEND_NOT_READY` |
| `auth.signUp` | `AVAILABLE_AFTER_BOUNDED_FIX` | `false` | `BACKEND_NOT_READY` |
| `auth.signOut` | `AVAILABLE_AFTER_BOUNDED_FIX` | `false` | `BACKEND_NOT_READY` |
| `onboarding.getState` | `NOT_IMPLEMENTED_YET` | `false` | `BACKEND_NOT_READY` |
| `onboarding.acceptPolicyAge` | `NOT_IMPLEMENTED_YET` | `false` | `BACKEND_NOT_READY` |
| `onboarding.complete` | `NOT_IMPLEMENTED_YET` | `false` | `BACKEND_NOT_READY` |

«Backend no listo» no es una etiqueta perezosa: el backend **sí** tiene
`onboarding_accept_policy_age` y `onboarding_complete` probados en local
(27/27 y 91/91). Lo que falta es el **cliente**: adaptador, configuración de
Auth y certificación del `Result`. La etiqueta nombra al eslabón que falta, no al
trabajo ya hecho.

---

## §2 · Los ocho eslabones

### 2.1 · `signIn`

- **Transporte:** `POST {supabaseUrl}/auth/v1/token?grant_type=password` con
  `apikey: <anon>` y `{ email, password }`.
- **Respuesta relevante:** `access_token` (JWT), `refresh_token`, `expires_in`,
  `user.id`.
- **Mapeo exigido:** `auth.signIn` devuelve `AuthSession`, **no** el token. Lo
  dice el propio contrato:

  > `// Tokens belong to the Auth adapter, never to a view model.` — `models.ts`

  El token vive en el adaptador y sólo el adaptador lo usa.
- **Fallos:** credenciales inválidas → `INVALID_INPUT`; email sin confirmar →
  la sesión existe pero `status='bootstrap'` con
  `onboarding.stage='auth_confirmation'`. No es un error de login.

### 2.2 · `session` y su almacenamiento — un aviso importante

`@supabase/supabase-js` **por defecto persiste la sesión en `localStorage`** bajo
la clave `sb-<ref>-auth-token`, y `autoRefreshToken` viene activado.

Eso choca de frente con una medición ya certificada del proyecto:
**`ESSENTIAL_ONLY`: 0 cookies, 0 `localStorage`**. Si el adaptador se crea con la
configuración por defecto, esa medición deja de ser cierta en el primer login, y
nadie lo notará porque el test mide el estado **antes** de autenticar.

Decisión exigida (no se toma aquí, se propone):

```ts
createClient(url, anonKey, {
  auth: {
    persistSession: false,        // el adaptador es dueño de la sesión
    autoRefreshToken: true,
    detectSessionInUrl: false,    // el callback se maneja aparte
    storageKey: undefined,
  },
})
```

Con `persistSession: false`, recargar la página cierra la sesión del cliente
(habrá que volver a entrar). Es una consecuencia real y hay que decirla en voz
alta: **seguridad frente a conveniencia**. Si el owner prefiere persistencia,
entonces la medición `ESSENTIAL_ONLY` debe revisarse y declararse, no ignorarse.

### 2.3 · `bearer`

```
Authorization: Bearer <access_token>
apikey: <anon>
```

- Es la **única** forma en que `auth.uid()` se puebla: PostgREST pone el `sub`
  del JWT en `request.jwt.claim.sub`, y las funciones `security definer` leen
  `auth.uid()`.
- Un token de `service_role` no tiene `sub` → `auth.uid()` nulo → **toda** RPC
  responde `42501 FORBIDDEN`. Es exactamente lo que queremos que siga pasando.
- El bearer nunca sale de `src/contracts/`, nunca entra en un `AuthSession`,
  nunca se pasa como parámetro de operación.

### 2.4 · `auth.getState`

Es el eslabón que traduce backend a vista. Propuesta de mapeo, con la fuente
real de cada campo:

| `AuthSession.status` | Cuándo | De dónde sale |
|---|---|---|
| `loading` | primera llamada en curso | estado local del adaptador |
| `signed_out` | no hay sesión | ausencia de token |
| `anonymous_denied` | sesión con `is_guest = true` | `profiles.is_guest` |
| `bootstrap` | sesión sin onboarding completo | `onboarding_get_state().stage != 'complete'` |
| `eligible` | `is_eligible(auth.uid()) = true` | RPC `is_eligible` |
| `error` | la comprobación falló | `Failure` del transporte |

- `ownProfileId` = `auth.uid()`. **Nunca** un id recibido del cliente.
- `scopeRevision` = el de `AppProvider`. Cuando cambia la identidad, el
  `AppProvider` ya hace `bumpScope()` (`runtime.tsx:75-80`), y toda lectura en
  vuelo responde `SESSION_CHANGED` por `runScoped`. Ese mecanismo **ya existe y
  ya está probado**; el adaptador no debe inventar otro.
- `onboarding` se rellena con `onboarding_get_state()`, que ya devuelve
  `stage`, `requirements`, `photoVersion`, `canComplete`, `canRetry`.

### 2.5 · `photo runtime`

```ts
// un único punto de escritura, en el adaptador de auth
setPhotoRuntimeAccessToken(session?.accessToken ?? null);
```

Detalle completo en `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md` §6.
Resumen de las cuatro reglas: sólo desde la sesión real; `null` en `signOut` y
en cambio de actor **antes** del `bumpScope`; nunca `localStorage`; nunca un
fixture en la composición de Production.

Con esto, `photo.readBlurred` y `photo.readOriginal` —hoy
`CERTIFIED_AVAILABLE` con `available:true` y **0 llamadores** del setter— dejan
de responder `AUTH_REQUIRED` para siempre.

### 2.6 · `legal acceptance`

Dos caminos que deben converger, no dos verdades:

| Camino | RPC | Escribe |
|---|---|---|
| onboarding canónico | `onboarding_accept_policy_age(age_rule_version, age_attestation, norms_version, client_mutation_id)` | `onboarding_policy_receipts` (proyección) |
| aceptación legal | `legal_accept_document(...)` (`V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql`) | `legal_acceptances` (historial) |

El lector de elegibilidad sigue siendo `onboarding_policy_receipts`; el historial
es la evidencia. Un cliente que llame sólo al segundo no completa el primero, y
`is_eligible()` seguirá en `false`. **Ambos, en la misma sesión, con el mismo
`clientMutationId` estable en el reintento.**

### 2.7 · `onboarding`

`onboarding.complete({ expectedPhotoVersion, clientMutationId })`. Si la foto
cambió entre la vista y el envío, el backend responde con la versión esperada —
el cliente no debe reintentar con la versión vieja, debe recargar estado.

**Bloqueo conocido y no inventado:** la exigencia `photo` necesita una fila
`profile_photo_versions` en `ready`, y `photo.beginUpload/upload/activate` son
`NOT_IMPLEMENTED_YET`. Con sesión perfecta, el onboarding **no se puede
completar**. Está registrado como `ONBOARDING_GATE = GAP`.

### 2.8 · `signOut`

- `POST /auth/v1/logout` con el bearer → **revoca el refresh token**.
- El **access token sigue siendo válido hasta su `exp`**. PostgREST verifica
  firma y expiración, no consulta una lista de revocación. Es decir:

  > `AUTH_SIGNOUT_INVALIDATION = EVENTUAL`

  Ya estaba declarado así en `V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md`, y este
  gate lo confirma. No se maquilla.
- En el cliente: `setPhotoRuntimeAccessToken(null)`, limpiar estado, **después**
  `bumpScope()`. Al revés, una lectura en vuelo con el scope nuevo llevaría el
  token viejo.

---

## §3 · Expiración y refresco

| Pregunta | Respuesta |
|---|---|
| Duración del access token | la del proyecto Supabase; por defecto **3600 s** |
| Cómo se refresca | `POST /auth/v1/token?grant_type=refresh_token` |
| Rotación | sí: el refresh usado queda invalidado y se emite uno nuevo |
| Quién refresca | el adaptador (`autoRefreshToken: true`) o el cliente en cada 401 |
| Qué pasa si falla el refresco | `signed_out`; no se reintenta en bucle |
| Token vencido en una RPC | respuesta de PostgREST sin identidad → `AUTH_REQUIRED`, indistinguible de «sin sesión» |

Consecuencia de diseño: **un `AUTH_REQUIRED` en una llamada autenticada debe
disparar un refresco y un reintento único**, no un mensaje al usuario. Si
después del refresco sigue en `AUTH_REQUIRED`, entonces sí es `signed_out`.

---

## §4 · Multi-pestaña

| Escenario | Con `persistSession: false` (propuesto) | Con persistencia (por defecto) |
|---|---|---|
| Pestaña B abierta tras login en A | sesión independiente: B pide login | sesión compartida vía `localStorage` |
| Logout en A | B sigue con su token hasta `exp` | evento `storage` → B se entera (eventual) |
| Refresco simultáneo en A y B | no hay carrera: sesiones separadas | **carrera de rotación**: el segundo refresco puede invalidar al primero |
| Datos entre actores | aislados por construcción | depende de que el evento llegue |

El modo persistente introduce una carrera de rotación real: dos pestañas
refrescando a la vez pueden dejar una con un refresh ya usado. Por eso la
recomendación es `persistSession: false` — no por preferencia, sino porque el
modo persistente añade un fallo que hoy no podemos probar en QA.

---

## §5 · `AUTH_REQUIRED`, por dentro

| Situación | Qué devuelve el servidor | Qué ve el cliente |
|---|---|---|
| sin cabecera `Authorization` | PostgREST sin rol → `42501` | `AUTH_REQUIRED` |
| bearer con `sub` nulo (`service_role`) | `auth.uid()` nulo → `42501` | `AUTH_REQUIRED` (correcto: no se distingue) |
| bearer vencido | `401` de PostgREST | `AUTH_REQUIRED` → refrescar y reintentar |
| bearer válido, usuario sin onboarding | RPC responde datos; `is_eligible=false` | `ONBOARDING_REQUIRED`, **no** `AUTH_REQUIRED` |
| bearer válido, restringido por sanción | `is_eligible=false` | `FORBIDDEN` / `BLOCKED` según la operación |

La distinción importa: mezclar «restringido» con «sin sesión» haría que una
persona sancionada viera la pantalla de login y volviera a entrar en bucle.

---

## §6 · Criterios de certificación (cuando se pueda ejecutar)

| # | Prueba | Exigido |
|---|---|---|
| A1 | `signIn` con credenciales válidas | `AuthSession` sin token en el modelo |
| A2 | token de la sesión llega al adaptador de foto | `photo.readBlurred` devuelve bytes, no `AUTH_REQUIRED` |
| A3 | `signIn` con contraseña errónea | `INVALID_INPUT`, sin sesión residual |
| A4 | email sin confirmar | `bootstrap` + `onboarding.stage='auth_confirmation'` |
| A5 | `is_eligible` verdadero sólo con onboarding + legal + foto | `status='eligible'` |
| A6 | sanción activa | `is_eligible=false`, `status` distinto de `signed_out` |
| A7 | token vencido | refresco + reintento único + éxito |
| A8 | `signOut` | `setPhotoRuntimeAccessToken(null)`, scope bumpeado, estado vacío |
| A9 | logout y reutilizar el access viejo antes de `exp` | **sigue funcionando** — documentado como `EVENTUAL`, no como PASS de revocación |
| A10 | cambio de actor | ninguna lectura del actor anterior llega a la vista (`SESSION_CHANGED`) |
| A11 | segunda pestaña | comportamiento declarado en §4, medido, no supuesto |
| A12 | `localStorage` tras login y logout | **0 claves** (o la desviación declarada y aprobada) |

A9 y A12 son las dos que suelen escribirse mal: A9 no puede marcarse PASS porque
el token viejo funcione; A12 no puede omitirse porque el default del SDK lo
rompe.

---

## §7 · Qué impide certificar hoy

```
AUTH_SESSION_QA_CERTIFIABLE = NO
```

Por cuatro motivos, cada uno medido y ninguno de diseño pendiente:

1. **El cliente no puede apuntar a QA.** `runtime.ts:107-116` compara el ref
   contra una constante de Production
   (`V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md` §1).
2. **No hay adaptador de auth.** `createUnavailablePorts()` responde
   `BACKEND_NOT_READY` a las seis operaciones `auth.*`.
3. **No hay usuarios de prueba en QA.** Crear identidades exige `createUser` con
   `service_role`, que **sólo el owner** puede autorizar (no hay canal SQL de QA
   desde esta máquina).
4. **`onboarding.complete` es inalcanzable** sin productor de foto
   (`ONBOARDING_GATE = GAP`), así que el estado `eligible` no se puede alcanzar
   en una cuenta nueva.

Nada de esto se resuelve escribiendo más documentos. Se resuelve implementando
§2-§4 y volviendo a este plan como lista de ejecución.
