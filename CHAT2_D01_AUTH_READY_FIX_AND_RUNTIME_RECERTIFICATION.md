# D01: corrección de readiness y recertificación runtime

**D01 corregido en el bridge CHAT2. Certificación del seam: PASS dentro del runtime aislado descrito aquí.**

Contrato público **1.0.0** intacto. El provider original, servicios, SDK, rutas y configuración permanecen sin cambios. No se montó CHAT2 ni se construyó interfaz. Evidencia: 19-10-2026 America/Santiago / 20-10-2026 UTC; HEAD `4634076a547962c3584cf1a09f1ac8c967cacffd` más árbol local preexistente.

## Causa y corrección

`SupabaseAuthProvider` usa `authReady` para indicar que existe un usuario. CHAT2 lo interpretaba como finalización de la resolución inicial de sesión. Después de `INITIAL_SESSION(null)`, el provider ya había terminado (`loading=false`) pero CHAT2 se quedaba en `hydrating` y bloqueaba login/registro.

La única modificación de código de producto está en `src/bridges/chat2/authBridge.js`. Al leer la fuente canónica:

1. Si `loading` es booleano, el bridge deriva `authReady = !loading`.
2. Si `loading` está ausente/undefined en una fuente controlada, sólo acepta un `authReady` explícitamente booleano; deriva `loading = !authReady`.
3. `loading` null/texto y fuentes sin señal explícita fallan cerradas. Se mantienen la validación del usuario y su procedencia Supabase.
4. La identidad continúa derivándose exclusivamente de `source.user`; readiness no crea un usuario ni concede permisos de miembro.

Es una proyección al leer el contexto, sin nuevo store, provider, listener, flag persistido o timer. Las transiciones internas de login/logout y la espera de publicación canónica tras logout conservan sus bloqueos. La huella de sesión usa readiness normalizado; un cambio aislado del flag legacy con el mismo usuario y loading=false no invalida recursos innecesariamente.

| Fuente | Antes en CHAT2 | Después en CHAT2 |
| --- | --- | --- |
| loading=true | Hidratando | Hidratando; login/registro false |
| loading=false, user=null, authReady=false | Hidratando; AUTH_PENDING | `signed-out`, loading=false; login/registro true si sus dependencias existen |
| loading=false, usuario canónico | Dependía del flag legacy | `member`/`guest` según el usuario real; no se infiere identidad desde readiness |
| Logout publicado: loading=false, user=null | Podía quedar hidratando | `signed-out`; login/registro vuelven a habilitarse |
| Sin loading ni authReady booleano | Error seguro | Error seguro |
| Sin loading, authReady booleano controlado | Rechazado por falta de loading | Fallback explícito y seguro; false sigue pendiente |

No se modificaron `src/adapters/chat2/ports.js`, modelos, catálogo, callbacks, capabilities API, Result o versión. Cambió la normalización del origen, no las formas públicas.

## Prueba decisiva con provider y SDK reales

Se mantiene la misma ruta que reprodujo D01: Vite SSR carga `src/contexts/SupabaseAuthProvider.jsx`; `providerProbe.mjs` ejecuta esa función y su efecto de sesión usando el SDK real de Supabase, almacenamiento efímero vacío y red denegada. No se sustituyen métodos del provider ni el SDK por dobles en esta prueba.

| Observación tras INITIAL_SESSION(null) | Resultado |
| --- | --- |
| Provider original | user=null, loading=false, authReady=false |
| Métodos login y register del provider | Funciones reales presentes |
| CHAT2 auth.getSnapshot | ok=true; state=`signed-out`; loading=false; user=null |
| canLogin / canRegister | true / true |
| Intentos con campos vacíos | INVALID_INPUT, ya no AUTH_PENDING; sin enviar credenciales al SDK |
| Solicitudes de red | 0 |

La prueba comprueba disponibilidad y validación local; no realiza login remoto ni crea cuentas. La sonda usa un dispatcher de hooks de React 18 y no un renderer DOM. No certifica reconciliación React, UI o una sesión remota autenticada.

## Continuación del runtime

El harness existente carga los módulos reales con `ssrLoadModule`: `supabase.js`, `esenciasService.js`, `supabaseBaulService.js`, `supabasePrivateChatService.js`, `blockService.js`, `reportService.js`, `verificationService.js` y `supabaseMediaService.js`. Se comprueban los 13 exports consumidos, reutilización de namespaces y ausencia de nuevos listeners/intervalos/escrituras de almacenamiento al importar los siete módulos de servicio después de inicializar el SDK.

Configuración exclusivamente de prueba: URL sintética `https://chat2-runtime.invalid`, clave sin credenciales, Firebase sin configurar, DEV=false y almacenamiento en memoria. No se leen .env ni sesiones reales. El resultado no cubre otros perfiles de configuración ni el navegador productivo.

Las pruebas restantes se retomaron después de D01:

- Los 23 callbacks condicionales tienen flags true cuando el grafo, métodos del provider y getters controlados necesarios están presentes. Esto prueba resolución y gating; no ejecuta las mutaciones remotas.
- Los 76 callbacks bloqueados devuelven su código exacto incluso con la fuente auth temporalmente inválida; no llegan al backend.
- La identidad se proyecta con `mapSupabaseProfileToAppUser` real. Los snapshots de miembros usados para ciclo de sesión son sintéticos, no cuentas ni sesiones SDK creadas para el ensayo.
- Se comprueban hidratación, actualización del mismo usuario, cambio de actor, evento canónico de sesión con el mismo ID, logout, dispose y resultados asíncronos tardíos. Recursos publicados y observadores reciben la limpieza de scope; resultados viejos no se publican.
- Se ejecuta el logout real del provider con sesión SDK vacía: no necesita llamada remota. Al publicar el valor real del provider, CHAT2 queda signed-out y recupera login/registro.
- `getFavorites` real rechaza un actor controlado sin sesión SDK como error seguro; no produce un vacío exitoso ni solicita red. `updateProfile` real con el provider sin usuario devuelve false y CHAT2 lo conserva como NOT_CONFIRMED.
- Las proyecciones públicas y capabilities no exponen email, teléfono, rol, marcador de procedencia, sesión, SDK, módulos ni bucket/path. Validación de imagen e intención/tema se ejercen sin persistencia.
- Múltiples hosts y sync repetido reutilizan los módulos sin sumar listeners/heartbeat. Configuración real ausente deja capabilities dependientes false y MISSING_DEPENDENCY.

Las pruebas de integración complementan los casos false/undefined/{error}, REGISTRATION_UNCONFIRMED, upload/setAvatar como dos confirmaciones y reporte/bloqueo independientes mediante dependencias controladas. No se presentan esos casos como operaciones remotas ejecutadas.

## Matriz de 23 bindings condicionales

Todos resuelven en el escenario controlado con dependencias presentes. Una capability no garantiza éxito del servidor; la ausencia de una fuente/configuración sigue deshabilitándola.

| Callback | Origen exacto | Evidencia y límite |
| --- | --- | --- |
| auth.getSnapshot | getter canónico → bridge → mapper | Signed-out real corregido; member en snapshot controlado |
| auth.login | SupabaseAuthProvider.login | Método real y flag disponibles tras INITIAL_SESSION(null); sin login remoto |
| auth.register | SupabaseAuthProvider.register | Método real y flag disponibles; sin creación de cuenta |
| auth.logout | SupabaseAuthProvider.logout | Ejecutado con sesión SDK vacía; publicación signed-out comprobada |
| policy.getSnapshot | mismo getter canónico | Proyección sin identidad ni consentimiento inventados |
| ahora.createEsencia | esenciasService.createEsencia | Export y flag resueltos; no se crea contenido |
| people.listBaulCards | supabaseBaulService.obtenerTarjetasRecientes | Export y flag resueltos; no se consulta remoto |
| people.getFavorites | supabasePrivateChatService.getFavorites | Export/flag; rechazo seguro sin sesión SDK |
| people.addFavorite | supabasePrivateChatService.addToFavorites | Export/flag; mutación no ejecutada |
| people.removeFavorite | supabasePrivateChatService.removeFromFavorites | Export/flag; mutación no ejecutada |
| people.addBaulInterest | supabaseBaulService.darLike | Export/flag; mutación no ejecutada |
| profile.getOwn | mismo getter canónico | Proyección real con snapshots controlados; pruebas de scope |
| profile.updateOwn | SupabaseAuthProvider.updateProfile | Método/flag; false real propagado sin usuario en provider |
| profile.setAvatar | SupabaseAuthProvider.updateProfile | Método/flag; dos confirmaciones preservadas en regresión |
| safety.block | blockService.blockUser | Export/flag; mutación no ejecutada |
| safety.unblock | blockService.unblockUser | Export/flag; mutación no ejecutada |
| safety.report | reportService.createReport | Export/flag; mutación no ejecutada |
| safety.listOwnReports | reportService.getUserReports | Export/flag; no se consulta remoto |
| security.getActivityVerification | verificationService.getUserVerificationStatus | Export/flag; no se consulta remoto ni se afirma identidad |
| navigation.intent | mapper puro de ports | Resultado comprobado sin router |
| navigation.getTheme | getter de tema controlado | Lectura comprobada; no se monta ThemeContext ni cambia tema global |
| media.validateImage | supabaseMediaService.validateSupabaseImage | Función real ejecutada sin upload/compresión |
| media.uploadAvatar | supabaseMediaService.uploadProfilePhotoToSupabase | Export/flag; ninguna subida real |

Los **dos PWA siguen PARTIAL** (`install.getSnapshot`, `install.prompt`): `PWAInstallBanner` no expone fuera de su instancia los estados privados `deferredPrompt` e `isInstalled`. Falta forwarding del propietario hacia `readPwa`. Sin esa fuente los flags permanecen false; no se inventa beforeinstallprompt, no se agregan listeners y accepted no equivale a instalada. Esta limitación no bloquea el PASS acotado de D01/runtime.

## Pruebas

| Suite | Resultado final |
| --- | --- |
| node --test tests/chat2/contracts/*.test.js | **146/146 PASS**, exit 0 |
| node --test tests/chat2/integration/*.test.js | **133/133 PASS**, exit 0; 15 casos dirigidos nuevos |
| node --test tests/chat2/runtime/*.test.mjs | **16/16 PASS**, exit 0; 4 pruebas raíz y 12 subpruebas |
| Total | **295/295 PASS**, 0 fallos, 0 omitidas |

Evidencia externa: `%TEMP%/chat2-d01-contract.tap`, `%TEMP%/chat2-d01-integration.tap`, `%TEMP%/chat2-d01-runtime.tap`. La reproducción anterior ahora exige el comportamiento corregido, no espera el defecto.

No se repitió el build de la app: el plugin existente escribe `public/version.json`, fuera de este alcance. No se instaló nada ni se alteró configuración para obtener un PASS. La certificación procede del grafo real cargado por Vite y las pruebas indicadas, no de un build productivo o prueba E2E.

## Archivos e integridad

Existentes modificados, todos expresamente autorizados:

- `src/bridges/chat2/authBridge.js`: normalización de readiness.
- `tests/chat2/integration/lifecycle.test.js`: el caso de hidratación sin loading usa el fallback explícito; loading=false no se trata como pendiente por un authReady legacy false.
- `tests/chat2/runtime/realGraph.test.mjs`: aserción D01 corregida y continuación del runtime.
- `CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERTIFICATION.md`: estado y evidencia actualizados.

Nuevos:

- `tests/chat2/integration/authReady.test.js`.
- `CHAT2_D01_AUTH_READY_FIX_AND_RUNTIME_RECERTIFICATION.md`.

**Provider existente modificado: 0. Archivos protegidos modificados: 0.** SHA256 del provider antes/después: `87a15c82e2db960ac291ad3c7f2c114053465d6445bf4f6139085d9ce24246f6`. No se editaron scripts del harness, contratos, adapters, viewmodels, controllers, factory, servicios, routing, config, dependencias ni CH-01.

Baseline externa de esta fase: `%TEMP%/chat2-d01-baseline.json`, 649 archivos. Comprobación final a `2026-10-20T02:25:45.939441+00:00`: **645 archivos intactos, exactamente 4 cambios existentes autorizados y 2 nuevos autorizados; 0 cambios inesperados**. No se observaron cambios concurrentes de CH-01 ni cambios de dependencias importadas durante esta fase. Los hashes y la comparación quedan en `%TEMP%/chat2-d01-integrity.json`; esta observación no certifica cambios posteriores ni backend remoto.

**Solicitudes remotas intentadas: 0. Mutaciones remotas: 0.** No login remoto, cuentas, mensajes, OPIN, Esencias, uploads, reportes, bloqueos o notificaciones reales; sin commit, push, deploy ni montaje en producto.

## Bloqueos conservados y veredicto

| Gate | Estado |
| --- | --- |
| D01 | FIXED en el bridge; evidencia real INITIAL_SESSION(null) |
| B01 | BLOCKED en CHAT2; Step2 remoto no certificado por esta tarea |
| B02 | BLOCKED; corpus/cutover OPIN |
| B03 | BLOCKED; garantía servidor de consentimiento privado |
| B04 | BLOCKED; política de rutas/público/guests/catálogo |

`CHAT2_D01_AUTH_READY_SEMANTICS_FIXED`

`CHAT2_REAL_MODULE_GRAPH_RUNTIME_CERT_PASS`

`CHAT2_HOST_SEAM_RUNTIME_CERTIFIED`

Estos gates certifican el seam aislado y sus capacidades disponibles bajo los límites descritos; no certifican producción, RLS, backend, migración Firebase ni UI Lovable.
