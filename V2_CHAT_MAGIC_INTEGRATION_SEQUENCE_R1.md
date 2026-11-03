# V2_CHAT_MAGIC_INTEGRATION_SEQUENCE_R1

**Modo:** `READ_ONLY / PLANNING_ONLY`
**Par de:** `V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_R1.md` + `V2_CHAT_MAGIC_TO_V2_CAPABILITY_MATRIX_R1.md`
**Estado:** plan aprobable. **Nada ejecutado.**

---

## 0. Regla de entrada

Esta secuencia **no autoriza implementar**. Para abrir FASE A se necesitan, en este orden:

1. **Aprobación explícita del prototipo Magic por el owner** (sigue vigente la restricción de fase 3).
2. `V2_CHAT_MAGIC_PATTERNS_ACCEPTANCE_CHECKLIST_R1.md` con sus filas N/L/R/P/M/G/C/X/F/S marcadas.
3. Respuestas a D1–D10 (`V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_R1.md §7`). Las que no se respondan, se resuelven por omisión **conservadora**: no se integra esa capacidad.
4. Confirmación de que `v2-integration/approved` está en estado limpio y en la rama de trabajo, no en `main`.

Sin (1) no hay FASE A. Sin (2) no hay FASE C. Sin (3) no hay FASE B.

---

## 1. Mapa de dependencias

```
FASE A  (visual/local, seguro)
   │
   ├── no depende de backend
   ├── no depende de contrato nuevo
   └── habilita: C-01 C-03 C-04 C-07 C-08 C-11 C-12 C-13 C-14
                 C-16 C-17 C-18 C-19 C-20 C-24 C-25 C-26 C-28
                 C-29 C-34 C-37 C-39 C-40 C-42 C-43 C-45 C-46
                 C-47 C-48 C-50 C-54* C-55 C-58 C-59
                 (*primitivo inerte hasta C-51)

FASE B  (contrato / backend / privacidad)   ← ingeniería + owner, no UI
   ├── B1 Privacidad de avatar   → C-30 C-31 (bloqueante de C-04/C-22)
   ├── B2 Reacciones             → C-41
   ├── B3 Media de chat          → C-51 C-52 C-53 C-54
   ├── B4 Sala: participantes + reglas + preview → C-21 C-22 C-38
   ├── B5 Estados de mensaje     → C-23 C-44 C-49 C-60
   ├── B6 Conversación           → C-05 C-06 C-09 C-10 C-61
   └── B7 Realtime               → C-27 C-35 + apertura de presencia

FASE C  (integración de la ventana Magic sobre capacidades certificadas)
   ├── depende de FASE A completa
   ├── depende de B1 siempre
   ├── depende de B2 si D2 = sí
   ├── depende de B3 si D3 = sí
   └── depende de B4 para el panel de contexto

FASE D  (certificación responsive / a11y / estado real)
   └── depende de FASE C completa
```

**Ley:** FASE A no espera a FASE B. FASE C **sí**. La tentación de "maquetar reacciones con datos locales mientras llega el backend" se rechaza: produce un mock en el árbol canónico.

---

## 2. FASE A — Visual y local, seguro

### 2.1 Alcance

Solo lo que se resuelve con presentación, derivación local y componentes ya existentes. **Cero** cambios en `src/contracts/`, `src/v2/*`, `capabilities.json`, SQL, Supabase o Producción.

| Grupo | Capacidades | Trabajo |
|---|---|---|
| Estructura | C-01, C-03, C-12, C-13, C-14 | Listas, iconos, badges derivados, estados vacíos, `ResourceView` |
| Layout | C-16, C-17, C-18, C-19 | Multi-panel de escritorio, hilo full-screen móvil, safe-area, placeholder |
| Hilo | C-20, C-24, C-25, C-26, C-28, C-29 | Título real, agrupación, separadores, jump-to-bottom, color de nombre, burbujas |
| Identidad | C-34, C-37 | Punto de presencia honesto (`unknown`), enlace a perfil |
| Mensaje | C-39, C-40, C-42, C-43, C-47, C-48, C-50 | Reply, swipe, actions sheet, copiar, reintento, recibos, timestamps |
| Seguridad | C-45, C-46 | Reusar `safety.report` / `safety.block` (ya existen) |
| Entrada | C-55, C-58, C-59 | Emojis, composer, Enter en puntero fino |
| Media | C-54 | Primitivo de lightbox, **sin cablear** a mensajes |

### 2.2 Archivos que tocaría (cuando se autorice)

```
src/components/v2/ChatParts.tsx            ← mayor superficie
src/components/v2/ui/                       ← primitivos nuevos (sheet, lightbox) reutilizando Modal
src/routes/_app/chat/salas/index.tsx
src/routes/_app/chat/salas/$threadId.tsx
src/routes/_app/chat/privados/index.tsx
src/routes/_app/chat/privados/$threadId.tsx
src/routes/_app/chat/solicitudes.tsx
src/components/v2/layout/AppShell.tsx       ← badge de chat (solo lectura derivada)
src/styles.css                              ← solo si el owner aprueba tokens nuevos
```

**Prohibido en FASE A:** `src/contracts/*`, `src/v2/availability.ts`, `src/v2/streams.ts`, `src/contracts/capabilities.json`, `src/review/*` (salvo fixtures nuevos aprobados), cualquier archivo de backend.

### 2.3 Anti-patrones de Magic que **no** se copian

| Magic | Por qué | En V2 |
|---|---|---|
| `role="tablist"` + `role="tab"` sobre navegación de rutas (`pages/Chat.tsx:110-128`) | Navegación no es un tabpanel; rompe lectores y el gate J1–J5 | `nav` + `aria-current="page"` (ya implementado en `ChatTabs`) |
| Lightbox con `role="dialog"` sin foco atrapado ni retorno (`ImageLightbox.tsx:19-26`) | Diálogo sin gestión de foco | `Modal` de V2 con `inert` y retorno de foco |
| Bottom sheet portal sin `inert` (`MessageActions.tsx`) | El fondo queda operable | `Modal`/`Sheet` de V2 |
| `aria-label` en `<span>` decorativo para "Activa ahora" (`RoomList.tsx:30`) | Elemento no interactivo con nombre accesible | Texto visible o `sr-only` junto a texto real |
| Punto de presencia como única señal | Color sin texto alternativo | Texto `sr-only` con estado |
| `filter: blur()` sobre la URL original | Fuga de privacidad | `BlurredAvatar` + `photo.readBlurred` |

### 2.4 Criterios de salida de FASE A

- [ ] `bun run test` verde, incluidos `chat-reply.test.tsx`, `route-coverage.test.tsx`, `a11y-primitives.test.tsx`.
- [ ] Los tres hilos de chat siguen respondiendo en `/chat/salas`, `/chat/privados`, `/chat/solicitudes`.
- [ ] Ningún componente nuevo importa fixtures, stores del prototipo, `framer-motion`, `sonner` ni `lucide-react` fuera de lo ya aprobado.
- [ ] Estado vacío y estado de error visibles con los puertos reales (hoy `BACKEND_NOT_READY`). **El error no es vacío.**
- [ ] Capturas en 320/390/430/1280/1440 con safe-area simulada.
- [ ] `git diff --stat` sin archivos de contrato, backend o `capabilities.json`.

---

## 3. FASE B — Capacidades faltantes, contratos y backend

Esta fase **no la ejecuta el frontend**. Es la lista de dependencias que ingeniería/backend deben cerrar para que FASE C exista. Cada bloque tiene su propio gate.

### B1 — Privacidad de avatar (bloqueante duro)

- **Capacidades:** C-30, C-31.
- **Por qué bloquea:** sin esto no se puede mostrar el avatar de la contraparte en la bandeja, ni el de un autor en sala. Hoy V2 ya tiene `PhotoPresentation`; lo que falta es que el chat lo consuma **sin** atajos.
- **Entregable esperado:** confirmación de que `photo.readBlurred` es la única vía de avatar en chat, y que `photo.readOriginal` exige `canOpenOriginal`.
- **Gate:** ninguna superficie de chat monta una imagen de persona que no venga de un handle.

### B2 — Reacciones (si D2 = sí)

- **Capacidades:** C-41.
- **Contrato:** campo `reactions` en `MessageVM`; operaciones react/unreact; entrada en `capabilities.json`; `ProductRules.reactions` como catálogo.
- **Backend:** proyección sobre `message_reactions`, autorización por sala/conversación, idempotencia.
- **Gate:** `MessageVM` tipado, op certificada, prueba de que un mensaje sin reacciones devuelve `[]` y no `null`.

### B3 — Media de chat (si D3 = sí)

- **Capacidades:** C-51, C-52, C-53, C-54.
- **Contrato:** `aspectRatio` en `MediaPresentation`; puertos de subida/lectura de media de chat (o decisión de reutilizar `media_objects`).
- **Backend:** autorización por conversación, retención, borrado, alt obligatorio.
- **Gate:** un mensaje con media se renderiza con handle, no con URL; el fallo de carga tiene estado propio; el lightbox no monta el original sin permiso.
- **Prohibido:** portar `useMediaUpload.ts` — su "subida" es un `setInterval` sobre un object URL.

### B4 — Sala: participantes, reglas y preview

- **Capacidades:** C-21, C-22, C-38.
- **Contrato:** `rules` en `RoomVM`; op de participantes; preview de último mensaje en la lista.
- **Regla:** la lista de participantes **no** se construye con el stream de presencia. Presencia ≠ participación (memoria del proyecto y `capabilities.json` de `presence`).
- **Gate:** una sala vacía muestra "no hay personas visibles" sin inferir nada de `presence`.

### B5 — Estados de mensaje

- **Capacidades:** C-23, C-44, C-49, C-60.
- **Contrato:** `displayState` (`live` / `removed_by_moderation` / `deleted`) o campos equivalentes; op de borrado; `counterpartyDeleted` en `ConversationVM`.
- **Gate:** un mensaje moderado no se confunde con uno eliminado ni con uno vacío.

### B6 — Conversación

- **Capacidades:** C-05, C-06, C-09, C-10, C-61.
- **Contrato:** `favorite` + ops (D6); `origin` en `PrivateRequestVM`; op de reenvío; `messageMax` en `ProductRules`.
- **Gate:** ningún límite hardcodeado; `maxLength` sale de `app.getRules`.

### B7 — Realtime

- **Capacidades:** C-27, C-35.
- **Contrato:** evento de typing; `lastActive` o eliminación de la etiqueta.
- **Gate:** typing es un evento efímero, no un mensaje. Si no se certifica, no aparece.

### Cierre de FASE B

- [ ] `capabilities.json` actualizado con cada op nueva y su `classification`/`evidence`.
- [ ] `MessageVM`, `ConversationVM`, `PrivateRequestVM`, `RoomVM`, `ProductRules` versionados.
- [ ] Manifiesto y contrato siguen cuadrando (`contractVersion` coherente).
- [ ] Ningunas de estas ops se activa en Producción en esta fase: se abre cuando esté `CERTIFIED_AVAILABLE` con evidencia.

---

## 4. FASE C — Integración de la ventana Magic

Solo capacidades ya certificadas. Si una capacidad no está en el manifiesto, el control se renderiza inoperable (`OperationalButton`), **nunca** simulado.

### 4.1 Orden interno

1. **C.1 — Cascarón.** Multi-panel de escritorio y hilo full-screen móvil sobre rutas existentes. Sin contenido nuevo.
2. **C.2 — Identidad.** Avatares por `PhotoPresentation`, badges solo si D1 los aprueba, presencia honesta.
3. **C.3 — Mensaje.** Reply, swipe, agrupación, separadores, acciones, recibos, timestamps. Reacciones solo si B2 cerró.
4. **C.4 — Media.** Solo si B3 cerró. Lightbox cableado en ese momento, no antes.
5. **C.5 — Panel de contexto.** Solo si B4 cerró. Reglas, participantes, "fotos compartidas" únicamente con contrato de media.
6. **C.6 — Compositor enriquecido.** Emojis, stickers (si D4), contacto (si D5 y con contrato completo).

### 4.2 Reglas de integración

- **Un componente Magic → un componente V2.** No se pega JSX con estado propio.
- **Nada de `framer-motion`.** Las transiciones se hacen con tokens y CSS ya aprobados.
- **Nada de `sonner`.** Los avisos usan el sistema de toasts existente.
- **Nada de `react-router-dom`.** Rutas TanStack.
- **Ningún `useState` que sustituya una lectura.** El estado local es solo de UI (panel abierto, filtro, draft).
- **Cada `onSend` conserva `clientId` + `clientMutationId`** (regla AGENTS.md).
- **Cada hilo limpia el draft al cambiar de scope/thread** (regla AGENTS.md).
- **Reply solo con ids recibidos**, nunca con ids optimistas inventados.

### 4.3 Criterio de salida de FASE C

- [ ] Todas las capacidades integradas aparecen en el manifiesto como certificadas, o el control está inoperable.
- [ ] Con los puertos reales (`createUnavailablePorts`), el chat se ve completo pero **honesto**: cada acción bloqueada dice por qué.
- [ ] Ninguna imagen de persona sin handle.
- [ ] Ninguna reacción si B2 no cerró; ningún media si B3 no cerró.
- [ ] El modo revisión (`/__review`) sigue siendo la única fuente de fixtures.
- [ ] `route-coverage` actualizado si se añadieron rutas hijas.

---

## 5. FASE D — Certificación responsive, a11y y estado real

### 5.1 Matriz obligatoria

| Ancho | Qué se verifica |
|---|---|
| 320 | Nada se corta; composer sobre safe-area; sin scroll horizontal |
| 390 | Hilo full-screen; volver; acciones táctiles ≥ 44 px |
| 430 | Ídem, con teclado abierto |
| 1280 | Multi-panel; panel de contexto oculto si no hay contrato |
| 1440 | Panel de contexto visible; anchos estables |

### 5.2 A11y

- Orden de foco en el hilo y en cada sheet.
- `inert` en el fondo cuando hay modal.
- Retorno de foco al elemento que abrió.
- Contraste de burbuja propia/ajena y de badges.
- Nombres accesibles en iconos de acción.
- Presencia y estado nunca comunicados solo por color.
- Reduced motion respetado en swipe/transiciones.

### 5.3 Estados reales

- `loading` → `ResourceView` con esqueleto.
- `error` → `StatePanel` con reintento.
- `empty` → estado vacío propio, distinto de error.
- `BACKEND_NOT_READY` → copia honesta (`Composer` ya lo hace: "Enviar aún no está habilitado").
- `offline` → solo si D7 lo aprueba; nunca simulado.

### 5.4 Gate final

- [ ] `bun run test` verde sin filtros de consola.
- [ ] Gates J1–J5 en PASS.
- [ ] Sin regresiones en rutas no-chat.
- [ ] Evidencia visual archivada por ancho y por estado.
- [ ] `git status` sin archivos del prototipo, sin ZIP, sin extracción.

---

## 6. Lista de no-go (permanente)

| Nunca | Motivo |
|---|---|
| Copiar `useChatStore` o cualquier store de Magic | Backend falso |
| Copiar `data/chatIdentity.ts` | Autoridad de identidad mock |
| Renderizar `person.avatar` | Fuga de foto original |
| Desenfocar con CSS sobre el original | Privacidad aparente |
| Portar `useMediaUpload.ts` | Subida simulada |
| Mostrar "Entregado/Leído" desde temporizadores | Recibos falsos |
| Poblar participantes con `presence` | Presencia ≠ participación |
| Añadir `role="tablist"` a la navegación | Regresión a11y |
| Hardcodear límites de mensaje o media | Viola AGENTS.md |
| Mostrar edad como dependencia del chat | `NEEDS_ADJUSTMENT` |
| Implementar contacto sin decisión D5 | `OWNER_DECISION` |
| Tocar `v2-integration/approved` antes de la aprobación | Restricción vigente |

---

## 7. Estado de esta ronda

- FASE A: **no iniciada**.
- FASE B: **sin cambios**, solo enlistada.
- FASE C: **no iniciada**.
- FASE D: **no iniciada**.
- `v2-integration/approved`: **intacto**.
- Extracción temporal: eliminada al cerrar.

**Veredicto:** `V2_CHAT_MAGIC_TO_V2_CAPABILITY_VERIFICATION_READY`
