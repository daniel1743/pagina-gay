# OD-L3 — SANCIÓN DE NORMAS DE LA COMUNIDAD Y SELLO DE VERSIÓN
## RECONCILIACIÓN FACTUAL Y DE GOBERNANZA (R1)

- **Destino Canónico en Producto**: `/legal/normas`
- **Estado Actual de Gobernanza**:
  ```text
  NORMS_VERSION      = NOT_APPROVED
  CURRENT_GATE       = BLOCKED_OWNER_DECISION
  NORMS_RECORDABLE   = false (en src/routes/incorporacion/index.tsx)
  URL LEGACY         = /normas-comunidad -> 301 Redirect a /legal/normas
  ```
- **Principio Fundamental**: Antigravity **NO** asigna números ni versiones de normas automáticamente. La autoridad de versión emana exclusivamente de la decisión explícita del Owner.

---

## 1. Distinción Obligatoria de Categorías

Para evitar inducir a error sobre lo que la aplicación exige hoy frente a lo que está en borrador:

1. **`TECHNICALLY_ENFORCED_RULE`** (Reglas aplicadas técnicamente por el código hoy):
   - Mayoría de edad (18+): requisito booleano en incorporación (`onboarding.requirements`).
   - Existencia de foto de rostro: requisito bloqueante para obtener estado `eligible`.
   - Bloqueo mutuo: implementado en RPC `safety_block` y tabla `public.blocks` (oculta en discovery y bloquea interacción).
   - Reporte de usuario: implementado en RPC `safety_report` y tabla `public.reports` con recepción inmutable.
2. **`CURRENT_CANDIDATE_TEXT`** (Texto borrador en propuesta):
   - El documento `V2_COMMUNITY_NORMS_DRAFT_R1.md` (322 líneas) contiene la redacción propuesta de principios de convivencia, prohibición explícita de comercio sexual en salas públicas y pautas de respeto.
   - **Estado**: Es un borrador no vinculante. No debe afirmarse que el usuario está "cumpliendo normas aprobadas".
3. **`OWNER_APPROVED_NORMS`** (Normas formalmente sancionadas):
   - Estado actual: **`INEXISTENTE`** (`NORMS_VERSION = NOT_APPROVED`).
   - Solo existirá cuando el Owner adopte formalmente una versión oficial mediante OD-L3.

---

## 2. Qué Debe Aprobar el Owner (`WHAT_OWNER_MUST_APPROVE`)

1. **Aprobación de la redacción**:
   Confirmar que el articulado propuesto en `V2_COMMUNITY_NORMS_DRAFT_R1.md` refleja la filosofía, tono y límites de tolerancia que el Owner desea establecer para Chactivo.
2. **Asignación del sello formal de versión**:
   Fijar la cadena identificadora de versión canónica (ej. `2026-11-03.1`).

---

## 3. Qué Desbloquea la Aprobación (`WHAT_APPROVAL_UNLOCKS`)

La firma de OD-L3 desencadena los siguientes pasos operativos en cadena:

1. **Desbloqueo de MORADO en Backend / QA**:
   - MORADO queda autorizado para introducir la clave de requisito `norms` en la tabla/función de incorporación de Supabase.
   - El backend pasará a almacenar de forma auditable: `user_id`, `version_normas = '2026-11-03.1'`, `timestamp_aceptacion`.
2. **Desbloqueo de Frontend en Incorporación**:
   - En `src/routes/incorporacion/index.tsx`, `NORMS_RECORDABLE` podrá pasar de `false` a `true`.
   - La casilla del paso 3 (*"He leído y acepto las normas de la comunidad"*) se volverá interactiva, permitiendo que el usuario satisfaga el requisito con respaldo real en servidor.
3. **Publicación en la Superficie Canónica**:
   - En `src/routes/legal/$slug.tsx`, el panel de espera de `/legal/normas` se reemplaza por el texto definitivo y su encabezado de versión oficial sancionada.

---

## 4. Qué Permanece Técnico tras la Aprobación (`WHAT_REMAINS_TECHNICAL_AFTER_APPROVAL`)

1. La verificación automatizada de backend para impedir que un token acceda a salas sin haber registrado la aceptación de la versión exacta aprobada.
2. La ejecución de la suite de pruebas de regresión de incorporación por MORADO.
3. La verificación de que ningún componente de revisión ni mock quede activo en el bundle de producción.
