# V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2

- **Fecha:** 2026-10-28
- **Target único:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal»
- **Modo:** `QA_ONLY / SINGLE_TABLE_LEAST_PRIVILEGE / NO_OTHER_MUTATIONS`
- **Veredicto:** `V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2_READY`

> **No ejecutado contra QA.** SQL y verifier preparados y validados en local; la ejecución es manual del owner.

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `ANON_FINAL_PRIVILEGES` | **ninguno** (SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER y MAINTAIN = false) |
| `AUTHENTICATED_FINAL_PRIVILEGES` | **`SELECT`** únicamente |
| `PUBLIC_PRIVILEGES` | **ninguno** |
| `DEFAULT_ACL_SOURCE` | **privilegios por defecto de Supabase** (`ALL` a `anon`/`authenticated`/`service_role` en cada tabla nueva de `public`). Son **globales del esquema** y **no se modifican** (afectarían a otros dominios); por eso ART07-R2 revoca explícitamente en la tabla que crea. |
| `ART07_R2_CREATED` | **`YES`** — `V2_P0_ART07_REQUESTS_R2.sql`, SHA-256 `bb0df297eab48d27989c11b28b9f20eb73eaf66b6ba379fdc788385099fe4c7c`. ART07 R1 **intacto** (`293d6165…`, el SHA registrado en el preflight). |
| `QA_CHANGED` | **`NO`** |
| `PRODUCTION_CHANGED` | **`NO`** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **`0`** |

**Artefacto SQL:** `V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2.sql` — SHA-256 `8bfead0d28841453bc0f8ae661273e99023c7fb89ca059fd746e0bef6b229e20`.

---

## §1 · Estado de partida

El reporte del owner y el banco local coinciden exactamente:

| Rol | SELECT | INSERT | UPDATE | DELETE | TRUNCATE | REFERENCES | TRIGGER | MAINTAIN |
|---|---|---|---|---|---|---|---|---|
| `anon` | — | — | — | — | **sí** | **sí** | **sí** | **sí** |
| `authenticated` | sí | — | — | — | **sí** | **sí** | **sí** | **sí** |
| `service_role` | sí | sí | sí | sí | sí | sí | sí | sí |
| `postgres` (owner) | sí | sí | sí | sí | sí | sí | sí | sí |

`anon` ya había perdido el SELECT con R1_1. Lo que queda es el resto de la **misma revocación parcial** de ART07:590, que sólo enumeraba `insert, update, delete`.

---

## §2 · El fix: ACL explícito de least privilege

```sql
revoke all on table public.private_requests from public, anon, authenticated;
grant select on table public.private_requests to authenticated;
grant all    on table public.private_requests to service_role;
```

Tres sentencias. `revoke all` es válido en cualquier versión de PostgreSQL y, en PG17, alcanza también `MAINTAIN`.

**Por qué no rompe la aplicación:** los cinco RPC del dominio (`requests_list`, `requests_send`, `requests_respond`, `requests_cancel` y `requests_vm`) son **`SECURITY DEFINER`** — verificado en ART07 (`security definer` en las líneas 260, 309, 374, 466, 540). Escriben como el dueño y no dependen de privilegios de tabla de `authenticated`. El `SELECT` que conserva `authenticated` es para la lectura directa, gobernada por la policy `private_requests_participant_read`, que **no se toca**.

`postgres` queda intacto: los privilegios del dueño no dependen del ACL y el `revoke` no lo nombra.

---

## §3 · Las tres fuentes de privilegio, revisadas

El gate pedía no mirar sólo los GRANT directos. Comprobado en el BLOQUE A:

| Fuente | Medición | Resultado |
|---|---|---|
| **GRANT directo** | `aclexplode(relacl)` por rol y privilegio | es la que existía; la cierra el `revoke all` |
| **PUBLIC** | ¿hay alguna entrada con `grantee = 0`? | `PUBLIC.tiene_algun_privilegio = false` — y aun así el fix revoca de PUBLIC por si apareciera |
| **Default ACL** | `pg_default_acl` del owner en `public` | es el **origen** del exceso (Supabase concede `ALL` a cada rol en cada tabla nueva). **No se modifica**: es global y afectaría a otros dominios |
| **Pertenencia a roles** | `pg_auth_members` para `anon` y `authenticated` | `ninguno` en ambos: no hay privilegios heredados por membresía |
| **ACL de columna** | `pg_attribute.attacl` | 1 en la prueba local (grant sintético); el `revoke all` de tabla **también la limpia** (§5) |

---

## §4 · ART07-R2

`v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R2.sql` — copia íntegra de ART07 R1 con **un solo bloque cambiado** (§9). El diff contra R1 es: cabecera (gate + delta documentado) y el bloque de privilegios. **El R1 original no se ha editado** (SHA `293d6165…`, el que registró el preflight).

Cambio exacto:

```diff
-revoke insert, update, delete on table public.private_requests from public, anon, authenticated;
+revoke all on table public.private_requests from public, anon, authenticated;
+grant select on table public.private_requests to authenticated;
+grant all    on table public.private_requests to service_role;
```

Con esto, cualquier entorno futuro construido desde ART07 nace con el ACL correcto en vez de heredar el exceso de las default privileges.

---

## §5 · Validación local (PostgreSQL 17.11 desechable)

Clúster `initdb` nuevo en el puerto 55433, con el estado exacto del QA reproducido (roles, `auth.uid()`, bucket, tabla, RLS, policy, ACL de partida y los cuatro RPC como `SECURITY DEFINER`); detenido y **borrado** al terminar.

| Prueba | Resultado |
|---|---|
| BLOQUE A sobre el estado real | 39 filas; `anon` con TRUNCATE/REFERENCES/TRIGGER/MAINTAIN y sin SELECT — igual que el reporte del owner |
| BLOQUE B | `P0_ACL_BEFORE` coherente; `P0_ACL_APPLIED` |
| BLOQUE C | `P0_ACL_POSTCONDICIONES_OK` |
| ACL final | `authenticated: SELECT` · `service_role: ALL` · `postgres: ALL` · **`anon`: sin ninguna entrada** |
| **Idempotencia** (segunda pasada) | `P0_ACL_POSTCONDICIONES_OK` otra vez |
| **Prueba negativa** (un `requests_*` degradado a `SECURITY INVOKER`) | **aborta**: `P0_ACL_POSTCONDICIONES_FALLAN: un requests_* dejó de ser SECURITY DEFINER…` |
| Bloque §9 del artefacto R2 ejecutado tal cual | `DROP POLICY · CREATE POLICY · REVOKE · GRANT · GRANT`, sin error |

**Sobre el ACL de columna:** la prueba tenía un `grant select (message) … to anon` sintético. Tras el `revoke all` de tabla, `attacl` quedó **NULL**: en PG17 el revoke de tabla arrastra el privilegio de columna. El bucle de revocación por columna sigue en el fichero como red de seguridad para cualquier versión donde eso no ocurra, y no hace nada cuando no queda nada (lo dice por `NOTICE`).

**Compatibilidad:** `MAINTAIN` no existe en PostgreSQL 15 (el QA). Por eso el fichero **nunca lo nombra**: se retira con `revoke all` y se comprueba leyendo el ACL (`aclexplode`), donde es texto. No hay ninguna llamada a `has_table_privilege(…, 'MAINTAIN')` que pudiera reventar en PG15.

---

## §6 · Defecto encontrado en mi propio código (y corregido)

La prueba negativa destapó algo que ninguna ejecución exitosa habría mostrado. En el bloque de postcondición, el patrón

```sql
v_fail := v_fail || 'anon.SELECT';        -- v_fail es text[]
```

resuelve el literal como **array** y lanza `malformed array literal` en lugar de añadir el elemento. Consecuencia: **la rama que debe reportar los fallos reventaba justo cuando había un fallo que reportar**. En una ejecución correcta nunca se toca, así que pasaba desapercibido.

Corregido en R2: los 24 apéndices llevan `::text` explícito, y la prueba negativa ya devuelve el mensaje en vez de la excepción de parseo.

**Aviso honesto:** `V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1.sql` (ya ejecutado en el QA) tiene el mismo defecto latente en sus 7 apéndices. No le afectó porque su postcondición pasó; su rama de fallo habría dado el error de array. **No se ha modificado** ese artefacto —cambiar su SHA rompería la trazabilidad de lo ya ejecutado— y queda superado por R2, que hace lo mismo y más. No volver a ejecutar R1_1.

---

## §7 · Lo que este gate NO ha hecho

- **No se ha ejecutado SQL contra el QA ni contra Production.** `QA_CHANGED = NO`, `PRODUCTION_CHANGED = NO`.
- No se tocan datos, RLS, policies, funciones ni triggers.
- No se toca ninguna otra tabla.
- No se toca el dominio Notifications.
- No se modifican las default privileges globales del esquema.
- No se ha editado ART07 R1.
- El clúster local quedó detenido y borrado.
- No se prepara el diferencial de Production.

---

## §8 · Ejecución manual

1. Verificar el proyecto **«Chactivo QA temporal»**, ref `lbabocnkvdxjuddbaarn`, en la URL y en *Settings → General*.
2. *SQL Editor → New query*; pegar `V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2.sql` **completo desde la primera línea** (la cerradura `set p0.confirm_target` va en el mismo batch).
3. *Run*. Esperado: la tabla del BLOQUE A (39 filas), `P0_ACL_APPLIED` y **`P0_ACL_POSTCONDICIONES_OK`**.
   - `P0_ACL_ABORT[no es el QA canónico]` ⇒ no es el QA; detenerse.
   - `P0_ACL_POSTCONDICIONES_FALLAN: …` ⇒ el fix se deshizo solo; enviar el mensaje literal.
4. Reejecutar el verifier READ ONLY del diferencial: debe seguir en `FAIL = 0`.
5. Enviar: BLOQUE A, los `NOTICE` y el ACL final.

*Nota:* `MAINTAIN` no aparecerá en el QA (PG 15) — es normal; en el ACL local de PG17 sí sale.

---

## §9 · Veredicto

```
V2_P0_ART07_PRIVATE_REQUESTS_ACL_HARDENING_R2_READY
```

Tres sentencias para dejar `anon` sin nada y `authenticated` con sólo lectura, un artefacto R2 que impide que el defecto vuelva a nacer, y una postcondición que —esta vez probada en negativo— aborta de verdad cuando algo no cuadra.

**Esperando ejecución manual del owner. No se prepara todavía el diferencial de Production.**
