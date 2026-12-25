# V2_P0_PHOTO_PRIVACY_REVEAL_FRONTEND_RUNTIME_ACTIVATION_R1

**Agente 1 CIAN — Frontend V2 / UX / Accesibilidad / Integración de capacidades**
Fecha: 2026-10-29 · Base: `v2-integration/approved` (frontend canónico)
Estado aceptado de partida: `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED` + `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_QA_CERTIFIED`

## Veredicto

```
V2_P0_PHOTO_PRIVACY_REVEAL_FRONTEND_RUNTIME_READY
```

`READY` con **una dependencia externa declarada**: la UI está conectada, corregida y probada
contra el runtime certificado, pero **hoy ninguna persona recibe bytes** porque no existe
puente de sesión (`SESSION_BEARER_BRIDGE = BLOCKED`). El sistema falla cerrado, no finge.

| Flag | Estado |
|---|---|
| `PHOTO_READ_BLURRED_CAPABILITY` | **CERTIFIED_AVAILABLE** (promovida en `src/contracts/capabilities.json`) |
| `PHOTO_READ_ORIGINAL_CAPABILITY` | **CERTIFIED_AVAILABLE** (promovida) |
| `SELF_ORIGINAL_UI` | **IMPLEMENTED** (`D-PHOTO-SELF-01`, sin grant artificial) |
| `SESSION_BEARER_BRIDGE` | **BLOCKED** — no hay adaptador de autenticación; fail-closed intacto |
| `INVALIDATED_STATE_UI` | **IMPLEMENTED** (7 estados, causa no inventada); la lista sigue sin certificar |
| `BUILD` | **PASS** — `vite build` exit 0, sin `service_role` en el bundle cliente |
| `FULL_SUITE` | **643/643 PASS** (54 archivos, 0 FAIL) |

`PRODUCTION_CHANGED = NO`. `DEPLOY = NO`. `SQL = NO`. `SUPABASE_MUTATION = NO`. `FIREBASE = NO`.

---

## 1. §1 — Auditoría y promoción de capacidades

### 1.1 Lo medido antes de tocar nada

`src/contracts/capabilities.json` (contrato `2.0.0-design.2`, `capabilitiesRevision
r7-design2-20261022.1`): **102 features, 0 `CERTIFIED_AVAILABLE`**. Las dos lecturas de foto
estaban en el mismo estado que el resto del grupo `photo`:

```
"operation": "photo.readBlurred" | "photo.readOriginal"
"classification": "NOT_IMPLEMENTED_YET", "available": false,
"reasonCode": "BACKEND_NOT_READY", "evidence": null,
"missing": "No physical processing/version/variants/reveal domain or authenticated byte port certified"
```

La evidencia aceptada del gate anterior sí satisface esos requisitos: los dos bytes existen,
están certificados en QA (`lbabocnkvdxjuddbaarn`) y el endpoint nunca expone `service_role`,
bucket ni ruta.

### 1.2 Lo cambiado — exactamente dos entradas

| Operación | Antes | Después |
|---|---|---|
| `photo.readBlurred` | `NOT_IMPLEMENTED_YET` / `false` / `evidence:null` | `CERTIFIED_AVAILABLE` / `true` / `reasonCode:null` / evidencia |
| `photo.readOriginal` | `NOT_IMPLEMENTED_YET` / `false` / `evidence:null` | `CERTIFIED_AVAILABLE` / `true` / `reasonCode:null` / evidencia |

La evidencia registrada en el manifiesto nombra el informe aceptado y sus secciones:

- `photo.readBlurred` → `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1.md` §5 T1-T2 (§9):
  15/15 en vivo sobre el handler real, 8/8 de composición; el blur llega por `GET /api/photo/blur`
  con la identidad del bearer y **nada firmado llega al navegador**.
- `photo.readOriginal` → mismo informe §5 T3-T13 (T4 concesión, T9 foto propia `D-PHOTO-SELF-01`,
  T11 revoke, T12 bloqueo, T14 reemplazo) y §9: cada petición externa re-ejecuta
  `photo_authorize_original`, el dueño lee la propia versión sin reveal y `Range` se reenvía.

**No se certificó ninguna otra operación `photo.*`.** Estado resultante del manifiesto:

```
total: 102 · CERTIFIED_AVAILABLE: 2 · NOT_IMPLEMENTED_YET: 32
AVAILABLE_AFTER_BOUNDED_FIX: 53 · NOT_NEEDED_V2: 15
```

`photo.requestReveal`, `photo.respondReveal`, `photo.cancelReveal`, `photo.revokeReveal`,
`photo.listRevealRequests`, `photo.beginUpload/upload/activate/cancel/getOperation/getRules`
siguen `NOT_IMPLEMENTED_YET`.

### 1.3 Consecuencia inmediata en la composición

`gatePorts` (`src/v2/availability.ts:84`) deja pasar las dos operaciones y el adaptador real
—`attachPhotoRuntimePorts`, ya montado en `src/v2/runtime.tsx:22`— recibe la llamada. Ese
adaptador **corta antes de la red** cuando no hay token de sesión (`src/v2/photo-ports.ts`):
`AUTH_REQUIRED`, cero `fetch`. La certificación de la capacidad no relajó nada del resto: se
midió en `src/test/revision4.test.tsx` con el objeto `ports` real.

---

## 2. §2 — Auditoría de sesión y bearer (bloqueo exacto)

La cadena que separa la UI de los bytes tiene cuatro eslabones y **el tercero no existe**:

| # | Eslabón | Estado real medido |
|---|---|---|
| 1 | `AuthSession` en `src/contracts/models.ts` | Definido. «Tokens belong to the Auth adapter, never to a view model». |
| 2 | `auth.getState` en el manifiesto | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, `BACKEND_NOT_READY` |
| 3 | Adaptador de autenticación que obtenga el bearer | **No existe**: `grep -rn "setPhotoRuntimeAccessToken(" src` → 0 llamadas |
| 4 | Puente al adaptador de foto (`src/v2/photo-ports.ts:25`) | Implementado y correcto: lee el token y, sin él, `AUTH_REQUIRED` sin red |

Qué pasa hoy, en orden:

1. `useOpRaw('auth.getState')` (`src/v2/runtime.tsx:73`) atraviesa `gatePorts` y recibe
   `BACKEND_NOT_READY`. La sesión nunca llega a `eligible`.
2. `setPhotoRuntimeAccessToken` no tiene llamadores: el token del módulo
   (`photoRuntimeAccessToken()`) es siempre `null`.
3. `photo.readBlurred` / `photo.readOriginal` **sí pasan** el gate y llegan al adaptador, que
   devuelve `AUTH_REQUIRED` con **0 peticiones de red**.
4. `ResourceView.failureView('AUTH_REQUIRED')` (`src/components/v2/ResourceView.tsx:27`) pinta
   «Necesitas una cuenta para entrar» con salida real a `/crear-cuenta`.

Decisiones respetadas al pie de la letra:

- **No se inventó identidad.** No hay uid de query, ni `service_role` en el cliente, ni una
  identidad fabricada para la demo.
- **No se tocó `src/contracts/`** para habilitar la sesión (propiedad de ingeniería, AGENTS.md).
- **Fail-closed intacto**: sin sesión, la UI muestra el panel de entrada; nunca hay bytes.

Lo que hace falta para cerrar el eslabón (handoff a ingeniería, fuera de este gate):

1. Adaptador real de `auth.getState` + `auth.signIn/signUp/signOut` certificados.
2. Una llamada a `setPhotoRuntimeAccessToken(session.access_token)` cuando el recurso de sesión
   pase a `eligible`, y `setPhotoRuntimeAccessToken(null)` en `signed_out`/`error`/`SESSION_CHANGED`.
   Con el contrato actual la firma ya existe; no hay que cambiar el adaptador de foto.
3. El gate de capacidad **no** debe usarse como sustituto: sigue siendo `gatePorts` quien decide,
   y `auth.getState` tiene que estar certificado antes.

---

## 3. §3 — `D-PHOTO-SELF-01`: el dueño abre su propia foto sin grant

### 3.1 El defecto

El dominio emite para la foto propia `{ revealState: 'none', canOpenOriginal: true,
canRequestReveal: false }` (`photo_operation_vm`). El componente exigía
`revealState === 'granted'` en tres sitios (`PhotoPresentation.tsx:40,52,55`), así que el dueño
veía «Foto privada» y **no podía abrir nunca** su propia foto.

### 3.2 La regla, en un solo módulo

`src/components/v2/reveal-state.ts` (nuevo) concentra la decisión para que botón y modal no
puedan discrepar:

```ts
export function isOwnPhoto(photo) {
  return photo.kind === 'blurred' && photo.canOpenOriginal === true
    && asRevealState(photo.revealState) === 'none';
}
export function canOpenOriginal(photo) {
  if (photo.kind !== 'blurred' || photo.canOpenOriginal !== true) return false;
  return isOwnPhoto(photo) || asRevealState(photo.revealState) === 'granted';
}
```

- `owner + canOpenOriginal` → abre, **sin** reveal y **sin** crear concesión.
- viewer externo → sigue exigiendo `granted`.
- `pending`, `rejected`, `revoked`, `invalidated`, `expired` → no abren **aunque el snapshot
  todavía diga `canOpenOriginal: true`** (un grant retirado deja el flag viejo; la lectura del
  VM no se toma como permiso).
- El botón «Solicitar ver foto» no aparece para el dueño (`canRequestReveal:false` del dominio),
  y el test comprueba que `photo.requestReveal` **nunca** se invoca en el camino propio.

Abrir en la UI no autoriza nada: el servidor vuelve a decidir en cada petición de bytes.

---

## 4. §4 — Reconciliación de los siete estados

`RevealStateName = 'none' | 'pending' | 'granted' | 'rejected' | 'revoked' | 'invalidated' | 'expired'`

| Estado | Etiqueta | Nota |
|---|---|---|
| `none` | Foto privada | — |
| `pending` | Solicitud de foto pendiente | «Podrás verla cuando la otra persona acepte.» |
| `granted` | Permiso concedido | abre el original |
| `rejected` | Solicitud de foto rechazada | — |
| `revoked` | Permiso retirado | «La otra persona retiró el acceso.» |
| `invalidated` | Permiso no vigente | «El acceso dejó de estar vigente.» |
| `expired` | Permiso caducado | «Vuelve a solicitarla si la necesitas.» |

`invalidated` **no** se funde con `revoked`: son dos hechos distintos (lo invalidó el sistema / lo
retiró una persona) y la copia lo dice sin adivinar la causa. `invalidated` cubre `blocked` y
`photo_replaced`; el motivo vive en `photo_reveal_events` y **`photo_reveal_vm` no lo entrega**,
así que la UI no lo inventa: declara lo único verdadero en ambos casos.

`expired` no lo emite el servidor. `photo_reveal_requests` deja la fila en `granted` con
`expires_at` en el pasado y lo que cambia es la autorización (`photo_authorize_original` filtra
`expires_at > now()`). `revealStateOf()` lo deriva de `expiresAt` —que sí viaja— con reloj
inyectable. En la presentación (4 estados, sin `expiresAt`) una concesión caducada se sigue
leyendo como `granted` y el intento de apertura falla cerrado con `FORBIDDEN` («Contenido no
disponible»), sin afirmar la causa.

**Dos huecos de contrato, declarados y no parcheados** (ingeniería los posee):

1. `src/contracts/runtime.ts:69` — `isPhotoPresentation` exige
   `canOpenOriginal === false || revealState === 'granted'`, y por `exactKeys` rechaza
   exactamente la forma que el dominio emite para la foto propia. Hoy no tiene llamadores; si
   alguien valida VMs con él, la foto propia se vuelve inválida.
2. `RevealRequestVM` (`models.ts:169`) no declara `expiresAt` aunque `photo_reveal_vm` lo emite
   (SQL §4.5). La UI lo lee de forma defensiva; falta tiparlo.

`Revocar permiso` sigue visible sobre una concesión caducada: `photo_revoke_reveal` acepta
cualquier fila `granted` sin mirar `expires_at` y es una acción de seguridad; ocultarla sería
mentir sobre lo que el servidor permite.

---

## 5. §5 — UX y accesibilidad

### 5.1 Cambios de comportamiento medibles

- **Blur fallido ya no queda mudo.** Antes el `ResourceView` de error se renderizaba *dentro* de
  `<span role="img" aria-label="…">`, y un lector de pantalla anunciaba una imagen con el panel
  de error invisible. Ahora, si la lectura falla, el panel se anuncia solo; `role="img"` sólo
  existe cuando hay bytes (`PhotoPresentation.tsx:22-30`).
- **Etiqueta propia**: la foto del dueño dice «Tu foto · Sólo tú la ves completa», nunca «Foto
  privada»; el modal se titula «Tu foto» en vez de «Foto compartida».
- **Estados con texto, no con color**: cada estado tiene etiqueta y, cuando aporta, una línea de
  ayuda. Los siete rótulos son distintos entre sí (test).
- **Teclado**: la acción es un `<button>` real, habilitado, y el modal devuelve el foco al botón
  al cerrarse (el `Modal` ya aplica `inert` y foco inicial; se comprueba el retorno).
- **390 y 1280**: mismo marcado y mismas etiquetas accesibles; la imagen del original es fluida
  (`w-full object-contain max-h-[65svh]`) sin `width`/`height` fijos ni `style.width`.
- **Sin filtraciones**: tras abrir el original, el DOM no contiene `profile-original`,
  `profile-blurred`, `supabase.co`, `storage/v1`, `signedURL`, `expiresIn`, `token=<largo>` ni
  extensión de archivo.

### 5.2 Pruebas nuevas

`src/test/photo-reveal-ui.test.tsx` — **19 tests, PASS**. Cubre desenfoque (lectura por handle,
nombre accesible, error fuera de `role="img"`, estado de carga), original ajeno (sin permiso,
pendiente con flag viejo, concedido tras acción explícita, revocado, invalidado), original propio
(`D-PHOTO-SELF-01`: abre sin grant, no dice «privada», no crea grant, la regla no se filtra a
terceros), teclado y foco, siete estados distintos, derivación de `expired`, ausencia de capa
privada en el DOM y las dos anchuras.

---

## 6. §6 — Tests, compilación y build

### 6.1 Tests actualizados (sólo expectativas obsoletas; ningún guard relajado)

| Archivo | Antes | Después | Por qué es equivalente o más estricto |
|---|---|---|---|
| `revision4.test.tsx` | las dos lecturas exigían `BACKEND_NOT_READY` en la matriz | fuera de la matriz; test propio: **`AUTH_REQUIRED` y 0 `fetch`** | Sigue prohibiendo datos sin sesión; ahora fija el código real del adaptador |
| `revision5-gates.test.tsx` | `photo.readOriginal` en la matriz «disabled pese a permiso positivo» | par nuevo: **entityAllows=false → disabled**, **entityAllows=true → operable** | La certificación no sustituye el permiso del recurso: se prueban las dos mitades |
| `design2-contract.test.ts` | «toda feature sigue fail-closed» | «nada es operable sin entrada certificada **con evidencia**» + «exactamente dos operaciones disponibles» | Propiedad más fuerte: cualquier certificación futura debe decirlo aquí |
| `capability.test.ts` | mismo bucle | misma reformulación + mismo conjunto exacto | idem |

### 6.2 Resultados

```
tsgo --noEmit ........................ exit 0
vitest run ........................... 643/643 PASS · 54 archivos · 0 FAIL
prepare-public-sitemap + vite build ... exit 0
grep service_role .output/client ..... 0 coincidencias
```

---

## 7. §7 — Demo navegable del V2 real

`vite dev` sobre este workspace (`127.0.0.1:4395`), router y componentes reales. **Los dos bytes
de foto no están fixtureados**: el adaptador real intercepta `photo.readBlurred` y
`photo.readOriginal` antes que los fixtures del harness, así que lo que se ve es la composición
de producción.

```
http://127.0.0.1:4395/__review?embed=1&path=/u/me&photo=reveal_own          # foto propia
http://127.0.0.1:4395/__review?embed=1&path=/u/p1                          # desenfocada
http://127.0.0.1:4395/__review?embed=1&path=/u/p1&photo=reveal_pending     # pendiente
http://127.0.0.1:4395/__review?embed=1&path=/u/p1&photo=reveal_granted     # concedida
http://127.0.0.1:4395/__review?embed=1&path=/perfil                        # lista de 7 estados
```

Captura automatizada por CDP: `preserved/p0-photo-frontend-activation-r1-20261029/G1_demo.mjs`
(6 escenarios, **6/6 OK**, `demo_latest.json` y `shots/*.png`).

| Escenario | Qué demuestra |
|---|---|
| `A/B-perfil-propio` (1280 y 390) | «Tu foto» + «Ver foto original» habilitado; el modal abre y **dentro** muestra el panel de entrada, no bytes |
| `C-desenfocada` | «Foto privada», sin botón de apertura |
| `D-pendiente` | «Solicitud de foto pendiente» con su ayuda, sin apertura |
| `E-concedida` | «Permiso concedido» + apertura explícita; el modal abre y falla cerrado sin sesión |
| `F-solicitudes` | `Permiso retirado` / `Permiso no vigente` / `Permiso caducado` distinguidos en pantalla |

Prueba adicional del fail-closed en el servidor real de desarrollo:

```
GET /api/photo/blur?h=pv:…&v=…   →  503 {"code":"BACKEND_NOT_READY"}   (sin secretos en el host)
```

**Lectura honesta de la demo**: la certificación de capacidad ya deja pasar la petición; lo que
falta para ver la foto es el bearer, y eso es el §2. Antes de este gate el resultado era
`BACKEND_NOT_READY` (la capacidad ni siquiera estaba certificada); ahora es `AUTH_REQUIRED` y el
botón se ofrece de verdad. La diferencia es real y es la que el gate pedía.

---

## 8. Limitaciones y handoffs

1. **Sesión (bloqueante de producto)**: sin `auth.getState` certificado y sin llamada a
   `setPhotoRuntimeAccessToken`, ninguna persona verá bytes en producción. Ver §2.
2. **Lista de solicitudes**: `RevealRequests` sigue montada sobre `photo.listRevealRequests`, que
   es `NOT_IMPLEMENTED_YET`; en producción la sección muestra «Esto todavía no está listo». La
   reconciliación de 7 estados está implementada y probada, y se verá cuando esa RPC se certifique.
3. **Contrato**: los dos huecos del §4 (validador `isPhotoPresentation`; `expiresAt` sin tipar)
   son de ingeniería. No se tocaron.
4. **Bytes ya entregados**: revocar o bloquear corta la petición siguiente, no reescribe la caché
   del cliente (heredado del gate de runtime).
5. **Superficie del dueño**: `PhotoControls` sólo se monta en `/u/$personId`; la foto propia se
   ve en `/u/<id-propio>`. `/perfil` muestra el desenfoque sin controles. Llevar la apertura
   propia a `/perfil` es una mejora de producto, no parte de este gate.

---

## 9. Evidencia preservada

Directorio: `v2-integration/preserved/p0-photo-frontend-activation-r1-20261029/`

| Archivo | Contenido |
|---|---|
| `G1_demo.mjs` | captura CDP de los 6 escenarios + comprobaciones de DOM y accesibilidad |
| `G2_probe.mjs` | sonda de diagnóstico usada para probar la composición real (no es evidencia de aceptación) |
| `demo_latest.json` | resultado 6/6 con los checks por escenario |
| `shots/*.png` | capturas 1280/390 de cada estado |

Reproducción: `vite dev --port 4395` + `node G1_demo.mjs`.

---

## 10. Firma

Frontend canónico `v2-integration/approved` conectado al runtime certificado, sin SQL, sin
producción, sin deploy, sin Firebase y sin mutaciones en Supabase. Un cambio de manifiesto (dos
entradas), un módulo nuevo de estado, un componente corregido en dos sitios, una lista
reconciliada, cuatro archivos de test ajustados y uno nuevo de 19 pruebas. Suite 643/643, build
exit 0, demo 6/6.

**STOP. PRODUCTION_CHANGED = NO. NO deploy.**
