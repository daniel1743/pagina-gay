# V2 · CAMINO CRÍTICO REAL HASTA PRODUCTION — R1

**Gate:** `V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1` · **Modo:** READ_ONLY · **Fecha:** 2026-10-29

**Regla:** sólo pasos que hoy impiden el switch. No se infla con funcionalidades futuras ni con lo que ya está cerrado.

**Punto de partida medido:** `capabilities.json` = 0/102 certificadas · `remoteCertification: false` · 28 blockers pendientes (23 `OPEN`, 5 `BLOCKED_BY_DEPENDENCY`) · V2 no desplegado · textos legales no publicables · **Production corre Firebase, no Supabase Auth** · **`storage.status = FAIL` en Production**.

---

## 0 · El cuadro

| # | Paso | Depende de | Owner | Engineering | QA | Production | Estado |
|---|---|---|---|---|---|---|---|
| **P0-00** | **MIGRAR IDENTIDAD DE PRODUCTION A SUPABASE / MONTAR SUPABASE AUTH** — `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE` (Firebase = legacy only) | Decisión **ya tomada**; falta ejecución | — | ✅ | ✅ | ✅ | ⛔ **MIGRATION_GAP** |
| **P0-00b** | **Crear los 4 buckets ausentes en Production** (`avatars`, `chat-private`, `chat-public`, `card-media`) | — | — | ✅ | — | ✅ | ⛔ **defecto activo en V1 hoy** |
| **P0-01** | `app.getRules` + `app.getAvailability` versionadas | Decisión de forma del contrato de reglas | — | ✅ | ✅ | ✅ (lectura) | ⛔ `NOT_IMPLEMENTED_YET` |
| **P0-02** | Resolver el drift de `capabilities.json` (§U-1) | — | — | ✅ | — | — | ⛔ **BLOQUEANTE DE AUDITORÍA** |
| **P0-03** | Versionar `v2-integration/` en Git | — | — | ✅ | — | — | ⛔ 0 archivos versionados |
| **P0-04** | Backend V2 vivo (auth + datos + RLS) | P0-01, P0-02 | — | ✅ | ✅ | ✅ | ⛔ `V2_LIVE_BACKEND_AVAILABLE = NO` |
| **P0-05** | 12 operaciones `photo.*` | P0-04 | — | ✅ | ✅ | ✅ | ⛔ puerta de `_app` |
| **P0-06** | Puente de sesión (`setPhotoRuntimeAccessToken`) | P0-04 | — | ✅ | ✅ | — | ⛔ 0 llamadores |
| **P0-07** | `ahora.getSummary` | P0-04, P0-05 | — | ✅ | ✅ | ✅ | ⛔ destino post-login |
| **P0-08** | ~~8 decisiones legales del owner~~ → **3 datos del responsable** (OI-01, OI-02, OI-03) + **revisión jurídica** | `OWNER_DECISIONS_PENDING = 0`; `OWNER_DATA_PENDING = 3`; `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES` | ✅ (datos) | — | — | — | 🟡 decisión cerrada, datos abiertos |
| **P0-09** | Redacción aprobada de 3 documentos | P0-08 | ✅ | 🟡 | — | — | ⛔ |
| **P0-10** | Operación de aceptación de normas con recibo | P0-09 | — | ✅ | ✅ | ✅ | ⛔ no existe en el contrato |
| **P0-11** | `auth.getState` real + callbacks + recuperación | P0-04 | — | ✅ | ✅ | ✅ | 🔵 `AVAILABLE_AFTER_BOUNDED_FIX` |
| **P0-12** | Chat privado: 6 ops + realtime + consentimiento | P0-04, P0-11 | — | ✅ | ✅ | ✅ | 🔵 **el tramo más largo** |
| **P0-13** | Salas públicas: 3 ops + realtime | P0-04, P0-11 | — | ✅ | ✅ | ✅ | 🔵 |
| **P0-14** | Solicitudes privadas: 4 ops | P0-12 | — | ✅ | ✅ | ✅ | 🔵 (QA 55/55 fuera del manifiesto) |
| **P0-15** | Personas + perfiles: `people.list`, `profile.*` | P0-04, P0-05 | — | ✅ | ✅ | ✅ | 🔵 |
| **P0-16** | Seguridad: 5 ops de bloqueo/denuncia | P0-11, P0-15 | — | ✅ | ✅ | ✅ | 🔵 |
| **P0-17** | Presencia: 3 ops + `realtime.presence` | P0-13 | — | ✅ | ✅ | ✅ | ⛔ `NOT_IMPLEMENTED_YET` |
| **P0-18** | Notificaciones: alinear 21/8/10 ↔ 15/7 | Decisión de contrato (`N-FE-02`) | — | ✅ | ✅ | ✅ | 🔵 |
| **P0-19** | `notificationPreferences.*` (2 ops) | P0-18 | — | ✅ | ✅ | ✅ | ⛔ |
| **P0-20** | Certificar el manifiesto: 102 → evidencia por operación | P0-01…P0-19 | — | ✅ | ✅ | ✅ | ⛔ **el acto que enciende V2** |
| **P0-21** | Desplegar el frontend canónico | P0-20 | — | ✅ | — | ✅ | ⛔ `approved` no tiene pipeline |
| **P0-22** | Switch de SEO (`VITE_PUBLIC_INDEXABLE`) | P0-21 | — | — | — | ✅ | ✅ listo (fail-closed) |

---

## 1 · El orden, y por qué

1. **P0-00 antes que P0-02.** El owner ya decidió **V2 = Supabase, Firebase = legacy only** (`D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE`). Todo el contrato V2 (identidad del token, `service_role` de foto, `p_viewer_profile_id`) supone Supabase Auth, y Production corre **Firebase** con `supabaseAuthMounted: false`. Lo que falta no es decidir: es **migrar**. Certificar operaciones sobre un contrato de identidad que Production todavía no implementa es trabajo a deshacer.
2. **P0-00b es un defecto de hoy, no del switch.** `storage.status = FAIL` en Production: el cliente V1 pide `avatars`, `chat-private`, `chat-public` y `card-media`; sólo existe `user-media`. Las subidas fallan con `NoSuchBucket`.
3. **P0-02 antes que cualquier certificación.** Hoy `approved` certifica 2 operaciones que el recibo `delivery/CONTRACTS.sha256` no reconoce. Certificar más sobre un contrato roto multiplica el error. Es además el único paso que **no** depende de backend.
4. **P0-01 es condición de existencia.** `WithRules` envuelve cada ruta con `app.getRules`; sin esa operación no hay ni `/entrar`.
5. **P0-03 antes de P0-04.** No se puede certificar un backend contra un frontend que no está en Git: cualquier regresión es irrecuperable.
6. **P0-08/P0-09/P0-10 en paralelo, en el carril del owner.** Ningún esfuerzo de ingeniería mueve las decisiones legales, y sin normas con recibo el onboarding no se completa aunque todo lo demás funcione.
7. **P0-04 → P0-05 → P0-06 → P0-07.** Cadena obligatoria: sin backend no hay foto; sin foto no hay elegibles; sin `ahora.getSummary` el login entrega a un panel muerto.
8. **P0-12 es el camino más largo.** El registro lo dice: «decide la fecha, no el orden».
9. **P0-20 es el interruptor.** Nada de lo anterior enciende V2 por sí solo: mientras `capabilities.json` no certifique con evidencia, `gatePorts` devuelve `BACKEND_NOT_READY`.

---

## 2 · Lo que NO está en el camino crítico (y por qué)

| Elemento | Razón |
|---|---|
| OPIN | `HIDE_UNTIL_READY` por decisión; su ausencia no impide el switch |
| Esencias | Propuesta fuera del contrato |
| Moderación / staff | Necesaria para operar, no para abrir; hoy sin superficie |
| Baja de cuenta | Contrato la excluye; decisión del owner sin operación |
| Push / VAPID | PWA es manifest-only por decisión |
| Álbum / Pase | Propuesta |
| Asistente IA | Superficie apagada; el landing funciona sin él |
| Soporte S-01 | Canal alternativo; `/soporte` cubre el caso `bootstrap` |
| Migración del archivo OPIN | No bloquea el switch; bloquea OPIN |

> Estos elementos **sí** son necesarios para un lanzamiento sostenido (moderación, sobre todo). No son necesarios para el primer switch.

---

## 3 · Bloqueos que ningún agente puede resolver

| Bloqueo | Quién |
|---|---|
| **Datos del responsable (OI-01..03)** — las 8 decisiones legales ya están tomadas | **Owner** |
| Revisión jurídica de los 3 textos (`LC-01..05`) | **Owner** (abogacía) |
| 3 correcciones de copy del asistente (`B07`, `B15`, `B19`) + `AS-01`, `AS-02` | **Owner** |
| Revocación verificada de 3 claves IA | **Owner** (dashboard del proveedor) |
| Creación de un QA nuevo (límite de plan) | **Owner** |
| Canal SQL de Production | **Owner** (ejecución manual) |
| Features olvidadas sin decisión registrada (chat/foro anónimo, premium, publicidad destacada, `/hetero`) | **Owner** |

> **Corregido en la reconciliación:** las 8 decisiones legales **no** están pendientes (`OWNER_DECISIONS_PENDING = 0` desde el 2026-10-29); lo que falta son 3 **datos** y la revisión jurídica. Y el proveedor de identidad **no** es una decisión abierta: `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE`. Ver `V2_MASTER_AUDIT_RECONCILIATION_R1.md` §D.

---

## 4 · Estimación de forma (sin fechas inventadas)

| Tramo | Naturaleza | Comentario |
|---|---|---|
| P0-02, P0-03 | Horas | Corrección de contrato y `git add` |
| P0-01 | Días | Reglas versionadas + certificación de lectura |
| P0-04 | Semanas | Backend vivo: auth, RLS, proyecciones |
| P0-05, P0-06, P0-07 | Semanas | Foto + elegibilidad + resumen |
| P0-08 → P0-10 | **Depende del owner** | Sin horizonte estimable |
| P0-11 → P0-16 | Semanas | Mayormente sustrato existente + certificación |
| P0-12 | **El tramo largo** | 6 ops + realtime + consentimiento + idempotencia |
| P0-20, P0-21 | Días | Certificar y desplegar |

---

## 5 · Criterio de salida

El switch es posible cuando, y sólo cuando:

1. Production ejecuta el mismo proveedor de identidad que el contrato supone, con `supabaseAuthMounted = true` — o el contrato se reescribe para Firebase.
2. Los 4 buckets que el cliente exige existen en Production (`storage.status` ≠ `FAIL`).
3. `capabilities.json` canónico tiene **≥ 1** operación `CERTIFIED_AVAILABLE` con evidencia por cada tramo del camino P0, y `remoteCertification: true`.
4. `delivery/CONTRACTS.sha256` coincide con los 5 archivos de `src/contracts/`.
5. Una cuenta nueva completa `auth → edad → normas → foto → /ahora` **contra el backend real**, no contra el arnés.
6. Los tres documentos legales tienen texto aprobado y la aceptación deja recibo.
7. `approved` está versionado y tiene pipeline de despliegue.
8. El baseline de Production es posterior al último paquete aplicado (hoy: 2026-10-24).

Hoy se cumplen **0 de 8**.
