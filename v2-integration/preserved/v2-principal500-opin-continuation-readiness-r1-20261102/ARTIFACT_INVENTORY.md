# ARTIFACT INVENTORY — Principal500 + OPIN continuation

Gate: `V2_PRINCIPAL500_OPIN_CONTINUATION_READINESS_R1`
Modo: `READ_ONLY / PREPARATION`
Corte de inventario: `2026-11-02T22:20Z` (19:20 hora local, UTC-3)

**Ningun contenido de mensajes, posts ni comentarios fue abierto, copiado ni impreso.** Solo se leyeron metadatos, nombres de campo, contadores y hashes. Las lecturas estructurales se hicieron con parser local y salida agregada.

## Directorio canonico (fuera de git)

`C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo_legacy_exports_R1\`

| # | Artefacto | Existe | Bytes | SHA-256 | Metadato seguro leido | Contenido |
|---:|---|---|---:|---|---|---|
| 1 | `principal500_export.json` | **SI** | 321.721 | `4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853` | 500 mensajes; `meta.oldest_in_window=2026-10-15T13:14:42.548Z`; `newest=2026-11-02T18:01:19.220Z`; 201 autores; 0 tombstones; 0 media; 33 replies; 184 `profile_clickable` | NO impreso |
| 2 | `opin_historical_export_sanitized.json` | **SI** | 462.535 | `2c3de2a80fcf74582852b1e5a8620c224440d72d9d51466131c72cf50270019a` | 256 posts, 427 comments, 28 redacciones, 43 en cuarentena | NO impreso |
| 3 | `migration_source_manifest.json` | **SI** | 6.381 | `e194837bba0f7880d2c9f7a5f22ce0a64de3f9efd46bdde9895234d1694559f1` | manifiesto legible; **contenido desactualizado** (ver abajo) | metadatos |
| 4 | `extract_principal500.mjs` | **SI** | 12.442 | `13c6472b76d7c5a5605a37d90e90276d713ecd3b8e8cbe0248b3e5c6354d00c9` | extractor reanudable | codigo |
| 5 | `principal500_export.status.json` | **SI** | 418 | `e05a815b428fd940e19d16c84830815c1518148075e7c797c95a15be01589cc2` | `status=READY`, `messages_found=500`, sha del export correcto | metadatos |
| 6 | `principal500_state.json` | **SI** | 452.045 | `19fd3ce386bdd2b841c7d367ee4bdb0707aaab5caaa405333252bfb3c00bf154` | `phase=done`; `messageDocs=500`; `authMap=201`; `profiles.__error` presente | metadatos |
| 7 | `build_opin_export.mjs` | **SI** | 8.448 | `78de8dbc86079e1036302daa59415cf7d1e758d65126b2f86e688c40acd5da96` | generador del export OPIN | codigo |
| 8 | `build_manifest.mjs` | **SI** | 6.139 | `82d0f9a234dcac6a239c4cb200fe9e0bde862d42a39dba3e5321fcb3563cb5c1` | generador del manifiesto | codigo |

## Artefactos del repositorio

| Artefacto | Ruta | Existe | SHA-256 |
|---|---|---|---|
| Runner | `scripts/v2-chat-opin-migration-runner.mjs` (269 lineas) | SI | `c9fc8a3ec102fb0461a2f122c12e695ed7eac18ad5c350f158e856a212729ac2` |
| Doc del runner | `V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2.md` | SI | `9657fcea51c7e65f9dae152d78319db8508f29d1335419c0f28337ff8b04f458` |
| Doc de preparacion | `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md` | SI | `31529e43c642846dd838bfdfd70785d5b213aa201d83e466dd988b957e9c66fa` |

## Cambio de estado durante el gate (hecho observado, no ejecutado por este gate)

La primera inspeccion (19:07 local) encontro **7 archivos** y `principal500_export.json` **ausente**. Entre 19:06 y 19:20 aparecieron en el mismo directorio, por actividad concurrente externa a este gate:

| Artefacto | Bytes | SHA-256 | Marca de tiempo |
|---|---:|---|---|
| `principal500_export.json` | 321.721 | `4e00e755…1853` | 2026-11-02 19:11:34 |
| `principal500_state.json` (reescrito) | 452.045 | `19fd3ce3…f154` | 2026-11-02 19:11:34 |
| `principal500_export.status.json` (reescrito) | 418 | `e05a815b…9cc2` | 2026-11-02 19:11:34 |
| `firebase-debug.log` | 2.032 | — | 19:07:42 |
| `_fb_projects.json` / `_fb_projects.err` | 0 / 47 | — | 19:06–19:07 |
| `refresh_and_probe.mjs` | 2.495 | `a18908b0…a165` | 19:08:52 |
| `qa_recon_readonly.mjs` | 3.846 | `0ca4b656…50f3` | 19:17:24 |
| `canonical_to_runner_adapter.mjs` | 2.467 | `b7bf00d5…d828` | 19:19:09 |
| `runner-input.chat.principal500.json` | 165.565 | `09d4a2f9…48e6` | 19:19:18 |
| `runner-input.opin.sanitized.json` | 224.496 | `521f1a7c…f73b` | 19:19:18 |
| `.migration-runs-r2/` (dir) | — | — | 19:19:49 |

`firebase-debug.log` registra `firebase projects:list --json` abortado por timeout a los 30 s (API de gestion Firebase). No es una lectura de Firestore. Ninguno de estos archivos fue creado, ejecutado ni modificado por este gate. Su existencia se registra porque altera el estado del directorio canonico y porque invalida cualquier hash tomado antes de las 19:11.

## Manifest desactualizado

`migration_source_manifest.json` (generado 2026-10-31T20:37:36Z) sigue declarando:

- `corpora[0].output.present = False` para `principal500_export.json` → **contradicho** por el archivo actual;
- `state.sha256 = 3f2d3f1a…8c73` → **obsoleto** (actual `19fd3ce3…f154`);
- `status_file.sha256 = 9ca31620…b198e` → **obsoleto** (actual `e05a815b…9cc2`);
- `corpora[0].status = BLOCKED_BY_QUOTA` → **obsoleto** (actual `READY`);
- `pending_live_delta.delta_not_yet_reconciled = True` → sigue siendo cierto.

Consecuencia: el manifiesto **no puede usarse como fuente de integridad** hasta regenerarlo con `build_manifest.mjs`. No se regenero en este gate (habria escrito en el directorio canonico).
