# V2 · AUDITORÍA DE HUECOS P0 PARA EL REEMPLAZO PÚBLICO

**Modo:** `PRODUCT_AUDIT / READ_ONLY / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1` · frontend canónico `v2-integration/approved` (31 rutas, 240 archivos de `src`)
**Pregunta única:** `WHAT_BLOCKS_V2_FROM_BECOMING_THE_PUBLIC_DEFAULT`

> Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada modificado.

---

# 0 · Resumen

| | |
|---|---|
| Áreas auditadas | **27** |
| Frontend ya construido | **24 de 27** |
| Áreas con backend certificado | **0 de 27** |
| Capacidades del contrato disponibles | **0 de 102** |
| Capacidades a un arreglo acotado | **53** |
| Capacidades sin construir | **34** |
| Bloqueantes reales del cambio público | **10** |
| Decisiones del owner necesarias | **4** |

**Lectura en una línea:** el problema no es que falte producto —el producto está construido y es bueno— sino que **no hay ni una sola capacidad del contrato marcada como disponible**, y V2 no tiene configuración de despliegue. El camino más corto no es «terminar V2»: es **certificar un subconjunto mínimo y publicarlo**.

## 0.1 El hecho que ordena todo lo demás

`v2-integration/capabilities.json`:

```
catalogGate            = CLOSED_AF2_OWNER_CAPTURE_2026-10-20T21:39:55.328950Z
remoteCertification    = false
features               = 102
  available === true   = 0
```

Reparto por clasificación: **34 `NOT_IMPLEMENTED_YET`** · **53 `AVAILABLE_AFTER_BOUNDED_FIX`** · **15 `NOT_NEEDED_V2`**.

Esto cambia la naturaleza del trabajo. «Falta backend» sugeriría construir 34 cosas. Lo real es: **53 operaciones están a un arreglo acotado**, y el sistema entero está en fail-closed por diseño. La palanca es la certificación, no la construcción.

## 0.2 La segunda verdad incómoda

Hoy el sitio público es **V1**. `vercel.json` en la raíz compila `dist` desde `src/` (V1) y aporta **21 redirects, 1 rewrite y 7 cabeceras** de SEO. `v2-integration/approved` **no tiene `vercel.json` ni `.vercel`**. El frontend canónico no es desplegable tal como está, y el mapa de rutas SEO que sostiene el tráfico actual no está trasladado.

---

# 1 · Las 27 áreas

`FE` = `FRONTEND_READY` · `BE` = `BACKEND_READY`.

| # | Área | `CURRENT_STATE` | FE | BE | `BLOCKER` | `CAN_LAUNCH_WITHOUT_IT` | P | `OWNER_DECISION_REQUIRED` | `BEST_AGENT` |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Landing** | `routes/index.tsx` (107 l.): hero, 5 atajos, 4 enlaces legales, `publicHead`. `robots.txt`, `sitemap.xml`, `manifest.webmanifest` presentes. Sin datos de backend; el asistente debe seguir apagado | **SÍ** | N/A (no requiere ops) | **No** por sí misma | No | **P0** | No | Agent 1 |
| 2 | **Registro** | `crear-cuenta.tsx`; `auth.signUp` = `AVAILABLE_AFTER_BOUNDED_FIX` | **SÍ** | **No** | **SÍ** — provider V2 + callbacks/confirmación | No | **P0** | No | Agent 2 |
| 3 | **Login** | `entrar.tsx`, `recuperar.tsx`, `restablecer.tsx`, `auth/callback.tsx`; `auth.signIn`/`requestRecovery`/`completeRecovery` | **SÍ** | **No** | **SÍ** — mismo bloque de provider | No | **P0** | No | Agent 2 |
| 4 | **Foto obligatoria** | `incorporacion/foto.tsx` + `PhotoPipeline`; **12 ops `photo.*` `NOT_IMPLEMENTED_YET`**: «No physical processing/version/variants/reveal domain or authenticated byte port certified» | **SÍ** (el navegador no finge: sólo cuenta la foto procesada en servidor) | **No** | **SÍ** — bloquea `_app` entera | No | **P0** | No | Agent 2 (diseño ya existe, Agent 1) |
| 5 | **Privacidad / blur / reveal** | `photo.readBlurred`, `requestReveal`, `listRevealRequests`, `respondReveal`, `cancelReveal`, `revokeReveal`, `readOriginal` + `realtime.reveal`: **todas sin construir** | **SÍ** | **No** | **SÍ** — es la razón de ser de la foto obligatoria | No | **P0** | No | Agent 2 |
| 6 | **Onboarding** | `incorporacion/index.tsx`; 3 ops `onboarding.*` `NOT_IMPLEMENTED_YET`: «Protected requirements/receipts and eligibility tied to ready photo absent» | **SÍ** | **No** | **SÍ** — sin elegibilidad no se entra a `_app` | No | **P0** | No | Agent 2 + Agent 1 (estado de elegibilidad) |
| 7 | **Ahora** | `_app/ahora.tsx` (317 l.); `ahora.getSummary` `NOT_IMPLEMENTED_YET`. **Es el destino post-login**: `sessionDestination('eligible') → '/ahora'` | **SÍ** | **No** | **SÍ** — es la casa del usuario | No | **P0** | No | Agent 2 |
| 8 | **OPIN** | 14 ops `opinLive` `AVAILABLE_AFTER_BOUNDED_FIX` (DTO/body, autor en servidor, grants/RLS, moderación, elegibilidad, foto, reglas); `opinReplies` y `opin.historical` sin construir (`author_id NOT NULL`) | **SÍ** | **No** | **Sí, si se quiere paridad** — la landing lo anuncia | **Sí, con decisión del owner** | **P0 condicional** | **SÍ** | Agent 2 |
| 9 | **Esencias** | 2 rutas + entrada de nav; **0 capacidades en el contrato** (ni siquiera en `excluded`) | **SÍ** | **No existe contrato** | **No** | **Sí** — placeholder honesto o retirar del nav | **P1** | **SÍ** | Agent 1 |
| 10 | **Chat público (salas)** | 3 ops `rooms.*` `AVAILABLE_AFTER_BOUNDED_FIX`: «PUBLIC true policies, actor, audience, fields and eligibility need replacement»; `realtime.room` igual | **SÍ** | **No** | **SÍ** — es además un arreglo de **seguridad** (políticas `PUBLIC true`) | No | **P0** | No | Agent 2 |
| 11 | **Chat privado** | 6 ops `privateChat.*` `AVAILABLE_AFTER_BOUNDED_FIX`: «B01 plus consent bypass/left_at, author_id, ON CONFLICT predicate, payload idempotency/reply/media/receipts» | **SÍ** | **No** | **SÍ** | No | **P0** | No | Agent 2 |
| 12 | **Personas** | `_app/personas.tsx` (267 l.); `people.list` `NOT_IMPLEMENTED_YET`: «Authorized discovery projection absent» | **SÍ** | **No** | **Sí, salvo que se acepte un camino más estrecho** (chatear sólo desde salas) | **Sí, con decisión del owner** | **P0** | **SÍ (implícita)** | Agent 2 |
| 13 | **Perfil** | `_app/perfil.tsx`, `_app/u/$personId.tsx`; `profiles.*` `AVAILABLE_AFTER_BOUNDED_FIX` (proyección segura, allowlist de columnas, `profile_visible`, bloqueos, foto) | **SÍ** | **No** | **SÍ** | No | **P0** | No | Agent 2 |
| 14 | **Soporte** | FASE 1 cerrada: 3 rutas, proposal-only, envío bloqueado por `canCreate`. **0 capacidades en el contrato** | **SÍ** | **No existe contrato** | **No** | **Sí — ya es un placeholder honesto** | **P1** | No | Agent 1 |
| 15 | **Navegación** | `AppShell` con Ahora · OPIN · Esencias · Chat · Personas · Perfil · Ajustes · Legal · Soporte; 31 rutas; `NotFoundComponent` | **SÍ** | N/A | **No** | No | **P0 (frontend ya listo)** | No | Agent 1 |
| 16 | **Responsive / mobile** | Evidencia visual por CDP en el harness (puerto 4173). Falta una pasada en **dispositivo real** y en los anchos que usa el 90 % del tráfico de V1 | **SÍ, con reserva** | N/A | **No** | No | **P0** | No | Agent 1 |
| 17 | **Estados vacíos** | `Resource<T>` con `idle/loading/populated/empty/error`; `ResourceView` + `StatePanel` | **SÍ** | N/A | **No** | No | **P0 (hecho)** | No | Agent 1 |
| 18 | **Errores reales** | Unión cerrada de 22 `ErrorCode`; `ErrorComponent` y `NotFoundComponent` en `__root.tsx`; fail-closed en cada adapter. `reportLovableError` es no-op fuera del host de Lovable | **SÍ** | N/A | **No** | No | **P0 (hecho)** | No | Agent 1 |
| 19 | **Carga** | Estados de carga por recurso; sin presupuesto de rendimiento, sin medición de bundle, sin LCP/CLS | **Parcial** | N/A | **No** | **Sí** | **P1** | No | Agent 1 |
| 20 | **Sesión** | Máquina `bootstrap / anonymous_denied / eligible / signed_out`; `auth.getState` y `realtime.auth` `AVAILABLE_AFTER_BOUNDED_FIX`; `EligibilityGate` fail-closed con reintento | **SÍ** | **No** | **SÍ** | No | **P0** | No | Agent 2 |
| 21 | **Logout** | `auth.signOut` (bounded); la limpieza de realtime en logout está declarada en `realtime.conversation` («reconnect and logout cleanup») | **SÍ** | **No** | **SÍ** — un logout que deja suscripciones vivas es una fuga | No | **P0** | No | Agent 2 |
| 22 | **Privacidad** | `preferences.get`/`updatePrivacy`/`updateTheme` bounded; ajustes de `bloqueos`, `privacidad`, `notificaciones`; visibilidad de foto en `profile_visible` | **SÍ** | **No** | **SÍ** | No | **P0** | No | Agent 2 |
| 23 | **Reglas / comunidad** | `/legal/{terminos,privacidad,normas,seguridad}` servidas en estático. `app.getRules`, `photo.getRules`, `app.getAvailability` **sin construir**; `onboarding.acceptPolicyAge` tampoco → **hoy no se puede registrar la aceptación** | **SÍ (texto)** | **No** | **Sí para la aceptación**; no para el texto | Texto sí; aceptación no | **P0** | **SÍ (¿basta texto estático?)** | Agent 2 |
| 24 | **Bloqueo / reportes mínimos** | 5 ops `safety.*` `AVAILABLE_AFTER_BOUNDED_FIX`: «Bilateral atomic effects, typed targets, safe report summaries and no notes exposure» | **SÍ** | **No** | **SÍ** — sin reportes no hay moderación posible | No | **P0** | No | Agent 2 |
| 25 | **SEO / landing pública** | V1: **21 redirects, 1 rewrite, 7 cabeceras**, locales `es/ar/br/mx`, `faq`. V2: `robots.txt`, `sitemap.xml`, `publicHead`/`privateHead` — **sin `vercel.json`, sin locales, sin `faq`** | **Parcial** | N/A | **SÍ** — es literalmente lo que decide si el cambio público pierde tráfico | No | **P0** | **SÍ (locales)** | Agent 1 |
| 26 | **Analytics mínimos** | **0 en V2**. V1 tenía `eventTrackingService` y eventos de chat/foro/OPIN | **No** | N/A | **No** | **Sí** | **P2** | No | Agent 1 (si se quiere) |
| 27 | **Dependencias backend P0** | `available:true = 0/102`; `remoteCertification: false`; `catalogGate` cerrado. 53 a un arreglo acotado, 34 sin construir. Además: sin `vercel.json` no hay dónde publicar | — | **No** | **SÍ — el bloqueante maestro** | No | **P0** | No | Agent 2 |

---

# 2 · Separación en cuatro cubos

## 2.1 `MUST_HAVE_BEFORE_PUBLIC_SWITCH`

Lo que, si falta, produce un sitio roto, ilegal o peor que el actual.

| Área | Por qué no admite espera |
|---|---|
| **27 · Certificación + despliegue** | Sin `available:true` el sitio responde `BACKEND_NOT_READY` a todo. Sin `vercel.json`, además, no hay dónde publicarlo |
| **2 · Registro** y **3 · Login** | Sin cuenta no hay producto. Además, es el punto donde V1 y V2 no pueden convivir sin decidir qué pasa con las cuentas existentes (ver §4.2) |
| **4 · Foto obligatoria** y **5 · Reveal** | Son la puerta de `_app`: sin foto procesada en servidor no se entra. Sin reveal, la foto obligatoria es una promesa incumplida |
| **6 · Onboarding** y **23 · Aceptación de reglas** | Es el registro de que la persona es mayor de 18 y aceptó las normas. Sin rastro no hay cumplimiento |
| **20 · Sesión** y **21 · Logout** | Una sesión que no cierra deja suscripciones vivas: es fuga, no comodidad |
| **7 · Ahora** | Es el destino post-login. Sin él, entrar deja al usuario en una pantalla que no puede poblarse |
| **10 · Chat público** | Es el producto. Y su arreglo es también de **seguridad**: hoy las políticas son `PUBLIC true` |
| **11 · Chat privado** | Es el motivo por el que la gente se queda |
| **13 · Perfil** y **22 · Privacidad** | Sin perfil no hay identidad; sin privacidad, la foto y los bloqueos no significan nada |
| **24 · Bloqueo / reportes** | Es lo mínimo para poder moderar lo que se publique el primer día |
| **25 · SEO / redirects** | El cambio público sin mapa de redirecciones tira el tráfico de V1 |
| **15 · Navegación**, **17 · Estados vacíos**, **18 · Errores** | Ya están hechos. No son trabajo, son condición de salida |

## 2.2 `CAN_SHIP_DISABLED`

| Área | Condición |
|---|---|
| **8 · OPIN** | Sólo si el owner acepta que la landing deje de anunciarlo (§4.1). Apagarlo es limpio: el nav lo oculta y la ruta devuelve un estado vacío honesto |
| **9 · Esencias** | No hay contrato: no puede encenderse. Se retira del nav o se muestra como «próximamente» |
| **26 · Analytics** | No está y no bloquea |
| **Push notifications** (4 ops sin construir) | No bloquea; V1 lo tenía y se puede recuperar después |
| **Presencia** (`presence.*`, 3 ops) | No bloquea: sirve para mostrar «en línea», no para usar el producto. **De hecho V2 no puede usarla para decidir nada** (ver memoria de presencia ≠ participación) |
| **Álbum social**, **favoritos de persona**, **seguir persona**, **escribiendo…**, **sesiones por dispositivo** | `NOT_NEEDED_V2` por contrato |

## 2.3 `CAN_SHIP_AS_HONEST_PLACEHOLDER`

| Área | Forma honesta |
|---|---|
| **14 · Soporte** | **Ya lo es**: proposal-only, el envío se bloquea con `canCreate`. Un placeholder que no finge es aceptable en el cambio público |
| **9 · Esencias** | Alternativa a retirarla: «Esencias llega después del lanzamiento», sin listar contenido falso |
| **8 · OPIN**, si se apaga | Estado vacío con el motivo, no un feed vacío que parezca un error |
| **12 · Personas**, si el owner elige el camino estrecho | «Descubre personas desde las salas», sin un listado vacío |

## 2.4 `POST_LAUNCH`

- **OPIN** de pleno derecho (si se apaga en el cambio) y `opinReplies`.
- **Push** completo (4 ops).
- **Personas** con descubrimiento pleno, si se lanzó estrecho.
- **Soporte** con backend real (hoy no tiene contrato).
- **Esencias**, con contrato nuevo.
- **Analytics** y **presupuesto de rendimiento** (área 19).
- **Preferencias de notificación** (2 ops sin construir).
- **Presencia**, **Álbum**, **Favoritos**, **Seguir**.
- **Admin P0** (62 requisitos, bloqueado por `staff_memberships`) — **no es bloqueante de lanzamiento** y la instrucción del owner lo confirma.

---

# 3 · `FASTEST_SAFE_PATH_TO_V2_PUBLIC_DEFAULT`

## 3.1 Los 10 bloqueantes, en orden

El orden no es por tamaño: es por **dependencia**. Cada uno desbloquea al siguiente.

| # | Bloqueante | Qué lo cierra | Quién | Por qué en esta posición |
|---|---|---|---|---|
| **1** | **Auth + sesión + logout** — `auth.*` (6) + `realtime.auth` | Provider V2, callbacks/confirmación/recuperación, certificación `Result`, limpieza de sesión al salir | **Agent 2** | Nadie entra sin esto; todo lo demás asume una identidad |
| **2** | **Foto obligatoria + blur/reveal** — `photo.*` (12) + `realtime.reveal` | Procesamiento y variantes en servidor, dominio de reveal, puerto autenticado de bytes, buckets | **Agent 2** | Bloquea `_app` entera. Sin esto, entrar no lleva a ninguna parte |
| **3** | **Onboarding + aceptación 18+/normas** — `onboarding.*` (3) + `app.getRules`/`photo.getRules`/`app.getAvailability` | Requisitos y recibos protegidos, elegibilidad atada a la foto lista, reglas versionadas | **Agent 2** (+ **Agent 1**: estado de elegibilidad) | Sin elegibilidad no hay `_app`; sin recibo no hay cumplimiento |
| **4** | **Perfil + privacidad** — `profiles.*` (3) + `preferences.*` (3) | Proyección segura, allowlist de columnas, `profile_visible`, bloqueos, foto | **Agent 2** | Es la identidad que el resto muestra y la que el usuario controla |
| **5** | **Ahora** — `ahora.getSummary` | Resumen por sección con `Result` | **Agent 2** | Es la casa post-login; sin ella el flujo termina en una pantalla vacía |
| **6** | **Salas públicas** — `rooms.*` (3) + `realtime.room` | Reemplazo de las políticas `PUBLIC true`, actor, audiencia, campos, elegibilidad | **Agent 2** | **Primer arreglo de seguridad**, no sólo de producto |
| **7** | **Chat privado** — `privateChat.*` (6) + `realtime.conversation` | B01, bypass de consentimiento/`left_at`, `author_id`, `ON CONFLICT`, idempotencia, media, recibos, limpieza de logout | **Agent 2** | Es el núcleo del producto y comparte la limpieza de sesión con B1 |
| **8** | **Solicitudes + Personas** — `requests.*` (4) + `people.list` + `realtime.requests` | CHECK de rechazo, límites 300/500, transiciones, preferencias, carreras de par, DML directo; proyección de descubrimiento autorizada | **Agent 2** | Es el puente entre descubrir y chatear. Sin él, el chat privado queda huérfano |
| **9** | **Bloqueo / reportes** — `safety.*` (5) | Efectos bilaterales atómicos, objetivos tipados, resúmenes seguros, sin exponer notas | **Agent 2** | Se puede construir en paralelo; debe estar **antes** de abrir, no después |
| **10** | **Despliegue público + SEO** — `vercel.json`, rewrites SPA, los **21 redirects**, cabeceras, locales y `faq` | Configuración de build del frontend canónico y traslado del mapa SEO | **Agent 1** + **decisión del owner** (locales) | No depende del backend: **puede correr en paralelo desde el día 1** |

**Candidato 11, explícito: OPIN.** Está fuera de los diez sólo porque el flujo mínimo funciona sin él. Pero la landing de V2 anuncia «salas en vivo, OPIN y personas reales»: publicar sin OPIN **desdice el texto de la propia portada**. Si el owner quiere paridad de producto en el cambio, OPIN entra en el puesto 6 y salas o solicitudes bajan. No lo decido aquí: lo señalo para que la decisión sea consciente y no un olvido.

## 3.2 Quién resuelve qué

| Responsable | Bloqueantes | Carga relativa |
|---|---|---|
| **Agent 2 (backend)** | B1–B9 | **Nueve de diez.** Es el cuello de botella real del cambio público |
| **Agent 1 (frontend + evidencia)** | B10, más verificación visual de las 21 áreas ya construidas | Puede trabajar desde el primer día sin esperar a nadie |
| **Owner (decisión/producto)** | OPIN (¿dentro o fuera?), Esencias (¿nav o placeholder?), locales SEO (¿es/ar/br/mx o sólo español?), reglas (¿texto estático basta?), Personas (¿camino estrecho?) | 4–5 decisiones, todas paralelizables |

## 3.3 Qué corre en paralelo

Tres carriles que no se estorban:

```
Carril A (Agent 2, serial por dependencia):
  B1 ──► B2 ──► B3 ──► B4 ──► B5
                └────► B6 ──► B7 ──► B8      (B6/B7/B8 en paralelo con B4/B5)
  B9 en paralelo desde que B1 cierra

Carril B (Agent 1, independiente desde el día 1):
  B10 (deploy + redirects) ──► pasada visual de las 21 áreas ──► responsive real

Carril C (owner, sin dependencias):
  OPIN · Esencias · locales · reglas · Personas
```

**La serialización importa en un solo punto:** `B2 → B3`. La elegibilidad está atada a la foto lista; si se construyen en paralelo se rehace una de las dos. Todo lo demás admite solapamiento.

**La carrera peligrosa:** B10 (deploy) puede terminar antes que B1–B9. Eso significa un V2 desplegado que responde `BACKEND_NOT_READY` a todo — es decir, **un sitio público roto**. La regla de secuencia debe ser explícita: **el cambio de dominio ocurre al final, no en cuanto B10 esté listo**.

## 3.4 Qué se puede dejar para después del cambio público

Todo lo de §2.4, y en particular:

- **Admin P0** — no es bloqueante, por decisión del propio owner; su sustrato (`staff_memberships`) ni siquiera existe.
- **Soporte con backend**, **Esencias**, **Push**, **Presencia**, **Álbum**, **Analytics**.
- **Preferencias de notificación** y el resto del sistema de notificaciones (0 eventos de punta a punta hoy).
- **Rendimiento medido** (área 19) y cualquier mejora cosmética.
- **Recompensas, eventos, foro, publicidad, verificación de pago, selfie-documento** — `NOT_NEEDED_V2` por contrato.

## 3.5 Criterio de salida del cambio público

No es «las 27 áreas están verdes». Es este recorrido, completo, con backend real:

> entrar en la landing → registrarse → recibir confirmación → iniciar sesión → subir foto → verla desenfocada → aceptar 18+ y normas → llegar a **Ahora** → entrar a una sala y escribir → solicitar chat privado y ser aceptado → enviar un mensaje → bloquear a alguien → reportar → recargar y seguir dentro → cerrar sesión → verificar que no queda ninguna suscripción viva.

**Catorce pasos.** Mientras uno solo de ellos devuelva `BACKEND_NOT_READY`, V2 no puede ser el público.

---

# 4 · Deltas de producto que el cambio público materializa

Cambiar a V2 **no es sólo publicar**: es retirar cosas de las manos de los usuarios actuales. Estas cuatro merecen decisión consciente, no silencio.

## 4.1 Lo que el contrato declara `NOT_NEEDED_V2` (15)

`guest` · `firebaseRuntime` · `paidVerification` · `selfieDocument` · `forum` · `events` · `rewards` · `gaming` · `featuredAds` · `typing` · `deviceSessions` · `accountDeletion` · `personFavorites` · `personFollow` · `adminPrototype`

La mayoría son limpieza sana. **Dos no lo son:**

- **`guest` — no hay navegación como invitado.** V1 tiene `GuestBanner`, `LoginGate`, chat anónimo y foro anónimo. V2 exige cuenta. Es un cambio de embudo: **quien llega hoy y no se registra, mañana no ve nada**. Puede ser correcto (es coherente con foto obligatoria y 18+), pero es la decisión de producto más grande del cambio y no está tomada explícitamente.
- **`accountDeletion` — no hay borrado de cuenta en V2.** Que V1 lo tuviera no está establecido con la evidencia revisada, así que **no lo presento como regresión**. Lo presento como pregunta: si el sitio va a operar en serio en la UE, el derecho de supresión necesita una vía. Es una pregunta legal/producto, no un bloqueante técnico.

## 4.2 Cuentas existentes

No hay nada en el contrato sobre **qué pasa con las cuentas de V1** al cambiar. V1 usa Firebase; V2 usa Supabase Auth. Un cambio de público con cuentas vivas exige decidir: migrar, pedir re-registro, o mantener ambos sistemas por un tiempo. **Ninguna de las tres está elegida**, y sin elegir, el «cambio público» no puede ejecutarse aunque el backend esté perfecto.

## 4.3 Esencias

Área de nav con **cero capacidades en el contrato**, ni siquiera entre las excluidas. O se le da contrato, o no se anuncia. Hoy la landing lista «Esencias» entre los atajos: eso ya es una promesa que el contrato no respalda.

## 4.4 Locales y FAQ

V1 sirve `es/ar/br/mx` y `faq`. V2 sirve una portada en español y cuatro legales. Si V1 posiciona en Argentina, Brasil y México, el cambio público **pierde esas superficies** salvo que el owner acepte la pérdida o Agent 1 las replique.

---

# 5 · Lo que NO es blocker

Para que no se cuele por la puerta de atrás:

| No es bloqueante | Por qué |
|---|---|
| **Admin interno** | 62 requisitos y una política cerrada, pero **cero capacidades**, y su sustrato (`staff_memberships`) no existe. El owner ya lo sacó del P0 de lanzamiento |
| **Recompensas, eventos, foro, gaming, publicidad, verificación de pago** | `NOT_NEEDED_V2` por contrato |
| **Presencia en línea** | Decorativa; además no puede usarse para decidir elegibilidad ni participación |
| **Notificaciones** | 0 eventos de punta a punta, pero el producto funciona sin ellas |
| **Push** | No bloquea; se recupera después |
| **Analytics** | Deseable, no imprescindible |
| **Mejoras cosméticas, animaciones, pulido visual** | El diseño ya está aprobado y es la autoridad visual del owner |
| **Rendimiento medido** | P1; primero hay que tener algo que medir |
| **Álbum, favoritos, seguir, escribiendo…** | `NOT_NEEDED_V2` |

**La única excepción honesta:** Esencias y Soporte aparecen en la navegación y **no tienen contrato**. No son blockers técnicos, pero son **promesas visibles**. Si se publica con ellas visibles y sin función, eso sí es un defecto de lanzamiento — se resuelve en el frontend (nav), no en el backend.

---

# 6 · Límites de esta auditoría

- **No se ha ejecutado el producto.** Todo `FRONTEND_READY: SÍ` se basa en leer las rutas, los componentes y el contrato, más evidencia visual ya producida por el harness. **No hay verificación con backend real, porque hoy no existe ninguna capacidad disponible.**
- **No se ha verificado el estado del remoto ni de Producción** (`git ls-remote` falla por certificado SSL). El estado de V1 como sitio público se deduce de `vercel.json` y de `public/version.json`.
- **No se ha medido rendimiento real** (área 19): no hay build de producción de V2 que medir.
- **La asignación de agente** es una propuesta de encaje (frontend/evidencia → Agent 1; sustrato y certificación → Agent 2), no una restricción de capacidad.

---

# 7 · Veredicto

`V2_PUBLIC_LAUNCH_P0_GAPS_MAPPED`

**27 áreas auditadas. El frontend está construido en 24; el backend no está disponible en ninguna.** El contrato declara **0 de 102 capacidades disponibles**, **53 a un arreglo acotado** y **34 sin construir** — y V2 no tiene configuración de despliegue mientras el sitio público sigue siendo V1 con 21 redirects de SEO.

**El camino más corto y seguro son 10 bloqueantes**, de los cuales **nueve son de Agent 2** y **uno de Agent 1**, con tres carriles que corren en paralelo y una sola serialización obligatoria (`foto → onboarding`). Cabe retirar del lanzamiento —sin fingir— Admin, Esencias, Soporte con backend, Push, Presencia, Analytics y todo lo `NOT_NEEDED_V2`.

**Dos cosas no son de ingeniería y no se resuelven con código:** qué pasa con las **cuentas de V1** al cambiar, y si se acepta que **V2 elimine la navegación como invitado**. Sin respuesta a esas dos, el backend puede estar completo y el cambio seguir sin poder ejecutarse.

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada modificado.
