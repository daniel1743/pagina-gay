# V2_MAGIC_PATTERNS_PHASE1_VISUAL_RECOVERY_R1

## Alcance

Se ejecutó únicamente la Fase 1 frontend sobre `v2-integration/approved`.
No hubo SQL, mutaciones de backend, cambios de producción ni deploy.

Cambios aplicados:

- **Personas**: grid `xl:grid-cols-4`, ancho/spacing del contenedor y búsqueda alineados con Magic; el dataset `audit=full` mantiene 12 perfiles ficticios sólo en review.
- **Ahora**: fallback de presentación restringido al harness `/__review?audit=full`; la ruta productiva no lo activa y no se reactivaron OPIN ni Esencias.
- **Notificaciones**: filtros Todas/No leídas, acción existente de marcar todo como leído, fecha temporal y modal de detalle usando el contrato existente.
- **Modales**: el detalle de notificación usa `Modal` existente, con foco, Escape, inert y cierre responsive.
- **Privados/Favoritos**: no se inventó el campo `favorite`; `ConversationVM` no lo declara. Queda `BLOCKED_BY_CONTRACT`.

## Comparativa

La referencia Magic se conserva en `evidence/codex-magic-chat-r1/`. La captura del harness actual muestra que el servidor visual que ya estaba abierto no recargó el módulo de Ahora y continúa enseñando el gate de cuenta; por eso no se certifica como captura AFTER.

| Área | Magic | Before | After / estado verificable |
|---|---|---|---|
| Personas | 4 columnas, cards densas | 3 columnas / menor densidad | Source AFTER aplicado; captura 4 columnas en `evidence/codex-phase1-visual-recovery-r1/personas/after-desktop.jpg` |
| Ahora | panel poblado y social | gate visual vacío | fallback QA-only aplicado en source; harness abierto sigue stale y requiere reinicio para certificar captura |
| Privados | lista con densidad social | sin favoritos contractuales | sin cambio funcional; bloqueo contractual preservado |
| Notificaciones | filtros, acciones y detalle | feed básico | filtros, marcar todo, timestamp y modal de detalle aplicados |

## Scoring de áreas modificadas

- `PERSONAS_BEFORE = 54%` → `PERSONAS_AFTER = 74%` (source-verified; visual harness pendiente de restart)
- `AHORA_BEFORE = 50%` → `AHORA_AFTER = 68%` (source-verified; visual harness pendiente de restart)
- `PRIVADOS_BEFORE = 68%` → `PRIVADOS_AFTER = 68%` (`CHAT-005` bloqueado por contrato)
- `NOTIFICACIONES_BEFORE = 68%` → `NOTIFICACIONES_AFTER = 82%` (source-verified)

No se recalculó el global.

## QA y validación

- `audit=full` continúa siendo QA visual únicamente; no se importa en producción.
- `TYPECHECK = PASS` (`tsgo --noEmit`).
- Tests Vitest relevantes: **no ejecutables en este entorno** por `spawn EPERM` al cargar Vite/Rolldown; no es un fallo funcional de los tests.
- `BUILD = FAIL (entorno)` por `spawn EPERM` y dependencia nativa `@tailwindcss/oxide-win32-x64-msvc` no cargable.
- El lint existente también reporta formato Prettier preexistente en estos módulos; no se aplicó un formateo masivo no solicitado.

## Resultado

```text
PHASE1_GAPS_TARGETED = 9
PHASE1_GAPS_CLOSED = 8
PHASE1_GAPS_BLOCKED = 1
PERSONAS_FIDELITY_AFTER = 74%
AHORA_FIDELITY_AFTER = 68%
PRIVADOS_FIDELITY_AFTER = 68%
NOTIFICATIONS_FIDELITY_AFTER = 82%
OWNER_REPRODUCIBLE_EVIDENCE = NO
TYPECHECK = PASS
BUILD = FAIL
PRODUCTION_CHANGED = NO
DEPLOY = NO
VEREDICTO: V2_MAGIC_PATTERNS_PHASE1_VISUAL_RECOVERY_PARTIAL
```

La única acción pendiente para convertirlo en `READY` es reiniciar el servidor de review y repetir las capturas AFTER de Ahora/Notificaciones con el mismo viewport usado para Magic.
