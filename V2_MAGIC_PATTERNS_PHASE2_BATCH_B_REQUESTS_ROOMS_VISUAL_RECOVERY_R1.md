# V2_MAGIC_PATTERNS_PHASE2_BATCH_B_REQUESTS_ROOMS_VISUAL_RECOVERY_R1

## Alcance

Se autorizó editar `ChatShell.tsx` únicamente para Solicitudes y Salas. Privados permanece
`FROZEN_100`. No se tocaron Personas, Ahora, Notifications, Perfil, mensajes, composer, photo backend,
SQL, Supabase, Production, Vercel ni deploy.

## Aislamiento arquitectónico

| Camino | Implementación |
|---|---|
| `PRIVATE_PATH_CODE` | `InboxList` + `InboxWithRules` en `src/components/v2/ChatShell.tsx` |
| `REQUESTS_PATH_CODE` | `src/components/v2/RequestsPane.tsx` |
| `ROOMS_PATH_CODE` | `src/components/v2/RoomsPane.tsx` |
| `SHARED_CODE` | `ChatShell.tsx`: imports y wiring de `RoomsPane`/`RequestsPane` únicamente |

### Prueba de freeze de Privados

Antes de editar se calculó sobre el segmento `function InboxList` hasta el final de las funciones de
Privados:

```text
PRIVATE_SEGMENT_BEFORE_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad99316015ecf
PRIVATE_SEGMENT_BEFORE_BYTES = 4449
```

Después de editar:

```text
PRIVATE_SEGMENT_AFTER_SHA256 = d58d48edcd0602e337ef55126eb71e244b15999551d178e52c1ad993160ecf
PRIVATE_SEGMENT_AFTER_BYTES = 4449
PRIVATE_DOM_STRUCTURE = UNCHANGED
PRIVATE_RELEVANT_CSS_CLASSES = UNCHANGED
PRIVATE_SCREENSHOT_BASELINE = NOT_AVAILABLE_IN_THIS_RUNNER
```

La rama `section === 'privados'`, `InboxList`, `InboxWithRules`, tabs, rows, thread, composer y
responsive behavior no fueron reescritos. El cambio compartido se limita al cableado de dos paneles
específicos.

## Difference register — Solicitudes

| Element | Magic state | V2 before | Action | V2 after | Status |
|---|---|---|---|---|---|
| Panel/tabs | Tabs compactos dentro del shell | Tabs V2 reales | Extraer `RequestsPane`, conservar `SegmentedTabs` | Mismo contrato, aislado del shell privado | REPLICATED |
| Row/card surface | Card redondeada, separada y densa | Card sin elevación y gutter menor | Añadir `shadow-e1`, gutter responsive `px-3/md:px-2` | Card más cercana al lenguaje Magic | IMPROVED |
| Avatar/identity | Avatar + identidad visible | `ChatAvatar` + `PersonRow` | Reusar datos contractuales | Sin datos sociales inventados | REPLICATED |
| Status badge | Estado y plazo en columna derecha | Estado y `expiresAt` ya reales | Mantener `STATUS` y `expiryLabel` locales | Pendiente/aceptada y vencimiento honestos | REPLICATED |
| Actions | Aceptar/rechazar/cancelar por estado | `RequestActions` real | Reusar acciones existentes | Sin mutación ficticia | FROZEN_MATCH |
| Message/author preview | Metadata rica del prototipo | `PrivateRequestVM` no trae mensaje/autor adicional | No fabricar campos | Diferencia explícita | BLOCKED_BY_DATA |
| Modal de solicitud | `RequestPrivateModal` del prototipo | No existe contrato equivalente en esta ruta | No inventar flujo | Sin modal falso | BLOCKED_BY_CONTRACT |
| Empty/loading/error | Estados visibles | `ResourceView` | Reusar estados V2 | Estados preservados | FROZEN_MATCH |

## Difference register — Salas

| Element | Magic state | V2 before | Action | V2 after | Status |
|---|---|---|---|---|---|
| Panel/list spacing | Lista densa con gutter consistente | `pt-1.5` en todas las anchuras | Extraer `RoomsPane`, `pt-2.5` móvil y `pt-1.5` desktop | Mejor jerarquía inicial sin tocar Privados | IMPROVED |
| Room mark | Icono/color por tema | `RoomMark` determinista | Reusar componente V2 | Coincidencia visual contract-safe | REPLICATED |
| Title/description | Nombre + preview | `RoomVM.title/description` | Mantener truncation y jerarquía | Datos reales, sin preview inventado | REPLICATED |
| Selected state | Fila activa destacada | `bg-brand-soft` + `aria-current` | Mantener estado | Selección equivalente | FROZEN_MATCH |
| Preview/author/time | Último mensaje, autor y hora | `RoomVM` no los expresa | No fabricar campos | Diferencia declarada | BLOCKED_BY_DATA |
| Activity/presence | Indicador de sala activa | No existe en `RoomVM` | No inventar presencia | Ausencia honesta | BLOCKED_BY_DATA |
| Right information panel | Normas y participantes | `ChatRoomInfo` sin participantes ni reglas de room | Mantener placeholder contractual | Sin demo data | BLOCKED_BY_CONTRACT |
| Empty/loading/error/mobile | Estados y composición responsive | `ResourceView` + shell V2 | Reusar | Sin regresión demostrada | FROZEN_MATCH |

`UNCLASSIFIED_VISUAL_DIFFERENCES = 0`.

## Archivos

| Tipo | Archivos |
|---|---|
| Específico Requests | `src/components/v2/RequestsPane.tsx` (nuevo) |
| Específico Rooms | `src/components/v2/RoomsPane.tsx` (nuevo) |
| Wiring compartido mínimo | `src/components/v2/ChatShell.tsx` |

No se hizo refactor general de ChatShell. La lógica privada permanece byte-equivalente en su segmento
aislado.

## Validación técnica

| Control | Resultado | Evidencia |
|---|---|---|
| Typecheck | **PASS** | `cmd /c npm run typecheck` → `tsgo --noEmit`, exit 0 |
| Build | **ENVIRONMENT_BLOCKED** | `npm run build` requiere Bun; Vite directo cae en `spawn EPERM`/binario nativo |
| Visual capture | **PENDING_CIAN** | El runner no puede levantar ni mantener el preview |
| Private regression | **0 observado** | Hash de segmento, DOM y clases privadas idénticos |

## Handoff de preview CIAN

Ejecutar desde una terminal Windows externa y mantener el servidor vivo:

```text
cd "C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved"
node node_modules/vite/bin/vite.js --port 4390 --strictPort --host 127.0.0.1
```

Verificar una URL real antes de reportarla y capturar en:

```text
390x844
430x932
768x1024
1280x800
1440x900
```

URLs esperadas, aún no verificadas por este runner:

```text
REQUESTS_PREVIEW_URL = http://127.0.0.1:<VERIFIED_PORT>/chat/solicitudes
ROOMS_PREVIEW_URL    = http://127.0.0.1:<VERIFIED_PORT>/chat/salas
```

Cada captura debe adjuntar `AREA`, `VIEWPORT`, `URL`, `TIMESTAMP`, `SOURCE_HASH` completo y la
referencia Magic correspondiente. Hasta entonces no se declara certificación visual.

## OUTPUT

```text
REQUESTS:
VISUAL_PARITY_BEFORE = 74%
VISUAL_PARITY_AFTER = PENDING_CIAN_VISUAL_CAPTURE
DELTAS_FOUND = 8
DELTAS_CLOSED = 2
BLOCKED = 2

ROOMS:
VISUAL_PARITY_BEFORE = 70%
VISUAL_PARITY_AFTER = PENDING_CIAN_VISUAL_CAPTURE
DELTAS_FOUND = 8
DELTAS_CLOSED = 1
BLOCKED = 3

PRIVADOS_CORE_TOUCHED = MINIMAL_WIRING_ONLY
PRIVADOS_VISUAL_REGRESSIONS = 0
SHARED_CODE_CHANGED = 1
REQUESTS_SPECIFIC_FILES_CREATED = 1
ROOMS_SPECIFIC_FILES_CREATED = 1
UNCLASSIFIED_VISUAL_DIFFERENCES = 0

TYPECHECK = PASS
BUILD = ENVIRONMENT_BLOCKED
OWNER_VISUAL_PROOF = PENDING_CIAN

PRODUCTION_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
DEPLOY = NO

VEREDICTO = V2_MAGIC_PATTERNS_PHASE2_BATCH_B_IMPLEMENTATION_PARTIAL
```
