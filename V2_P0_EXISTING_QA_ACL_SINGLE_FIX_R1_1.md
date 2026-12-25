# V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1

- **Fecha:** 2026-10-28
- **Target único:** `lbabocnkvdxjuddbaarn` — «Chactivo QA temporal»
- **Modo:** `QA_ONLY / SINGLE_ACL_FIX / NO_OTHER_MUTATIONS`
- **Origen:** la ejecución manual de R1 abortó **antes de aplicar el fix** con `ERROR 42725: operator is not unique: unknown || "char"`
- **Veredicto:** `V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1_READY`

---

## §0 · Campos mandados

| Campo | Valor |
|---|---|
| `ROOT_CAUSE` | **`PG_INTERNAL_CHAR_CONCAT_AMBIGUITY`** |
| `FIX_APPLIED_TO_ARTIFACT` | **`YES`** — una sola línea de SQL ejecutable |
| `LOCAL_SYNTAX_VALIDATION` | **`PASS`** (y más que sintaxis: ejecución completa en PostgreSQL 17.11 desechable) |
| `OTHER_AMBIGUOUS_CHAR_CONCAT_FOUND` | **`0`** |
| `NEW_SQL_SHA256` | **`02ccceb51669dd0c4494636213da67847468909e5c9e3b4883a6cd08af1b38aa`** |
| `PRODUCTION_CHANGED` | **`NO`** |
| `QA_CHANGED` | **`NO`** |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **`0`** |

---

## §1 · Causa raíz

`pg_default_acl.defaclobjtype` es del tipo interno **`"char"`** (una sola letra: `r` tabla, `S` secuencia, `f` función, …). La expresión

```sql
'DEFAULT_ACL.' || d.defaclobjtype
```

tiene dos operadores candidatos —`text || text` y `text || anynonarray`— y `"char"` encaja en ambos sin que Postgres prefiera ninguno. De ahí el `42725`: no es un error de datos ni de permisos, es una **ambigüedad de resolución de operador**.

Corrección, una línea:

```sql
select 'A', 'DEFAULT_ACL.' || d.defaclobjtype::text,
```

**Delta completo entre R1 y R1_1 (diff del SQL ejecutable, sin comentarios):**

```
75c75
< select 'A', 'DEFAULT_ACL.' || d.defaclobjtype,
---
> select 'A', 'DEFAULT_ACL.' || d.defaclobjtype::text,
```

Una línea. El fix ACL es idéntico: `revoke select … from anon` con su rama por si viniera de PUBLIC. **No cambia el objetivo funcional ni el scope.**

---

## §2 · Búsqueda del mismo patrón en el resto del archivo

`OTHER_AMBIGUOUS_CHAR_CONCAT_FOUND = 0`. Revisado y comprobado:

- `defaclobjtype` era la **única** columna de tipo interno `"char"` del fichero. Se comprobó explícitamente que no hay `relkind`, `contype`, `attidentity`, `attgenerated`, `tgenabled`, `prokind` ni `relpersistence`: 0 apariciones.
- La otra mención de `defaclobjtype` (línea 137) es una **comparación** —`d.defaclobjtype = 'r'`—, no una concatenación: el literal se resuelve al tipo `"char"` sin ambigüedad. Ya se ejecutó correctamente en el banco local.
- El resto de concatenaciones operan sobre `text`, `name` o `regrole::text`. Cubiertas por la validación de §3, que ejecuta el fichero **entero**: si alguna hubiera sido ambigua, habría abortado igual.

Es decir: no se corrigió "por si acaso" más de lo necesario; se corrigió lo que falló y se demostró que no queda ninguna otra.

---

## §3 · Validación local contra PostgreSQL desechable

Método: clúster `initdb` recién creado, puerto aislado 55432, sin conexión a ningún entorno remoto; detenido y **borrado** al terminar.

**Paso 1 — reproducir el fallo con R1.** En un banco que imita el estado real del QA (roles `anon`/`authenticated`/`service_role`, `auth.uid()`, bucket `profile-original`, tabla con RLS y la policy `private_requests_participant_read`, y el ACL que deja ART07:590), R1 aborta con:

```
ERROR:  operator is not unique: unknown || "char"
SUGERENCIA:  Could not choose a best candidate operator. You might need to add explicit type casts.
```

El mismo error que reportó el owner ⇒ el banco **reproduce el entorno**; no es un test de juguete.

**Paso 2 — R1_1 completo, escenario real (GRANT directo a `anon`).**

| Etapa | Resultado |
|---|---|
| Cerradura de destino | `P0_ACL_INTERLOCK_OK` |
| BLOQUE A | 34 filas, incluida `PRIVATE_REQUESTS_ANON_SELECT_SOURCE = DIRECT_GRANT_TO_ANON` |
| BLOQUE B | `P0_ACL_BEFORE: anon_select=t authenticated_select=t direct_anon=t public=f` → `P0_ACL_BRANCH: REVOKED_FROM_ANON` |
| BLOQUE C | `P0_ACL_POSTCONDICIONES_OK` |
| ACL final | `anon` conserva SELECT **ya no**; `authenticated` mantiene SELECT |

**Paso 3 — R1_1 completo, escenario PUBLIC (la rama de seguridad nunca ejecutada).** Banco aparte donde el SELECT llega por `PUBLIC` y no por un GRANT a `anon`:

```
P0_ACL_BEFORE: anon_select=t authenticated_select=t direct_anon=f public=t
P0_ACL_BRANCH: REVOKED_FROM_PUBLIC_REGRANTED_TO_AUTHENTICATED
P0_ACL_POSTCONDICIONES_OK
```

Y el ACL final queda en `authenticated: SELECT` únicamente. La rama que existía para no romper `authenticated` **funciona**.

**Paso 4 — postcondición medida en los dos escenarios:**

| | `anon` S/I/U/D | `authenticated` S/I/U/D | RLS | policy |
|---|---|---|---|---|
| GRANT directo | `false/false/false/false` | `true/false/false/false` | `true` | 1 |
| Por PUBLIC | `false/false/false/false` | `true/false/false/false` | `true` | 1 |

Exactamente lo que exige el gate. `service_role` conserva su SELECT.

---

## §4 · El fix sigue afectando sólo a `private_requests`

Verificado sobre el texto, no por confianza. Las **cuatro** sentencias de privilegio del fichero nombran la misma tabla:

```
184: revoke select on table public.private_requests from anon;
189: revoke select on table public.private_requests from public;          (sólo rama PUBLIC)
190: grant  select on table public.private_requests to authenticated, service_role;  (sólo rama PUBLIC)
200: grant  select on table public.private_requests to authenticated;     (sólo guarda)
```

Búsqueda de cualquier otra tabla del esquema `public` en el fichero: **ninguna**. 0 `DROP`, 0 `TRUNCATE`, 0 `DELETE`, 0 cambios de datos, 0 cambios en RLS, policies, funciones o triggers, 0 menciones ejecutables al dominio Notifications.

---

## §5 · Hallazgo: `anon` conserva más privilegios que los cuatro medidos

El banco local lo dejó a la vista, y no lo arregla este gate: **ART07:590 tampoco revoca `TRUNCATE`, `REFERENCES` ni `TRIGGER`**. Tras el fix, en el escenario real:

```
anon: TRUNCATE=true REFERENCES=true TRIGGER=true
```

No es un efecto del fix (ya estaba antes); es el mismo defecto de origen — una revocación parcial donde los otros siete artefactos hacen `revoke all`.

**Evaluación honesta del riesgo:** el verifier sólo mide SELECT/INSERT/UPDATE/DELETE, y el contrato P0 exige esos cuatro. `TRUNCATE` **no** lo puede emitir PostgREST (sólo SELECT/INSERT/UPDATE/DELETE sobre HTTP), así que no hay superficie por API para `anon`. `TRUNCATE` además ignora RLS, pero sin superficie no es alcanzable hoy.

**Por qué no se arregla aquí:** el gate dice explícitamente `NO ampliar scope`, y el objetivo es el único FAIL del verifier. Se deja registrado como deuda con nombre propio: **`ART07-R2`** debe usar `revoke all … from public, anon, authenticated` + `grant select … to authenticated`, como el resto. No se ha tocado ART07.

**Nota de entorno:** `MAINTAIN` aparece en el ACL local porque PostgreSQL 17 lo añadió; el QA de Supabase corre PG 15 y no lo tendrá. No cambia nada.

---

## §6 · Lo que NO se ha hecho

- **No se ha ejecutado SQL contra el QA ni contra Production.** Ninguno.
- `PRODUCTION_CHANGED = NO`, `QA_CHANGED = NO`: ningún comando contra ninguno de los dos.
- El clúster local era desechable: iniciado en el puerto 55432, detenido y **borrado** (`initdb` + `pg_ctl stop` + eliminación del directorio). No queda nada.
- No se han modificado RLS, policies, funciones, triggers ni datos en ningún entorno real.
- No se ha tocado el dominio Notifications.
- R1 no se ha editado: R1_1 es un artefacto nuevo, y el diff entre ambos es la línea de §1.
- No se ha preparado el diferencial de Production.

---

## §7 · Ejecución manual

1. Abrir **«Chactivo QA temporal»** y verificar el ref `lbabocnkvdxjuddbaarn` en la URL y en *Settings → General*.
2. *SQL Editor → New query*; pegar `V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1.sql` **completo, desde la primera línea**.
3. *Run*. Debe verse: la tabla del BLOQUE A (`bloque, item, valor`), el `NOTICE` con la rama (`P0_ACL_BRANCH: …`), y `P0_ACL_POSTCONDICIONES_OK`.
   - `P0_ACL_ABORT[no es el QA canónico]` ⇒ **no es el QA**; detenerse.
   - `P0_ACL_POSTCONDICIONES_FALLAN` ⇒ el fix se deshizo solo; enviar el mensaje literal.
4. Volver a ejecutar el verifier READ ONLY y confirmar `ZZ_TOTAL: FAIL = 0`.
5. Enviar: BLOQUE A, el `NOTICE` de la rama, el ACL final y el `ZZ_TOTAL`.

---

## §8 · Veredicto

```
V2_P0_EXISTING_QA_ACL_SINGLE_FIX_R1_1_READY
```

Un `42725` de resolución de operador, arreglado con un cast explícito, y esta vez **probado de verdad**: el fallo original se reprodujo en local, el fichero completo se ejecutó en los dos escenarios posibles, y la postcondición salió en ambos.

**Esperando ejecución manual del owner. No se prepara todavía el diferencial de Production.**
