# Certificación runtime del grafo real CHAT2

**Estado actual: CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS**, después de corregir D01 en el bridge y repetir la prueba con provider/SDK reales. Contrato público 1.0.0 preservado.

La captura anterior de esta fase detectó D01 y terminó BLOCKED. Esta recertificación sustituye ese veredicto: el provider sigue intacto y CHAT2 ahora distingue finalización de inicialización de existencia de usuario. Detalle de cambios, matrices y evidencia en [CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md](CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md).

## Resultado decisivo

El mismo SupabaseAuthProvider real, tras INITIAL_SESSION(null), publica user=null, loading=false y authReady=false. El bridge deriva readiness de loading=false; auth.getSnapshot muestra signed-out, loading=false y user=null; canLogin y canRegister son true con configuración/métodos presentes. Campos vacíos producen INVALID_INPUT, sin login remoto ni sustitución de los métodos del provider. Durante loading=true se conserva hydrating y los controles quedan bloqueados.

Fuente de la corrección: src/bridges/chat2/authBridge.js. Si existe loading booleano se usa !loading; sólo cuando loading falta se acepta el fallback authReady booleano explícito. Identidad, procedencia, ámbito, transiciones y protecciones de logout se conservan; no hay provider/store/listener adicional.

## Grafo real y exports

Se reutiliza Vite 4 con ssrLoadModule, alias @ y JSX reales. Se carga el grafo de configuración/servicios sin reemplazar sus módulos y el grafo del provider real. Los siete loaders de negocio y sus 13 exports consumidos resuelven:

| Módulo existente | Exports consumidos |
| --- | --- |
| src/config/supabase.js | supabase, isSupabaseAuthEnabled |
| src/services/esenciasService.js | createEsencia |
| src/services/supabaseBaulService.js | obtenerTarjetasRecientes, darLike |
| src/services/supabasePrivateChatService.js | getFavorites, addToFavorites, removeFromFavorites |
| src/services/blockService.js | blockUser, unblockUser |
| src/services/reportService.js | createReport, getUserReports |
| src/services/verificationService.js | getUserVerificationStatus |
| src/services/supabaseMediaService.js | validateSupabaseImage, uploadProfilePhotoToSupabase |

Se verifican namespaces reutilizados y cero incrementos de listeners/intervalos/escrituras de almacenamiento al importar los siete módulos después de inicializar el singleton SDK. Instancias de host y sync repetidos no añaden listeners/heartbeats.

## Pruebas de composición y ciclo de vida

Los 23 callbacks condicionales resuelven y sus flags son true bajo dependencias presentes y snapshots controlados de miembros, creados con el mapper real. Eso no prueba éxito remoto de cada operación. La matriz individual de los 23 está en el informe D01 enlazado.

Se comprueban: hidratación y signed-out reales, misma identidad con cambios de campos, cambio de actor, evento canónico de sesión del mismo ID, logout real con sesión SDK vacía, limpieza de recursos, dispose y resultados asíncronos anteriores que no pueden publicarse. Los miembros usados en estas pruebas de scope son sintéticos; no se crearon cuentas ni sesiones SDK autenticadas. El getter sigue siendo la única fuente de actor de cada host.

getFavorites real falla de forma segura sin una sesión SDK, sin convertir el fallo en []. updateProfile real con el provider sin usuario retorna false y CHAT2 devuelve NOT_CONFIRMED. Las proyecciones públicas comprobadas no exponen SDK, metadata de almacenamiento, email, teléfono, rol o identificadores internos de sesión. Los casos undefined/error/REGISTRATION_UNCONFIRMED, upload separado de setAvatar y reporte separado de bloqueo permanecen cubiertos por la suite de integración con dependencias controladas.

Los 76 callbacks bloqueados se ejecutaron contra el factory del grafo real con auth inválida: conservan su código de bloqueo y capabilities false antes de acceder a dependencias. B01-B04 siguen BLOCKED en el kit; no se adoptan resultados de CH-01 como certificación remota.

## PWA parcial

install.getSnapshot e install.prompt siguen PARTIAL. El propietario PWAInstallBanner conserva deferredPrompt/isInstalled en estado privado y no expone forwarding seguro hacia readPwa. Sin ese getter los dos flags permanecen false. No se simula beforeinstallprompt, no se añaden listeners/manifest/service worker y accepted no se interpreta como instalada. Esta limitación no bloquea el PASS acotado de D01/runtime.

## Verificación

| Suite | Resultado |
| --- | --- |
| node --test tests/chat2/contracts/*.test.js | 146/146 PASS |
| node --test tests/chat2/integration/*.test.js | 133/133 PASS |
| node --test tests/chat2/runtime/*.test.mjs | 16/16 PASS |
| Total | 295/295 PASS; 0 fallos y 0 omitidas |

Las tres ejecuciones terminaron con exit 0. TAP externo: %TEMP%/chat2-d01-contract.tap, %TEMP%/chat2-d01-integration.tap y %TEMP%/chat2-d01-runtime.tap. La prueba decisiva ya exige signed-out funcional, no la reproducción del defecto.

Build de producto no ejecutado: su plugin existente sobrescribe public/version.json. No se cambió configuración para forzar un build. No se montó App, router, frontend visual o infraestructura CHAT2 en producto.

## Límites e integridad

El runtime es Node/Vite SSR con URL sintética, clave sin credenciales, Firebase sin configurar y DEV=false. Usa almacenamiento efímero vacío y red denegada; no lee .env/sesiones del usuario. La sonda de provider es una ejecución de su función/efecto con dispatcher de hooks, no un renderer DOM ni una prueba de reconciliación React. El resultado no certifica un navegador real, todas las configuraciones ni operaciones remotas.

Solicitudes remotas intentadas=0; mutaciones remotas=0. No login remoto ni creación de cuentas/contenido/media/notificaciones/reportes/bloqueos. Provider, servicios, configuración, contratos/adapters/modelos y CH-01 sin cambios. El único código de producto editado es el bridge autorizado. La lista exacta de cuatro archivos existentes editados y dos nuevos, los hashes del provider y la baseline de 649 archivos figuran en el informe D01. Sin instalaciones, commit, push o deploy.

## Gates

CHAT2_D01_AUTH_READY_SEMANTICS_FIXED

CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS

CHAT2_HOST_SEAM_RUNTIME_CERTIFIED

PASS exclusivamente del seam aislado con sus límites y capacidades disponibles. B01-B04 permanecen cerrados. Este documento no certifica producción, backend/RLS, migración Firebase ni frontend Lovable terminado.
