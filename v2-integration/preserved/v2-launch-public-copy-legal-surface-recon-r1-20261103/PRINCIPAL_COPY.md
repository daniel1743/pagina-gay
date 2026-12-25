# AUDITORÍA DE COPY: SALA PRINCIPAL VS MÚLTIPLES SALAS — CHACTIVO V2.0 MVP

- **Superficie**: Chat Público y Sistema de Salas
- **Archivos Auditados**:
  - `src/routes/_app/chat/salas/index.tsx`
  - `src/routes/_app/chat/salas/$threadId.tsx`
  - `src/components/v2/RoomsPane.tsx`
  - `src/routes/_app/ahora.tsx`
  - `src/routes/index.tsx`
  - `src/v2/public-routes.json`
  - `src/v2/preserved-content.ts`

---

## 1. Autoridad Técnica y Alcance del MVP

El manifiesto de capacidades vigente (`capabilities.json`, revisión `r11-rooms-20261102.1`) y la suite de pruebas de sala certifican formalmente:
- La existencia y operación en vivo de la sala pública canónica: **`Principal`** (`r11-rooms`).
- Las operaciones de sala: `rooms.list`, `rooms.get`, `rooms.listMessages`, `rooms.sendMessage`.

**Regla de Oro de Lanzamiento**:
No afirmar que existen «múltiples salas públicas disponibles» o «salas temáticas en vivo» solo porque la base de datos de producción contenga históricamente 10 salas heredadas de V1. El producto certificado para el MVP V2.0 garantiza la sala única `Principal`. La apertura y segmentación en múltiples salas vivas pertenece a una fase posterior (`WAIT_FOR_PRODUCTION` / post-cutover).

---

## 2. Diagnóstico de Claims Detectados

| Ubicación | Copy Actual | Evaluación | Riesgo / Observación |
|---|---|---|---|
| `src/routes/index.tsx` (L. 84) | `"Salas en vivo, chat privado y personas reales."` | `REWRITE` | Promete plural («Salas en vivo») junto con «chat privado» (V2.1). Debe ser reescrito a singular / genérico: *"Conversación en vivo y personas reales."* |
| `src/routes/index.tsx` (L. 19) | Shortcut: `"Salas en vivo"` | `REWRITE` | Sugiere catálogo multiespacio. Más honesto en MVP: *"Sala principal"* o *"En vivo"*. |
| `src/v2/public-routes.json` (L. 8) | `"Chactivo: salas en vivo, chat privado y personas reales."` | `REWRITE` | Misma promesa desalineada en la meta-description de la home. Debe ajustarse en el candidate diff. |
| `src/routes/_app/ahora.tsx` (L. 165) | `"Salas con conversación"` | `ACCEPTABLE` / `WAIT_FOR_PRODUCTION` | Renderiza `RoomsList`, que consulta `rooms.list`. Si el backend responde sólo con `Principal`, muestra una única tarjeta. No afirma explícitamente un número de salas. |
| `src/components/v2/RoomsPane.tsx` | Lista dinámica de `rooms.list` | `COMPLIANT` | No inventa salas hardcodeadas; renderiza dinámicamente las salas devueltas por el backend certificado. |
| `src/v2/preserved-content.ts` (L. 480, 488) | Menciones a `"algunas salas pueden solicitar registro"` y `"en salas públicas"` | `REWRITE` | Textos heredados de V1 que aluden a configuraciones inexistentes en V2.0 (ej. registro diferencial por sala). |

---

## 3. Directriz para el Candidate Diff

1. Eliminar la afirmación de «Salas en vivo» (plural) en la Landing y en `public-routes.json`.
2. Centrar la propuesta de valor en la sala **`Principal`** y en la conversación en tiempo real.
3. Clasificar cualquier copy futuro de salas temáticas segmentadas como `DEFER / WAIT_FOR_PRODUCTION`.
