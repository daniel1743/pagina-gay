# V2 · MATRIZ DE COBERTURA FRONTEND ↔ BACKEND — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · **Modo:** READ_ONLY · **Fecha:** 2026-10-29
**Frontend auditado:** `v2-integration/approved/` · **Contrato:** `2.0.0-design.2`

**Escala de estado (una por fila):**

| Código | Significado |
|---|---|
| `REAL` | FE + BE certificados y alcanzables |
| `FRONTEND_ONLY` | La UI existe y pide datos; no hay backend certificado |
| `FAIL_CLOSED` | La UI existe y **declara** que no está disponible |
| `HIDDEN` | La ruta existe pero muestra `HiddenSurface` |
| `BACKEND_ONLY` | Paquete SQL/QA existe sin superficie |
| `MOCK` | Datos ficticios alcanzables fuera de test |
| `NOT_IMPLEMENTED` | No hay ni FE ni BE |
| `BLOCKED` | Depende de una decisión o de un objeto ausente |
| `UNVERIFIED` | Evidencia insuficiente |

---

## 1 · Tabla maestra por dominio

| Dominio | Frontend | Backend declarado | Backend QA medido | Alcanzable hoy | Estado |
|---|---|---|---|---|---|
| Auth / sesión | ✅ 6 pantallas (`entrar`, `crear-cuenta`, `recuperar`, `restablecer`, `auth/callback`, `AuthForms`) | `AVAILABLE_AFTER_BOUNDED_FIX` (6) | No ejecutado para V2 | ❌ `BACKEND_NOT_READY` | **FRONTEND_ONLY** |
| Onboarding | ✅ 2 rutas + `PhotoPipeline` | `NOT_IMPLEMENTED_YET` (3) | Paquete Agent1 preservado, sin ejecutar | ❌ | **FRONTEND_ONLY** |
| Elegibilidad | ✅ `EligibilityGate`, `presentation-rules.ts` | Ninguna operación propia | — | ❌ (depende de `auth.getState`) | **FRONTEND_ONLY** |
| Foto — lectura | ✅ `BlurredAvatar`, `photo-ports.ts`, endpoints | **2 certificadas en `approved`** | ✅ QA 53/53 conductual + 15/15 runtime | ❌ `AUTH_REQUIRED` (sin puente de sesión) | **FAIL_CLOSED** |
| Foto — escritura | ✅ `PhotoPipeline` (5 pasos) | `NOT_IMPLEMENTED_YET` (5) | Preflight: 0 consumidores de `pg_notify` | ❌ | **FRONTEND_ONLY** |
| Reveal | ✅ `RevealRequests`, `RequestActions` | `NOT_IMPLEMENTED_YET` (4) | QA certificó conducta (53/53) sobre las RPC | Parcial: lectura original certificada | **FRONTEND_ONLY** |
| Chat público (salas) | ✅ `ChatShell`, `ChatParts`, 3 rutas | `AVAILABLE_AFTER_BOUNDED_FIX` (3) | No ejecutado para V2 | ❌ | **FRONTEND_ONLY** |
| Chat privado | ✅ 2 rutas + `MessageReceipts` | `AVAILABLE_AFTER_BOUNDED_FIX` (6) | Certificación QA parcial preservada | ❌ | **FRONTEND_ONLY** |
| Solicitudes privadas | ✅ `/chat/solicitudes`, `RequestActions` | `AVAILABLE_AFTER_BOUNDED_FIX` (4) | ✅ QA 55/55 ×2 | ❌ | **FRONTEND_ONLY** |
| Realtime | ✅ registro por scope (`streams.ts`) | `AVAILABLE_AFTER_BOUNDED_FIX` (5) + 2 `NOT_IMPLEMENTED_YET` | — | ❌ | **FRONTEND_ONLY** |
| Presencia | ✅ `PresenceControls`, `ParticipantsDrawer` | `NOT_IMPLEMENTED_YET` (3) | ✅ QA certificada (conducta) | ❌ | **FRONTEND_ONLY** |
| Personas | ✅ `/personas` + perfil público `/u/$id` | `people.list` NOT_IMPLEMENTED_YET | — | ❌ | **FRONTEND_ONLY** |
| Perfil propio | ✅ `/perfil`, `ProfileEditor` | `AVAILABLE_AFTER_BOUNDED_FIX` (3) | — | ❌ | **FRONTEND_ONLY** |
| Seguridad (bloqueo/denuncia) | ✅ `SafetyActions`, `/ajustes/bloqueos` | `AVAILABLE_AFTER_BOUNDED_FIX` (5) | — | ❌ | **FRONTEND_ONLY** |
| Preferencias | ✅ `/ajustes/privacidad`, `/ajustes/apariencia` | `AVAILABLE_AFTER_BOUNDED_FIX` (3) | — | ❌ (modo sólo lectura) | **FAIL_CLOSED** |
| Notificaciones | ✅ centro + preferencias + PWA educativa | `AVAILABLE_AFTER_BOUNDED_FIX` (3) + 2 `NOT_IMPLEMENTED_YET` | ✅ **P0 Production 51/51** | ❌ en V2 | **FRONTEND_ONLY** |
| Push | ✅ superficie de permiso | `NOT_IMPLEMENTED_YET` (4) | — | ❌ | **NOT_IMPLEMENTED** |
| OPIN | ✅ componentes, 3 rutas | `AVAILABLE_AFTER_BOUNDED_FIX` (14) | — | ❌ (`HiddenSurface`) | **HIDDEN** |
| OPIN histórico | ❌ | `NOT_IMPLEMENTED_YET` | Corpus auditado, sin importar | ❌ | **BACKEND_ONLY (diseño)** |
| Esencias | ✅ `Essences.tsx` + propuesta | Fuera del contrato | — | ❌ (`HiddenSurface`) | **HIDDEN** |
| Álbum / Pase | ✅ `AlbumPanel` (propuesta) | `socialAlbum` NOT_IMPLEMENTED_YET | — | ❌ | **FRONTEND_ONLY** |
| Soporte | ✅ 3 rutas, superficie honesta | Propuesta local, 6 ops `BACKEND_NOT_READY` | — | ❌ | **FAIL_CLOSED** |
| Moderación / staff | ❌ **sin rutas** | Paquete QA R2 (91/91 local) | ❌ no ejecutado en remoto | ❌ | **BACKEND_ONLY** |
| Baja de cuenta | 🟡 fila deshabilitada | Contrato: `NOT_NEEDED_V2` | — | ❌ | **BLOCKED** |
| Legal | ✅ 4 rutas con «texto en preparación» | Sin operación de aceptación | — | ❌ | **BLOCKED** |
| Asistente landing | ✅ `Assistant.tsx` | Endpoint implementado, sin proveedor ni capacidad | — | ❌ | **FAIL_CLOSED** |
| SEO público | ✅ 14 rutas, sitemap, 410, robots | N/A (build-time) | ✅ preview verificado | ✅ (con flag) | **REAL (build)** |
| Admin | ❌ | — | — | — | **NOT_IMPLEMENTED** (V1 vivo) |

---

## 2 · Los cuatro huecos que importan

### 2.1 · UI sin backend: 87 operaciones
Toda operación con UI en `approved/src/**` está detrás de `gatePorts`. Medido: **87 de 102** features tienen referencia en el código de producción; **0** están certificadas en el contrato. El caso extremo es `app.getRules`: `WithRules` envuelve **cada** ruta, así que su ausencia hace que ninguna pantalla tenga límites de paginación.

### 2.2 · Backend sin UI: moderación y staff
El paquete de moderación/staff está validado (91/91 local) y no tiene **ni una ruta** en el frontend canónico. Cinco roles, casos y 14 acciones existen sólo como SQL y documentos. Un backend certificado sin superficie no es producto.

### 2.3 · Superficie sin operación: soporte y legal
- Soporte: 3 rutas navegables que dicen «canal no habilitado». Correcto y honesto; no es funcionalidad.
- Legal: 4 rutas que dicen «texto en preparación». Bloquea la aceptación que el propio onboarding exige.

### 2.4 · Lo único alcanzable de verdad
Dos lecturas de foto, y sólo si existiera un token. El puente (`setPhotoRuntimeAccessToken`) **no tiene llamadores**: `grep -rn setPhotoRuntimeAccessToken src` devuelve una sola línea, la definición en `src/v2/photo-ports.ts:25`.

---

## 3 · Mocks y fixtures: dónde están y por qué no cuentan

| Ubicación | Qué es | Alcanzable en producción |
|---|---|---|
| `src/review/**` (13 archivos) | Arnés visual `/__review` con shims de contrato, capabilities y propuestas | **No** — plugin `apply: serve` (dev only) |
| `src/qa/**` (4 archivos) | LOCAL VISUAL QA: identidad ficticia `Usuario QA` | **No** — doble cerradura `DEV` + `VITE_LOCAL_VISUAL_QA=true` |
| `src/test/**` (58 archivos) | Respuestas aisladas de test | **No** |
| `src/proposals/**` | Puertos propuestos con adaptador indisponible | **No** — `BACKEND_NOT_READY` |

**No se encontró ningún mock alcanzable en el bundle de producción.** El build de Gate 5 midió 0 apariciones de `attachLocalVisualQaPorts`, `qaRead` y fixtures en cliente y servidor.

**Riesgo asociado:** la evidencia visual (19 directorios, 227 archivos) prueba **presentación**, no producto. Gate 8 declara explícitamente «Ningún intento de contacto con Supabase».

---

## 4 · Cobertura de contratos vs cobertura de producto

| Pregunta | Respuesta medida |
|---|---|
| ¿El FE compila contra los contratos? | ✅ 700/701 tests; `typecheck` disponible (`tsgo`) |
| ¿El FE respeta los contratos? | ✅ `design2-contract.test.ts`, `contracts.test.ts` |
| ¿El contrato describe el backend real? | ❌ **No medido.** `remoteCertification: false` |
| ¿El backend cumple el contrato? | `UNVERIFIED` — sólo hay certificaciones por paquete, fuera del manifiesto |
| ¿La UI puede distinguir «vacío» de «error»? | ✅ `ResourceView`, `resources.ts` |

---

## 5 · Autoridad de despliegue

| Artefacto | Dónde | Estado |
|---|---|---|
| `vercel.json` | raíz | `npm run build` → `dist` = **app V1** |
| `firebase.json` | raíz | hosting `dist` = **app V1** |
| `approved/.output/nitro.json` | `approved` | preset `cloudflare-module`; **sin `vercel.json`** |

**Consecuencia:** auditar `approved` y desplegar la raíz son dos actos distintos. Cualquier afirmación del tipo «producción sirve V2» es falsa con la evidencia del repo: la raíz compila `src/App.jsx` (V1, Firebase + Supabase).

---

## 6 · Veredicto

| Métrica | Valor |
|---|---:|
| Dominios con FE completo | 22 / 29 |
| Dominios con BE certificado en el contrato | **0 / 29** |
| Dominios `REAL` | **1 / 29** (SEO de build) |
| Dominios `HIDDEN` por decisión | 2 (OPIN, Esencias) |
| Dominios `BLOCKED` | 3 (baja, legal, soporte S-01) |
| Mocks alcanzables en producción | **0** |

La cobertura FE↔BE no es un problema de calidad de código: es un problema de **certificación**. La UI está terminada y miente lo mínimo posible; el backend no está conectado.

---

## 7 · Dónde se ejecutó cada cosa (verificado con recibo)

Leyenda: **PROD** = aplicado y post-verificado en Production · **QA** = ejecutado contra `lbabocnkvdxjuddbaarn` · **LOCAL** = clúster desechable · **PREP** = preparado, no ejecutado · **UNK** = sin evidencia.

| Dominio | Ejecutado en | Prueba |
|---|---|---|
| Auth / onboarding / elegibilidad | **QA** + **PREP** (patch de sanción) | `preserved/p0-qa-functional-r1/FUNCTIONAL_RUN.json` → ONBOARDING 17/17, ELIGIBILITY 5/5, APP_RULES 4/4; `preserved/auth-onboarding-eligibility-preflight-r1-20261029/README.md` → `PREPARED_NOT_EXECUTED` |
| Foto (subida + reveal) | **QA** únicamente | `preserved/p0-photo-runtime-implementation-qa-r1-20261029/endpoint_live_latest.json` → `total 15 / pass 15`; `preserved/p0-photo-privacy-reveal-qa-r1-20261029/evidence-behavioral/behavioral_latest.json` → `46/46` + `t12 7/7` |
| Solicitudes / chat privado | **PROD** (RPC base) + **QA** (fix) | `R2_4_V3_PRODUCTION_APPLY_RECEIPT.json` → `R2_4_V3_APPLIED`; `preserved/p0-qa-requests-recert-r1/REQUESTS_RECERT_RUN.json` → `REQUESTS_PASS=true` |
| Presencia | **PROD** (superficie) + **QA** (conducta) | `R2_5_STAGE_B2A_PRODUCTION_APPLY_RECEIPT_V2.json` → `PRODUCTION_APPLY_AND_POSTSTATE_VERIFIED`; `FUNCTIONAL_RUN` → PRESENCE 17/17 |
| Notificaciones | **PROD** (contención de identidad) + **QA** (C06) | `R2_3_PRODUCTION_APPLY_RECEIPT.json` → `R2_3_NOTIFICATION_IDENTITY_CLOSED`; `preserved/p0-c06-…/C06_RECERT_RUN.json` → `C06_VERIFIED_IN_QA`, 43/43 |
| Moderación / staff | **LOCAL** | `preserved/moderation-staff-qa-r2-20261029/README.md:58-59` → «clúster PostgreSQL 17.11 desechable (puerto 55434)… **Ninguna sentencia se ejecutó contra QA ni Production**» |
| Soporte (tickets) | **UNK** | `tickets` figura en `p0_objects.not_needed`; ausente de `QA_DIFFERENTIAL_MATRIX.json`; sólo V1 `202608270018_tickets.sql` |
| Baja de cuenta | **PREP** | `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md:4` → «DESIGN_ONLY · NO EJECUTABLE» |
| OPIN (archivo) | **UNK** (sólo esquema) | `tables.opin_posts = PRESENT_COMPATIBLE`; 0 apariciones de `opin_posts` en los tres runs funcionales |

**La asimetría decisiva:** ninguna certificación **conductual** de QA (foto 53/53, C06 43/43, requests) se ha ejecutado **contra Production**. Y en Production la foto no puede ejecutarse: sus buckets no existen allí (`bucketsRequiredByClient` → 4 × `MISSING`).
