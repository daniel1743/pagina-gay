# Chactivo V2 — presentación 5

Identidad de esta entrega: `chactivo-v2-presentation-5-20261022`, paquete `2.0.0-design.1-presentation.5`. Continúa la entrega 4 sobre el mismo código, no la sustituye silenciosamente. La presentación 5 se entregó contra el contrato `2.0.0-design.1`; el contrato canónico se promovió después a `2.0.0-design.2` (R7.0C), sin cambios en la UI de producción. SHA-256 vigentes en `delivery/CONTRACTS.sha256`. No aprobado para SIG ni publicado.

## Instalación y comandos exactos

Requiere **Bun 1.3.3**, fijado en `packageManager`. La vía oficial es Bun; no ejecutar npm install ni generar package-lock.

Desde la raíz extraída:

```sh
bun install --frozen-lockfile
bun run dev
bun run build
bun run typecheck
bun run test
```

- Instalación: `bun install --frozen-lockfile` (lock comprobado sin cambios).
- Build: `bun run build` (prepara sitemap y ejecuta Vite).
- Typecheck: `bun run typecheck` (compiler nativo `tsgo --noEmit`, versión bloqueada).
- Tests: `bun run test` (Vitest, pruebas de presentación aisladas).
- El árbol de rutas se regenera con Vite; `src/routeTree.gen.ts` no se edita a mano.
- El proveedor de configuración configura el destino Worker. No se ha añadido código servidor ni SDK de datos.

## Qué contiene

TanStack Start / React / TypeScript / Tailwind v4, UI española con Inter y tokens Magic, destinos Ahora / OPIN / Chat / Personas / Perfil más la nueva ventana **Esencias** (propuesta, fail-closed). Gates de elegibilidad e incorporación, pipeline de foto, handles de blur y reveal explícito, acciones OPIN y consentimiento, recibos visibles, perfil/seguridad/notificaciones y stores/listeners únicos por scope.

Historial de superficies existentes (diseño congelado desde entrega 4):

- **Disponibilidad fail-closed centralizada** (`src/v2/capability.ts`): una acción sólo se muestra operable si el manifiesto la certifica disponible con evidencia, la capability de entidad lo permite y el scope es válido.
- **Mapeo explícito de streams** (`streamForOperation` en `src/v2/streams.ts`): sólo `photo.listRevealRequests` abre el stream de reveal; las operaciones de pipeline/blur/original no suscriben nada.
- **Edad + política conjuntas**: el check "Edad y normas vigentes" exige ambos requisitos satisfechos con versión requerida; la redirección por foto obligatoria muestra un aviso accesible (`?motivo=foto`).
- **Esencias**: feed/composer/detalle/respuestas/like/repost/guardar/compartir/reportar, texto sólo, contrato propuesto separado en `src/proposals/essences.ts` (`docs/proposals/essences-contract.md`). No se mezcla con OPIN.
- **Notificaciones PWA**: educación de permiso, permiso nativo sólo tras acción explícita, estados denied/no soportado, ajustes informativos; manifest de instalación con iconos. Sin service worker, sin push, sin VAPID. El contrato `2.0.0-design.2` declara las operaciones push como `NOT_IMPLEMENTED_YET` (`available: false`): la declaración no implementa nada.
- **Propuestas de presentación**: asistente de ayuda en landing (`docs/proposals/assistant.md`), álbum de fotos y Pase de Álbum en perfiles (`docs/proposals/album-pass.md`). Producción usa adapters indisponibles; sin saldo, compra ni proveedor de IA.

**Producción conserva `createUnavailablePorts()`**. No datos demo, no login simulado, no mutaciones confirmadas sin un Result real. Los tests sí usan respuestas exclusivamente aisladas en `src/test/`; no entran en la aplicación.

## Límites de integración que ingeniería debe confirmar

1. Ninguna operación ni stream tiene certificación remota. Inventario literal: `delivery/PENDING_CAPABILITIES.json`.
2. El gate sólo protege presentación; cada adapter debe validar actor/elegibilidad/objeto y autorización servidor.
3. El contrato permite requisitos arbitrarios pero no fija las claves para edad/política: se propone `policy` y `age` en `presentation-rules.ts`. Sin ambas versiones requeridas no se acepta nada. Confirmar claves con ingeniería; no se inventan versiones.
4. `PhotoOperation.ready` no distingue una operación procesada de una ya activada; tras activar se cambia scope y se vuelve a leer el estado propio. La autoridad sigue en onboarding/session. No se puede inferir activación de una selección local.
5. No existe `canSetDiscussionState`: se muestra abrir/cerrar sólo bajo `canEdit`, como extensión conservadora de presentación pendiente de confirmación contractual.
6. Reply usa `replyToMessageId` del mensaje recibido; muestra el snapshot recibido o su indisponibilidad y conserva respuesta/draft/IDs en retry. Media queda como aviso de indisponibilidad, nunca URL inventada: no hay puertos de subida/descarga de media de chat ni eliminación de mensaje. Send deja mediaObjectId null; ingeniería debe resolver ese gap.
7. Compartir devuelve un enlace interno confirmado; no promete acceso público a OPIN privado ni divulga contenido en OG.
8. Presencia usa controles manuales para leases entregadas por el adapter, sin timers ni TTL inventado; automatización/reconexión necesita certificación de ingeniería.
9. Lectura de mensajes sólo con IDs recibidos de la misma conversación, no propios, y al menos 75% visibles en documento visible. No se prueba contra un chat remoto real.
10. Cancelación local de requests y limpieza de DOM/blobs no revoca capturas o copias realizadas por otra persona. La autorización remota del original debe ser revalidada siempre por el adapter.
11. Media de chat es un gap **post-SIG** declarado en la revisión 3: el contrato no tiene puertos de subida/lectura de media; `send` deja `mediaObjectId: null`. No bloquea SIG.
12. Operaciones sin superficie dedicada (`opin.listFavorites`, `preferences.updateTheme`, `safety.listOwnReports`) están inventariadas en `delivery/PENDING_OPS.md`; ninguna se simula.
13. Esencias, álbum/pase (DTOs y puertos) y asistente son propuestas tipadas fuera del contrato canónico, con adapters de producción indisponibles; requieren contrato y autorización de ingeniería antes de certificarse. design.2 sólo clasifica la capacidad `socialAlbum` como `NOT_IMPLEMENTED_YET` (`available: false`).
14. Notificaciones: permiso `granted` significa sólo permiso del navegador; no existe servicio push ni entrega real de notificaciones.

## SEO de presentación

Cada página tiene metadatos sin datos privados; business/incorporación/recovery callback son noindex. Públicas tienen canonical en `https://chactivo.com`. Preview y builds son noindex **por defecto**. Sólo ingeniería, tras verificar dominio y producción, puede construir con `VITE_PUBLIC_INDEXABLE=true`; el script local genera sitemap con `/`, `/entrar`, `/crear-cuenta`, `/recuperar`. Documentos legales en preparación quedan fuera. El sitemap actual está vacío porque no hay publicación indexable certificada.

No OG de foto privada, no URLs de Storage, ni OG image relativa ficticia; la imagen pública heredada es local. No DNS, redirects de dominio ni cutover ejecutados.

## Correcciones técnicas de la presentación 5

- Grants del álbum por receptor y versión; sólo propietario Premium gasta su Pase para receptor Free específico. Visitante sólo lee fotos autorizadas. Propuesta fuera del contrato canónico.
- Acciones canónicas deshabilitadas/ocultas antes del click si falta certificación, available, evidencia, entidad o scope. Los controles conservan diseño/copy; no rediseño.
- `opin.list` historical exige además `opin.historical`. Cada stream exige `realtime.<kind>` independiente de invoke.
- Sin filtro de console.error: pruebas esperan bootstrap y actualizaciones con `act`/`renderSettled`.

## Revisión y evidencia actual

`delivery/REVIEW.md` y `delivery/evidence/rev5/` contienen evidencia de revisión 5. `delivery/evidence/results.json` etiqueta explícitamente la matriz anterior como histórica; no es evidencia actual.

151 pruebas / 17 archivos pasan sin warnings React ocultos ni visibles en la ejecución final. `tests-final.txt` contiene la salida completa real de Vitest. `build-final.txt` y `typecheck-final.txt` identifican el registro automático del entorno; no se declara un build/typecheck CLI independiente. Ingeniería puede reproducir los comandos anteriores.

El navegador real verificó Entrar deshabilitado con input válido y sin éxito. El flujo poblado de álbum (propietario → selección → confirmación de 1 Pase → lectura Free/Premium) se verificó en harness aislado; todas sus capturas se inspeccionaron. Harness eliminado de rutas y producción antes de empaquetar. No hay prueba end-to-end contra adapters remotos certificados: permanecen indisponibles.

Deltas de producto posteriores al contrato congelado: `delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md` (push P0, álbum MVP, Esencias MVP, API del asistente server-side).

## Assets, cambios y limitaciones

Ver `delivery/ASSETS.md` y `delivery/CHANGES.md`. El origen/licencia de `hero.jpg` y marca heredados no pudo verificarse: aprobación de derechos pendiente; no se reemplazaron. Textos legales aprobados pendientes. No prueba manual de lector de pantalla ni certificación WCAG completa.

ZIP contiene fuente, configuración, Bun lock y evidencias. Excluye Git, node_modules, caches, secretos y salidas generadas de build. La entrega espera revisión de Daniel y SIG explícito, no conexión backend.

## Visual Review Harness (Revisión 6, sólo desarrollo)

Para recorrer todas las pantallas internas **sin registrarse**:

1. Abre la vista previa de Lovable (o `bun run dev`).
2. En la barra de direcciones de la vista previa añade **`/__review`** a la URL (ej. `https://id-preview--…lovable.app/__review`).
3. Elige una pantalla en el índice lateral; usa los selectores superiores para tema, tamaño (móvil/tablet/escritorio), plan Free/Premium, estado de recursos (normal/cargando/vacío/error/no disponible), foto (desenfocada/reveal pendiente/concedido) y notificaciones.

Garantías: renderiza el router y los componentes reales; los datos son fixtures visuales en memoria (`src/review/fixtures.ts`, etiqueta "MODO REVISIÓN — datos visuales de demostración"); las mutaciones nunca se confirman; no hay red, sesión ni almacenamiento. El plugin sólo existe en el servidor de desarrollo: la build de producción no contiene `/__review` ni ningún archivo de `src/review/` (verificado en `delivery/evidence/build-rev6.txt`). La app productiva sigue usando `createUnavailablePorts()` y Auth no se modificó.
