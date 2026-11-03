# V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1

- **Fecha:** 2026-10-28
- **Target único:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal»
- **Modo:** `QA_ONLY / SINGLE_ACL_FIX / NO_OTHER_MUTATIONS`
- **Punto de partida medido:** verifier post-ejecución con `ZZ_TOTAL`: 223 checks · PASS 206 · INFO 16 · **FAIL 1**
- **Veredicto:** `V2_P0_EXISTING_QA_ACL_SINGLE_FIX_READY`

> **No ejecutado.** El SQL se entrega para ejecución manual del owner. No hay canal SQL desde este agente.

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `PRIVATE_REQUESTS_ANON_SELECT_SOURCE` | **`DIRECT_GRANT_TO_ANON`** (privilegios por defecto de Supabase al crear la tabla), **nunca revocado por ART07**. Confirmación del grantee exacto: BLOQUE A del SQL. Rama de seguridad si fuera `PUBLIC`. |
| `FIX_SQL` | `revoke select on table public.private_requests from anon;` — **condicionado**: si el SELECT sobrevive, viene de PUBLIC y el bloque revoca de PUBLIC y devuelve el SELECT a `authenticated`/`service_role` (§4) |
| `EXPECTED_POSTCONDITION` | `anon`: SELECT/INSERT/UPDATE/DELETE = **false** · `authenticated`: SELECT = **true**, escritura = false (se escribe por RPC) · RLS **enabled** · policy `private_requests_participant_read` **intacta** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **`0`** |
| `PRODUCTION_CHANGED` | **`NO`** |

---

## §1 · Medición READ ONLY (lo que se pudo medir sin canal SQL)

No hay canal SQL: `QA_SQL_EXECUTION_CHANNEL = UNAVAILABLE` (sin `DB_PASSWORD`, sin `ACCESS_TOKEN`; `supabase/.temp/project-ref` sigue apuntando a Production y no se ha usado). La medición de catálogo va **embebida como BLOQUE A** del SQL. Lo que sí se midió en vivo, por API:

**Prueba diferencial — `anon` contra las 8 tablas nuevas:**

| Tabla | HTTP de `anon` SELECT | Lectura |
|---|---|---|
| `product_rules` | **401** | ACL deniega |
| `blocks` | **401** | ACL deniega |
| `reports` | **401** | ACL deniega |
| `presence_leases` | **401** | ACL deniega |
| `onboarding_policy_receipts` | **401** | ACL deniega |
| `profile_privacy` | **401** | ACL deniega |
| `private_message_receipts` | **401** | ACL deniega |
| **`private_requests`** | **200 `[]`** | **ACL concede SELECT; RLS filtra todas las filas** |

- `anon` INSERT en `private_requests` → **401 `42501` permission denied** (coincide: `insert=false`).
- `anon` SELECT en `profiles` → **401** (control de una tabla preexistente).
- Estado del QA tras la ejecución del paquete: **21 tablas, 38 RPC** expuestas. El paquete se aplicó correctamente; el único defecto es este ACL.

**Lectura:** el `200 []` no es una fuga de datos — la policy `private_requests_participant_read` exige `from_user_id = auth.uid() or to_user_id = auth.uid()`, y con `anon` no hay `auth.uid()`. Es exactamente lo que reportó el verifier: RLS correcta, ACL demasiado amplio. La anomalía es **exclusiva de esta tabla**: las otras siete tienen el ACL bien.

---

## §2 · `PRIVATE_REQUESTS_ANON_SELECT_SOURCE` — la causa, en el artefacto

**ART07 no revoca el SELECT.** `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R1.sql:590`:

```sql
revoke insert, update, delete on table public.private_requests from public, anon, authenticated;
```

Sólo tres privilegios. El `SELECT` no aparece. Y no hay ningún `grant select` posterior para `authenticated` que lo justifique: el `SELECT` lo puso **Supabase al crear la tabla**, con sus privilegios por defecto (`grant all on tables to anon, authenticated, service_role`), y **ahí se quedó**.

Los otros siete artefactos no tienen el problema porque usan la forma completa:

| Artefacto | Línea | Statement |
|---|---|---|
| ART01 | 153 | `revoke all on table public.product_rules from public, anon, authenticated;` + `grant all … to service_role` |
| ART02 | 336–339 | `revoke all … from public, anon, authenticated;` + `grant select … to authenticated` |
| ART04 | 157 | `revoke all … from public, anon, authenticated;` + `grant all … to service_role` |
| ART06 | 51 | `revoke all … from public, anon, authenticated;` + `grant all … to service_role` |
| ART08 | 487 | `revoke all … from public, anon, authenticated;` + `grant all … to service_role` |
| **ART07** | **590** | **`revoke insert, update, delete …`** ← el único que excluye `SELECT` |

Por qué ART07 lo hizo así: su propio comentario lo explica (líneas 578–582) — *«No se toca el modelo de acceso de una tabla V1 viva más allá de añadir una policy permisiva de lectura para los dos participantes»*. `private_requests` es una tabla V1 viva en Production; el autor fue conservador y no quiso revocar `SELECT` para no romper lecturas heredadas. En el QA, donde la tabla **se crea de cero** con los privilegios por defecto de Supabase, ese conservadurismo produce justo este hueco.

**Clasificación:** `DIRECT_GRANT_TO_ANON` (privilegios por defecto de Supabase al crear la tabla), identificable como entrada directa a `anon` en el ACL. Las otras dos autoridades quedan descartadas o cubiertas:

- `PUBLIC`: Postgres no concede nada a PUBLIC en tablas por defecto; aun así, el fix **comprueba** si el SELECT sobrevive al primer `REVOKE` y, si sobrevive, es que viene de PUBLIC y lo revoca también. No se asume nada.
- Otro GRANT explícito: no existe en ART07; el único `grant` del bloque es a funciones.

El grantee exacto queda impreso por el BLOQUE A (columna `item = 'PRIVATE_REQUESTS_ANON_SELECT_SOURCE'` y las filas `ACL.<grantee>.<privilegio>`).

---

## §3 · Por qué el fix no es un `REVOKE … FROM anon` a secas

Esa línea resuelve el caso esperado, pero falla en silencio si el SELECT viniera de PUBLIC: `has_table_privilege('anon', …)` seguiría devolviendo `true` y el verifier seguiría en FAIL mientras el SQL "parece" haber corrido. El fix, por eso, es **medido y ramificado**:

1. si `anon` no tiene SELECT → `NO_OP_ALREADY_DENIED` (no toca nada);
2. `revoke select … from anon`; si el privilegio desaparece → `REVOKED_FROM_ANON`;
3. si persiste → venía de PUBLIC → `revoke select … from public` **y** `grant select … to authenticated, service_role` para no romper el contrato;
4. guarda final: si el fix hubiera dejado a `authenticated` sin el SELECT que tenía, se restaura.

Todas las ramas imprimen su nombre por `NOTICE` (`P0_ACL_BRANCH: …`), de modo que la ejecución deja constancia de cuál se tomó.

---

## §4 · El SQL entregado

`V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1.sql` — 264 líneas, tres bloques y dos cerraduras.
SHA-256: `5c7393660090c41d8f4f4bbaf1dd7a894a1e00332426e0c4553482d0cb8c548f`.

| Bloque | Qué hace |
|---|---|
| Cerraduras | `set p0.confirm_target = 'lbabocnkvdxjuddbaarn'` + comprobación de que existe el bucket `profile-original` (Production no lo tiene). Si algo no cuadra, **aborta sin tocar nada**. |
| **A** | Medición READ ONLY: owner, `relacl`, ACL efectiva desplegada (`aclexplode`), privilegios de `anon`/`authenticated`/`service_role` sobre las 4 operaciones, RLS, policy con su `qual`, `pg_default_acl` del owner y la clasificación de la fuente. Sólo `SELECT`. |
| **B** | El fix ramificado de §3 + `notify pgrst, 'reload schema'` para que la API lo refleje sin esperar. |
| **C** | Postcondición. Si falla, **lanza excepción**: como el editor ejecuta en una transacción, el fix se deshace y el ACL queda como estaba. |
| Cierre | ACL resultante, para adjuntar como evidencia. |

**FIX_SQL (núcleo):**

```sql
revoke select on table public.private_requests from anon;
-- si el privilegio sobrevive, viene de PUBLIC:
--   revoke select on table public.private_requests from public;
--   grant  select on table public.private_requests to authenticated, service_role;
```

**Garantías del fichero** (verificadas sobre el texto, no ejecutadas):

- 0 `DROP`, 0 `TRUNCATE`, 0 `DELETE`, 0 `UPDATE` de datos. Las únicas apariciones de esas palabras son en comentarios y como nombre de privilegio dentro de `has_table_privilege`/`revoke`.
- Afecta a **una sola tabla**: `public.private_requests`. Ninguna otra tabla se nombra.
- 0 cambios en RLS, policies, funciones, triggers o datos.
- 0 referencias al dominio Notifications (la palabra aparece una vez, en un comentario que declara que no se toca).

---

## §5 · Postcondición esperada

Tras el BLOQUE B, el BLOQUE C exige y hace cumplir:

| Sujeto | Condición | Estado de partida |
|---|---|---|
| `anon` | SELECT = false | **true** ← el defecto |
| `anon` | INSERT = false | false |
| `anon` | UPDATE = false | false |
| `anon` | DELETE = false | false |
| `authenticated` | SELECT = true (lo exige la policy) | true |
| `authenticated` | INSERT/UPDATE/DELETE = false (se escribe por RPC) | false |
| RLS | `relrowsecurity = true` | true |
| policy | `private_requests_participant_read` presente | presente |

Y en el verifier, la fila **A** de `private_requests` pasa de FAIL a PASS ⇒ **`ZZ_TOTAL` con `FAIL = 0`**.

---

## §6 · Hallazgo colateral: ART07 tiene un defecto latente

Esto no es sólo un problema del QA. **La línea 590 de ART07 está incompleta como artefacto**: cualquier entorno nuevo construido desde ART07 volverá a nacer con `anon` pudiendo leer `private_requests` a nivel ACL. En Production el efecto es distinto (allí la tabla ya existía y su ACL se gobernó aparte), pero para el siguiente entorno que se cree desde los artefactos **el defecto se reproduce**.

Recomendación, **fuera de este gate y sin tocar nada ahora**: una revisión `ART07-R2` que sustituya la línea 590 por la forma de los demás artefactos (`revoke all … from public, anon, authenticated` + `grant select … to authenticated`), con su propio gate y su propio SHA. **No se ha modificado ART07.**

---

## §7 · Lo que este gate NO ha hecho

- **No se ha ejecutado SQL** — ni el fix, ni el BLOQUE A, ni nada.
- **No se ha tocado Production** (`uvggszuvxdrdbaaedqyr`): ningún comando. `supabase/.temp/project-ref` intacto.
- **No se ha reejecutado** ART01–ART08.
- No se han modificado RLS, policies, funciones, triggers ni datos.
- No se ha tocado el dominio Notifications ⇒ `NOTIFICATIONS_DOMAIN_MUTATIONS = 0`.
- No se han modificado los artefactos congelados ni sus SHA.
- No se ha pedido ni impreso ninguna clave.

**Sondas realizadas contra el QA** (lecturas y un único INSERT de prueba): los `GET` con la clave `anon` devuelven lo indicado en §1; el `POST` de prueba fue **rechazado** por el ACL (`401`, `permission denied for table private_requests`) y **no escribió ninguna fila**.

---

## §8 · Ejecución manual (para el owner)

1. Abrir el proyecto **«Chactivo QA temporal»** y verificar el ref `lbabocnkvdxjuddbaarn` en la URL y en *Settings → General*.
2. *SQL Editor → New query*; pegar `V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1.sql` **completo, desde la primera línea** (la cerradura `set p0.confirm_target` tiene que ir en el mismo batch).
3. *Run*. Se obtienen dos salidas: la tabla del BLOQUE A (`bloque, item, valor`) y el ACL final. En los mensajes debe aparecer `P0_ACL_POSTCONDICIONES_OK`.
   - Si aparece `P0_ACL_ABORT[no es el QA canónico]`: **no es el QA**. Detenerse.
   - Si aparece `P0_ACL_POSTCONDICIONES_FALLAN`: el fix se deshizo solo. Enviar el mensaje literal.
4. Volver a ejecutar `V2_P0_EXISTING_QA_DIFFERENTIAL_VERIFIER_R1.sql` (READ ONLY) y confirmar `ZZ_TOTAL: FAIL = 0`.
5. Enviar: la tabla del BLOQUE A, el `NOTICE` con la rama (`P0_ACL_BRANCH`), el ACL final y el `ZZ_TOTAL` del verifier.

Después de esto se puede cerrar la certificación estructural del QA. Queda pendiente, y es otra cosa, la certificación **funcional** (fases 6–7 del gate anterior con sesiones reales), que sigue sin ejecutarse.

---

## §9 · Veredicto

```
V2_P0_EXISTING_QA_ACL_SINGLE_FIX_READY
```

Un solo FAIL, una sola tabla, un solo `REVOKE`, con el fix condicionado a la evidencia y una postcondición que deshace el cambio si no queda exacto.

**Esperando ejecución manual del owner. No se prepara todavía el diferencial de Production.**
