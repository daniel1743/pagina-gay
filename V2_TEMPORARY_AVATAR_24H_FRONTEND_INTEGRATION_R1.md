# V2_TEMPORARY_AVATAR_24H_FRONTEND_INTEGRATION_R1

**Gate:** `V2_TEMPORARY_AVATAR_24H_FRONTEND_INTEGRATION_R1`
**Agente:** AGENTE 3
**Modo:** `TARGETED FRONTEND IMPLEMENTATION`
**Prioridad:** `P0_LAUNCH`
**Frontend canónico:** `v2-integration/approved`
**Base:** `V2_TEMPORARY_AVATAR_24H_ELIGIBILITY_FOUNDATION_R1` (`ACCEPTED_FOUNDATION_READY`)
**Fecha:** 2026-10-31
**QA mutado:** no.
**Producción mutada:** no.
**Deploy / commit / push / `git add -A`:** no ejecutados.

---

## 1. Resultado

La capa de presentación del avatar temporal está integrada y probada en local: los cuatro
estados de sesión, la elección de avatar temporal, el estado/CTA, el bloqueo de
participación en `READ_ONLY`, el bloqueo de nuevo contacto privado y el aislamiento de
`LEGACY_UNOWNED`.

**Una pieza no se pudo cerrar**, y no es de diseño: el contrato de cliente
`2.0.0-design.2` no declara ninguna operación para **guardar** la variante elegida
(`src/contracts/ports.ts` sólo tiene `onboarding.getState`, `onboarding.acceptPolicyAge`
y `onboarding.complete`). El contrato backend sí define `set_temporary_avatar(p_variant)`
(§6.3 del contrato de fundación), pero el frontend no tiene puerto para invocarlo.
Por tanto la selección de las 50 variantes es **estado de presentación**, no persistencia,
y el botón de elección no puede confirmar nada al servidor. Ver §6 `TB-FE-01`.

No se inventó una operación, no se simuló éxito, no se usó `localStorage` como autoridad y
no se tocó `capabilities.json` ni `ports.ts` (mtimes: 2026-10-29 y 2026-10-22).

---

## 2. Archivos

**Nuevos**

| Archivo | Contenido |
|---|---|
| `src/v2/temporary-avatar.ts` | Reglas de presentación: validación del objeto aditivo, estado efectivo de sesión, participación derivada, 50 variantes (10 familias × 5 tintes), etiqueta de tiempo restante |
| `src/components/v2/TemporaryAvatar.tsx` | `TemporaryAvatarVisual`, selector de 50, panel de elección, banner de estado, aviso `READ_ONLY`, aviso de privado |
| `src/test/temporary-avatar-integration.test.tsx` | 18 pruebas (14 requeridas + 4 adicionales) |

**Modificados (mínimo necesario)**

| Archivo | Cambio |
|---|---|
| `src/contracts/models.ts` | **Aditivo y opcional**: `SessionState`, `PhotoRequirementState`, `TemporaryAvatarVM`; `AuthSession.status` admite `read_only` y `blocked`; campos opcionales en `OnboardingState` |
| `src/v2/presentation-rules.ts` | `read_only` → `/ahora`; `blocked` → sin destino de producto |
| `src/components/v2/EligibilityGate.tsx` | Estado efectivo desde `onboarding.getState`; `READ_ONLY` entra; `BLOCKED` ve restricción, no producto; `NEED_PHOTO` menciona ambas opciones |
| `src/components/v2/AuthForms.tsx` | El login envía `read_only` a `/ahora` en vez de a incorporación |
| `src/components/v2/layout/AppShell.tsx` | `TemporaryAvatarStatus` sobre `<Outlet />` |
| `src/components/v2/PhotoPipeline.tsx` | Estado + aviso `READ_ONLY`; copy de opciones en el paso de foto |
| `src/routes/incorporacion/index.tsx` | Panel de elección (sólo `AVAILABLE`/`ACTIVE`), estado y aviso |
| `src/routes/_app/perfil.tsx` | Avatar temporal visible cuando no hay foto real |
| `src/routes/_app/u/$personId.tsx` | Oculta iniciar chat privado y explica la foto real |
| `src/routes/_app/chat/salas/$threadId.tsx` | Composer deshabilitado con `participationBlocked` + aviso |
| `src/routes/_app/chat/privados/$threadId.tsx` | Igual que salas |
| `src/test/presentation-rules.test.ts` | `read_only` entra a Ahora; `blocked` no entra |

Superficies congeladas sin cambios de diseño: Ahora, shell de Chat, OPIN, Privados,
responsive aprobado y lenguaje visual de perfil/foto. No se reescribió nada ajeno.

---

## 3. Cómo se consume el contrato

| Campo del servidor | Uso en el frontend |
|---|---|
| `sessionState` | `effectiveSessionStatus` lo antepone al `status` de `auth.getState` cuando la cuenta está autenticada. `READ_ONLY` entra y lee; `BLOCKED` no ve producto |
| `temporaryAvatar.photoRequirementState` | Decide qué se renderiza (elección, banner, aviso, o nada) |
| `temporaryAvatar.variant` | Variante determinista del servidor; el cliente no la recalcula como autoridad |
| `startedAt` / `expiresAt` | Sólo se muestran/leen; **el cliente no calcula el inicio** |
| `remainingSeconds` | Se muestra tal cual llega (`remainingTimeLabel`); si falta, no se inventa |
| `canParticipate` / `canInitiatePrivate` | `false` explícito bloquea; ausente no concede nada |

**Fail-closed:** si `onboarding.getState` falla o no trae el objeto aditivo, la
presentación conserva el comportamiento anterior y no se concede participación ni
elegibilidad desde el cliente. Nunca se simula una respuesta de backend.

**Autoridad:** el backend decide elegibilidad, participación, reloj y variante. El cliente
sólo pinta ese estado; la defensa en UI (composer, iniciar privado) es profundidad, no
autorización.

---

## 4. Estados cubiertos

| Estado | Presentación |
|---|---|
| `BOOTSTRAP` sin foto | Título exacto “Puedes conocer Chactivo con un avatar temporal”, las 4 frases requeridas, selector de 50 y “Subir mi foto”. No redirige en bucle |
| `TEMPORARY_AVATAR_ACTIVE` | Entra al producto; banner con tiempo restante del servidor; participación pública sí |
| `READ_ONLY` | Entra, navega y lee; composer público deshabilitado; CTA “Sube tu foto para seguir participando”; no se le hace logout ni se le trata como `BLOCKED`/anónimo |
| Contacto privado con temporal | Acción oculta y copy exacto: “Para iniciar conversaciones privadas, completa tu perfil con una foto real.” |
| `REAL_PHOTO` | UX normal; sin timer, sin aviso, sin selector |
| `LEGACY_UNOWNED` | Avatar permanente; nunca timer (`TemporaryAvatarStatus` devuelve `null`); sin navegación a perfil por esta vía |

---

## 5. Pruebas

`src/test/temporary-avatar-integration.test.tsx` — **18/18 PASS**

| Requerida por el gate | Prueba |
|---|---|
| BOOTSTRAP sin foto ve la elección | `BOOTSTRAP without photo sees the photo/avatar choice` + `a BOOTSTRAP account without photo reaches the choice through the gate` |
| Elige 1 de 50 | `renders 50 temporary avatar variants and lets the user choose one` |
| `TEMPORARY_AVATAR_ACTIVE` entra | `TEMPORARY_AVATAR_ACTIVE enters the app from the server sessionState` |
| Participación pública | `temporary user renders public participation but cannot initiate private contact` |
| No inicia privado | idem + `explains the real-photo requirement when private contact is blocked` |
| `READ_ONLY` entra y navega | `READ_ONLY can enter and browse without redirect loops` |
| Lee Principal | `READ_ONLY can read Principal` |
| Lee OPIN | `READ_ONLY can read OPIN` (a nivel de gate; ver nota) |
| No envía mensaje público | `READ_ONLY cannot send public messages or publish OPIN` + `READ_ONLY leaves the public composer disabled` |
| No publica OPIN | idem (a nivel de regla; ver nota) |
| Recibe CTA de foto | `READ_ONLY receives the photo CTA` |
| `REAL_PHOTO` UX normal | `REAL_PHOTO returns the normal eligible UX and shows no temporary timer` |
| `LEGACY_UNOWNED` sin timer | `LEGACY_UNOWNED never shows a timer` |
| Sin redirección infinita | `a read-only account on onboarding can reach the photo step without being redirected` |
| Extra | mapeo `sessionState`→estado, participación derivada sin flags, `BLOCKED` sin producto |

**Aritmética de la evidencia**

| Ejecución | Resultado |
|---|---|
| `bun run typecheck` (`tsgo --noEmit`) | limpio |
| Suites dirigidas (5 archivos) | **66/66 PASS** |
| Suite completa (69 archivos, 968 pruebas) | **964 PASS / 4 FAIL** |

Los 4 fallos son **preexistentes y están en archivos que este gate no tocó**:

| Prueba | Archivo culpable | mtime |
|---|---|---|
| `local-visual-qa … overlay` | `src/review/HiddenSurfacesReview.tsx` (12:05), `ReviewRoomThread.tsx` (14:58), `ReviewRoomsPane.tsx` (21:12 ayer) importan `./fixtures` | anteriores al gate (~18:40) |
| `resource-state-integrity ×2` | `src/routes/_app/ahora.tsx` contiene `retry: () => {}` | 2026-10-30 18:56 |
| `revision6 … review_fixtures_not_imported` | `src/components/v2/RoomsPane.tsx` importa `@/review/ReviewRoomsPane` | 2026-10-30 19:19 |

**Notas de honestidad**

- OPIN en V2 es `HiddenSurface` (“OPIN todavía no está abierto”) en `index`, `$opinId` y
  `new`: no existe formulario de publicación ni de comentario que un `READ_ONLY` pueda
  usar. La prueba “no publica OPIN” verifica la regla de participación; la garantía
  visual se apoya además en que la superficie no está construida.
- La prueba de composer usa la misma expresión que la ruta
  (`disabled={participationBlocked}`); no se monta el árbol completo de la ruta de chat.
- El lint global sigue roto por formato previo (≈15k avisos de comillas) y no se usó como
  criterio de este gate.

---

## 6. Bloqueo de integración

### TB-FE-01 — falta la operación de cliente para guardar la variante

| Evidencia | Estado |
|---|---|
| `src/contracts/ports.ts` (mtime 2026-10-22) no declara ninguna operación de avatar temporal | sin puerto |
| `src/contracts/capabilities.json` (mtime 2026-10-29) no tiene entradas de avatar temporal | sin certificación |
| Contrato de fundación §6.3 define `set_temporary_avatar(p_variant smallint)` | existe sólo en backend |
| `onboarding.*` completo está `NOT_IMPLEMENTED_YET` / `available: false` | la vertical entera sigue sin certificar |

**Consecuencia:** las 50 variantes se renderizan y se eligen en UI, pero la elección no se
persiste; al recargar vuelve la variante determinista del servidor. Por eso
`TEMPORARY_AVATAR_SELECTOR_READY` se reporta `NO` en el sentido de “elección efectiva”,
aunque el componente esté completo.

**Qué falta, y de quién es:** engineering debe aprobar y añadir la operación aditiva
(`onboarding.setTemporaryAvatar`) en `ports.ts`, su entrada fail-closed en
`capabilities.json` y el adaptador de la vertical. No se hizo aquí porque AGENTS reserva
la semántica de contratos a engineering y el gate prohíbe refactor no pedido.

### Pendientes de backend (no son de este gate)

`TB-01` tabla ausente en QA · `TB-02` resuelto en frontend (estado `read_only`) ·
`TB-03` SELECT de OPIN usa `is_eligible` · `TB-05` `onboarding_get_state`/`is_eligible`
live sin reemplazar · `TB-06` trigger de privado sin aplicar. Ninguno se resolvió ni se
mutó aquí.

---

## 7. Salida requerida

```text
AUTHSESSION_READ_ONLY_SUPPORTED: YES
ELIGIBILITY_GATE_READ_ONLY_SUPPORTED: YES
TEMPORARY_AVATAR_SELECTOR_READY: NO — 50 variantes renderizan y se eligen; falta persistencia (TB-FE-01)
AVATAR_VARIANTS_RENDERABLE: 50
TEMP_AVATAR_ACTIVE_UI_READY: YES
TEMP_AVATAR_PRIVATE_BLOCK_UI_READY: YES
READ_ONLY_CAN_BROWSE_UI: PASS
READ_ONLY_PARTICIPATION_UI_BLOCKED: PASS
REAL_PHOTO_RESTORE_UI_READY: YES
LEGACY_UNOWNED_UNCHANGED: PASS
FRONTEND_TESTS: 18/18
QA_CHANGED: NO
PRODUCTION_CHANGED: NO
DEPLOY: NO
VERDICT: V2_TEMPORARY_AVATAR_24H_FRONTEND_INTEGRATION_R1_PARTIAL
```

---

## 8. Stop

Implementada únicamente la integración frontend del contrato ya definido; pruebas locales
ejecutadas y documentadas. No se tocó Production, ni Supabase remoto, ni Firebase, ni se
desplegó, commiteó, pusheó ni hizo `git add -A`. El único faltante es la operación de
contrato de §6, que requiere aprobación de engineering.
