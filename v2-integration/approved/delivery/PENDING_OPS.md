# Operaciones del contrato sin superficie dedicada (Revisión 5)

Inventario de operaciones de `src/contracts/ports.ts` que existen en el contrato canónico pero no tienen pantalla propia en esta entrega. Ninguna se simula; todas devuelven indisponible hasta certificación. No bloquean SIG: quedan documentadas para planificación de ingeniería.

| Operación | Estado de superficie | Nota |
|---|---|---|
| `opin.listFavorites` | Sin pantalla dedicada | El estado `isFavorited` sí se muestra en cada publicación; falta la vista "Guardados". |
| `preferences.updateTheme` | Sin control | Hay selector local en Ajustes; no persiste ni llama este puerto remoto. |
| `safety.listOwnReports` | Sin pantalla dedicada | `safety.report` tiene superficie pero está deshabilitado sin certificación desde publicaciones/perfiles; falta "Mis reportes". |
| `auth.completeRecovery` / `restablecer` | Ruta existe, adapter indisponible | El flujo de restablecer contraseña requiere el enlace real de recuperación. |
| Media de chat (`privateChat.send`/`rooms.send` con `mediaObjectId`) | **Gap post-SIG** | No existen puertos de subida/lectura de media en el contrato; `send` deja `mediaObjectId: null`. La revisión 3 lo declara explícitamente gap posterior a SIG, no bloqueante. |

## Propuestas iniciadas en Revisión 3, estado de Revisión 5 (fuera del contrato canónico)

- Esencias: `src/proposals/essences.ts` + `docs/proposals/essences-contract.md`.
- Álbum y Pase de Álbum: `src/proposals/album.ts` + `docs/proposals/album-pass.md`.
- Asistente de ayuda: `src/proposals/assistant.ts` + `docs/proposals/assistant.md`.
- Notificaciones PWA sin push: `docs/proposals/notifications-pwa.md`.

Push P0, álbum MVP y Esencias MVP son decisiones posteriores al manifiesto congelado: revisar deltas en `CODEX_POST_SIG_PRODUCT_DELTAS.md`. No integración ni SIG otorgado.
