# Evidencia actual — Revisión 5 — 2026-10-22 UTC

- 151 pruebas / 17 archivos; log completo `evidence/tests-final.txt`, sin interceptar console.error ni warnings React visibles. `renderSettled` espera montaje/lecturas async dentro de act; interacciones y resultados se esperan en cada prueba.
- Typecheck/build validados por harness automático; entradas actuales en `typecheck-final.txt`/`build-final.txt`. No ejecución manual de esos comandos declarada.
- ZIP baseline Delivery 4 coincide con SHA de967b46165ea7d0d114bf55030f2850d371e3e808052820297b03d26f0cf170.
- Contratos SHA idénticos. `SOURCE_DIFF.json` enumera cada archivo distinto y `FROZEN_FILES.sha256` registra cada archivo no autorizado que permanece idéntico. Motivos individuales en CHANGES.
- Evidencia actual: `evidence/rev5/`. Capturas: propietario Premium con receptor Free; elección extra-b; confirmación de coste 1 desde cuenta propietaria; Pase activo sin autorizar extra-a/private; lectura Free principal+extra-b; Premium sólo principal+extra-b autorizado; propietario móvil 390; Entrar real deshabilitado con input válido. Todas inspeccionadas; sin pageerror en flujo final.
- Adapters del álbum sólo en harness aislado de evidencia. Se retiraron la ruta, HTML y módulo temporal; su fuente queda como texto no ejecutable para reproducir revisión. `src/routeTree.gen.ts` coincide con baseline.
- Fotos de álbum se identifican por ID/tarjeta, no por imagen inventada. Propuesta aún no dispone de lectura binaria autorizada; Codex debe definirla. Evidencia no equivale a acceso remoto certificado ni a procesamiento real de fotos.
- Ningún cambio en landing/Assistant/tokens/nav/light-dark ni diseños aprobados; sólo atributos de gating y superficie de álbum expresamente autorizada.
- No backend, publicación, DNS ni SIG. Media de chat sigue gap post-SIG no bloqueante; decisiones nuevas documentadas en CODEX_POST_SIG_PRODUCT_DELTAS.

## Evidencia histórica (no evidencia de revisión 5)

# Evidencia de revisión — 2026-10-22 UTC

## Revisión 4 (histórica; no evidencia actual)

11 capturas nuevas `rev4-*.png`, todas inspeccionadas visualmente: landing en 5 anchos (1280×625, 1366×768, 1440×900 con 0px de scroll medido en desktop; 360 y 390 con el input del asistente visible en el primer viewport, placeholder completo y botón de envío no aplastado), navegación móvil con 6 destinos legibles sin solapamiento (`rev4-nav-360/390.png`), prompt educativo de notificaciones (`rev4-notif-prompt-390.png`) y Esencias. Las capturas de Esencias y navegación se hicieron con un harness visual aislado y datos ficticios sólo para evidencia de diseño; las rutas del harness se eliminaron tras la captura y no existen en el paquete.

Prompt de notificaciones verificado en navegador: 0 llamadas a `Notification.requestPermission()` al montar, 1 tras el click explícito "Activar notificaciones". En Chromium headless real el permiso es `denied` y el prompt correctamente no aparece; la captura usa un stub explícito de `permission='default'` para documentar el diseño.

Tests: 103 aprobadas en 16 archivos (`evidence/tests-final.txt`), warnings de `act()` fueron filtrados globalmente en aquella entrega; esa afirmación no demuestra integridad y se corrige en revisión 5; build OK según el log del harness (`evidence/build-final.txt`); typecheck sin errores en la última entrada del harness (los errores de typecheck se imprimen en el log cuando existen; las entradas finales sólo muestran "build OK"). Contratos SHA-256 verificados contra `delivery/CONTRACTS.sha256` sin cambios.

Limitación: las capturas de landing son del estado público real; las superficies privadas pobladas siguen cubiertas por tests aislados, no por evidencia visual de producción, porque producción mantiene `createUnavailablePorts()` envuelto por el gate central.

## Revisión 3 (referencia previa)

16 capturas nuevas `rev3-{360,1440}-*.png`: landing con sección de asistente (arriba y con scroll al asistente), entrar, y gates de ahora/esencias/notificaciones/ajustes-notificaciones/perfil. Inspeccionadas visualmente: el asistente aparece bajo el héroe sin alterarlo, los gates muestran estado de sesión sin datos fabricados. Las superficies privadas nuevas (Esencias, álbum, ajustes de notificación) están detrás del gate y no se capturaron pobladas en navegador porque producción sigue con `createUnavailablePorts()`: su comportamiento se cubre con tests aislados (`essences.test.tsx`, `album-pass-ui.test.tsx`, `notifications.test.tsx`), no con evidencia visual certificada.

Iconos PWA (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) generados localmente desde `public/favicon-chactivo.svg` con Pillow sobre fondo claro para mantener visible la llama azul; inspeccionados tras una primera versión con recorte y fondo oscuro, corregida.

Tests: 91 aprobadas en 15 archivos (salida en `evidence/tests.txt`); typecheck `tsgo --noEmit` en verde ejecutado por CLI en esta sesión; build de preview OK. Contratos SHA-256 verificados contra `delivery/CONTRACTS.sha256` sin cambios.

Limitación nueva: `CapabilityGate` está integrado en acciones OPIN y presencia; otras superficies conservan su capability de entidad sin pasar aún por la capa uniforme — auditoría completa pendiente.

## Entrega 2 (referencia previa)

## Estado realmente revisado

Producción conserva `createUnavailablePorts()`: `/opin` y `/incorporacion/foto` fallan cerrado sin producto privado; no se fabricó sesión eligible para capturas. Se ejecutó sign-in con input de prueba: el mensaje de indisponibilidad aparece, correo/contraseña se conservan, no éxito.

## Matriz

50 capturas: 5 anchos × claro/oscuro × landing, entrar, gate OPIN, gate foto, legal. Viewports CSS 360/390/768/1024/1440, altura 900. JSON incluye scrollWidth, robots, canonical, clase dark e imágenes cargadas; cero overflow horizontal y cero pageerror detectados. Las 50 capturas se inspeccionaron visualmente en cinco hojas de contacto, sin cortes ni solapamientos observados; no certificación pixel-perfect.

3 capturas extra: error sign-in y draft preservado, secuencia de teclado, equivalente zoom 200% (1280 desktop reducido a 640 CSS y escala de raster 2). Es equivalente de reflow, **no** una prueba manual del menú de zoom del navegador.

Teclado: Tab recorre enlaces → correo → contraseña → visibilidad → recuperación → Entrar → registro. Enlaces usan outline; inputs usan border/ring focus-within; botones ring focus-visible. Capturas adicionales del input y botón permiten inspección cercana. Modales: trap de Tab, Escape y restauración del foco; lifecycle del original revocado se probó aislado.

Reduced motion: preferencia emulada `reduce`, animación/transición CSS observadas `0.00001s`; MotionConfig user para Framer. Sin tests de vestibular/accessibility de usuarios reales.

## Pruebas

Salida completa en `evidence/tests.txt`: Vitest ejecutado con pruebas de gate, versiones no inventadas, pipeline con bytes/ready/expectedPhotoVersion, mutation IDs en retry, conversación sólo accepted, reads/listeners únicos, stale events, scope cleanup y Blob URLs/original explícito y retirado en revocación. Respuestas de prueba sólo bajo `src/test/`, nunca productivas.

Build de preview: último registro `build OK`, copiado en `evidence/build-preview.txt`. Bun frozen install comprobado sin cambios. No se afirma ejecución independiente de `bun run build`/`bun run typecheck`; comandos exactos están en README, validación CLI de release pendiente de ingeniería.

## Qué no está verificado

- End-to-end con sesión real eligible, adapters remotos, consentimientos reales, archivos reales procesados o recibos remotos: bloqueado por certificación pendiente, no por frontend ficticio.
- Reply: selección/render y payload por ID completados; retry probado aisladamente. Media no tiene puertos de subida/lectura; queda explícitamente indisponible. Media de chat es gap post-SIG no bloqueante según decisión de revisión 3; SIG sólo lo decide Daniel.
- Revisión responsive de estados privados poblados en navegador real: no se sobrepasó el gate para simular producción; cobertura aislada con tests, no prueba visual certificada.
- Screen reader manual, contraste completo y WCAG AA: no auditados exhaustivamente.
- Origen y derechos de hero/marca heredados: no verificables en esta fuente.
- DNS, cutover, publicación y SIG: no ejecutados.