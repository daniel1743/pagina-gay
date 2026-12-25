# Cambios — entrega 5 (`chactivo-v2-presentation-5-20261022`)

Baseline SHA-256: de967b46165ea7d0d114bf55030f2850d371e3e808052820297b03d26f0cf170, verificado. Diseño aprobado congelado. Sólo diff autorizado de revisión 5.

## Motivo individual de todos los archivos distintos / añadidos

- `AGENTS.md`: Record gating, per-viewer proposal and test-wait architecture.
- `README.md`: Correct delivery identity, current evidence, historical claims and post-SIG limitations.
- `delivery/CAPABILITY_GATE_AUDIT.md`: Correct prior audit with per-surface UI and independent realtime/mode gating.
- `delivery/CHANGES.md`: Correct delivery identity, current evidence, historical claims and post-SIG limitations.
- `delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md`: Document superseding product decisions only; do not modify canonical contract.
- `delivery/FROZEN_FILES.sha256`: Hash every unchanged baseline file for freeze verification.
- `delivery/PENDING_OPS.md`: Correct delivery identity, current evidence, historical claims and post-SIG limitations.
- `delivery/REVIEW.md`: Correct delivery identity, current evidence, historical claims and post-SIG limitations.
- `delivery/SOURCE_DIFF.json`: Machine-readable exact additions/modifications and baseline/current SHA.
- `delivery/evidence/build-final.txt`: Current real tests or automatic harness validation provenance; no fabricated CLI output.
- `delivery/evidence/results.json`: Explicitly label old evidence historical rather than current.
- `delivery/evidence/rev5/album-harness.tsx.txt`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/browser-results.json`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/check_album.py`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/free-viewer-result.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/owner-pass-active.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/owner-pass-confirmation.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/owner-selected-additional.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/owner-selected-mobile.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/premium-owner-free-viewer.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/premium-viewer-result.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/rev5/production-disabled-auth.png`: Current isolated album evidence or real disabled-auth capture; harness source stored as non-executing text.
- `delivery/evidence/tests-final.txt`: Current real tests or automatic harness validation provenance; no fabricated CLI output.
- `delivery/evidence/typecheck-final.txt`: Current real tests or automatic harness validation provenance; no fabricated CLI output.
- `docs/proposals/album-pass.md`: Document owner spender, per-viewer grants, selection, version/revocation and pending binary ports.
- `docs/proposals/notifications-pwa.md`: Correct delivery identity, current evidence, historical claims and post-SIG limitations.
- `package.json`: Correct current package identity to presentation.5; dependencies unchanged.
- `roadmap.md`: Track and close only revision 5 scope; SIG remains Daniel decision.
- `src/components/v2/AlbumPanel.tsx`: Owner-only pass spender, explicit per-viewer/version grants and selection; scoped owner/read-only visitor surfaces.
- `src/components/v2/AuthForms.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/MessageReceipts.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/PhotoPipeline.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/PhotoPresentation.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/PresenceControls.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/ProfileEditor.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/RequestActions.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/SafetyActions.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/components/v2/layout/AppShell.tsx`: Disable uncertified sign-out menu item and guard handler; navigation byte content otherwise preserved.
- `src/components/v2/ui/OperationalButton.tsx`: Approved Button wrapper adds disabled state when uncertified; no styling redesign.
- `src/components/v2/ui/SegmentedTabs.tsx`: Support disabled mode tabs without changing visual tokens or layout.
- `src/proposals/album.ts`: Owner-only pass spender, explicit per-viewer/version grants and selection; scoped owner/read-only visitor surfaces.
- `src/routes/_app/ajustes/$section.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/chat/privados/$threadId.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/chat/salas/$threadId.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/notificaciones.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/opin/$opinId.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/opin/index.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/opin/new.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/routes/_app/u/$personId.tsx`: Mount targeted owner-sharing surface; gate request and conversation actions.
- `src/routes/incorporacion/index.tsx`: Gate canonical action before interaction using operation certification plus existing entity/scope rules; preserve design.
- `src/test/album-fixture.ts`: Per-viewer album/pass regression tests and isolated typed test fixtures.
- `src/test/album-pass-ui.test.tsx`: Per-viewer album/pass regression tests and isolated typed test fixtures.
- `src/test/album.test.ts`: Per-viewer album/pass regression tests and isolated typed test fixtures.
- `src/test/essences.test.tsx`: Await actual asynchronous React bootstrap/updates; preserve positive tests with isolated certification where necessary.
- `src/test/presentation-flows.test.tsx`: Await actual asynchronous React bootstrap/updates; preserve positive tests with isolated certification where necessary.
- `src/test/render-settled.tsx`: Await actual asynchronous React bootstrap/updates; preserve positive tests with isolated certification where necessary.
- `src/test/request-actions.test.tsx`: Await actual asynchronous React bootstrap/updates; preserve positive tests with isolated certification where necessary.
- `src/test/revision4.test.tsx`: Update superseded album-direction expectations and await React bootstrap.
- `src/test/revision5-gates.test.tsx`: Independent mode/realtime and visual gating regression tests.
- `src/test/setup.ts`: Remove global console.error warning interception.
- `src/v2/availability.ts`: Independent subresource/realtime certification and input-aware UI availability.
- `src/v2/capability.ts`: Independent subresource/realtime certification and input-aware UI availability.

Todo archivo baseline no listado conserva SHA idéntico: FROZEN_FILES.sha256. Cinco contratos verificados con CONTRACTS.sha256. Landing, Assistant, tokens CSS, assets, navegación principal/móvil, OPIN/Esencias visuales y NotificationOptIn byte-idénticos salvo los atributos de gating explícitamente autorizados en superficies listadas. Ningún backend, SQL, migration, clave o publicación. SIG no otorgado.

## Histórico (no describe el artefacto actual)

# Cambios — entrega 4 (`chactivo-v2-presentation-4-20261022`)

Continúa la entrega 3 sin reconstruir ni rediseñar. Los cinco archivos de `src/contracts/` siguen byte-idénticos (SHA-256 verificado contra `CONTRACTS.sha256`). Todo archivo no necesario para estas correcciones permanece byte-idéntico a la entrega 3.

## Correcciones (revisión 4)

- **Landing conversacional**: `src/components/v2/Assistant.tsx` reescrito (input protagonista de 60px con el botón DENTRO del campo, fila de temas compacta con scroll horizontal, nunca lista FAQ apilada) y montado DENTRO del héroe en `src/routes/index.tsx`; se eliminó la sección independiente. Espaciados verticales ajustados: 0px de scroll en 1280×625, 1366×768 y 1440×900; input visible en el primer viewport móvil (360/390).
- **Notificaciones globales** (`src/components/v2/notifications/NotificationOptIn.tsx`, `src/components/v2/layout/AppShell.tsx`): `GlobalNotificationPrompt` educativo en primera entrada de sesión elegible — nunca dispara `Notification.requestPermission()` al montar, sólo tras el click explícito; "Ahora no" lo oculta el resto de la sesión (sessionStorage, no autoritativo). `NotificationBell` con `UnreadBadge` en AppShell (desktop y móvil): badge oculto cuando el contador es desconocido o cero; nunca inventa un número. `public/manifest.webmanifest`: `start_url` → `/ahora`.
- **Álbum y Pase superficie real** (`src/proposals/album.ts`, `src/components/v2/AlbumPanel.tsx`): selector de fotos propias (principal/adicionales, compartir/retirar con estados honestos), `canShareAdditional` exige principal compartida antes que adicionales, `ViewerAlbumPanel` con copy dinámico por plan del visitante, máximo 2 fotos para visitante free, `AlbumPassAction` con confirmación explícita y revocación, montado en el perfil ajeno (`u/$personId.tsx`) cuando owner premium + viewer free. Adapter de producción sigue indisponible.
- **Gate de disponibilidad completo** (`src/v2/availability.ts` nuevo, `src/v2/capability.ts` refactor, `src/v2/runtime.tsx`): `gatePorts` envuelve los puertos de producción de forma CENTRAL — toda operación canónica (lectura o mutación, desde cualquier superficie) falla cerrada con `BACKEND_NOT_READY` salvo CERTIFIED_AVAILABLE + evidencia + scope válido. Una petición abortada reporta `SESSION_CHANGED` con precedencia sobre el gate. Auditoría por superficie en `delivery/CAPABILITY_GATE_AUDIT.md`.
- **Pruebas** (`src/test/revision4.test.tsx`, 12 nuevas; `src/test/setup.ts` filtra el ruido de `act()` del bootstrap asíncrono de sesión): prompt sin permiso nativo al montar / permiso tras click / dismissal sólo de sesión; badge desconocido-cero-conteo; álbum free máx. 2 y principal obligatoria; Pase montado en superficie real; las 70 operaciones canónicas fail-closed; asistente dentro del `<main>` de la landing.
- **Docs**: `delivery/CAPABILITY_GATE_AUDIT.md`, `delivery/MICROINTERACTION_PARITY.md`; evidencia visual `rev4-*.png` (landing 5 anchos, nav móvil, prompt, Esencias).

# Cambios — entrega 3 (`chactivo-v2-presentation-3-20261022`)

Continúa la entrega 2 sin reconstruir ni rediseñar. Los cinco archivos de `src/contracts/` siguen byte-idénticos (SHA-256 verificado contra `CONTRACTS.sha256`).

## Correcciones (revisión 3)

- `src/v2/capability.ts` (nuevo): disponibilidad fail-closed centralizada — CERTIFIED_AVAILABLE + available + evidence + capability de entidad + scope válido. Integrada en `OpinActions.tsx` y `PresenceControls.tsx`.
- `src/v2/streams.ts`: `streamForOperation` explícito; sólo `photo.listRevealRequests` abre stream reveal. `src/v2/runtime.tsx` lo usa en `useOp`.
- `src/v2/presentation-rules.ts`: `agePolicyComplete` exige edad Y política satisfechas con versión requerida; usado en `incorporacion/index.tsx`.
- `EligibilityGate.tsx` + `incorporacion/index.tsx`: redirección por foto obligatoria añade `?motivo=foto` y muestra aviso accesible.
- `tsconfig.json`: `resolveJsonModule` para leer el manifiesto de capacidades.

## Añadidos (propuestas, fail-closed, fuera del contrato canónico)

- Esencias: `src/proposals/essences.ts`, `src/components/v2/Essences.tsx`, rutas `_app/esencias/{index,$essenceId}.tsx`, entrada en `AppShell` (nav móvil pasa a 6 destinos). Texto sólo; no se mezcla con OPIN.
- Notificaciones PWA: `src/components/v2/notifications/NotificationOptIn.tsx`, sección en Ajustes y aviso en `/notificaciones`; `public/manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, meta theme-color en `__root.tsx`. Sin service worker/push/VAPID.
- Álbum y Pase: `src/proposals/album.ts`, `src/components/v2/AlbumPanel.tsx`, integrado en `perfil.tsx` y `u/$personId.tsx`. Sin saldo ni compra real.
- Asistente: `src/proposals/assistant.ts`, `src/components/v2/Assistant.tsx`, sección en landing bajo el héroe (héroe sin cambios). Sin proveedor ni claves.
- Runtime de propuestas: `src/v2/proposal.ts` (reads con scope, mutaciones con `clientMutationId` estable).
- Docs: `docs/proposals/{essences-contract,album-pass,assistant,notifications-pwa}.md`, `delivery/PENDING_OPS.md`.
- Tests nuevos: `capability`, `stream-mapping`, `age-policy`, `essences`, `album`, `album-pass-ui`, `notifications`.

# Cambios de la entrega 2 respecto de la entrega 1 / Magic

Entrega previa: `chactivo-v2-presentation-2-20261022`, package `2.0.0-design.1-presentation.2`.

## Añadidos

- `src/v2/presentation-rules.ts`, `streams.ts`, `resources.ts`: reglas presentación, store de reads y listener único por recurso/scope.
- `EligibilityGate.tsx`: fail closed para business e incorporación.
- `PhotoPipeline.tsx`, `PhotoPresentation.tsx`, `RevealRequests.tsx`: foto servidor, URL blob temporal, reveal y cleanup inmediato sin animación de salida para originales revocados.
- `OpinActions.tsx`, `RequestActions.tsx`, `SafetyActions.tsx`, `ProfileEditor.tsx`, `MessageReceipts.tsx`, `PresenceControls.tsx`: acciones y estados confirmados por puertos, errores visibles, drafts preservados.
- `src/test/presentation-*`, `streams.test.ts`, `resources.test.ts`, `request-actions.test.tsx`: pruebas aisladas adicionales.
- `scripts/prepare-public-sitemap.mjs`, `public/sitemap.xml`, carpeta `delivery/`, `roadmap.md`.

## Modificados

- `src/v2/runtime.tsx`, `seo.ts`.
- `src/components/v2/{AuthForms,ChatParts,ResourceView,views}.tsx`.
- `src/components/v2/layout/AppShell.tsx`, `src/components/v2/ui/Modal.tsx`.
- `src/routes/_app.tsx`, `src/routes/__root.tsx`.
- `src/routes/incorporacion/{index,foto}.tsx`, `src/routes/auth/callback.tsx`.
- `src/routes/_app/{perfil,notificaciones}.tsx`, `u/$personId.tsx`, `ajustes/$section.tsx`.
- `src/routes/_app/opin/$opinId.tsx`, `chat/{index,solicitudes}.tsx`, `chat/{salas,privados}/$threadId.tsx`.
- `src/routes/{index,entrar,crear-cuenta,recuperar}.tsx`, `legal/$slug.tsx`.
- `src/styles.css`: foco global visible, mismos colores/tokens.
- `package.json`, `bun.lock`, `README.md`, `AGENTS.md`.

## Diferencias visuales funcionales

Se mantienen paleta aprobada, Inter, logo, foto, barra oscura y cinco destinos; no reconstrucción. Business ya no enseña tabs ni datos sin elegibilidad. Nuevos controles/modales para acciones pendientes, errores y permisos. Landing crece verticalmente para no recortar con zoom; footer legal envuelve y CTA superior no parte su texto en 360px. Modal atrapa/restaura foco. MotionConfig respeta reduced-motion.

## Extensiones propuestas, no semánticas de contrato

- Claves de requisitos edad/política `age`/`policy`: confirmar con ingeniería antes de adapter certificado.
- Control de discusión bajo `canEdit`, porque el DTO no tiene permiso dedicado: confirmar antes de integración.
- Consulta manual del procesamiento/presencia sin timers; sólo estados recibidos, sin falsa conexión.
- Sitemap público vacío por defecto hasta verificación de dominio/indexación de producción.

Los cinco archivos de `src/contracts/` no se modificaron. SHA-256 en `CONTRACTS.sha256`. Ninguna modificación de SQL, Firebase, backend, endpoints o credenciales.