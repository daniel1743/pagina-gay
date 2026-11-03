# V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_AUDIT_R2_REEVALUATION

| Campo | Valor |
|---|---|
| Modo | `READ_ONLY CERTIFICATION RE-EVALUATION` |
| Autoridad visual | Magic ZIP verificado |
| Magic SHA-256 | `C4D20D794802EB43AEBDCF412F66C2B7087C41EB5677E802FEE6B448C69085FE` |
| Frontend auditado | `v2-integration/approved` |
| Evidencia externa | `V2_MAGIC_PATTERNS_PHASE1_EVIDENCE_R1/` |
| Productor | CIAN, `V2_MAGIC_PATTERNS_PHASE1_EXTERNAL_VISUAL_EVIDENCE_CAPTURE_R1.md` |
| Fecha de captura | 2026-10-30, 12:23–12:33 local / 15:23–15:33 UTC |
| Código tocado en esta reevaluación | **NO** |

## 1. Dictamen ejecutivo

La evidencia AFTER ya es reproducible y suficiente para auditar las cuatro áreas. La procedencia es
válida: el árbol canónico tiene `SOURCE_HASH = d8d63f79ece52c56cd93436d5d9e39f2480cafc779bd496e922ee5168ec9aceb`,
el build y el typecheck reportan PASS, y el ZIP de Magic coincide byte a byte con su copia servida.

El resultado no es una certificación 100%: PERSONAS, AHORA y NOTIFICATIONS quedan `PARTIAL` por
diferencias observables o comportamiento incompleto; el núcleo visual de PRIVADOS queda `CERTIFIED`,
pero `Favoritos` permanece honestamente `BLOCKED_BY_CONTRACT`. No se inventó ningún dato de producción,
campo contractual ni mutación backend.

## 2. Cadena de evidencia y cobertura

`evidence-index.json` contiene 124 registros: 25 MAGIC, 9 BEFORE y 90 AFTER. Las cifras `7/7/7/14`
del informe de CIAN son capturas primarias; el índice incluye además interacciones y variantes
`_notifprompt`:

| Área | MAGIC | BEFORE | AFTER indexado | Viewports AFTER |
|---|---:|---:|---:|---|
| PERSONAS | 5 | 2 | 20 | 390, 430, 768, 1280, 1440 |
| AHORA | 5 | 2 | 14 | 390, 430, 768, 1280, 1440 |
| NOTIFICATIONS | 5 | 3 | 24 | 390, 430, 768, 1280, 1440 |
| PRIVADOS (lista + hilo) | 10 | 2 | 32 | 390, 430, 768, 1280, 1440 |

Controles comunes verificados en AFTER: zoom 100%, device scale 1, tema registrado, `docW == innerW`
en los cinco viewports, sin overflow horizontal. El dataset es `REVIEW_FIXTURES`; `audit=full` se
usó en PERSONAS y AHORA. No es Production.

`BEFORE_AVAILABLE` se marca `PARTIAL` en las cuatro áreas: hay capturas históricas válidas, pero no
existe una pareja exacta para los cinco viewports, ni se conservaron zoom/device scale/scroll del
estado histórico. Esto no invalida el AFTER; limita la comparación pixel-a-pixel del BEFORE.

## 3. Matriz de aceptación

| Área | MAGIC_REFERENCE_VALID | BEFORE_AVAILABLE | AFTER_AVAILABLE | PROVENANCE_VALID | VIEWPORTS_VALID | VISUAL_MATCH | BEHAVIORAL_REQUIREMENTS | Clasificación final |
|---|---|---|---|---|---|---|---|---|
| PERSONAS | YES | PARTIAL | YES | YES | 5/5 | PARTIAL | PARTIAL | **PARTIAL** |
| AHORA | YES | PARTIAL | YES | YES | 5/5 | PARTIAL | PASS | **PARTIAL** |
| NOTIFICATIONS | YES | PARTIAL | YES | YES | 5/5 | PARTIAL | PARTIAL | **PARTIAL** |
| PRIVADOS — núcleo visual | YES | PARTIAL | YES | YES | 5/5 | PASS | PASS | **CERTIFIED** |
| PRIVADOS — Favoritos | YES | PARTIAL | YES | YES | 5/5 | N/A | N/A | **BLOCKED_BY_CONTRACT** |

### PERSONAS

Pasa el objetivo principal de densidad: 12 tarjetas, 2 columnas en 390/430/768 y 4 columnas en
1280/1440, búsqueda `Cam` de 12 a 1 resultado, quick view abre/cierra y no hay overflow. Falla la
fidelidad completa en tres puntos medidos: la foto AFTER es placeholder gris sin `src` frente a la
foto real de Magic; faltan edad y badge `Interés mutuo`; y quick view no mueve el foco al diálogo
(`activeElement = BODY`). La clasificación es `PARTIAL`, no `FAIL`, porque el layout responsive y
la interacción básica sí están demostrados.

| Dimensión | Resultado |
|---|---|
| `VISUAL_FIDELITY` | `PARTIAL` — grid, densidad y búsqueda pasan; foto, edad y badge no igualan Magic |
| `ACCESSIBILITY_BEHAVIOR` | `PARTIAL` — quick view cierra con Escape, pero no lleva el foco al diálogo |

### AHORA

El gate de cuenta no aparece en ninguna de las 14 cargas `audit=full`: se ve `Hola, Daniel`, cinco
filas de `Continuar donde ibas`, cuatro personas disponibles, ocho salas y no hay overflow. Magic
también muestra Esencias y OPIN, pero ambos están congelados por decisión de producto y no deben
activarse en producción. Por eso la superficie está poblada y es segura, pero la paridad con Magic es
`PARTIAL`, no un fallo de harness.

### NOTIFICATIONS

Filtros Todas/No leídas, detalle, Escape, focus trap, inert y restauración de foco están verificados
en desktop y mobile. La paridad queda incompleta: no hay timestamp por fila ni grupos Hoy/Antes;
`Marcar todas como leídas` está montado pero devuelve `BACKEND_NOT_READY` sin mutar; el modal no tiene
`aria-label` propio (`ariaLabel: null`); y el badge usa la copia `1 notificaciones sin leer`.

| Criterio | Resultado | Evidencia resumida |
|---|---|---|
| `NOTIFICATION_FILTER` | PASS | 7 → 5 filas; `aria-pressed` cambia y 3 → 1 detalles |
| `TEMPORAL_GROUPING` | FAIL | Feed agrupado por categoría; no existen `Hoy` / `Antes` |
| `TIMESTAMPS` | FAIL | `hasTimestamp=false` en filas; fecha sólo dentro del modal |
| `MARK_ALL` | FAIL / fail-closed | Control presente, alerta `Función pendiente de habilitación.`, sin mutación |
| `MODAL` | PASS parcial | Detalle, título y fecha abren; falta `aria-label` propio |
| `ESCAPE` | PASS | Cierra el modal |
| `FOCUS` | PASS | Entra al diálogo y vuelve al disparador |
| `INERT` | PASS | `inertCount=1`, `tabbableOutsideDialog=0` |
| `MOBILE` | PASS | 390/430 sin overflow; mismos controles verificados |

### PRIVADOS

El núcleo visual está completo en los cinco viewports: tabs, unread, rows, lista, hilo y composer
funcionan sin overflow. `src/contracts/models.ts` define `ConversationVM` sólo con `id`, `counterparty`,
`lastMessage`, `unreadCount`, `canSend` y `canReadArchive`; no existe `favorite/favorites`.
`src/components/v2/ChatShell.tsx` documenta expresamente
que Favoritos no se pinta sin ese contrato. Por tanto `PRIVADOS_VISUAL_CORE = CERTIFIED` y
`PRIVADOS_FAVORITES = BLOCKED_BY_CONTRACT`; no se considera una omisión implementable en este gate.

La clasificación global de la superficie Privados es `BLOCKED_BY_CONTRACT` sólo por la dimensión
Favoritos; no rebaja la certificación del núcleo visual.

## 4. Gaps restantes de Phase 1

`REMAINING_PHASE1_GAPS = 8`. El hallazgo F9 (OPIN/Esencias ausentes en la navegación) es informativo
y queda fuera del conteo porque corresponde a una decisión de producto congelada.

| ISSUE_ID | Área | Severidad | Evidencia | Exact gap | Likely owner | FRONTEND/BACKEND/CONTRACT/DATA | Blocks production | Blocks public switch | Minimal next action |
|---|---|---|---|---|---|---|---|---|---|
| F1 | NOTIFICATIONS | Medium | `after-interactions.json`; `magic-notificaciones-1280x800.png` | Faltan timestamp por fila y buckets `Hoy/Antes` | Frontend / product UI | FRONTEND + DATA | NO | YES | Alinear agrupador y renderer con el modelo de fecha ya disponible |
| F2 | NOTIFICATIONS | High | `after-notif-marcartodas-{1280,390}.png`; `after-interactions.json` | `Marcar todas` no opera y devuelve `BACKEND_NOT_READY` | Backend owner + contract owner | BACKEND + CONTRACT | NO | YES | Obtener contrato/mutación certificada; mantener fail-closed hasta entonces |
| F3 | NOTIFICATIONS | Low | `after-interactions.json` (`ariaLabel: null`) | Modal sin `aria-label` propio | Frontend a11y | FRONTEND | NO | YES | Añadir nombre accesible sin alterar geometría del modal |
| F4 | PRIVADOS | Medium | `magic-privados-390x844.png` vs `after-privados-390x844.png`; `ConversationVM` | No existe filtro Favoritos en el contrato | Contract owner | CONTRACT | NO | NO; permanece bloqueado | Definir contrato antes de implementar; no inventar UI |
| F5 | PERSONAS | Medium | `after-personas-quickview-{1440,390}.png`; `after-interactions.json` | Quick view no mueve el foco al diálogo | Frontend a11y | FRONTEND | NO | YES | Aplicar el mismo focus entry/restore ya probado en Notifications |
| F6 | PERSONAS | Medium | `after-personas-1280x800.png` vs `magic-personas-1280x800.png` | Placeholder gris/sin `src` en lugar de foto real | Media/runtime owner | DATA + FRONTEND capability | NO | YES | Probar una fuente de foto certificada; si no existe, mantener placeholder honesto |
| F7 | PERSONAS | Medium | Comparativa de cards 1280; Magic muestra `Andrés, 27` e `Interés mutuo` | Faltan edad y badge social | Product/data owner | DATA + CONTRACT | NO | YES | Confirmar campos permitidos y mapearlos sólo si el contrato los soporta |
| F8 | PRIVADOS | Low | `after-interactions.json` | Copia `1 notificaciones sin leer` tiene concordancia incorrecta | Frontend copy owner | FRONTEND | NO | YES | Corregir pluralización localizada sin tocar el contrato |

Estado seguro: no se habilitó una mutación no soportada, no se inventó Favoritos y no se activaron
OPIN/Esencias en producción.

## 5. Integridad de cambios

| Control | Resultado |
|---|---|
| `CODE_CHANGED` | **NO** — esta reevaluación sólo añadió este informe de auditoría |
| `APPROVED_CHANGED` | **NO** — no se editó `v2-integration/approved` |
| `BACKEND_CHANGED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |
| Magic ZIP mutado | **NO** |
| Datos QA promovidos a producción | **NO** |

## OUTPUT

```
PERSONAS_VISUAL_CERTIFICATION = PARTIAL
AHORA_VISUAL_CERTIFICATION = PARTIAL
NOTIFICATIONS_VISUAL_CERTIFICATION = PARTIAL
PRIVADOS_VISUAL_CORE = CERTIFIED
PRIVADOS_FAVORITES = BLOCKED_BY_CONTRACT

MAGIC_PHASE1_CERTIFIED_AREAS = 1
MAGIC_PHASE1_PARTIAL_AREAS = 3
MAGIC_PHASE1_FAILED_AREAS = 0
MAGIC_PHASE1_BLOCKED_AREAS = 1
REMAINING_PHASE1_GAPS = 8

CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE1_VISUAL_CERTIFICATION_PARTIAL
```

**Conclusión:** la evidencia ya permite una auditoría reproducible y certifica el núcleo visual de
Privados. No permite cerrar Phase 1 como certificación total porque permanecen los gaps medidos de
Personas y Notifications, y la superficie de Ahora no puede declarar paridad con bloques que el owner
mantiene desactivados.
