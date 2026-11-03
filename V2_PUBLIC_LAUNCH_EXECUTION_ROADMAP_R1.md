# V2 · HOJA DE RUTA DE EJECUCIÓN DEL LANZAMIENTO PÚBLICO

**Modo:** `PRODUCT_PLANNING / NO_IMPLEMENTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1`
**Entrada:** `V2_PUBLIC_LAUNCH_P0_GAP_AUDIT_R1.md` → `V2_PUBLIC_LAUNCH_P0_GAPS_MAPPED`
**Salida:** secuencia operacional para tres agentes

> Planificación, no ejecución. Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy, sin tocar `capabilities.json`.

---

# 0 · Decisiones del owner registradas

| Registro | Decisión | Consecuencia en este plan |
|---|---|---|
| **`V1_ACCOUNT_MIGRATION_NOT_REQUIRED_FOR_V2_PUBLIC_SWITCH`** | `D-LAUNCH-01 = RE_REGISTER_IN_V2`. No se migran cuentas Firebase, no se importan contraseñas, no se fabrica equivalencia de identidad. El correo histórico sólo puede usarse para reengagement | **Elimina un bloqueante entero** que no estaba en los diez: ya no hay migración de identidad, ni convivencia de dos sistemas de auth, ni reconciliación de IDs. B1 no arrastra trabajo de migración. Añade **un requisito nuevo**: la landing debe explicar que hay que crear cuenta nueva |
| **`GUEST_MODE_NOT_REQUIRED_FOR_V2_PUBLIC_SWITCH`** | `D-LAUNCH-02 = NO_GUEST_PARTICIPATION_IN_V2`. La superficie pública explica, muestra y dirige a registro; **participar requiere identidad V2** | Convierte la decisión de embudo en requisito de producto: **B10 incluye los estados «no participante»** de cada superficie pública. No hay modo invitado que construir, y no hay que preservar el de V1 |
| **`PUBLIC_SWITCH_LAST_STEP`** | Orden obligatorio: (1) backend P0 certificado → (2) frontend conectado al backend real → (3) smoke/acceptance → (4) redirects/SEO → (5) switch público | **Prohíbe el atajo que la auditoría señaló como carrera peligrosa**: desplegar en cuanto B10 esté listo. El orden ya no es una recomendación del plan: es la regla |
| **`D-LAUNCH-04`** | Una ruta visible que no pueda cumplir su promesa **no se anuncia como funcional**: `HIDE_UNTIL_READY` o `HONEST_NON_INTERACTIVE_SURFACE`. **No crear backend ficticio para sostener un ítem de nav** | Cierra Esencias y Soporte (§5) y **decide por derivación el caso OPIN** (§5.3) |

---

# 1 · Reglas de secuencia

Cinco reglas que gobiernan el orden y que ningún carril puede saltarse.

1. **`PUBLIC_SWITCH_LAST_STEP`.** El cambio de dominio es el paso 5, no el primero. B10 puede terminar antes que B1–B9; eso no autoriza nada.
2. **Serialización única: `B2 → B3`.** La elegibilidad está atada a la foto lista (`onboarding.getState` … «eligibility tied to ready photo absent»). Construirlos en paralelo obliga a rehacer uno de los dos.
3. **Nada se declara cerrado sin `receipt.json` + `SHA256SUMS.txt` + evidencia.** Es la convención que ya usan los 26 paquetes de `v2-integration/preserved/`; el plan no inventa una nueva.
4. **Una capacidad pasa a `available:true` sólo con certificación y evidencia por operación** — nunca por grupo, nunca «porque existe».
5. **Un carril no espera a otro para empezar, pero sí para cerrar.** B10 puede producir su evidencia antes de que B1 exista; no puede *activarse* antes.

---

# 2 · Los tres carriles

| | `LANE_A_AGENT1_FRONTEND` | `LANE_B_AGENT2_BACKEND` | `LANE_C_AGENT3_PRODUCT_QA` |
|---|---|---|---|
| **Misión** | Conectar la UI ya construida al backend real; estados no participantes; nav honesto; deploy y SEO | Llevar las operaciones del contrato de `BACKEND_NOT_READY` a `available:true` con evidencia | Definir aceptación, ejecutar la verificación, producir el paquete de evidencia del switch |
| **No hace** | No certifica capacidades, no toca SQL | No rediseña producto, no cambia el contrato | No implementa, no muta datos, no aprueba |
| **Puede empezar** | Día 1 | Día 1 | Día 1 (aceptación), día 2 de B1 en adelante (verificación) |
| **Entrega típica** | Capturas, `results.json` del smoke, wiring verificado, `vercel.json` | Paquete `agent2-<gate>-<fecha>/` con SQL, diffs, evidencia, `SHA256SUMS.txt` | `ACCEPTANCE_14` ejecutado, matriz por operación, verdict del QA |
| **Bloquea el switch** | Sí, por B10 | Sí, por B1–B9 | Sí, por el veredicto de aceptación |

**Agent 3 ya tiene precedente útil:** `AGENT3_AGENT2_BACKEND_REQUIREMENTS.md` demuestra el patrón correcto — documento `DOCUMENT_ONLY`, reglas duras, sin tocar `ports.ts` ni `capabilities.json`. Lane C opera igual: **escribe requisitos y verifica, no construye**.

---

# 3 · Los diez bloqueantes

Formato idéntico para los diez: descripción · dependencias · owner · reparto por agente · paralelo · backend · frontend · DONE · evidencia · ¿bloquea el switch?

---

## B1 · Auth, sesión y logout

| | |
|---|---|
| **Descripción** | `auth.getState`, `signIn`, `signUp`, `signOut`, `requestRecovery`, `completeRecovery` (6 ops) + `realtime.auth`. Hoy todas `AVAILABLE_AFTER_BOUNDED_FIX` |
| **Falta** | «Provider V2, callbacks/confirmation/recovery config and Result certification» |
| **Dependencias** | Ninguna. Es la raíz del grafo |
| **Owner** | Agent 2 |
| **Agent 1** | Cablear las pantallas existentes (`entrar`, `crear-cuenta`, `recuperar`, `restablecer`, `auth/callback`) al adapter real; mapear los 22 `ErrorCode` a mensajes; pantalla de «revisa tu correo» y de confirmación |
| **Agent 2** | Provider V2, configuración de callbacks/confirmación/recuperación, certificación `Result` por operación, `realtime.auth` con limpieza |
| **Agent 3** | Matriz de aceptación de 6 caminos: alta nueva · correo ya existente · confirmación pendiente · login correcto · login fallido · recuperación completa |
| **Paralelo** | Agent 1 puede cablear contra el contrato antes de que Agent 2 certifique; la verificación final es conjunta |
| **Backend** | Sí, todo |
| **Frontend** | Sí: cableado + estados de error + confirmación |
| **DONE** | Cada una de las 6 operaciones devuelve `Result` conforme en éxito inducido, error inducido y reintento idempotente; `realtime.auth` cierra la suscripción en `signOut`; pantallas conectadas sin `BACKEND_NOT_READY` |
| **Evidencia** | `receipt.json` + `SHA256SUMS.txt` + transcripción de los 6 caminos + capturas de Agent 1 |
| **¿Bloquea el switch?** | **SÍ** |

---

## B2 · Foto obligatoria, blur y reveal

| | |
|---|---|
| **Descripción** | 12 ops `photo.*` + `realtime.reveal`. **Todas `NOT_IMPLEMENTED_YET`** |
| **Falta** | «No physical processing/version/variants/reveal domain or authenticated byte port certified» |
| **Dependencias** | B1 (identidad). Diseño ya existente: `NITRO_SHARP_DESIGN.md` y `migrations/drafts/001_photo_versions_and_storage.sql`, `002_reveal_domain.sql` en `preserved/agent1-auth-profile-photo-20261025/` — **diseño, no implementación** |
| **Owner** | Agent 2 |
| **Agent 1** | Cablear `PhotoPipeline`: subida, estados de proceso, «lista» sólo cuando el servidor la procesa, visor desenfocado, flujo de solicitud/aceptación/revocación de reveal |
| **Agent 2** | Procesamiento y variantes en servidor, dominio de reveal por versión, puerto autenticado de bytes, buckets, `realtime.reveal` |
| **Agent 3** | Casos de aceptación: foto que no pasa validación · foto sustituida · reveal pedido y aceptado · reveal revocado · intento de leer original sin permiso |
| **Paralelo** | No dentro de B2, pero **sí con B4** (perfil) una vez que B1 cierra |
| **Backend** | Sí, todo. Es el bloqueante de mayor superficie |
| **Frontend** | Sí: el navegador **no debe fingir** que la foto está lista |
| **DONE** | Las 12 operaciones certificadas; ninguna vista puede mostrar un original sin reveal autorizado; el bucket privado no sirve bytes sin sesión autorizada; el reintento no duplica variantes |
| **Evidencia** | Paquete `agent2-<gate>/` con SQL, diffs y `SHA256SUMS.txt`; capturas de los 5 casos de Agent 3 |
| **¿Bloquea el switch?** | **SÍ** — es la puerta de `_app` |

---

## B3 · Onboarding, aceptación 18+ y reglas versionadas

| | |
|---|---|
| **Descripción** | `onboarding.getState`, `acceptPolicyAge`, `complete` (3) + `app.getRules`, `photo.getRules`, `app.getAvailability` (3) |
| **Falta** | «Protected requirements/receipts and eligibility tied to ready photo absent» · «Publish versioned rules and evidence per operation» |
| **Dependencias** | **B2 cerrado.** Regla 2 de §1: la elegibilidad depende de la foto lista |
| **Owner** | Agent 2 |
| **Agent 1** | Entrega el **estado de elegibilidad**, no implementa el onboarding (así quedó fijado: el onboarding es de Agent 2/3 y Agent 1 sólo provee el estado) |
| **Agent 2** | Requisitos y recibos protegidos, elegibilidad, reglas versionadas con evidencia por operación |
| **Agent 3** | Verifica que sin foto lista no hay elegibilidad y que sin aceptación registrada no se entra; define el texto de versión de reglas |
| **Paralelo** | Serializado con B2. Sí paraleliza con B6 preparatorio |
| **Backend** | Sí |
| **Frontend** | Sí: pantalla de incorporación y de aceptación |
| **DONE** | Un usuario sin recibo de aceptación **no obtiene** `eligible`; el recibo guarda versión de reglas y fecha; repetir la aceptación es idempotente |
| **Evidencia** | Recibo + `SHA256SUMS.txt` + captura del rechazo por falta de aceptación |
| **¿Bloquea el switch?** | **SÍ** |

---

## B4 · Perfil y privacidad

| | |
|---|---|
| **Descripción** | `profile.getOwn`, `profile.get`, `profile.updateOwn` (3) + `preferences.get`, `updatePrivacy`, `updateTheme` (3) |
| **Falta** | «Safe projection, column allowlist, profile_visible, blocks, photo and eligibility» · «Patch allowlist, confirmed persistence and cross-session enforcement» |
| **Dependencias** | B1; foto de B2 para la proyección |
| **Owner** | Agent 2 |
| **Agent 1** | Conectar `perfil`, `u/$personId` y `ajustes/$section` (privacidad, bloqueos, apariencia); mostrar sólo lo que la proyección autoriza |
| **Agent 2** | Proyección segura, allowlist de columnas, `profile_visible`, cruce con bloqueos, preferencias persistentes entre sesiones |
| **Agent 3** | Casos: ver perfil propio · ver perfil ajeno permitido · ver perfil con visibilidad restringida · cambiar preferencia y verla en otra sesión |
| **Paralelo** | **Sí, con B5 y con la parte de B6** |
| **Backend** | Sí |
| **Frontend** | Sí |
| **DONE** | Ninguna columna fuera de la allowlist llega al cliente; una preferencia cambiada persiste tras cerrar y reabrir sesión; el perfil bloqueado no es visible |
| **Evidencia** | Paquete + capturas + prueba de persistencia entre sesiones |
| **¿Bloquea el switch?** | **SÍ** |

---

## B5 · Ahora

| | |
|---|---|
| **Descripción** | `ahora.getSummary` (1 op). **`NOT_IMPLEMENTED_YET`**. Es el destino post-login (`sessionDestination('eligible') → '/ahora'`) |
| **Falta** | «Per-section Result summary absent» |
| **Dependencias** | B1, B4 (necesita identidad y perfil para poblar) |
| **Owner** | Agent 2 |
| **Agent 1** | Ajustar los paneles de Ahora para que **cada sección** tenga su propio estado (`idle/loading/populated/empty/error`) sin compartir el summary |
| **Agent 2** | Resumen por sección con `Result` independiente |
| **Agent 3** | Verifica que una sección caída no tumba las demás y que el estado vacío es distinto del error |
| **Paralelo** | **Sí, con B6** |
| **Backend** | Sí |
| **Frontend** | Sí (ajuste, no construcción) |
| **DONE** | Un fallo en una sección deja las otras pobladas; el usuario puede llegar a Ahora sin `BACKEND_NOT_READY` global |
| **Evidencia** | Captura de las cuatro combinaciones de estado |
| **¿Bloquea el switch?** | **SÍ** |

---

## B6 · Salas públicas

| | |
|---|---|
| **Descripción** | `rooms.list`, `rooms.listMessages`, `rooms.send` (3) + `realtime.room` |
| **Falta** | «PUBLIC true policies, actor, audience, fields and eligibility need replacement» — **es un arreglo de seguridad antes que de producto** |
| **Dependencias** | B1; B4 para identidad visible en el mensaje |
| **Owner** | Agent 2 |
| **Agent 1** | Conectar `chat/salas` y `chat/salas/$threadId`; asegurar que sin identidad la superficie es de **no participación** (`D-LAUNCH-02`), no un compositor en gris |
| **Agent 2** | Reemplazo de políticas `PUBLIC true`, actor, audiencia, campos, elegibilidad; `realtime.room` con alcance |
| **Agent 3** | Casos: entrar sin sesión (no participa) · escribir con sesión · intento de escritura cruzada · reconexión |
| **Paralelo** | **Sí, con B7 y B8** |
| **Backend** | Sí |
| **Frontend** | Sí |
| **DONE** | Ninguna política queda en `PUBLIC true`; sin sesión no se puede escribir; el mensaje ajeno no se puede suplantar; la reconexión no duplica |
| **Evidencia** | Diff de políticas + paquete + capturas de los 4 casos |
| **¿Bloquea el switch?** | **SÍ** |

---

## B7 · Chat privado

| | |
|---|---|
| **Descripción** | `privateChat.list`, `open`, `getMessages`, `send`, `markDelivered`, `markRead` (6) + `realtime.conversation` |
| **Falta** | «B01 plus consent bypass/left_at, author_id, ON CONFLICT predicate, payload idempotency/reply/media/receipts» |
| **Dependencias** | B1, B4. Comparte con B1 la limpieza de sesión |
| **Owner** | Agent 2 |
| **Agent 1** | Conectar `chat/privados` y `$threadId`; compositor, respuesta, emoji y menú ya están (FASE 2). **Nota técnica:** el límite conocido es que CDP no mueve el compositor — la verificación de envío real es de Agent 3 en navegador |
| **Agent 2** | B01, bypass de consentimiento/`left_at`, `author_id` de servidor, predicado `ON CONFLICT`, idempotencia de payload, media, recibos, `realtime.conversation` con limpieza en logout |
| **Agent 3** | Casos: abrir hilo · enviar · reintentar el mismo payload (no duplica) · marcar leído · salir y comprobar que no quedan suscripciones · intentar escribir en hilo ajeno |
| **Paralelo** | **Sí, con B6 y B8** |
| **Backend** | Sí |
| **Frontend** | Sí |
| **DONE** | Reintento idempotente; `author_id` nunca lo elige el cliente; logout cierra las suscripciones; sin consentimiento no se abre hilo |
| **Evidencia** | Paquete + prueba de idempotencia + captura de «sin suscripciones tras logout» |
| **¿Bloquea el switch?** | **SÍ** |

---

## B8 · Solicitudes y Personas

| | |
|---|---|
| **Descripción** | `requests.list`, `send`, `respond`, `cancel` (4) + `people.list` (1) + `realtime.requests` (1) |
| **Falta** | «Reject CHECK mismatch, 300/500 limits, transitions, prefs, pair races, direct DML and cancel/list contract» · «Authorized discovery projection absent» · «Approved delivery channel/authorized invalidation contract» |
| **Dependencias** | B1, B4, B7 (la solicitud nace y termina en un hilo) |
| **Owner** | Agent 2 |
| **Agent 1** | Conectar `personas`, `chat/solicitudes` y el puente hacia perfil; **sin listado falso** si `people.list` aún no está |
| **Agent 2** | CHECK de rechazo, límites 300/500, transiciones, preferencias, carreras de par, prohibición de DML directo, canal de entrega para `realtime.requests` |
| **Agent 3** | Casos: enviar · rechazar (comprobar el CHECK) · aceptar · cancelar · carrera de dos solicitudes simultáneas · superar el límite |
| **Paralelo** | **Sí, con B6** |
| **Backend** | Sí |
| **Frontend** | Sí |
| **DONE** | Rechazo y cancelación nunca violan el CHECK; dos solicitudes simultáneas no crean estado inconsistente; el límite se aplica en servidor, no en el navegador |
| **Evidencia** | Paquete + prueba de carrera + captura del límite |
| **¿Bloquea el switch?** | **SÍ** |

---

## B9 · Bloqueo y reportes

| | |
|---|---|
| **Descripción** | `safety.block`, `unblock`, `listBlocked`, `report`, `listOwnReports` (5) |
| **Falta** | «Bilateral atomic effects, typed targets, safe report summaries and no notes exposure» |
| **Dependencias** | B1, B4 |
| **Owner** | Agent 2 |
| **Agent 1** | Conectar los controles en perfil, en hilo y en ajustes/bloqueos |
| **Agent 2** | Efectos bilaterales atómicos, objetivos tipados, resúmenes seguros, sin exposición de notas |
| **Agent 3** | Casos: bloquear y comprobar efecto en ambos lados · desbloquear · reportar · que el reportante **no** vea notas internas |
| **Paralelo** | **Sí, desde que B1 cierra.** Es el bloqueante más paralelizable de los nueve |
| **Backend** | Sí |
| **Frontend** | Sí |
| **DONE** | El bloqueo es bilateral y atómico; ningún resumen de reporte expone notas; el reportante no puede listar reportes ajenos |
| **Evidencia** | Paquete + captura bilateral + captura de resumen sin notas |
| **¿Bloquea el switch?** | **SÍ** — sin esto no hay moderación el primer día |

---

## B10 · Deploy, SEO y estados no participantes

| | |
|---|---|
| **Descripción** | `vercel.json` del frontend canónico, rewrites SPA, traslado de **21 redirects / 1 rewrite / 7 cabeceras**, `sitemap`, `robots`, y los **estados de no participación** que exige `D-LAUNCH-02` |
| **Falta** | No existe `vercel.json` ni `.vercel` en `v2-integration/approved` |
| **Dependencias** | Producción de la evidencia: ninguna (día 1). **Activación: al final** (`PUBLIC_SWITCH_LAST_STEP`) |
| **Owner** | Agent 1 (+ decisión del owner sobre locales, §6.1) |
| **Agent 1** | `vercel.json`, rewrites, mapa de los 21 redirects, sitemap, estados no participantes en landing/OPIN/Esencias/Personas/Chat |
| **Agent 2** | Ninguno |
| **Agent 3** | Verifica que cada superficie pública explica y dirige a registro sin ofrecer participación; comprueba que ningún redirect queda huérfano |
| **Paralelo** | **Sí y desde el día 1.** Es el único bloqueante que no depende de backend |
| **Backend** | No |
| **Frontend** | Sí |
| **DONE** | Cada uno de los 21 redirects de V1 tiene destino equivalente o baja documentada; ninguna ruta profunda da 404 al recargar; ninguna superficie pública ofrece compositor ni participación |
| **Evidencia** | Mapa redirect-a-redirect + `results.json` de la comprobación + capturas |
| **¿Bloquea el switch?** | **SÍ**, como paso 4 del orden `PUBLIC_SWITCH_LAST_STEP` |

---

# 4 · `CRITICAL_PATH`

```
B1 ──► B2 ──► B3 ──► B4 ──► B7 ──► B8 ──► B9 ──► ACEPTACIÓN ──► B10 ──► SWITCH
```

**Por qué esta es la cadena y no otra:**

- **B1 abre todo.** Sin identidad no hay ninguna operación con actor.
- **B2 → B3 es la única serialización forzada** (§1, regla 2).
- **B4 entra en la cadena** porque B6, B7 y B8 proyectan identidad; sin perfil seguro, el resto muestra datos sin allowlist.
- **B7 es el tramo más largo**: 6 operaciones más realtime, con idempotencia, consentimiento y limpieza de sesión.
- **B8 depende de B7** por construcción: la solicitud termina en un hilo privado.
- **B9 cierra** porque su ausencia se nota el primer día de contenido público.
- **B10 se ejecuta al final** aunque se *prepare* al principio: `PUBLIC_SWITCH_LAST_STEP`.

**Fuera de la cadena, pero obligatorios:** B5 y B6. Pueden terminar antes que B4 o B7 sin retrasar nada — pero ninguno se salta.

---

# 5 · `PARALLELIZABLE_WORK`

## 5.1 Lo que corre a la vez sin estorbarse

| Ventana | Agent 1 | Agent 2 | Agent 3 |
|---|---|---|---|
| **Desde el día 1** | B10 (deploy, redirects, estados no participantes) | B1 | Redacción de `ACCEPTANCE_14` |
| **Mientras B2/B3** | Cableado de foto y onboarding | Solo B2→B3 | Casos de foto y reveal |
| **Tras B4** | Perfil, ajustes, Ahora | B5 · B6 · B7 · B8 en paralelo | Verificación de perfil y salas |
| **En todo momento** | Pasada responsive real (área 16) | B9 desde que B1 cierra | Registro de evidencia |

## 5.2 Lo que **no** es paralelizable

- **B2 → B3** (elegibilidad atada a foto).
- **Cualquier certificación antes de que la operación exista.** No se puede «certificar por adelantado».
- **La aceptación 14 pasos antes de B1–B9.** Se puede *escribir*, no ejecutar.
- **El switch antes de todo lo demás.** Por decisión del owner, no por criterio del plan.

## 5.3 La carrera que este plan elimina

Agent 1 puede terminar B10 el primer día. Sin `PUBLIC_SWITCH_LAST_STEP`, eso llevaba a un V2 público respondiendo `BACKEND_NOT_READY` en todo. La regla ya lo impide; conviene además **no desplegar a la URL pública** hasta el paso 5, usando preview.

---

# 6 · Lo que las decisiones del owner cambian en el plan

## 6.1 Eliminado del plan

- **Migración de cuentas V1.** Ya no hay bloqueante de identidad histórica, ni convivencia Firebase/Supabase, ni reconciliación de IDs. B1 se cierra con 6 operaciones, no con 6 más una migración.
- **Modo invitado.** No se construye; se sustituye por estados de no participación dentro de B10.

## 6.2 Añadido al plan

| Nuevo | Dónde | Por qué |
|---|---|---|
| **Explicar «cuenta nueva» en la landing y en el alta** | B10 + B1 | `D-LAUNCH-01`: un usuario de V1 no puede esperar que su contraseña funcione |
| **Estados de no participación en cada superficie pública** | B10 (afecta a B6, B7, B8) | `D-LAUNCH-02`: la superficie explica, no participa. Debe ser un estado **diseñado**, no un compositor deshabilitado |
| **Reengagement por correo histórico** | B10, fuera del switch | `D-LAUNCH-01` lo permite explícitamente; no es requisito de lanzamiento |

## 6.3 Resuelto por derivación

**OPIN.** No es una decisión nueva: `D-LAUNCH-04` dice que una ruta visible que no puede cumplir su promesa no se anuncia. Si OPIN no está certificado al momento del switch, su estado es **`HIDE_UNTIL_READY`** por aplicación directa de la regla del owner — y la portada deja de anunciarlo. Si se certifica a tiempo, entra como B-nuevo entre B6 y B7. **La regla decide; el plan sólo señala cuándo hay que mirar.**

**Esencias** → `HIDE_UNTIL_READY` (cero capacidades en el contrato).
**Soporte** → `HONEST_NON_INTERACTIVE_SURFACE` (explica el canal y no promete envío; ya funciona así).

## 6.4 Sigue abierto

**Locales y FAQ (área 25).** V1 sirve `es/ar/br/mx` y `faq`; V2 sirve español y cuatro legales. Un redirect puede llevar el tráfico a la portada, pero **eso no es equivalencia: es una redirección de una superficie que posicionaba**. Las opciones son tres —replicar locales, redirigir todo a español aceptando la pérdida, o mantener V1 sirviendo esas rutas por un tiempo— y ninguna está decidida. **No bloquea B1–B9; bloquea el cierre completo de B10.**

---

# 7 · Criterio de aceptación del switch

El recorrido de 14 pasos de la auditoría, con los estados de no participación incorporados:

> landing (explica, no participa) → registro → confirmación por correo → login → foto → **ve su foto desenfocada** → acepta 18+ y normas → **Ahora** → sala pública escribiendo → solicita privado y es aceptado → envía mensaje → bloquea → reporta → recarga sin perder sesión → logout **sin suscripciones vivas**.

**Se ejecuta una vez por Agent 3, con backend real, antes de B10-activación.** Su formato es el que ya funciona: `e2e-smoke.mjs` + `results.json` + capturas, como en Gate 8 (13 pasos, 14 capturas, `verdict: PASS`). Aquí pasan de 13 a 14 pasos y dejan de usar `VITE_LOCAL_VISUAL_QA` para usar identidad real.

---

# 8 · Riesgos del propio plan

| Riesgo | Señal | Mitigación |
|---|---|---|
| **Agent 2 es el 90 % de la carga** | B1–B9 en un solo carril | B5, B6, B8, B9 pueden solaparse; el plan está diseñado para que no sea estrictamente serial |
| **B10 se activa antes de tiempo** | Un `vercel.json` mergeado y desplegado | `PUBLIC_SWITCH_LAST_STEP`; desplegar sólo a preview hasta el paso 5 |
| **Certificar por grupo en vez de por operación** | Un `available:true` sin evidencia propia | Regla 4 de §1 |
| **El plan se lee como «terminar todo»** | Aparecen tareas de OPIN pleno, Push, Álbum | §6.3 y la lista de no-bloqueantes de la auditoría |
| **La evidencia se produce en un entorno no real** | Capturas con `VITE_LOCAL_VISUAL_QA` presentadas como aceptación | La aceptación usa identidad real; el modo revisión sigue valiendo sólo como prueba visual |

---

# 9 · Veredicto

`V2_PUBLIC_LAUNCH_ROADMAP_READY`

**Diez bloqueantes convertidos en una cadena operacional**: `B1 → B2 → B3 → B4 → B7 → B8 → B9 → aceptación → B10 → switch`, con B5 y B6 paralelos y obligatorios, y tres carriles que pueden empezar el mismo día.

**Una sola serialización forzada** (`B2 → B3`), **un solo carril no paralelizable por carga** (Agent 2, mitigado con solapes), y **un único punto donde el plan podía romperse** —desplegar antes de certificar—, ahora cerrado por la decisión del owner.

Las cuatro decisiones registradas **quitan un bloqueante entero** (migración de cuentas), **añaden dos requisitos de producto** (explicar cuenta nueva; estados de no participación) y **deciden por derivación** el caso OPIN.

Queda **una sola decisión abierta** —locales y FAQ—, que no bloquea B1–B9 ni el backend, pero sí el cierre completo de B10.

Sin frontend, sin backend, sin SQL, sin Supabase, sin Production, sin deploy y sin tocar `capabilities.json`. Nada implementado, nada modificado.
