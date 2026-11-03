# V2 · Chat P0 · Delta contractual

**Gate:** `V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_R1`
**Modo:** `DESIGN_ONLY / NO_EXECUTION`
**Fecha:** 2026-10-27

> **No se ha modificado ningún archivo de `v2-integration/approved/src/contracts/`.**
> Este documento es una **propuesta** para engineering. `AGENTS.md` es explícito:
> «Contracts in `src/contracts/` … are the client design contract `2.0.0-design.2`;
> do not change their semantics — engineering owns them».
> Todo lo de aquí abajo requiere aprobación del owner **y** aplicación por engineering.

**Clases:**
`REQUIRED_FOR_MAGIC_INTEGRATION` — sin esto, Magic no se integra sin mocks.
`OPTIONAL_LATER` — mejora real, no bloquea P0.
`OWNER_DECISION` — necesita una decisión de producto antes de existir.

---

## 1. Resumen

| # | Cambio | Ancla actual | Clase |
|---|---|---|---|
| D-01 | `MessageVM.reactions` + `MessageVM.canReact` | `models.ts:90-96` | `REQUIRED` |
| D-02 | Tipo `MessageReactionSummary` | nuevo | `REQUIRED` |
| D-03 | Operación `rooms.setReaction` | `ports.ts:58` | `REQUIRED` |
| D-04 | Operación `media.register` | `ports.ts` (nuevo) | `REQUIRED` |
| D-05 | Operación `media.read` | `ports.ts` (nuevo) | `REQUIRED` |
| D-06 | Semántica de `ProductRules.reactions` = **claves**, no glifos | `models.ts:181` | `REQUIRED` (aclaración, sin cambio de tipo) |
| D-07 | `ProfileVM.role` | `models.ts:52-57` | `OWNER_DECISION` → luego `REQUIRED` |
| D-08 | `ProfileVM.availability` | `models.ts:52-57` | `OWNER_DECISION` → luego `REQUIRED` |
| D-09 | `ProfilePatch` con `role` / `availability` | `models.ts:60` | `OWNER_DECISION` |
| D-10 | Dimensiones/aspecto en `MediaPresentation` | `models.ts:89` | `OPTIONAL_LATER` |
| D-11 | Reacciones en privado (`privateChat.*`) | — | `OWNER_DECISION` (falta tabla) |
| D-12 | Compartir contacto | — | `OWNER_DECISION` (sin sustrato) |
| D-13 | `age` en cualquier VM de chat | — | **RECHAZADO** (§4) |

---

## 2. Cambios `REQUIRED_FOR_MAGIC_INTEGRATION`

### D-01 · D-02 · Reacciones en `MessageVM`

```ts
// nuevo, junto a CountSummary (models.ts:65-67)
export type MessageReactionSummary = {
  reaction: string;        // clave del vocabulario ("fire"), no el glifo
  count: number;           // número de personas distintas
  reactedByMe: boolean;    // derivado en servidor de auth.uid()
};

// MessageVM (models.ts:90-96) — se añaden dos campos
export type MessageVM = {
  id: ID; clientId: string | null; conversationId: ID | null; roomId: ID | null;
  author: AuthorVM; content: string | null; media: MediaPresentation | null;
  createdAt: UTC; editedAt: UTC | null; isOwn: boolean; canRemove: boolean; canReport: boolean;
  reply: { messageId: ID; authorName: string; preview: string | null; unavailable: boolean } | null;
  receipt: 'sent' | 'delivered' | 'read' | 'unknown';
  canReact: boolean;                    // ← nuevo
  reactions: MessageReactionSummary[];  // ← nuevo
};
```

**Por qué `canReact` y no dejar sólo `reactions`:** el sustrato cubre salas, no privados (no existe `private_message_reactions`). Sin `canReact`, el picker de Magic aparecería en privados y fallaría en silencio. Con `canReact: false` el control se renderiza inoperable, no simulado — la regla fail-closed del proyecto.

**Ruptura:** añadir campos obligatorios rompe cualquier adapter que construya `MessageVM`. No hay ninguno `CERTIFIED_AVAILABLE`, así que el coste hoy es cero.

### D-03 · `rooms.setReaction`

```ts
// ports.ts, junto a rooms.send (línea 58)
'rooms.setReaction': Op<
  M.Mutation & { messageId: M.ID; reaction: string; desired: boolean },
  { messageId: M.ID; reactions: MessageReactionSummary[] }
>;
```

- `desired: boolean` es el mismo patrón que `opin.setReaction` (`ports.ts:42`): una sola operación, idempotente, sin "toggle" implícito. Un toggle oculto en el servidor impide reintentos seguros.
- Devuelve el agregado del mensaje, no la fila: la UI no tiene que reconciliar.
- **No** se añade operación de lectura aparte: las reacciones viajan dentro de `MessageVM` desde `rooms.listMessages`. Evita N+1 y un puerto extra.
- Reacciones de terceros: llegan por `realtime.room` como invalidación y el adapter relee. No se añade un stream nuevo.

### D-04 · `media.register`

```ts
'media.register': Op<
  M.Mutation & { bucket: 'chat-public' | 'chat-private'; objectPath: string },
  { mediaObjectId: M.ID }
>;
```

El cliente **nunca** aporta MIME ni bytes: sólo bucket y ruta de un objeto que ya subió. El servidor los lee de `storage.objects` y crea el registro en `media_objects`.

`MessageInput.mediaObjectId` (`ports.ts:11`) ya existe y no cambia.

### D-05 · `media.read`

```ts
'media.read': Op<{ presentationHandle: string }, Blob>;
```

Mismo patrón que `photo.readBlurred` (`ports.ts:84`): el handle es opaco y el servidor decide si esos bytes se entregan. **No** se reutiliza `photo.readBlurred` porque exige `photoVersion`, que `MediaPresentation` no tiene — y no debe tener: una foto de perfil se versiona, una imagen enviada en un mensaje no.

`MediaPresentation` (`models.ts:89`) **no cambia**.

### D-06 · `ProductRules.reactions` — aclaración

`models.ts:181` ya declara `reactions: string[]`. La aclaración es de semántica, no de tipo: contiene **claves** (`fire`, `heart`), y la correspondencia clave→glifo vive en el cliente. Guardar emojis en la base obligaría a migrar datos de V1, que ya escribe claves.

---

## 3. `OWNER_DECISION`

### D-07 · D-08 · Rol y disponibilidad

```ts
export type ProfileRole = 'active' | 'passive' | 'versatile';
export type AvailabilityState = 'now' | 'later' | 'weekend';

export type ProfileVM = {
  /* ...campos actuales... */
  role: ProfileRole | null;                                        // persistente
  availability: { state: AvailabilityState; expiresAt: UTC } | null; // efímera
};
```

Tres condiciones antes de fijarlo:

1. **Taxonomía cerrada.** `Activo/Pasivo/Versátil` deja fuera identidades reales. El prototipo la dibuja porque se pidió; fijarla en contrato la convierte en política de producto.
2. **`availability` caduca.** `expiresAt` es obligatorio en el tipo: si el servidor no puede garantizar expiración, el campo no debe existir. Un `AvailabilityState` sin vencimiento se convierte en presencia disfrazada.
3. **Ninguno de los dos se deriva de `room_presence`.** Presencia es un hecho de sala con TTL; disponibilidad es una intención declarada por el usuario.

### D-09 · Escritura

`ProfilePatch` (`models.ts:60`) hoy sólo admite `displayName`, `bio`, `city`. Si rol y disponibilidad son del usuario, necesitan entrar aquí (o en una operación propia). No se propone hasta OD-D1/D2 resueltas.

### D-11 · Reacciones en privado

El prototipo las tiene en el hilo privado. **No hay tabla.** Si se aprueban, el cambio no es sólo de contrato: hace falta `private_message_reactions` con membresía de conversación, y su propia RLS.

### D-12 · Compartir contacto

Sin sustrato, sin categoría de reporte, sin retención. Ver `V2_CHAT_P0_CAPABILITY_BACKEND_PACKAGE_R1.md §7`. No se propone forma contractual.

---

## 4. Lo que este delta **rechaza** explícitamente

| Tentación | Por qué no |
|---|---|
| `age` / `birthDate` en `ProfileVM` o `AuthorVM` | Dependencia de edad numérica. La atestación vive en onboarding y no es un atributo público. `profiles.age` es legacy y queda fuera. |
| `photoShared: boolean` | Es el modelo de Magic: decide el desenfoque en cliente y sirve el original. En V2 la autoridad es `PhotoPresentation`. |
| `avatarUrl: string` en `AuthorVM` | Toda foto pasa por handle opaco + puerto autenticado. |
| `reactions: string[]` (sólo claves, sin contador) | El contador y `reactedByMe` son hechos de servidor; calcularlos en cliente obliga a traer filas de terceros. |
| Un `toggle` implícito en `rooms.setReaction` | Rompe la idempotencia de los reintentos. |
| Reutilizar `photo.readBlurred` para media de mensaje | Exige `photoVersion`; `MediaPresentation` no lo tiene ni debe tenerlo. |
| `mediaUrl`, `mediaPath`, `mediaMime`, `mediaSize` en `MessageInput` | Sería dejar que el navegador afirme la identidad del objeto. La autoridad es `mediaObjectId`. |

---

## 5. Coste en el catálogo de capacidades

Las tres operaciones nuevas no existen en `capabilities.json` (102 entradas hoy):
`rooms.setReaction`, `media.register`, `media.read`.

Añadirlas es de **engineering/Agent 1**, no de este gate. Nota importante: **certificar `invoke` no habilita streams**; `reactions` no necesita stream propio y no se propone ninguno. `MediaPresentation` tampoco.

Mientras `available: false`, el control se renderiza inoperable — que es el comportamiento correcto y no requiere trabajo de frontend más allá de consumir la capacidad.
