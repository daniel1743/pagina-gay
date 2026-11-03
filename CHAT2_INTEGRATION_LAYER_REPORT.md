# Informe de capa de integración CHAT2

Contrato 1.0.0 · PRE_LOVABLE_INTEGRATION_CONTRACT_LAYER · evidencia local del 20-10-2026 UTC (19-10-2026 America/Santiago).

Resultado de la capa: contratos A01–A19 clasificados, 20 view models puros, callbacks con resultado explícito, capabilities por acción y controlador de lecturas. Funciones sin contrato fiable permanecen bloqueadas incluso con dependencias inyectadas. Esta entrega prepara contratos, mappers y controladores sin presentación. No registra rutas ni monta páginas, providers, listeners o servicios nuevos en la aplicación. La composición del host sigue pendiente y corresponde a ingeniería. Las pruebas usan dobles de los servicios existentes; no certifican persistencia, RLS, backend remoto ni el producto CHAT2 completo.

## Archivos nuevos

- src/contracts/chat2/result.js: Result, errores seguros, validaciones y confirmaciones explícitas.
- src/contracts/chat2/catalog.js: clasificación de los 19 adapters y 101 callbacks con capability/entrada/sesión/confirmación/bloqueo.
- src/adapters/chat2/ports.js e index.js: factoría con bindings existentes, actor canónico, proyecciones, rechazo de acciones no soportadas, dispose y manejo opaco de avatar.
- src/viewmodels/chat2/models.js: 20 formas públicas sin claves privadas de backend.
- src/controllers/chat2/resources.js: estado async de lectura con ámbito de sesión, retry real, deduplicación de pending y descarte al desmontar/cambiar sesión.
- tests/chat2/contracts/{fixtures,models.test,ports.test,resources.test,architecture.test}.js: datos sólo de pruebas y verificaciones del contrato.
- Los siete CHAT2_*.md solicitados: estado, puertos, modelos, capabilities, pantallas/callbacks, bloqueos e informe final.

## Validación local

Runner: Node v24.21.0, node:test, sin instalación ni cambios de package/lock/config. Comando reproducible:

```powershell
node --test tests/chat2/contracts/*.test.js
```

Ejecución completada: **146/146 pruebas PASS, 0 fallos**, exit 0. Evidencia TAP externa: %TEMP%/chat2-contract-layer-tests.tap. Cubren formas estables/ausencias, privacidad de proyecciones, conservación rawStatus, receipts sin timers, sesión/hidratación/actor/privilegios, false/error/resultado ausente, callback pendiente duplicado, respuestas antiguas tras cambio de sesión/dispose, media real confirmada y handle propietario, tipos de reporte, separación Baúl/favorito/Persona, instalación nativa y todos los callbacks bloqueados sin invocar dependencias. A13 y A19 READY tienen casos positivos y fallos. Verificaciones estáticas comprueban import boundaries, ausencia de SDK/queries/selección/timers/UI y presencia de métodos/entregables.

No se ejecutaron app/build/browser/e2e ni tests de CH-01; los dobles prueban el adapter, no la infraestructura de origen. No se hicieron consultas remotas, migraciones, instalaciones, commits, push o deploy.

## Integridad y alcance

HEAD observado: 4634076a547962c3584cf1a09f1ac8c967cacffd. El working tree ya tenía numerosos cambios y archivos sin seguimiento; no pertenecen a esta entrega. Antes de escribir se capturaron hashes de 469 archivos existentes en src, supabase, scripts/ch01*, CH01*, tests y manifests/config relevantes. La primera comparación conservó 469/469. En el cierre, a las 01:18 UTC, se observaron **465 conservados y cuatro cambios concurrentes** ajenos a las escrituras de CHAT2:

- scripts/ch01-a52-step2-run.mjs
- CH01_A52_POST_STEP2_MANIFEST.json
- CH01_A52_ROLLBACK_PREVIEW.sql
- CH01_A52_STEP2_PREFLIGHT_RESULTS.json

Se releyó su procedencia sin ejecutarlos ni modificarlos. El harness ahora usa captureWithPhase('a52_migrated','post_step2'); el helper conecta PostgreSQL a 127.0.0.1. El POST ya declara capturePhase=post_step2 y capturedAt=2026-10-19T22:16:32.441834-03:00. La corrección de metadatos corresponde a un ensayo local, no certificación remota. El JSON de resultados concurrente informa checks 18/18, injection 7/7 y diff 32 forward-fix / 0 unexpected; son resultados del otro frente, no tests ejecutados por CHAT2. Los bloqueos B01–B04 siguen pendientes y los puertos afectados permanecen inhabilitados.

No hubo drift en servicios, providers, código de producto, configuración o tests preexistentes de la captura. Snapshot externo: %TEMP%/chat2-contract-layer-baseline.json. No se utilizó HEAD como sustituto del baseline completo ni se restauraron los cambios concurrentes.

Sólo se escribió código nuevo en los cinco scopes autorizados y los siete informes explícitamente solicitados en raíz. Los archivos existentes no se sustituyeron. No hubo reset/clean/stash/checkout/revert ni intervención de servicios, providers, routing, configuración, UI o CH-01. No se generó frontend Magic/Lovable ni nuevo backend, store de producto, SDK, registry, heartbeat o persistencia local de negocio.

## Handoff y límite práctico

Lovable tiene formas, callbacks, flags y estados documentados para construir presentación. Ingeniería aún debe montar la composición en el host existente (prohibido modificarlo en este encargo), aportar los bridges tema/PWA y resolver los contratos bloqueados con CH-01/producto. Una capability local true depende del binding y la sesión; no es certificación de producción. El informe histórico PARTIAL no cambia a READY del producto completo.

Gates exclusivos de esta capa, tras las pruebas y comprobación de integridad indicadas:

```text
CHAT2_INTEGRATION_CONTRACT_LAYER_PASS
LOVABLE_TECHNICAL_HANDOFF_PREPARED
```

No se emite CH-01 PASS, RLS certification, Step2 remoto completo ni READY_FOR_CONTROLLED_LOVABLE_FRONTEND_BUILD. Los bloqueos siguen documentados en CHAT2_BLOCKED_FUNCTIONS.md.
