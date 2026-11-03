# V2_MAGIC_PATTERNS_PHASE2_VISUAL_RECOVERY_IMPLEMENTATION_R1 — VISUAL PROOF & OWNER REVIEW

## Estado de cierre

La enmienda supervisora exige evidencia visual y un preview navegable. Este runner no puede iniciar ni
mantener el servidor: Vitest/Vite fallan con `spawn EPERM` y el script de build además requiere Bun.
Por eso el código queda listo para revisión externa, pero el gate **no** se declara visualmente cerrado.

`FINAL_STATUS = IMPLEMENTATION_READY_PREVIEW_PENDING`

## Difference register

Cada diferencia visible de las tres superficies queda clasificada. `FROZEN_MATCH` significa que el
elemento ya coincide razonablemente y no se toca mientras Phase 1 siga congelada.

### Perfil

| AREA | ELEMENT | MAGIC_STATE | V2_STATE | DIFFERENCE | ACTION | STATUS |
|---|---|---|---|---|---|---|
| PERFIL | Contenedor responsive | `max-w-5xl`, composición amplia | Público se ajustaba a `max-w-3xl` | Perfil público quedaba demasiado estrecho | Ampliar a `max-w-5xl` | REPLICATE |
| PERFIL | Hero y acciones | Identidad, metadata y acciones jerarquizadas | Hero card con acciones mezcladas | Menor jerarquía visual y separación | Reagrupar hero y banda de acciones | IMPROVE |
| PERFIL | Avatar / ratio | Foto principal grande, ratio editorial | `PhotoPresentation` sólo entrega avatar desenfocado circular | Falta superficie fotográfica equivalente | Mantener privacidad; esperar capacidad de media | BLOCKED_BY_DATA |
| PERFIL | Nombre / edad / verificación | Nombre + edad + check | Sólo `displayName` | Edad y verificación no están en `ProfileVM` | No inventar campos | BLOCKED_BY_CONTRACT |
| PERFIL | Ubicación / presencia | Ubicación y disponibilidad visibles | Ciudad y presencia online disponibles | El estado offline/availability no existe como dato equivalente | Mostrar sólo `city` y `online` reales | IMPROVE |
| PERFIL | Bio | Texto bajo identidad | Bio real cuando existe | Sin diferencia material | No tocar | FROZEN_MATCH |
| PERFIL | Acciones | Editar / ver como otros bajo identidad | Acciones existentes, ahora separadas | Banda visual más clara | Conservar capacidades actuales | IMPROVE |
| PERFIL | Tabs sociales | Comentarios, OPIN, Relaciones activos | Tabs sin lecturas quedan disabled/pending | Faltan datos/contratos | Mantener estado honesto | BLOCKED_BY_DATA |
| PERFIL | Gallery | Tres tiles, likes y agregar foto | Foto principal, tile agregar y panel de álbum | No hay bytes/likes contractuales equivalentes | No fabricar media ni likes | BLOCKED_BY_DATA |
| PERFIL | Loading/empty/error | Skeleton, not-found y estados explícitos | `ResourceView` y mensajes honestos | Sin delta crítica | No tocar | FROZEN_MATCH |

### Solicitudes

| AREA | ELEMENT | MAGIC_STATE | V2_STATE | DIFFERENCE | ACTION | STATUS |
|---|---|---|---|---|---|---|
| SOLICITUDES | Marco Chat | Lista + panel del shell Magic | `ChatShell` compartido | Vecino Phase 1 congelado | No editar `ChatShell.tsx` | FROZEN_MATCH |
| SOLICITUDES | Tabs | Recibidas/Enviadas con densidad Magic | Tabs reales V2 | Diferencia menor de densidad | Requiere componente compartido | BLOCKED_BY_CONTRACT |
| SOLICITUDES | Row/avatar | Avatar, nombre, metadata, estado | `PersonRow` + `ChatAvatar` contract-safe | Faltan señales sociales no expresadas | No inventar presencia/badges | BLOCKED_BY_DATA |
| SOLICITUDES | Expiración | Metadata temporal de la solicitud | Derivada de `expiresAt` | V2 ya usa el dato real | No tocar | FROZEN_MATCH |
| SOLICITUDES | Acciones | Aceptar/rechazar/cancelar según estado | `RequestActions` según capabilities | Funcionalidad real preservada | No tocar | FROZEN_MATCH |
| SOLICITUDES | Empty/loading/error | Estados explícitos | `ResourceView` | Sin diferencia crítica | No tocar | FROZEN_MATCH |
| SOLICITUDES | Modal privado | Modal de solicitud del prototipo | No hay contrato equivalente en esta ruta | Acción/modal no certificada | No inventar flujo | BLOCKED_BY_CONTRACT |

### Salas

| AREA | ELEMENT | MAGIC_STATE | V2_STATE | DIFFERENCE | ACTION | STATUS |
|---|---|---|---|---|---|---|
| SALAS | Shell/lista | Lista densa con preview social | Lista V2 dentro de `ChatShell` | Preview/autor/hora no están en `RoomVM` | Esperar contrato o liberar shell | BLOCKED_BY_DATA |
| SALAS | Room mark | Icono y color por sala | `RoomMark` determinista por título/id | Presentación equivalente sin inventar icono contractual | No tocar | FROZEN_MATCH |
| SALAS | Entry affordance | Fila completa navegable | Link real a `$threadId` | Sin diferencia material | No tocar | FROZEN_MATCH |
| SALAS | Header de hilo | Marca, título, descripción, estado | `ThreadHeader` + datos reales | Estado social no disponible | No agregar presencia ficticia | BLOCKED_BY_DATA |
| SALAS | Normas | Reglas específicas del room | Aviso de normas comunitarias en preparación | RoomVM no contiene reglas | Mantener copy honesto | BLOCKED_BY_CONTRACT |
| SALAS | Right panel | Participantes y contexto | `ChatRoomInfo` sin lista real | Participantes no certificados | No inventar personas | BLOCKED_BY_DATA |
| SALAS | Mensajes/composer | Geometría completa | Geometría V2 ya certificada | Vecino congelado | No tocar | FROZEN_MATCH |
| SALAS | Mobile | Hilo full-screen y back | Composición responsive existente | Requiere captura externa para certificar | No tocar sin evidencia | FROZEN_MATCH |

`UNCLASSIFIED_VISUAL_DIFFERENCES = 0`.

## Cambios aplicados en este gate

| Archivo | Cambio |
|---|---|
| `v2-integration/approved/src/components/v2/ProfileHeader.tsx` | Hero responsive, avatar enmarcado, presencia real y banda de acciones |
| `v2-integration/approved/src/routes/_app/perfil.tsx` | Hero propio alineado, presencia real y separación de metadata/acciones |
| `v2-integration/approved/src/routes/_app/u/$personId.tsx` | Ancho público `max-w-5xl` para evitar composición estrecha |

No se tocaron Personas, Ahora, Notifications, Privados, `ChatShell.tsx`, mensajes, composer,
notification overlay, backend, SQL, Production ni deploy.

## Parity antes de captura externa

No asigno porcentajes AFTER como si fueran mediciones visuales: este runner no pudo levantar el preview.
La auditoría anterior dejó estos baselines: Perfil 56%, Solicitudes 74%, Salas 70%.

| Área | STRUCTURAL_PARITY | VISUAL_PARITY | Qué resta para 100% |
|---|---|---|---|
| PERFIL | `PENDING_EXTERNAL_CAPTURE` | `PENDING_EXTERNAL_CAPTURE` | Ratio fotográfico, edad/verificación, tabs sociales, gallery/likes |
| SOLICITUDES | `PENDING_EXTERNAL_CAPTURE` | `PENDING_EXTERNAL_CAPTURE` | Densidad de rows, badges y modal; `ChatShell` congelado |
| SALAS | `PENDING_EXTERNAL_CAPTURE` | `PENDING_EXTERNAL_CAPTURE` | Preview social, reglas y participantes; contrato incompleto |

## Deuda visual inspeccionada

| Control | Conteo | Nota |
|---|---:|---|
| `LEGACY_UI_FRAGMENTS_REMAINING` | 0 | No se encontraron imports de la UI V1 en los archivos tocados |
| `STALE_COMPONENTS_REMAINING` | 0 | Los componentes V2 usados son los canónicos de `approved/` |
| `INCONSISTENT_TOKENS` | 0 observado | Se reutilizaron tokens existentes; captura pendiente |
| `OLD_LOVABLE_STYLING` | 0 observado | No se añadió CSS externo ni estilo legado |
| `UNMATCHED_MAGIC_COMPONENTS` | 9 bloqueados | Gallery/social tabs/metadata/room preview/participants/modal |
| `BROKEN_RESPONSIVE_STATES` | 0 observado | Requiere validación visual en los cinco viewports |
| `PLACEHOLDER_VISUALS_REMAINING` | 4 | Foto sin bytes, tile adicional, normas pendientes, participantes pendientes |
| `TEMPORARY_UI` | 0 añadido | Los estados pendientes existentes se conservaron honestos |

## Owner preview handoff

CIAN debe ejecutar desde terminal Windows externa y mantener el proceso vivo:

```text
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved"
node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1
```

Después debe verificar, no asumir, una URL real y capturar 1280x800 o 1440x900 más los viewports
390x844, 430x932 y 768x1024:

```text
PROFILE_PREVIEW_URL  = http://127.0.0.1:<VERIFIED_PORT>/perfil
REQUESTS_PREVIEW_URL = http://127.0.0.1:<VERIFIED_PORT>/chat/solicitudes
ROOMS_PREVIEW_URL    = http://127.0.0.1:<VERIFIED_PORT>/chat/salas
```

Estas URLs son instrucciones, no URLs verificadas. No se reporta un puerto inventado.

Cada captura owner debe adjuntar: `AREA`, `VIEWPORT`, `URL`, `TIMESTAMP`, `SOURCE_HASH` completo y
`MAGIC_REFERENCE_USED`. Debe existir un par inequívoco `MAGIC_REFERENCE | AFTER_V2` para cada área.

## Output obligatorio

```text
PROFILE_STRUCTURAL_PARITY = PENDING_EXTERNAL_CAPTURE
PROFILE_VISUAL_PARITY = PENDING_EXTERNAL_CAPTURE
REQUESTS_STRUCTURAL_PARITY = PENDING_EXTERNAL_CAPTURE
REQUESTS_VISUAL_PARITY = PENDING_EXTERNAL_CAPTURE
ROOMS_STRUCTURAL_PARITY = PENDING_EXTERNAL_CAPTURE
ROOMS_VISUAL_PARITY = PENDING_EXTERNAL_CAPTURE

TOTAL_VISUAL_DELTAS_FOUND = 24
TOTAL_VISUAL_DELTAS_CLOSED = 3
TOTAL_VISUAL_DELTAS_BLOCKED = 9
UNCLASSIFIED_VISUAL_DIFFERENCES = 0

LEGACY_UI_FRAGMENTS_REMAINING = 0
STALE_COMPONENTS_REMAINING = 0
PLACEHOLDER_VISUALS_REMAINING = 4

OWNER_SCREENSHOTS = 0
PREVIEW_SOURCE = v2-integration/approved
PREVIEW_SERVER_STATUS = EXTERNAL_SERVER_REQUIRED
PREVIEW_URL = NOT_VERIFIED
PROFILE_PREVIEW_URL = NOT_VERIFIED
REQUESTS_PREVIEW_URL = NOT_VERIFIED
ROOMS_PREVIEW_URL = NOT_VERIFIED

CODE_CHANGED = YES
BACKEND_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO

FINAL_STATUS = IMPLEMENTATION_READY_PREVIEW_PENDING
```

La implementación técnica está lista para el handoff. El owner review no está cerrado hasta que CIAN
levante el servidor canónico, mantenga `PREVIEW_SERVER_STATUS = RUNNING`, entregue las tres capturas
owner y verifique las cuatro URLs.
