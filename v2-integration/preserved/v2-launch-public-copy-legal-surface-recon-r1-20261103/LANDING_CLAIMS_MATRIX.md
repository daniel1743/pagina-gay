# MATRIZ DE CLAIMS Y COPY DE LA LANDING — CHACTIVO V2.0 MVP

- **Superficie**: Landing Page (`/`)
- **Archivos Auditados**:
  - `src/routes/index.tsx`
  - `src/v2/public-routes.json` (entrada `/`)
  - `src/components/v2/Assistant.tsx`
- **Criterios de Clasificación**:
  - `KEEP`: Afirmación verídica y soportada por el MVP certificado.
  - `REWRITE`: Requiere ajuste de redacción para alinearse con el MVP real sin prometer V2.1.
  - `REMOVE`: Debe ser eliminada de la superficie por contradecir el alcance V2.0.
  - `WAIT_FOR_PRODUCTION`: Depende de la habilitación o configuración final en Production.
  - `WAIT_FOR_OWNER_LEGAL`: Requiere sanción o redacción jurídica formal del Owner.
  - `V2_1_DEFERRED`: Función diferida formalmente para V2.1; no debe publicitarse en V2.0.

---

## 1. Tabla de Clasificación de Claims en `src/routes/index.tsx`

| Ubicación | Texto / Claim Visible | Clasificación | Justificación y Diagnóstico | Propuesta de Reconciliación |
|---|---|---|---|---|
| **Línea 81-83** | `Conecta, conversa y comparte.` | `KEEP` | Eslogan de marca aspiracional general, alineado con la identidad aprobada. | Mantener intacto. |
| **Línea 84** | `Salas en vivo, chat privado y personas reales.` | `REWRITE` / `V2_1_DEFERRED` | **Inconsistencia Crítica**: «chat privado» es una capacidad V2.1 formalmente diferida (`privateChat.open = false`). Asimismo, el backend certificado opera en torno a una sala única canónica (`Principal`), no múltiples salas vivas. | Reescribir a: `Conversación en vivo y personas reales.` |
| **Línea 25** | `Aquí se conversa con personas, no con perfiles inventados. Por eso cada cuenta tiene una foto.` | `KEEP` | Cumple el contrato certificado: la foto de perfil (o avatar temporal de 24h) es requisito obligatorio de elegibilidad. | Mantener intacto. |
| **Línea 26** | `Tu foto se ve desenfocada. Tú decides a quién mostrarla.` | `REWRITE` / `V2_1_DEFERRED` | **Promesa V2.1**: «Tú decides a quién mostrarla» promete el flujo de solicitudes de revelado social (`reveal.request/grant`), que está cerrado en V2.0. En el MVP, los demás ven la foto desenfocada y el original permanece estrictamente privado. | Reescribir a: `Tu foto se ve desenfocada. Tu imagen original es privada.` |
| **Línea 27** | `Una cuenta, una persona. Sin cuentas paralelas ni suplantaciones.` | `KEEP` | Refleja la política de foto y unicidad de cuenta certificada en incorporación. | Mantener intacto. |
| **Línea 18** | Shortcut: `Chat` | `KEEP` | El chat público de sala existe y está certificado (`rooms.listMessages`, `rooms.sendMessage`). | Mantener intacto. |
| **Línea 19** | Shortcut: `Salas en vivo` | `REWRITE` / `WAIT_FOR_PRODUCTION` | El plural «Salas» sugiere múltiples salas temáticas disponibles de inmediato, cuando el MVP V2.0 opera con la sala `Principal`. | Reescribir a: `Sala principal` o `En vivo`. |
| **Línea 20** | Shortcut: `Personas` | `KEEP` | El directorio de personas está certificado y operativo (`people.list`). | Mantener intacto. |
| **Línea 104-106** | `Chactivo es nuevo. Si venías de antes, necesitas crear una cuenta nueva.` | `KEEP` | Crucial para la gestión de expectativas de usuarios procedentes de V1. Sin cuentas migradas de contraseñas legacy. | Mantener intacto. |
| **Línea 110** | `Sólo para mayores de 18 años.` | `KEEP` | Requisito legal irrestricto de la plataforma. | Mantener intacto. |
| **Línea 111** | `Crear cuenta es gratis` | `KEEP` | Verídico y alineado con la política de gratuidad del MVP. | Mantener intacto. |
| **Línea 119-121** | Footer legal: `Términos`, `Privacidad`, `Normas`, `Seguridad` | `KEEP` | Los enlaces apuntan a `/legal/$slug`, cuyas páginas presentan honestamente su estado "en preparación" sin fingir vigencia. | Mantener intactos. |

---

## 2. Metadatos SEO en `src/v2/public-routes.json`

| Campo | Valor Actual | Clasificación | Diagnóstico y Acción |
|---|---|---|---|
| `description` (Ruta `/`) | `Chactivo: salas en vivo, chat privado y personas reales. Sólo para mayores de 18 años.` | `REWRITE` / `V2_1_DEFERRED` | Contiene «chat privado» y «salas en vivo» (plural). **Acción**: Ajustar en el candidate diff a: `Chactivo: conversación en vivo y personas reales. Sólo para mayores de 18 años.` |

---

## 3. Asistente en Landing (`Assistant.tsx`)

| Elemento | Estado Actual | Clasificación | Diagnóstico |
|---|---|---|---|
| **Filtro de Temas** | `ASSISTANT_TOPICS.filter((t) => t.id !== 'opin' && t.id !== 'esencias')` | `KEEP` | Correcto: los chips visibles ocultan deliberadamente `opin` y `esencias`. |
| **Chips Mostrados** | `¿Qué es Chactivo?`, `¿Es gratis?`, `¿Cómo funciona la privacidad?`, `¿Por qué la foto está desenfocada?`, `¿Cómo funciona el Chat?`, `¿Qué es Personas?` | `KEEP` / `WAIT_FOR_PRODUCTION` | El servicio en producción está configurado para fallar cerrado (`BACKEND_NOT_READY`), sin inventar respuestas por IA. |
