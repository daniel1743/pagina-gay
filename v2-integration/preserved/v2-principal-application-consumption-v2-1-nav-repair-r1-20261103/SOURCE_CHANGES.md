# Modificaciones en Código Fuente

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Archivos modificados**:
1. `src/services/supabaseChatService.js`
2. `v2-integration/approved/src/components/v2/ChatParts.tsx`
3. `v2-integration/approved/src/components/v2/ChatShell.tsx`
4. `v2-integration/approved/src/test/chat-magic-fidelity-recovery.test.tsx`
5. `v2-integration/approved/src/test/principal-consumption-nav-repair.test.tsx` (nuevo)

---

## 1. `src/services/supabaseChatService.js`
- **Reacciones Fail-Soft**: Se envolvió la consulta a `message_reactions` en un bloque `try/catch` y se eliminó el `throw error;`. Ante código `PGRST205` o cualquier error, se mapea cada mensaje con conteos neutros en cero (`normalizeReactionCounts([])`), entregando los mensajes base intactos.
- **Normalización de Respuestas (`reply_to_id`)**: Se actualizó `normalizeMessage` para leer `row.reply_to_id`, aceptar `replyTarget` opcional y construir el objeto de cita (`replyTo`) con autor, contenido y `messageId`.
- **Payload de Escritura**: Se introdujo `extractReplyToId` y se ajustó `validateMessagePayload` para emitir `reply_to_id: replyToId` y omitir `reply_to`.
- **Resolución de Targets**: Se añadió `resolveReplyTargets` para enriquecer los mensajes con las citas de mensajes previos de la sala o por consulta batch por ID.
- **Paginación**: Se extendió `getRoomMessages(roomId, limit = 50, cursor = null)`, permitiendo pasar cursor temporal (`<created_at>|<id>` o string ISO). Se añadió filtro `.lt('created_at', cursorIso)`, elevación de límite hasta 500 y retorno de metadatos `nextCursor` y `hasMore`. Se agregaron los alias `getRoomMessagesPage`, `listRoomMessages` y `loadOlderMessages`.

---

## 2. `v2-integration/approved/src/components/v2/ChatParts.tsx`
- En `TABS`, se filtraron las pestañas visibles para que en MVP V2.0 sólo contenga:
  ```tsx
  const TABS: ReadonlyArray<{ to: '/chat/salas' | '/chat/privados' | '/chat/solicitudes'; label: string; key: 'salas' | 'privados' | 'solicitudes' }> = [
    { to: '/chat/salas', label: 'Salas', key: 'salas' },
  ];
  ```
- Las definiciones de tipos de `TABS` y de `ChatTabs` se conservan 100% compatibles hacia el futuro (V2.1).

---

## 3. `v2-integration/approved/src/components/v2/ChatShell.tsx`
- Se reemplazó la invocación de `ChatTabs` que pasaba los componentes de conteo:
  ```tsx
  // De:
  <ChatTabs badges={{ privados: <UnreadChatsBadge />, solicitudes: <PendingRequestsBadge /> }} />
  // A:
  <ChatTabs />
  ```
- Se conservaron las declaraciones de función de `UnreadChatsBadge` y `PendingRequestsBadge` en el archivo para V2.1.
- Se actualizó el copy de `ChatPlaceholder` para la sección `salas`:
  ```tsx
  // De:
  'Salas públicas por tema. Desde ahí puedes invitar a alguien a privado.'
  // A:
  'Salas públicas por tema.'
  ```

---

## 4. `v2-integration/approved/src/test/chat-magic-fidelity-recovery.test.tsx`
- Se ajustaron las pruebas que asumían que `ChatShell` renderizaba pestañas de `Privados` y `Solicitudes`, alineándolas con la regla del MVP V2.0 donde únicamente `Salas` es visible.

---

## 5. `v2-integration/approved/src/test/principal-consumption-nav-repair.test.tsx` (Nuevo)
- Suite completa que verifica de manera automatizada:
  - Ausencia de pestañas V2.1 en `ChatTabs`.
  - Ausencia de llamadas de background a `privateChat.list` y `requests.list` en `ChatShell`.
  - Fail-closed de rutas profundas de chat privado y solicitudes.
  - Los 4 gaps de consumo contra el verifier de CIAN (`REACTIONS_FAIL_SOFT`, `PAGINATION_AVAILABLE`, `REPLY_WRITE_CONTRACT`, `REPLY_READ_CONTRACT`).
