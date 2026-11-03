# TODAY WORK PROTECTION

## Git/file counts

- `TRACKED_MODIFIED = 27` en el worktree principal.
- `UNTRACKED_FILES = 7,323` al expandir directorios untracked.
- `IGNORED_RELEVANT = 164` entradas al nivel normal de Git; los contenidos ignorados pueden ser más numerosos.
- Desde `2026-11-02 00:00 America/Santiago`: **1 tracked modified** y **101 untracked files** por timestamp.
- El timestamp de algunos artefactos no coincide con la semántica de “trabajo de hoy”; se conserva el path y no se infiere autoría sólo por nombre.

## Frentes detectados y protección

| Frente solicitado | Evidencia localizada | Estado |
|---|---|---|
| Principal consumption / navigation | `v2-integration/approved/src/test/principal-consumption-nav-repair.test.tsx` y rutas V2 | local, no comprometido como conjunto |
| Realtime | `CH01_A5_1G_PUBLIC_CHAT_REALTIME_UI_RECEIVE_REPORT.md`, artefactos `R2_5_STAGE_B3_REALTIME_*` | local/evidence; no push |
| Principal500 | `V2_FIREBASE_PRINCIPAL500_AND_OPIN_EXPORT_PREP_R1.md` | local/evidence |
| Photo | `V2_PHOTO_*`, `V2_P0_PHOTO_*`, `v2-integration/approved/src/server/photo/*` | local/evidence + source; KEEP |
| Auth / Profile | `V2_AUTH_*`, `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1.md`, `src/bridges/chat2/authBridge.js` | local/evidence + source; KEEP |
| Firebase transition audit | `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1.md` | local/evidence; KEEP |
| Production cutover preparation | `V2_PRODUCTION_*`, `V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1.md` | local/evidence; KEEP |
| CODEX reconciliation packages | `CH01_A5_2_*`, `R2_*`, `docs/*reconciliation*`, new preserved packages | local; no blanket push |
| CIAN packages | `V2_MAGIC_CIAN_*` y evidence PNG/JSON | local/evidence; binary review required |
| ANTI GRAVITY source changes | no unambiguous path/owner marker proven in this scan | OWNER_REVIEW / UNKNOWN |
| MORADO packages | no unambiguous path/owner marker proven in this scan | OWNER_REVIEW / UNKNOWN |
| SCOTTX packages | no unambiguous path/owner marker proven in this scan | OWNER_REVIEW / UNKNOWN |

## Protección aplicada

No se movió, borró, staged, committed ni pushed ningún archivo. Los nuevos paquetes `preserved/` permanecen untracked y protegidos por la regla de no cleanup.

