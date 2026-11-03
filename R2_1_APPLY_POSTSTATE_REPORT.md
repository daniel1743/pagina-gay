# CHACTIVO V2 — R2_1 Notification Lockdown: Apply y Poststate

Owner: Daniel. Encargo `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PRODUCTION_APPLY`. Fase **R2_1**, lane BACKEND_SECURITY, modo **APPLY AUTORIZADO**. Fecha **22-10-2026, America/Santiago**. Proyecto exacto **uvggszuvxdrdbaaedqyr**.

## 1. Resultado

**R2_1_APPLIED; R2_1_POSTSTATE_PASS; NOTIFICATIONS_CLIENT_INSERT_LOCKED_DOWN; READY_FOR_NEXT_R2_SECURITY_GATE.**

Se ejecutó **una sola vez** el candidato exacto autorizado, sin regenerarlo, sin reintentos y sin rollback. El postestado se verificó con **tres recapturas read-only independientes**, byte-idénticas entre sí, y con el hash invariante del propio candidato reproducido antes y después del commit.

## 2. Preflight reutilizado (no reconstruido)

| Artefacto | SHA-256 |
| --- | --- |
| `R2_1_PREFLIGHT_REPORT.md` | `3467b1bea78d1e19fac242a782f991dadf7a9bc73cd41ae781158032a477ff7c` |
| `R2_1_CANDIDATE_HASHES.json` | `1c8b409f63881be4e8f0332e97bb44f8eed7c5f86db108bcda3a9e4bf7a9725c` |
| `R2_1_FRESH_PRESTATE.json` | `57e713282d024190deb9a02ae8e30cafb389301de08cfffe5a564e6033b1f550` |
| `R2_1_ISOLATED_TEST_RESULTS.json` | `8aad27acb21c3576919f2c2095435cdf593518fb0faabfdb01969ba5b3824fcf` |
| Execution candidate | `5dd4dafcb3962fd47a9e153aa3f2c8c0e965e8e21e0d70b6770617e5a0e3028d` (32.740 bytes) |
| Rollback candidate (**no autorizado, no ejecutado**) | `7303474be1d8af1afd9df373f97974b36cb1e91dbddd8d5928499cc1bd534305` |

El hash del candidato se verificó **antes** de la escritura (y coincidió con el `SQL_sha256` realmente enviado) y **después** del commit, sin cambios. No se reescribió SQL, no se retiraron guardas, no se reinterpretó el packet.

## 3. Preestado fresco (sólo lectura)

Captura **2026-10-22T20:56:01.100454Z** por `POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query/read-only`, `supabase_read_only_user`, `transaction_read_only=on`.

La consulta de captura **reutiliza literalmente el bloque de captura del propio candidato** y añade el hash del catálogo y el hash invariante calculados en servidor. Resultado: **30/30 guardas PASS**.

| Guarda | Observado |
| --- | --- |
| Catálogo completo | `6018a83e…f8a3d9` = preestado revisado |
| Catálogo vs captura privada del preflight | idéntico |
| Invariante del candidato | `c10cdce0…88125` reproducido |
| Destino | `postgres`, OID 5, `2600:1f16:1e8d:b801:2d3b:9b8b:de09:2e11/128`, 5432, `main`, 170006, target OID 17529 |
| Policy objetivo | 17557 «Anyone can create notifications», INSERT `a`, roles `PUBLIC`, check `true` |
| Policies de notifications | 8 (se preservan las otras 7) |
| ACL | `postgres/anon/authenticated/service_role = arwdDxtm/postgres` |
| INSERT efectivo | anon=true, authenticated=true, service_role=true, postgres=true |
| Privilegios INSERT por columna (anon+authenticated) | 26 = true |
| INSERT de PUBLIC (tabla/columna) | ausente |
| `create_system_notification` / `admin_broadcast_system_notification` | ausentes |
| Productores SECURITY DEFINER | 3 (`respond_private_request`, `send_private_message`, `send_private_request`) |
| B01 | `is_conversation_member(uuid)` y `(uuid,uuid)` presentes |
| Realtime | `supabase_realtime` |

## 4. Ejecución única

- **1 intento**, `automatic_retry=false`, sin rollback automático.
- `POST /v1/projects/uvggszuvxdrdbaaedqyr/database/query` con `read_only=false` y el byte exacto del candidato (`SQL_sha256` = hash autorizado).
- **HTTP 201**, `transaction_id 1480`, receipt del packet `poststate_assertions_passed_precommit`, `server_time 2026-10-22T20:57:24.141383Z`.
- El propio candidato verificó destino, preestado (`6018a83e…`), ACL, policy, privilegios, PUBLIC, `service_role`/`postgres`, invariante pre (`c10cdce…`), el delta exacto, y las postcondiciones e invariante post (`c10cdce…`) antes del `COMMIT`.

## 5. Delta efectivo

- `DROP POLICY "Anyone can create notifications"` (OID 17557): policies públicas **64 → 63**, de notifications **8 → 7**.
- `REVOKE INSERT` a PUBLIC, anon y authenticated.
- ACL: `anon=arwdDxtm/postgres` → `anon=rwdDxtm/postgres`; `authenticated=arwdDxtm/postgres` → `authenticated=rwdDxtm/postgres`; `postgres` y `service_role` intactos.
- INSERT efectivo: anon=**false**, authenticated=**false**; privilegios INSERT por columna 26 → **0**.
- Catálogo: `6018a83e…` → `9229ddd9…` (el commit sí mutó el estado).

## 6. Postestado verificado (independiente, sólo lectura)

Tres recapturas read-only (20:57:33Z, intermedia, 20:59:51Z) con catálogo **idéntico** `9229ddd904fcf71be8a04ce802b27d490acca175988c0c69b03c5b9499251a45` e invariante **sin cambios** `c10cdce0…`. Cada una: **65/65 checks PASS**.

| Requisito | Resultado |
| --- | --- |
| Policy INSERT objetivo ausente | sí |
| anon INSERT | false |
| authenticated INSERT | false |
| service_role INSERT | true |
| postgres INSERT y propiedad | true / owner `postgres` |
| Otras 7 policies de notifications | idénticas (OID 17556, 17558, 18477, 18478, 18479, 25812, 25813) |
| SELECT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER/MAINTAIN | intactos en los 4 roles |
| Columnas / índices / constraints | 13 / 3 / 2 (PK + FK `user_id → public.users(id) ON DELETE CASCADE`) |
| Triggers | 2 internos RI, idénticos |
| Realtime | `supabase_realtime`, idéntico |
| B01 | definiciones idénticas (`definition_sha256` sin cambios) |
| Productores | 3 definiciones idénticas |
| RPC de sistema ausentes | siguen ausentes |
| Drift no relacionado | **ninguno**: catálogo normalizado pre == post (todas las demás tablas, ACLs, policies, funciones, default ACLs, roles, storage policies y vistas) |
| Frontend / contrato 2.0.0-design.2 | sin cambios; `git diff -- v2-integration` vacío |

## 7. Rollback

No autorizado y **no ejecutado**. El candidato de rollback conserva su hash `7303474b…` y reabriría la exposición por diseño; requiere una autorización **nueva y explícita** de Daniel.

## 8. P0 abierto (no mezclado)

`CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT`: dos literales con formato de clave privada (OpenAI/DeepSeek) en código público desplegado. No se tocó en R2_1, no se imprimieron valores y no se rotó ninguna clave. **Siguiente verificación inmediata tras cerrar R2_1.**

## 9. Contadores

GET de proyecto=5; POST read-only=8 (preestado 2, recaptura 1: 2, recaptura 2: 2, recaptura 3: 2); escrituras=**1** (una transacción con exactamente las 4 sentencias del delta revisado); filas de negocio leídas=0; mutaciones fuera del delta=0; rollback=0; fixtures/Auth/Storage=0; frontend/contratos=0; R2_2–R2_5 y R3–R7=0; deploy/DNS/git commit/git push=0.

## 10. Evidencia

Directorio privado **`C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-1-notification-apply-20261022/`**, con `evidence-manifest.json` (SHA-256 `501a571ecb600e5edb36099e16f78f2acaef292ed8204fe3593745ffe3103082`, 35 archivos) que lista hash y tamaño de cada artefacto.

Núcleo: `pre-summary.json`, `pre-catalog.json`, `pre-supplement.json`, `write-attempt.json`, `transaction-execution-response.json`, `commit-receipt.json`, `post-first-*` (primera recaptura), `post-*` (tercera recaptura), `api-requests.json` (única escritura) y `api-requests-post-*.json` (recaptura final).

Nota de evidencia: los logs agregados `api-requests-1..3.json` fueron reutilizados por corridas read-only posteriores por coincidencia de nombre base; los recibos autoritativos del preestado son `pre-summary.json`, `pre-catalog-response.json` y `pre-supplement-response.json`. Ninguna credencial fue exportada ni impresa; TLS verificado; sin redirecciones.

Salida espejo legible por máquina: [`R2_1_APPLY_POSTSTATE.json`](R2_1_APPLY_POSTSTATE.json).
