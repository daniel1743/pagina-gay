# V2 · RUNBOOK OPERATIVO DEL LANZAMIENTO A PRODUCTION

**Gate:** `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / RELEASE OPERATIONS
**Modo:** `READ_ONLY DOCUMENTATION ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`

```
PROHIBIDO EN ESTE GATE, Y NO SE HIZO:
  código · v2-integration/approved/ · SQL · mutación de QA · Production ·
  deploy · variables de entorno · mutación de Vercel · mutación de Git ·
  decisiones jurídicas nuevas.
```

**Qué es este documento.** El recorrido exacto entre el estado de hoy y
`PUBLIC_SWITCH`, escrito para poder ejecutarse **después**, en gates con
autorización propia. No ejecuta nada: cada paso dice qué muta, quién lo autoriza,
cómo se sabe que salió bien y cómo se deshace.

**Qué no es.** No autoriza. Que un paso esté escrito aquí **no** lo habilita —
la regla de la enmienda supervisora sigue vigente: *existir un artefacto no es
estar autorizado*, y *validar en local no autoriza QA ni Production*.

---

## §0 · Método, vocabulario y evidencia

### §0.1 · Vocabulario (cinco estados, sin sinónimos)

| ESTADO | SIGNIFICADO ESTRICTO |
|---|---|
| `READY` | existe **evidencia ejecutable hoy**: se puede comprobar sin construir nada |
| `PARTIAL` | existe parte del artefacto, pero falta un elemento que lo vuelve inservible para el switch |
| `BLOCKED` | existe el diseño y no existe el efecto; hay un bloqueo nombrado y con dueño |
| `NOT_STARTED` | no hay artefacto ni diseño ejecutable |
| `UNKNOWN` | **no hay evidencia medida**. No es «probablemente bien» ni «probablemente mal» |

**Regla de aplicación:** un ítem **no** es `READY` porque su documento exista. Es
`READY` si hoy, sin tocar nada, se puede verificar el efecto.

### §0.2 · Lo que se midió para escribir esto (hoy, lectura)

```
v2-integration/approved/src/contracts/capabilities.json
  contractVersion 2.0.0-design.2 · capabilitiesRevision r7-design2-20261022.1
  102 features · 20 grupos · remoteCertification = false
  CERTIFIED_AVAILABLE 2 (photo.readBlurred, photo.readOriginal)
  AVAILABLE_AFTER_BOUNDED_FIX 53 · NOT_IMPLEMENTED_YET 32 · NOT_NEEDED_V2 15
  NO existe grupo `moderation`

v2-integration/approved/package.json
  build          = bun scripts/prepare-public-sitemap.mjs && vite build
  verify:release = node scripts/verify-release-indexability.mjs
  (sin script de deploy)

v2-integration/approved/.output/server/wrangler.json   (build del 2026-10-30 11:35)
  name daniel1743-pagina-gay-v2-integration-approved
  main index.mjs · compatibility_date 2026-10-27 · nodejs_compat · no_bundle
  assets.binding ASSETS → ../public

v2-integration/approved/.wrangler/deploy/config.json
  {"configPath":"..\\..\\.output\\server\\wrangler.json"}

v2-integration/approved/  → NO tiene vercel.json, NO tiene firebase.json,
  NO tiene .env*, NO tiene dist/. Sólo .wrangler/ y .output/.

vercel.json (raíz, build V1)
  21 redirects (21 permanentes) · 7 reglas de cabeceras · 1 rewrite SPA a index.html
  outputDirectory = dist

scripts/prepare-public-sitemap.mjs
  fail-closed: sin VITE_PUBLIC_INDEXABLE='true' no se emite ni una URL
  9 URLs en sitemap (/, /global, /santiago, /mas-30, /es, /br, /mx, /ar, /faq)
  robots: Allow de 14 superficies + Disallow de 31

src/shared/runtime-environment.ts
  ausencia de RUNTIME_TARGET = production · QA exige DOS llaves
  production ref uvggszuvxdrdbaaedqyr · qa ref lbabocnkvdxjuddbaarn
  qa.allowedInProductionBuild = false

src/server/photo/route.ts:100-113
  VITE_SUPABASE_ANON_KEY|SUPABASE_ANON_KEY · RUNTIME_TARGET · QA_ALLOWED_REF ·
  SUPABASE_SERVICE_ROLE_KEY → DENIED('service_role_key_missing'|'..._rejected')

src/routes/__root.tsx:43,54,98   errorComponent en español
src/test/                        69 archivos de prueba
monitorización de errores         0 (Sentry/Datadog/LogRocket: 0 coincidencias)
endpoint de salud                 no existe
redirects legacy en código V2     0 (los 21 viven sólo en vercel.json de V1)
```

---

## §1 · Estado de partida: los tres «ready» que dicen cosas distintas

El gate arranca en `FRONTEND_CERTIFIED / BACKEND_CANDIDATE_READY /
GIT_CANDIDATE_READY`. Las tres etiquetas son ciertas y **no** significan lo mismo.

| ETIQUETA | QUÉ CERTIFICA DE VERDAD | QUÉ NO CERTIFICA | ESTADO |
|---|---|---|---|
| `FRONTEND_CERTIFIED` | el **árbol** de `approved/`: gates de a11y PASS, cierre visual 7/7, 69 archivos de prueba, error-page en español | que alguna operación funcione contra un backend vivo | `READY` como árbol · `CERTIFIED_AGAINST_LIVE_BACKEND = NO` |
| `BACKEND_CANDIDATE_READY` | los **artefactos** SQL y de runtime están escritos y validados en un clúster desechable | que se hayan ejecutado en QA o Production: `0` ejecuciones remotas | `PARTIAL` |
| `GIT_CANDIDATE_READY` | candidato de **+12** preparado y verificado | que exista commit: `COMMIT_CREATED = NO`, `approved/` sigue con **0 archivos versionados** | `PARTIAL` |

### §1.1 · Los 8 criterios de salida, hoy

`V2_PRELAUNCH_CRITICAL_PATH_R1.md:105-125`. **Se cumplen 0 de 8.**

| # | CRITERIO | LO CIERRA | ESTADO HOY |
|---|---|---|---|
| 1 | Production con el mismo proveedor de identidad que el contrato (`supabaseAuthMounted = true`) | `R-13` / P0-00 | `NOT_STARTED` |
| 2 | Los 4 buckets que el cliente exige existen (`storage.status ≠ FAIL`) | `R-15` / P0-00b | `BLOCKED` — 0/4 |
| 3 | `capabilities.json` con evidencia por tramo y `remoteCertification: true` | P0-20 | `PARTIAL` — 2/102 |
| 4 | `delivery/CONTRACTS.sha256` coincide con los 5 archivos de `src/contracts/` | `R-08` / P0-02 | `BLOCKED` |
| 5 | Una cuenta nueva completa `auth → edad → normas → foto → /ahora` **contra el backend real** | `R-01` `R-02` `R-04A` | `BLOCKED` |
| 6 | Tres documentos legales con texto aprobado y aceptación con recibo | `R-10` `R-11` `R-12` | `BLOCKED` — 4 placeholders |
| 7 | `approved` versionado **y** con pipeline de despliegue | `R-07` `R-09` | `PARTIAL` / `NOT_STARTED` |
| 8 | Baseline de Production posterior al último paquete aplicado | `R-13` | `UNKNOWN` |

**La consecuencia operativa:** hoy no hay ningún paso de la fase 3 en adelante
que pueda ejecutarse. Todo lo que sigue es el plano, no el calendario.

---

## §2 · El recorrido en seis fases

```
        ┌─ FASE 1 · PRE_DEPLOY ────────────── sin contacto con Production
        │    14 gates · 0 READY
        ├─ FASE 2 · PRODUCTION_PREP ───────── primeras mutaciones, sitio aún V1
        │    9 pasos · 6 mutan Production
        ├─ FASE 3 · DEPLOY ───────────────── V2 servido en URL propia, noindex
        │    5 pasos · 1 deploy
        ├─ FASE 4 · POST_DEPLOY_PRIVATE ──── 12 humos contra el deployment real
        │    criterio: ROJO ⇒ no se sigue
        ├─ FASE 5 · PUBLIC_SWITCH ────────── dominio + indexación
        │    último paso por D-LAUNCH-03
        └─ FASE 6 · ROLLBACK ─────────────── disponible en toda fase, con límites
```

**Invariante de orden.** Ninguna fase empieza sin que la anterior esté cerrada
**con evidencia**, no con una declaración. La fase 2 no se abre con gates de fase 1
abiertos.

---

## §3 · FASE 1 · PRE_DEPLOY

Todo aquí se hace **sin tocar Production**. Cinco gates son de ingeniería, cuatro
del owner/abogado y dos son huecos que nadie ha reclamado.

| ID | GATE | CONDICIÓN DE «HECHO» (verificable) | ESTADO |
|---|---|---|---|
| `P1-01` | **Realineación del contrato** (`R-08`) | `delivery/CONTRACTS.sha256` regenerado y `sha256sum -c` en verde sobre los 5 archivos de `src/contracts/` | `BLOCKED` |
| `P1-02` | **Commit canónico** (`R-07`) | `git ls-files v2-integration/approved \| wc -l` > 0 y ese commit empujado | `PARTIAL` |
| `P1-03` | **Pipeline de despliegue V2** (`R-09`) | existe un comando reproducible que produce el artefacto **y** un registro del deployment id | `NOT_STARTED` |
| `P1-04` | **Plan de migración de identidad** (`R-13`) | plan escrito con orden, ventana, verificación y vuelta atrás **antes** de tocar `supabaseAuthMounted` | `NOT_STARTED` |
| `P1-05` | **Buckets ausentes** (`R-15`) | `avatars`, `card-media`, `chat-public`, `chat-private` existen y aceptan una subida autenticada | `BLOCKED` — 0/4 |
| `P1-06` | **Moderación mínima** (`R-04A`) | existe al menos una operación de moderación en el contrato **y** un flujo pre-publicación que funcione | `BLOCKED` — 0 de 102, sin grupo `moderation` |
| `P1-07` | **Textos legales** (`R-10` `R-11` `R-12`) | `/legal/{terminos,privacidad,normas,seguridad}` sirven texto real, no «Texto en preparación», y `onboarding.acceptPolicyAge` deja recibo | `BLOCKED` |
| `P1-08` | **Productor de foto** (`R-02`) | un consumidor de `pg_notify` lleva la foto de `processing` a `ready` sin intervención | `BLOCKED` — 0 consumidores |
| `P1-09` | **Certificación por operación** (P0-20) | `remoteCertification: true` y ≥1 `CERTIFIED_AVAILABLE` con evidencia por tramo del camino P0 | `PARTIAL` — 2/102 |
| `P1-10` | **Inventario de entorno del host** | lista cerrada de variables del deployment con su valor esperado y su dueño | `UNKNOWN` |
| `P1-11` | **Monitorización de errores** | un fallo en producción deja rastro consultable sin que nadie lo pida | `NOT_STARTED` — 0 proveedores |
| `P1-12` | **Backup y restauración** | se ha restaurado una copia y se sabe cuánto se pierde | `UNKNOWN` |
| `P1-13` | **Revocación de credenciales IA** (`R-16`) | las 3 claves constan revocadas **en el panel del proveedor**, no por atestación | `PARTIAL` |
| `P1-14` | **Guarda de release** | `verify:release` corrió contra el HTML **servido** por un deployment V2 y dio verde | `PARTIAL` — el script existe; nunca corrió contra un V2 desplegado |

```
PRE_DEPLOY_GATES = 14
  READY 0 · PARTIAL 4 (P1-02, P1-09, P1-13, P1-14)
  BLOCKED 5 (P1-01, P1-05, P1-06, P1-07, P1-08)
  NOT_STARTED 3 (P1-03, P1-04, P1-11) · UNKNOWN 2 (P1-10, P1-12)
```

### §3.1 · Los tres gates que engañan

1. **`P1-02` parece hecho y no lo está.** Hay candidato `+12` y `0` archivos
   versionados. Un clon del repositorio sigue pareciendo completo.
2. **`P1-08` no es un fallo de código, es una ausencia de proceso.** Entre
   `photo_activate` y `photo_set_derivative` no hay nadie: la foto se queda en
   `processing`, sin foto `ready` no hay elegibilidad, y sin elegibilidad no hay
   onboarding completo. Es el eslabón que convierte «todo verde» en «nadie puede
   entrar».
3. **`P1-11` no está en ningún registro de riesgos y debería.** Se midió hoy: 0
   integraciones de monitorización, 8 llamadas a `console.error` en todo el árbol.
   Un lanzamiento sin observabilidad no tiene «post-deploy verificado»; tiene
   «no me han avisado».

### §3.2 · La regla de las 8 condiciones (vigente, no se relaja)

Ningún paso de SQL de este runbook se ejecuta sin las ocho:
target exacto · proyecto/ref exacto · migration/gate exacto · hash exacto ·
preflight · **autorización explícita del owner para ese target y ese hash** ·
verifier post-run · rollback aplicable.

`SQL_PRECONDITIONS_MET_TODAY = 0/8`. Los archivos `R2_*_ROLLBACK.sql` que existen
demuestran que hay diseño de vuelta atrás; **no** demuestran autorización.

---

## §4 · FASE 2 · PRODUCTION_PREP

Aquí empiezan las mutaciones. **Orden obligatorio:** M-01/M-02 no tocan datos;
M-03/M-05/M-06 son aditivas; M-04 (identidad) es la única que **cambia el modo de
autenticación del sitio vivo**, y por eso va después de que todo lo demás esté
verificado.

| ID | PASO | MÉTODO | MUTA PRODUCTION | AUTORIZA | VERIFICACIÓN | ROLLBACK |
|---|---|---|---|---|---|---|
| `M-01` | **Provisionar el destino de V2** (proyecto/host del worker) sin dominio | consola del host | NO (infra nueva) | owner (cuenta) | el worker responde en su URL propia | destruir el proyecto |
| `M-02` | **Fijar variables del host**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RUNTIME_TARGET` **ausente o `production`** | panel del host | NO (config) | ingeniería + registro en `P1-10` | un build de prueba resuelve `env=production` en el log de build | borrar variables |
| `M-03` | **Crear los 4 buckets** con sus políticas | SQL manual del owner | **SÍ** (aditivo) | `OA-02` | subida autenticada 200 en los 4; `NoSuchBucket` desaparece | borrar buckets vacíos |
| `M-04` | **Montar Supabase Auth** (`supabaseAuthMounted = true`) | migración de identidad | **SÍ** (cambio de modo) | `OA-03` | una identidad Supabase completa login y recibe token válido | **ver §8.3 — es la mutación menos reversible del plan** |
| `M-05` | **Ejecutar los paquetes SQL** del camino P0 en la ventana autorizada | pegado manual del owner | **SÍ** | `OA-02` + 8 condiciones | verifier post-run por paquete | `R2_*_ROLLBACK.sql` de cada paquete |
| `M-06` | **Desplegar el consumidor de `pg_notify`** | deploy de función/proceso | **SÍ** | `OA-02` | una foto subida llega a `ready` sin intervención | apagar el consumidor |
| `M-07` | **Publicar el texto legal** en las 4 rutas | cambio de contenido en `approved/` → rebuild | **SÍ** (superficie pública) | `OA-05` | las 4 rutas sirven texto definitivo; ninguna dice «en preparación» | volver al commit anterior |
| `M-08` | **Cablear monitorización de errores** | SDK + DSN | **SÍ** (config) | owner (cuenta) | un error provocado en preview aparece en el panel | retirar DSN |
| `M-09` | **Cutover de dominio** (V1 → V2) | DNS / asignación de dominio del host | **SÍ** (irreversible sin ventana) | `OA-04` | `chactivo.com` sirve el HTML de V2 con 200 | repuntar al deployment V1 anterior |

**Nada de esta tabla se ejecuta en este gate.** `PRODUCTION_CHANGED = NO`.

### §4.1 · Lo que M-04 arrastra y el runbook no puede inventar

- **Volumen de identidades a migrar:** `UNKNOWN` en este documento. El recon de
  identidad midió que Supabase Auth tiene un conjunto de usuarios propio y que
  Production opera con Firebase; el inventario exacto de cuentas con datos
  asociados no está en ninguna fuente medida hoy.
- **Coexistencia:** ¿pueden convivir Firebase y Supabase durante la ventana, o el
  corte es atómico? Ninguna fuente lo responde. Si es atómico, `M-04` es el punto
  de no retorno del lanzamiento.
- **Datos huérfanos:** sin `M-03` y sin las FK corregidas (`AMD-13`, `R-03`), un
  corte de identidad puede dejar filas sin dueño. `AMD-13` está `READY` como
  diseño y **no aplicado**.

### §4.2 · Conflicto de configuración del host (medido, nuevo)

> **CORREGIDO por `V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1`.**
> El host **no** estaba abierto: `DEC-INFRA-01 = RESOLVED_VERCEL` (owner, 2026-10-27),
> proyecto **nuevo** con root `approved/` y preset Nitro `vercel`
> (`V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` C-1…C-6). Y los 21 redirects **sí**
> están implementados en código y probados (`src/v2/legacy-routes.*`,
> `src/test/seo-redirect-preservation.test.ts`). Lo que sigue es cierto sólo en
> su mitad de cabeceras.

`approved/` **no tiene** `vercel.json`. El `vercel.json` del repositorio apunta a
`dist` y pertenece a V1. Si se despliega `approved/` en el proyecto Vercel
existente sin más, ese proyecto busca `dist/` — que V2 no produce, porque produce
`.output/` con `wrangler.json`. El resultado no es un fallo ruidoso: es un sitio
que sirve HTML viejo o vacío.

Las **7 reglas de cabeceras** y el **rewrite SPA** existen **sólo** en ese
`vercel.json`. Los 21 redirects, en cambio, V2 los resuelve en el entry SSR
(`src/v2/legacy-routes.json`, `legacy-routes.ts`, `server.ts:57-81`), porque un CDN
no puede emitir `410` ni excluir las rutas reales de V2. **El residuo real son las
cabeceras**: `approved/` debe declararlas en su propio `vercel.json`.

**Consecuencia operativa:** elegir host es elegir qué hay que **reimplementar**.
No es una decisión de infraestructura neutra.

### §4.3 · Los seis puntos de autorización del owner (`OA-01` … `OA-06`)

Ninguno se ejerce en este gate. Cada uno tiene **alcance cerrado**: autoriza ese
acto, contra ese target, y nada más.

| ID | AUTORIZA | TARGET | **NO** AUTORIZA | HABILITA |
|---|---|---|---|---|
| `OA-01` | crear una identidad de prueba con `service_role` | QA `lbabocnkvdxjuddbaarn` | nada en Production | `R-01`, `R-04` |
| `OA-02` | ejecutar **ese** SQL, con **ese** hash, en **ese** target | el que se nombre | otro script, otro hash, otro proyecto | `M-03`, `M-05`, `M-06` |
| `OA-03` | abrir la ventana de migración de identidad | Production | tocar datos fuera de la ventana | `M-04` |
| `OA-04` | mover el dominio a V2 | `chactivo.com` | el contenido ni la indexación | `M-09` |
| `OA-05` | publicar el texto legal y el canal de contacto | superficies públicas | qué dato se publica (eso es `Q-01`/`Q-12`) | `M-07` |
| `OA-06` | confirmar la revocación en los paneles de IA | proveedores | nada del producto | `P1-13` |

**Dos reglas que no se relajan:**

```
Una aprobación histórica NO aplica a un gate nuevo ni a identidades nuevas.
La existencia del artefacto NO es la autorización — y la validación local
tampoco lo es.
```


---

## §5 · FASE 3 · DEPLOY (privado)

Objetivo: V2 servido en una URL real, **no indexable**, sin dominio público.
El build de hoy (`.output/server/wrangler.json`, 2026-10-30 11:35) es un
**candidato local**, no un deployment.

| ID | PASO | COMANDO / MECANISMO | CONDICIÓN DE VERDE |
|---|---|---|---|
| `D-01` | Build de release privado | `build` con `VITE_PUBLIC_INDEXABLE` **sin definir** | el script genera `sitemap.xml` vacío y `robots.txt` con `Disallow: /` |
| `D-02` | Guardas del artefacto | lectura del build | `wrangler.json` → `name` del proyecto V2 · `compatibility_date` fijada · `no dist/` · `VITE_RUNTIME_TARGET ≠ qa` · `RUNTIME_TARGET` ausente o `production` |
| `D-03` | Guarda de secretos del cliente | inspección del bundle del navegador | **0** `service_role`, **0** `sk-`, **0** claves de proveedor IA en el cliente |
| `D-04` | Subir el deployment | mecanismo del host (P1-03) | URL de preview responde 200 · se **anota el deployment id** |
| `D-05` | Confirmar noindex servido | `curl` a la URL del deployment | `X-Robots-Tag: noindex` o `<meta name="robots" content="noindex">` en **todas** las rutas públicas |

```
DEPLOY en este gate = NO
```
`D-02` y `D-03` son las dos guardas que evitan repetir el incidente `R-16`: el
build servido hoy por V1 sigue llevando **dos literales de clave** con
`cache-control: public, max-age=31536000, immutable`.

---

## §6 · FASE 4 · POST_DEPLOY_PRIVATE — humos

Cada humo tiene un **resultado esperado medido hoy**. Si el esperado es ROJO, el
humo **no se ejecuta para aprobar**: se ejecuta para confirmar que sigue rojo y se
detiene el recorrido.

| ID | SUPERFICIE | QUÉ SE PRUEBA | ESPERADO HOY | ESTADO |
|---|---|---|---|---|
| `S-01` | **Auth** | `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer` contra el backend real | `BLOCKED` por `R-01` (`0` llamadas remotas) y `R-13` (identidad no montada) | `BLOCKED` |
| `S-02` | **Onboarding** | edad 18+ → normas → recibo | `onboarding.acceptPolicyAge` existe; la aceptación de normas está **deshabilitada** y la operación con recibo **no existe** en el contrato (P0-10) | `BLOCKED` |
| `S-03` | **Foto** | subir → `processing` → `ready` | se queda en `processing`: 0 consumidores de `pg_notify` (`R-02`) | `BLOCKED` |
| `S-04` | **Chat** | hilo, envío, respuesta, avisos | el contrato no expone participantes ni mensajes de sistema; lo que hay es `PARTIAL` (`R-05`) | `PARTIAL` |
| `S-05` | **Personas** | `people.list` + tarjeta | `AVAILABLE_AFTER_BOUNDED_FIX`; depende de `P0-04` | `PARTIAL` |
| `S-06` | **Soporte** | `/soporte` caso bootstrap | ruta existe; el canal legal de privacidad **no** (`R-12`) | `PARTIAL` |
| `S-07` | **Moderación** | ¿hay superficie? | **no hay nada que probar**: 0 operaciones de moderación en el contrato. El humo verde es «la ausencia es explícita y no se promete» | `BLOCKED` (`R-04A`) |
| `S-08` | **Error monitoring** | provocar un error | `NOT_STARTED`: no hay dónde mirar (0 proveedores) | `NOT_STARTED` |
| `S-09` | **Página de error** | ruta inexistente y excepción | `errorComponent` en español (`src/routes/__root.tsx:43-54`) | `READY` |
| `S-10` | **Redirects legacy** | los 21 permanent del `vercel.json` de V1 | **21/21 resueltos en código** (`src/v2/legacy-routes.*`) y probados; el residuo son las 7 cabeceras | `READY` *(corregido)* |
| `S-11` | **Salud del servicio** | ¿hay endpoint que diga «estoy vivo»? | **no existe** — no hay humo posible | `UNKNOWN` |
| `S-12` | **Buckets** | subida autenticada a los 4 | `404 NoSuchBucket` en 4/4 | `BLOCKED` |

```
POST_DEPLOY_PRIVATE · humos
  READY 2 (S-09, S-10) · PARTIAL 3 (S-04, S-05, S-06)
  BLOCKED 5 (S-01, S-02, S-03, S-07, S-12) · NOT_STARTED 1 (S-08) · UNKNOWN 1 (S-11)
```

### §6.1 · Disparadores de rollback (criterio, no opinión)

Cualquiera de estos, **en la ventana de humos**, detiene el recorrido y dispara la
fase 6 sin discusión:

```
RT-01  cualquier humo marcado READY hoy pasa a ROJO
RT-02  el deployment sirve index,follow en una ruta privada
RT-03  aparece en el bundle del cliente un `service_role`, `sk-` o clave de proveedor
RT-04  una operación marcada CERTIFIED_AVAILABLE devuelve error de contrato (no de red)
RT-05  la página de error deja de estar en español o expone traza
RT-06  supabaseAuthMounted cambió sin que el paso M-04 lo registrara
RT-07  tokens o literales aparecen en logs del host
```

**No hay disparador de negocio** («pocos usuarios»): no es observable con lo que
existe hoy.

---

## §7 · FASE 5 · PUBLIC_SWITCH

`D-LAUNCH-03`: el switch es el **último** paso. Dos actos, y son distintos:

```
SW-A  el HTML servido cambia ............ dominio apunta al deployment V2
SW-B  el HTML servido pasa a indexable .. rebuild con VITE_PUBLIC_INDEXABLE=true
```

| ID | PRERREQUISITO | CONDICIÓN | ESTADO |
|---|---|---|---|
| `PS-01` | **Legal** | 5 preguntas bloqueantes respondidas (`Q-01`, `Q-03`, `Q-05`, `Q-09`, `Q-10`) y 4 textos publicados | `BLOCKED` — 0/5, 4 placeholders |
| `PS-02` | **Aceptación UX** | los 14 bloqueantes del contrato de aceptación cerrados | `BLOCKED` |
| `PS-03` | **SEO** | build con el flag → `verify:release` en verde **sobre el HTML servido**: 9 URLs en sitemap, canonical a `https://chactivo.com`, `noindex` en privadas | `PARTIAL` — el guardián existe, el served HTML no |
| `PS-04` | **Redirects** | las 21 URLs legacy siguen devolviendo 301 a su destino | `BLOCKED` — 0 en código V2 |
| `PS-05` | **Analítica** | decidido si hay GA4 y, si lo hay, con consentimiento; `ESSENTIAL_ONLY` medido con 0 cookies | `BLOCKED` — `Q-05` |
| `PS-06` | **Disponibilidad** | alguien mira el servicio y sabe en < 5 min si está caído | `UNKNOWN` — sin endpoint de salud, sin monitor |
| `PS-07` | **Fallback de incidente** | existe un acto escrito para volver a noindex y a V1, y quién lo firma | `NOT_STARTED` |
| `PS-08` | **Ventana y responsable** | fecha/hora y una persona nombrada con capacidad de ejecutar la fase 6 | `NOT_STARTED` |

```
PUBLIC_SWITCH_READY = NO
```

### §7.1 · Lo que el switch **no** arregla

Indexar no crea producto. Con `SW-B` activo, la portada V2 ofrece un `_app` cuya
puerta (`/ahora`, `/chat`, `/personas`) exige onboarding, que exige foto `ready`,
que no existe. **Publicar antes de cerrar `P1-08` es indexar una puerta cerrada** —
y el daño es de reputación de buscador, no de código.

---

## §8 · FASE 6 · ROLLBACK

### §8.1 · Anclas de vuelta atrás

| ID | QUÉ DESHACE | MECANISMO | VELOCIDAD | REQUISITO PREVIO |
|---|---|---|---|---|
| `RB-01` | frontend (deployment) | volver al deployment anterior en el host | minutos | **deployment id anterior anotado en `D-04`** — hoy `UNKNOWN` |
| `RB-02` | indexación | rebuild con `VITE_PUBLIC_INDEXABLE` sin definir | ~1 build | ninguno (`PS-03`) |
| `RB-03` | dominio | repuntar DNS/host al deployment V1 | minutos-horas (TTL) | TTL conocido — `UNKNOWN` |
| `RB-04` | paquete SQL | `R2_*_ROLLBACK.sql` del paquete | minutos | haber ejecutado `M-05` con su rollback a mano |
| `RB-05` | buckets | retirar buckets **vacíos** | minutos | que no tengan objetos: si tienen, hay pérdida |
| `RB-06` | consumidor de foto | apagar el proceso | minutos | `M-06` desplegado |
| `RB-07` | identidad | volver a Firebase | **no está diseñado** | `UNKNOWN` — ver §8.3 |
| `RB-08` | texto legal | revertir el commit de `M-07` | 1 build | commit limpio |
| `RB-09` | variables del host | restaurar el inventario `P1-10` | minutos | `P1-10` hecho |

### §8.2 · Condiciones que hacen el rollback **inseguro**

1. **`M-04` ejecutado con escrituras nuevas.** Si hay cuentas creadas después del
   corte, volver a Firebase las abandona. `RB-07` no existe como diseño: no hay
   plan de vuelta.
2. **Caché inmutable del bundle.** El bundle servido hoy por V1 tiene
   `max-age=31536000, immutable`. Un rollback de frontend **no** alcanza a quien
   ya tiene el bundle cacheado: el rollback es instantáneo en origen y **no** en
   el cliente.
3. **`M-05` sin rollback a mano.** Si el rollback del paquete se busca en el
   repositorio en medio del incidente, se ejecutó mal.
4. **`M-07` publicado.** Revertir texto legal publicado puede ser, en sí, un acto
   con consecuencia jurídica. Ninguna fuente lo decide: `CONFLICT_REQUIRES_OWNER`.
5. **`RB-05` con datos.** Borrar un bucket con objetos no es rollback: es pérdida.

### §8.3 · La asimetría que define el lanzamiento

```
Frontend   → reversible ............ deployment id (RB-01)
Indexación → reversible ............ flag (RB-02)
Dominio    → reversible con demora . DNS/TTL (RB-03)
SQL        → reversible si se preparó (RB-04)
Identidad  → NO reversible hoy ...... RB-07 no existe (§8.2.1)
```

Por eso el switch se ordena así: **todo lo reversible primero, la identidad al
final de la fase 2, y el dominio después de que la identidad lleve tiempo
verificada.** Invertir ese orden convierte el primer incidente en definitivo.

---

## §9 · Las siete listas

### §9.1 · `CRITICAL_PATH_ITEMS` — el orden, y nada se salta

| # | ITEM | FASE | ESTADO | DUEÑO |
|---|---|---|---|---|
| 1 | `P1-01` realinear `CONTRACTS.sha256` (`R-08`) | 1 | `BLOCKED` | ingeniería |
| 2 | `P1-02` commit del árbol canónico (`R-07`) | 1 | `PARTIAL` | ingeniería + humano |
| 3 | `P1-03` pipeline con deployment id (`R-09`) | 1 | `NOT_STARTED` | ingeniería |
| 4 | `P1-10` inventario de entorno del host | 1 | `UNKNOWN` | **sin dueño** |
| 5 | `P1-11` monitorización de errores | 1 | `NOT_STARTED` | **sin dueño** |
| 6 | `P1-12` backup/restauración probada | 1 | `UNKNOWN` | **sin dueño** |
| 7 | `P1-05` + `M-03` los 4 buckets (`R-15`) | 1→2 | `BLOCKED` | ingeniería + owner |
| 8 | `P1-04` + `M-04` identidad Supabase (`R-13`) | 1→2 | `NOT_STARTED` | ingeniería + owner |
| 9 | `P1-08` + `M-06` productor de foto (`R-02`) | 1→2 | `BLOCKED` | ingeniería |
| 10 | `P1-07` + `M-07` textos legales (`R-10/11/12`) | 1→2 | `BLOCKED` | owner + abogado |
| 11 | `P1-06` moderación mínima (`R-04A`) | 1 | `BLOCKED` | producto + ingeniería |
| 12 | `P1-09` certificación por operación (P0-20) | 1 | `PARTIAL` | ingeniería |
| 13 | `P1-13` revocación verificada (`R-16`) | 1 | `PARTIAL` | owner |
| 14 | `D-01…D-05` deploy privado | 3 | no ejecutable | ingeniería |
| 15 | `S-01…S-12` humos | 4 | no ejecutables | ingeniería + Agent 3 |
| 16 | `PS-01…PS-08` prerrequisitos del switch | 5 | `BLOCKED` | varios |

**El camino real son los ítems 1–13.** Los 14–16 son posteriores a todos ellos y no
pueden adelantarse.

### §9.2 · `PARALLELIZABLE_ITEMS`

| CARRIL | ITEMS | POR QUÉ PUEDE IR EN PARALELO |
|---|---|---|
| **Contrato y Git** | `P1-01`, `P1-02` | no dependen de backend ni de nadie externo |
| **Carril jurídico** | `P1-07` (texto), `PS-01`, `PS-05` | depende del abogado, no de ingeniería; su latencia es la más larga y la más incierta |
| **Ventana de backend** | `M-03` (buckets) + `M-05` (SQL) | misma ventana autorizada, mismo target, mismo rollback |
| **Observabilidad** | `P1-11`, `P1-12`, `PS-06` | se pueden montar **antes** de que exista nada que observar |
| **Carril del owner** | `P1-13`, `M-08` | sólo requiere paneles |
| **Copy y aceptación** | `PS-02` | no depende de backend |

**Nada de `M-04` es paralelizable con nada.** Es el paso serial del lanzamiento.

### §9.3 · `OWNER_ACTIONS` (Daniel) — actos, no decisiones

| ID | ACCIÓN | BOLSA | HABILITA |
|---|---|---|---|
| `OS-01` | crear el buzón de privacidad **para uso interno** | A (preparación) | `R-12` en su mitad técnica |
| `OS-03` | leer y anotar 3 regiones (Firebase · Cloudinary · Vercel) | A | `OI-02` |
| `OS-04` | mirar paneles IA y anotar fecha/nombre de cada revocación | A | `P1-13` |
| `OS-05` | autorizar `createUser` en QA **dentro de un gate técnico nombrado** | B | `R-01`, `R-04` |
| `OS-06` | pegar el SQL preparado en la ventana autorizada | B | `M-03`, `M-05` |
| `OS-02` | qué parte de la identidad se publica | C (abogado) | `P1-07` |

```
NEW_OWNER_DECISIONS_REQUIRED = 0   ·   SENSITIVE_DATA_REQUESTED = 0
```

### §9.4 · `COUNSEL_ACTIONS`

| ID | ACCIÓN | BLOQUEA |
|---|---|---|
| `Q-01` · `Q-03` · `Q-05` · `Q-09` · `Q-10` | las **5 `LEGAL_P0_BLOCKER`**: sujeto responsable · base jurídica de las 22 categorías · cookies/GA4 · menores · baja de cuenta | **`PS-01` y `PS-05`** |
| Las otras 10 | 7 `LEGAL_PRELAUNCH_USEFUL` · 1 `POST_LAUNCH_SAFE` (`Q-14`) · 1 `ENGINEERING_DEPENDENCY` (`Q-11`) · 1 `OWNER_SETUP_REQUIRED` (`Q-12`) | no bloquean el switch |

**Ninguna respuesta jurídica crea el código que falta.** 5 de las 15 dependen de
ingeniería (`Q-05`, `Q-09`, `Q-10`, `Q-11`, `Q-15`).

### §9.5 · `ENGINEERING_ACTIONS`

| ID | ACCIÓN | RIESGO |
|---|---|---|
| `P1-01` | regenerar `delivery/CONTRACTS.sha256` | `R-08` |
| `P1-02` | commit + push del árbol canónico (+12) | `R-07` |
| `P1-03` | pipeline con deployment id registrado | `R-09` |
| `P1-04` | plan de migración de identidad con vuelta atrás | `R-13` |
| `P1-08` | consumidor de `pg_notify` | `R-02` |
| `P1-09` | certificación por operación con `remoteCertification: true` | `R-14` |
| `RB-07` | **diseñar** la vuelta atrás de identidad (hoy no existe) | `R-13` |
| `P1-11` | monitorización de errores | sin registro |
| `S-10` | reimplementar los 21 redirects en V2 | sin registro |
| `S-11` | endpoint de salud | sin registro |

### §9.6 · `PRODUCTION_MUTATIONS` — las nueve, y sólo esas

```
M-01 provisioning de host .............. NO muta Production (infra nueva)
M-02 variables del host ................ NO muta Production (config)
M-03 crear 4 buckets ................... SÍ  aditivo
M-04 montar Supabase Auth .............. SÍ  cambio de modo — menos reversible
M-05 paquetes SQL ...................... SÍ  con rollback por paquete
M-06 consumidor de foto ................ SÍ  aditivo, apagable
M-07 publicar texto legal .............. SÍ  superficie pública
M-08 monitorización .................... SÍ  config
M-09 cutover de dominio ................ SÍ  irreversible sin ventana

PRODUCTION_MUTATION_STEPS = 9
MUTAN PRODUCTION = 7 (M-03…M-09)
```

### §9.7 · `ROLLBACK_DEPENDENCIES`

| ROLLBACK | DEPENDE DE | SI FALTA |
|---|---|---|
| `RB-01` frontend | deployment id anterior (`D-04`) | no hay a dónde volver |
| `RB-03` dominio | TTL del DNS | el rollback tarda lo que tarde la caché DNS |
| `RB-04` SQL | rollback escrito **antes** de ejecutar | se improvisa en incidente |
| `RB-05` buckets | que estén vacíos | hay pérdida de datos |
| `RB-07` identidad | **diseño inexistente** | el rollback no existe |
| `RB-02` indexación | un build | minutos, pero **no** alcanza clientes con caché inmutable |

---

## §10 · Salida

```
GATE                                = V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1

PRE_DEPLOY_GATES                    = 14
  READY 0 · PARTIAL 4 · BLOCKED 5 · NOT_STARTED 3 · UNKNOWN 2
PRODUCTION_MUTATION_STEPS           = 9   (7 mutan Production)
OWNER_AUTHORIZATION_POINTS          = 6   (OA-01 … OA-06 · §4.3)
ROLLBACK_POINTS                     = 9   (RB-01 … RB-09)
PUBLIC_SWITCH_PREREQUISITES         = 8   (PS-01 … PS-08 · 0 cumplidos)
UNKNOWN_ITEMS                       = 8   (UN-05 cerrado por DEC-INFRA-01)
UNOWNED_CRITICAL_ITEMS              = 0   (cerrado por …_GAPS_OWNERSHIP_AND_HANDOFF_R1)

CRITICAL_PATH_ITEMS                 = 16  (13 reales hoy)
PARALLELIZABLE_ITEMS                = 6 carriles
OWNER_ACTIONS                       = 6   (OS-01 … OS-06 · 3 preparables, 0 ejecutables)
COUNSEL_ACTIONS                     = 15  (5 bloquean el switch)
ENGINEERING_ACTIONS                 = 10

EXIT_CRITERIA_MET                   = 0 / 8
PUBLIC_SWITCH_READY                 = NO
PRODUCTION_READY                    = NO
ROLLBACK_FULLY_AVAILABLE            = NO   (RB-07 no existe)

APPROVED_CHANGED                    = NO
SQL_EXECUTED                        = NO
QA_MUTATIONS                        = 0
PRODUCTION_CHANGED                  = NO
DEPLOY                              = NO
OWNER_DECISIONS_REOPENED            = 0
```

### §10.1 · `UNKNOWN_ITEMS` (9)

```
UN-01  inventario de variables del host de V2 y su dueño          (P1-10)
UN-02  backup y restauración de Production: existe, se probó      (P1-12)
UN-03  deployment id anterior del sitio, para RB-01               (§8.1)
UN-04  TTL del DNS de chactivo.com, para RB-03                    (§8.1)
UN-05  ~~host definitivo de V2~~ → CERRADO: `DEC-INFRA-01 = RESOLVED_VERCEL`
UN-06  volumen de identidades a migrar en M-04                    (§4.1)
UN-07  si Firebase y Supabase pueden coexistir en la ventana      (§4.1)
UN-08  endpoint de salud / criterio de «está vivo»                (S-11)
UN-09  identidad de la cuarta credencial candidata (7fc743a2…)    (R-16)
```

### §10.2 · `UNOWNED_CRITICAL_ITEMS` (7)

> **CERRADO** por `V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1`:
> los 7 tienen dueño y gate. Dos nunca fueron huérfanos (`UO-03` host decidido el
> 2026-10-27; `UO-04` redirects ya escritos y probados). Ver ese documento §1.

Los siete, con la clasificación corregida: `TRULY_UNOWNED` 1 (health) ·
`ALREADY_OWNED` 2 (host, redirects) · `PARTIALLY_OWNED` 4 (monitorización, backup,
ventana, ensayo) · `ITEMS_WITHOUT_OWNER = 0`.

```
UO-01  monitorización de errores — nadie la ha reclamado           (P1-11)
UO-02  backup/restauración verificada — nadie                    (P1-12)
UO-03  ~~decisión y responsabilidad del host de V2~~  ALREADY_OWNED (§4.2)
UO-04  ~~reimplementación de los 21 redirects legacy en V2~~  ALREADY_OWNED (S-10)
UO-05  endpoint de salud y criterio de disponibilidad            (S-11)
UO-06  ejecución y firma de la ventana del PUBLIC_SWITCH         (PS-08)
UO-07  ensayo del rollback (nadie ha probado RB-01…RB-09)        (§8)
```

**La regla que este runbook instala:** un runbook con huecos sin dueño no es un
runbook; es una lista de deseos. Los siete de arriba deben tener nombre **antes**
de que la fase 2 se abra.

### §10.3 · Lo que este gate deja dicho, y lo que no

**Dicho:** el orden exacto, las nueve mutaciones, los seis puntos de autorización,
los nueve rollbacks, los ocho prerrequisitos del switch, y los siete huecos que
nadie ha reclamado. Y la asimetría que gobierna todo: **identidad no tiene vuelta
atrás diseñada**.

**No dicho, a propósito:** fechas. Ningún tramo se estima aquí salvo por su
naturaleza (`V2_PRELAUNCH_CRITICAL_PATH_R1.md:90-101`), y el carril jurídico no
tiene horizonte estimable.

```
VEREDICTO: V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_READY
```

**STOP.**
