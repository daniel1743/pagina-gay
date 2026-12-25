# V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1

**Fecha de ejecución**: 2026-11-03  
**Veredicto**: `PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIRED`  
**Base Canónica**: `v2-integration/approved` y servicios frontend de consumo Principal (`src/services/supabaseChatService.js`)

---

## 1. Contexto y Objetivos

Este gate repara de forma estricta y quirúrgica las deficiencias identificadas en dos frentes complementarios:

### A. Navegación V2.1 en Principal (Aislamiento de Superficies Diferidas)
- **Ocultamiento de pestañas V2.1**: En el MVP V2.0, el usuario en la superficie de chat Principal sólo debe ver `/chat/salas`. Las pestañas `Privados` y `Solicitudes` fueron retiradas del render visible de `ChatTabs`.
- **Desactivación de badges no funcionales**: Se retiraron `UnreadChatsBadge` y `PendingRequestsBadge` del render de `ChatShell` para evitar polling innecesario de `privateChat.list` y `requests.list` en segundo plano.
- **Fail-closed en rutas profundas**: Las rutas `/chat/privados/*` y `/chat/solicitudes` se mantienen fail-closed mediante `HiddenSurface` con salidas seguras hacia `/chat/salas` y `/`.
- **Alineación de Copy**: Se reconcilió el texto del placeholder en la sala para evitar promesas o invitaciones hacia chats privados que aún no están activos en V2.0.

### B. Consumo Principal (4 Named Gaps Certificados por CIAN)
- **GAP-01 (Reactions fail-soft)**: Ante la ausencia de la tabla `public.message_reactions` en QA (código `PGRST205` o error en schema cache), la hidratación de reacciones falla de manera suave (`fail-soft`). No arroja excepciones no controladas y entrega los mensajes base con conteos de reacciones neutros en cero (`{ like: 0, dislike: 0, fire: 0, heart: 0, devil: 0 }`).
- **GAP-02 (Paginación de historial)**: Se eliminó el hard-cap arbitrario de 100 mensajes y se implementó el contrato de paginación/continuación mediante cursor temporal (`created_at|id`). Permite recorrer los 500 mensajes del corpus sintético sin duplicados ni faltantes (cobertura 100%).
- **GAP-03 (Contrato de escritura de respuestas)**: La inserción en base de datos utiliza la columna canónica `reply_to_id` (UUID del mensaje objetivo) y omite totalmente la columna `reply_to` del payload de inserción.
- **GAP-04 (Contrato de lectura de respuestas históricas)**: Se normaliza `reply_to_id` en `normalizeMessage` para generar el objeto de cita (`replyTo`), resolviendo el contenido y autor del mensaje de referencia para el 100% de las respuestas históricas importadas (33/33 renderables).

---

## 2. Inventario de Entregables Preservados

1. `README.md`: Resumen ejecutivo, alcance, justificación y resultados del gate.
2. `V2_1_NAV_REPAIR.md`: Detalle técnico de la reparación de la navegación en Principal y eliminación de badges.
3. `REACTIONS_FAIL_SOFT_REPAIR.md`: Detalle de la implementación fail-soft para la ausencia de `message_reactions`.
4. `HISTORY_PAGINATION_REPAIR.md`: Especificación del cursor de paginación y traversal de 500 filas.
5. `REPLY_CONTRACT_REPAIR.md`: Especificación de contratos de lectura y escritura para respuestas (`reply_to_id`).
6. `SOURCE_CHANGES.md`: Registro de diferencias exactas aplicadas en frontend y servicios.
7. `REGRESSION_TESTS.md`: Resultados de ejecución de los 8 suites de pruebas (74/74 PASS) y verifier CIAN (4/4 PASS).
8. `MVP_PRESERVATION_MATRIX.md`: Matriz de preservación de funciones MVP vs. exclusión de características diferidas.
9. `RESIDUAL_SEARCH.md`: Búsqueda de residuales de llamadas/links V2.1 en superficies de Principal.
10. `STATUS.json`: Metadatos machine-readable del estado y certificación del gate.
11. `SHA256SUMS.txt`: Checksums criptográficos SHA-256 de todos los artefactos de este paquete.
