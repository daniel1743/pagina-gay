# CHACTIVO V2 — R2_1 Execution Preflight Report

Owner: Daniel. Packet: `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_PREFLIGHT`.
Phase R2_1, lane BACKEND_SECURITY. Fecha: **2026-10-22, America/Santiago**.
Proyecto exacto: **`uvggszuvxdrdbaaedqyr`** (`chactivo`, PostgreSQL 17.6).
Modo de este packet: **preflight de ejecución, producción en solo lectura**.

## 1. Resultado

**El preflight de ejecución queda completo y pasa en sus condiciones propias:**

- **`R2_1_EXECUTION_PREFLIGHT_PASS`** — hay un candidato canónico único, el preestado fresco
  coincide con el preestado revisado, el delta exacto está probado en una reproducción aislada
  equivalente, el productor confiable conserva INSERT y el rollback restaura la semántica original.
- **`R2_1_QA_IDENTITY_NOT_PROVEN`** — el ref QA propuesto `tjigzcyoogmvdkivypym` no es un
  proyecto QA de Chactivo: no aparece en el inventario autenticado y la API lo declara eliminado.
  No se conectó ni se mutó QA. Se usó la reproducción aislada sancionada por el packet.
- **`R2_1_PRODUCTION_APPLIED_BY_SEPARATE_AUTHORIZED_PACKET`** — durante el cierre del preflight,
  otro packet (`CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PRODUCTION_APPLY`) reporta haber ejecutado
  **este mismo candidato** (`5dd4dafc…`) en producción a las **20:57:24Z** con autorización del
  owner. La captura independiente de este packet a las **21:02:05Z** confirma el postestado.
  Este packet **no** realizó esa escritura.

**No se emiten** `R2_1_PRODUCTION_CANDIDATE_READY` ni
`READY_FOR_EXPLICIT_R2_1_PRODUCTION_APPLY_AUTHORIZATION`: el candidato ya fue aplicado y su
guarda de preestado ya no es satisfacible. Tampoco se emiten `R2_1_COMPLETE`, `R2_COMPLETE`,
`PRIVATE_CHAT_READY`, `V2_BACKEND_CONTRACTS_READY` ni `PRODUCTION_READY`.

## 2. Resolución de la colisión de artefactos

Se identificaron dos familias de SQL independientes y se seleccionó **un solo** candidato
autoritativo. No se concatenaron, alternaron ni ejecutaron los borradores.

| Artefacto | SHA-256 | Estado |
| --- | --- | --- |
| `R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql` (revisión canónica) | `e4d33fd3…e1248e7` | Fuente revisada; latch `DRAFT_ONLY`; no ejecutable |
| `R2_1_NOTIFICATION_LOCKDOWN_APPLY_DRAFT.sql` (borrador PSQL fresco) | `ce76825b…63b660` | Borrador independiente; latch; no ejecutable |
| **`R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_CANDIDATE.sql`** | **`5dd4dafc…0e3028d`** | **Candidato canónico seleccionado** |
| **`R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_CANDIDATE.sql`** | **`7303474b…1bd534305`** | **Rollback canónico; no autorizado** |

Diferencias exactas y equivalencia semántica: ver
[`R2_1_CANONICAL_VS_FRESH_DRAFT_COMPARISON.md`](R2_1_CANONICAL_VS_FRESH_DRAFT_COMPARISON.md).
Resumen: los tres artefactos ejecutan `DROP POLICY "Anyone can create notifications"` y retiran
`INSERT` a `anon` y `authenticated`. El candidato añade `REVOKE INSERT … FROM PUBLIC RESTRICT`
(heredado de la propuesta canónica), que es **inerte**: `PUBLIC` no tiene `INSERT` de tabla ni de
columna en el preestado, probado por `aclexplode` y reafirmado por las guardas del candidato.
No se inventó ni se restauró ningún grant a `PUBLIC`. No se debilitó ninguna guarda para hacer
compatibles los snapshots.

## 3. Preestado fresco de producción (solo lectura)

Dos capturas independientes, ambas con `BEGIN READ ONLY` y `default_transaction_read_only=on`,
contra el destino exacto (`database=postgres`, OID 5, `2600:1f16:…:2e11/128`, puerto 5432,
`cluster_name=main`, `server_version_num=170006`, `target_oid=17529`):

| Captura | UTC | Evidencia | Estado observado |
| --- | --- | --- | --- |
| Pre-aplicación | `2026-10-22T20:49:43.731Z` | `R2_EVIDENCE/20_r2_1_prestate.out.json` | 8 policies, policy 17557 presente, `anon`/`authenticated` INSERT `true` |
| Recheck | `2026-10-22T21:02:05.774Z` | `R2_EVIDENCE/20b_r2_1_prestate_recheck.out.json` | 7 policies, policy 17557 ausente, `anon`/`authenticated` INSERT `false` |

La captura pre-aplicación coincide en toda la superficie de notifications con la captura
independiente del lane de preflight (`R2_1_FRESH_PRESTATE.json`, `20:21:56Z`, recheck `20:36:07Z`),
y con el preestado que el candidato exige (`6018a83e…f8a3d9`). El recheck de las `21:02:05Z`
detecta el cambio descrito en la sección 4.

Filas de negocio leídas: **0**. Mutaciones de producción realizadas por este packet: **0**.
Conexiones de producción durante la reproducción aislada: **0**.

## 4. Drift detectado: aplicación por packet separado

Entre `20:49:43Z` y `21:02:05Z` cambiaron **solo** estas secciones del catálogo de notifications:

| Superficie | Antes | Después |
| --- | --- | --- |
| Policy `Anyone can create notifications` | OID 17557, `INSERT`, roles `PUBLIC`, `CHECK (true)` | ausente |
| Policies de notifications | 8 | 7 (las otras 7, con sus OIDs, intactas) |
| `relacl` de `anon` | `arwdDxtm/postgres` | `rwdDxtm/postgres` |
| `relacl` de `authenticated` | `arwdDxtm/postgres` | `rwdDxtm/postgres` |
| `postgres` / `service_role` | `arwdDxtm/postgres` | sin cambio |
| INSERT efectivo `anon` / `authenticated` | `true` | `false` (tabla y 13/13 columnas) |
| INSERT de `PUBLIC` (tabla/columna) | ausente | ausente |
| Columnas, constraints, índices, triggers, funciones, Realtime | — | sin cambio |

El packet `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PRODUCTION_APPLY` documenta una única ejecución
del candidato exacto `5dd4dafc…` a las `20:57:24Z` (HTTP 201, `transaction_id 1480`), con tres
recapturas read-only posteriores y catálogo `9229ddd9…251a45`. Su reporte está en
[`R2_1_APPLY_POSTSTATE_REPORT.md`](R2_1_APPLY_POSTSTATE_REPORT.md) y
[`R2_1_APPLY_POSTSTATE.json`](R2_1_APPLY_POSTSTATE.json).

**Consecuencias:**

1. El candidato de aplicación **no debe re-ejecutarse**: su guarda de preestado completo
   (`6018a83e…`) abortará por drift. Esto es correcto y esperado.
2. No se solicita autorización de aplicación: ya ocurrió bajo una autorización separada.
3. El rollback **no está autorizado** y no se ejecutó. Su candidato (`7303474b…`) restauraría
   deliberadamente la exposición; requiere una autorización nueva y explícita del owner.
4. Este reporte no reclama la aplicación como mutación propia y no certifica la autorización del
   otro packet más allá de lo que ese packet declara; la corroboración independiente de este
   packet se limita a la superficie de notifications capturada.

## 5. Identidad del proyecto QA

El packet proponía `tjigzcyoogmvdkivypym`. Verificación previa a cualquier mutación:

- `supabase projects list` devuelve `mlinfiuhkxdhlveflbkj` («codigos qr», org
  `gvrxqgvvrbafsxatlmev`), `uvggszuvxdrdbaaedqyr` («chactivo», org `ulghgulxktbtoipdewyn`) y
  `ybvhmbokwobvcrwffwyt` («chat de mascotas»). El ref propuesto **no aparece**.
- `supabase projects api-keys --project-ref tjigzcyoogmvdkivypym` devuelve **HTTP 404
  `Resource has been removed`**.
- El `.env.qa` del workspace «generador de QR» etiqueta ese ref como `cripqer-qa` bajo la org
  `gvrxqgvvrbafsxatlmev`, cuya única project es `mlinfiuhkxdhlveflbkj`, que el mismo archivo
  declara como su `PRODUCTION_PROJECT_REF`. No es un entorno QA de Chactivo.

**Resultado: `QA_IDENTITY_NOT_PROVEN`.** No se conectó, no se comparó esquema y no se mutó QA.
Sustituto: reproducción aislada exacta (sección 6). Evidencia:
[`R2_1_QA_PROJECT_VERIFICATION.json`](R2_1_QA_PROJECT_VERIFICATION.json).

## 6. Reproducción aislada equivalente

Entorno: PostgreSQL **17.11** local, `127.0.0.1:59884`, base `r2_1_isolated`, cluster efímero en
`%LOCALAPPDATA%\Temp\chactivo-v2-r2-1-notification-preflight-20261022\pgdata`. Autenticación:
trust solo loopback para `r2_1_qa_bootstrap`; el resto de conexiones rechazadas. Sin conexiones a
producción. El esquema se reconstruyó desde la captura read-only; los fixtures son UUIDs
sintéticos (`1111…`, `2222…`), sin datos de negocio. El cluster se detuvo al cierre con
`pg_ctl -m fast`; el puerto 59884 quedó cerrado.

El candidato y el rollback se validaron mediante copias vinculadas al entorno local con **solo tres
constantes sustituidas**: identidad de destino, hash completo del preestado local y hash del
invariante local. Todo el SQL de guardas, mutaciones y postcondiciones es idéntico. El candidato
productivo sin rebind abortó correctamente al intentarse solo en la base local
(`R2_1 STOP: exact fresh prestate drift`, exit 3, sin mutación).

Resultados por fase (`R2_1_ISOLATED_TEST_RESULTS.json`, 20 casos por fase):

| Fase | Casos gate | Gate PASS | Diagnósticos de producto | Resultado |
| --- | --- | --- | --- | --- |
| Antes | 18 | 18 | 2 (42702) | PASS |
| Después | 18 | 18 | 2 (42702) | PASS |
| Restaurado | 18 | 18 | 2 (42702) | PASS |

**54/54 comprobaciones gate PASS.** Las comprobaciones cubren: INSERT anónimo, propio y ajeno;
INSERT por columnas; intento de cambiar el destinatario; SELECT propio exacto y exclusión de otro
usuario; marcar una/todas; UPDATE y DELETE propios; protección de filas ajenas; `service_role`;
productor real; y probe de privilegio DEFINER.

Reproducción independiente de este packet (transaccional, revertida):

| Fase | anon INSERT | auth INSERT propio | auth INSERT ajeno | productor DEFINER | service_role | SELECT/UPDATE/DELETE propios |
| --- | --- | --- | --- | --- | --- | --- |
| Antes | ALLOWED | ALLOWED | ALLOWED | ALLOWED | ALLOWED | 2/2/2 |
| Después (revoke) | DENIED 42501 | DENIED 42501 | DENIED 42501 | ALLOWED | ALLOWED | 2/2/2 |
| Rollback equivalente | ALLOWED | — | ALLOWED | — | — | — |

El rollback equivalente restaura 8 policies, la policy objetivo presente, `anon`/`authenticated`
INSERT `true`, `service_role` `true` y `PUBLIC` sin INSERT. Evidencia:
`R2_1_QA_BEFORE_RESULTS.json`, `R2_1_QA_AFTER_RESULTS.json`, `R2_1_QA_ROLLBACK_RESULTS.json` y
`R2_EVIDENCE/22…26`.

### 6.1 Compatibilidad de productores

[`R2_1_PRODUCER_COMPATIBILITY_REPORT.md`](R2_1_PRODUCER_COMPATIBILITY_REPORT.md) (hash
`615ecaba…f1b8b4`) documenta:

- Los tres productores actuales son `SECURITY DEFINER`, owner `postgres`, `search_path` fijo:
  `send_private_request(uuid,text)`, `respond_private_request(uuid,boolean)` y
  `send_private_message(...)`.
- El productor real `send_private_request` creó su notificación en las tres fases.
- `respond_private_request` y `send_private_message` fallan antes de completar su journey con
  **42702** (`conversation_id` y `client_id` ambiguos), idéntico antes/después/rollback. Es un
  defecto previo, registrado para R4; no se cuenta como journey exitoso ni como regresión del
  lockdown.
- `postgres` es `NOSUPERUSER`/`BYPASSRLS`, owner de la tabla; el REVOKE a roles cliente no le
  retira INSERT. `service_role` conserva INSERT en las tres fases.
- Los callers del workspace revisados no hacen INSERT directo de cliente sobre notifications en
  las rutas ejecutables; las RPC `create_system_notification` y
  `admin_broadcast_system_notification` siguen ausentes del catálogo (deuda previa, R2_3/R4).

La reproducción independiente de este packet confirma el mismo resultado para un productor
DEFINER de prueba: ALLOWED antes y después del REVOKE.

## 7. Delta exacto e invariantes preservados

Delta efectivo (idéntico al candidato y al postestado observado):

```sql
DROP POLICY "Anyone can create notifications" ON public.notifications;
REVOKE INSERT ON TABLE public.notifications FROM PUBLIC RESTRICT;       -- inerte: PUBLIC no tenía INSERT
REVOKE INSERT ON TABLE public.notifications FROM anon RESTRICT;
REVOKE INSERT ON TABLE public.notifications FROM authenticated RESTRICT;
```

Preservados y verificados: `service_role` y `postgres` con INSERT; SELECT/UPDATE/DELETE de los
cuatro roles; las otras 7 policies con sus OIDs; 13 columnas; 3 índices; PK y FK
`user_id → public.users(id) ON DELETE CASCADE`; 2 triggers internos de integridad referencial;
membership en `supabase_realtime`; B01 (`is_conversation_member(uuid)` y `(uuid,uuid)`); las
definiciones de los 3 productores; ausencia de `create_system_notification`; el resto del catálogo
normalizado sin drift (según el packet de aplicación, 65/65 checks; y según esta captura, solo
cambiaron las secciones de la tabla de la sección 4).

## 8. Límites y riesgos residuales

1. **PostgreSQL 17.11 local vs 17.6 productivo.** Diferencias menores de versión; el SQL usado es
   estable en ambas. No sustituye una prueba en el motor exacto.
2. **Sin transporte HTTP/Auth/JWT.** La matriz HTTP/Auth/JWT está preparada, no ejecutada. No se
   certifica el camino PostgREST ni una sesión real de cliente.
3. **`REVOKE … FROM PUBLIC` inerte.** No cambia el estado observado; se conserva por fidelidad a
   la propuesta canónica y porque el candidato ya fue aplicado con ella.
4. **No re-ejecutable tras rollback.** El hash completo del preestado incluye OIDs de policies. Un
   rollback recrea la policy con un OID nuevo (verificado localmente: 17063). Un re-apply exigiría
   un candidato nuevo, rebindeado y re-revisado. No se debe “reintentar” el candidato actual.
5. **Diagnósticos 42702** en `respond_private_request` y `send_private_message`: defectos previos,
   fuera del alcance de R2_1; registrados para R4.
6. **P0 abierto `public.users`.** Sigue expuesto el email y el INSERT cliente de `public.users`.
   R2_1 no lo contiene ni lo oculta. Packet obligatorio siguiente:
   `CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT`.
7. **P0 abierto de credenciales IA desplegadas.** El scan del bundle público identificó dos
   literales con formato de clave privada (OpenAI/DeepSeek). No se verificó vigencia, no se
   imprimieron valores y no se rotó nada. Requiere contención propia.
8. **Aplicación por otro packet.** Este preflight no ejecutó la escritura. La corroboración
   independiente cubre la superficie de notifications; no reemplaza la auditoría de autorización
   del packet de aplicación.

## 9. Índice de evidencia

| Archivo | Contenido |
| --- | --- |
| `R2_1_CANONICAL_VS_FRESH_DRAFT_COMPARISON.md` | Colisión, equivalencia semántica, decisión y evento de aplicación |
| `R2_1_FRESH_PRODUCTION_PRESTATE.json` | Capturas pre/post, drift exacto y cruce con el packet de aplicación |
| `R2_1_QA_PROJECT_VERIFICATION.json` | QA no probado, sin mutación, sustituto aislado |
| `R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_CANDIDATE.sql` | Candidato canónico (no re-ejecutar) |
| `R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_CANDIDATE.sql` | Rollback canónico (no autorizado) |
| `R2_1_EXECUTION_CANDIDATE.sha256` | Hashes de los artefactos |
| `R2_1_QA_BEFORE_RESULTS.json` | Reproducción aislada, fase antes |
| `R2_1_QA_AFTER_RESULTS.json` | Reproducción aislada, fase después |
| `R2_1_QA_ROLLBACK_RESULTS.json` | Reproducción aislada, fase restaurada y rollback equivalente |
| `R2_1_PRODUCER_COMPATIBILITY_REPORT.md` | Productores, callers y límites |
| `R2_1_ISOLATED_TEST_RESULTS.json` | Resultado crudo del lane de preflight (54/54 gates) |
| `R2_1_APPLY_POSTSTATE_REPORT.md` / `.json` | Reporte del packet de aplicación separado |
| `R2_EVIDENCE/20_…`, `20b_…` | Capturas read-only de producción |
| `R2_EVIDENCE/21…26` | Fixtures, pruebas y estado post-test aislados |

## 10. Autorización

- **No se solicita autorización de aplicación:** el candidato `5dd4dafc…` ya fue aplicado por un
  packet separado y su guarda de preestado ya no es satisfacible.
- **No se autoriza ni se ejecuta rollback.** El candidato `7303474b…` reabriría la exposición por
  diseño. Cualquier rollback requiere una autorización nueva y explícita del owner, con su propio
  packet y su propia verificación de postestado.
- **Cualquier DDL adicional** sobre `public.notifications`, `public.users` o R2_2–R2_5/R3–R7
  requiere un packet y una autorización nuevos. No se tocó `public.users`.

## 11. Emisiones

```
R2_1_EXECUTION_PREFLIGHT_PASS
R2_1_QA_IDENTITY_NOT_PROVEN
R2_1_PRODUCTION_APPLIED_BY_SEPARATE_AUTHORIZED_PACKET
R2_1_NO_PRODUCTION_MUTATION_BY_THIS_PACKET
R2_1_NO_ROLLBACK_AUTHORIZED_OR_EXECUTED
```

No emitidos: `R2_1_PRODUCTION_CANDIDATE_READY`,
`READY_FOR_EXPLICIT_R2_1_PRODUCTION_APPLY_AUTHORIZATION`, `R2_1_COMPLETE`, `R2_COMPLETE`,
`PRIVATE_CHAT_READY`, `V2_BACKEND_CONTRACTS_READY`, `PRODUCTION_READY`.
