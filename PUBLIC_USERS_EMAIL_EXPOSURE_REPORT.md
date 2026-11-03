# CHACTIVO V2 — Exposición de email en `public.users`

Lane `CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT_PREFLIGHT` · SECURITY_P0 · **2026-10-22** · lectura de producción, sin mutaciones.

**Regla de datos:** este informe no contiene emails, nombres ni UUID de personas reales. Solo recuentos y estructura. Las pruebas usan identidades sintéticas en un clúster local desechable.

## 1. Veredicto

**La exposición es real en capacidad, y hoy es vacía en datos.**

| Pregunta | Respuesta |
| --- | --- |
| ¿`email` existe en `public.users`? | **Sí** — `text`, nullable, con `UNIQUE(email)` y `idx_users_email` |
| ¿`anon` puede leer `email`? | **Sí** — ACL `SELECT` sobre la tabla *y* sobre la columna, más política `Users can read all profiles` con `USING (true)` para `PUBLIC` |
| ¿`authenticated` puede leer el email de **otros** usuarios? | **Sí** — la misma política no filtra por fila |
| ¿`SELECT *` expone email sin querer? | **Sí** — cualquiera con la clave anónima (pública por diseño) puede pedir todas las columnas de todas las filas |
| ¿El frontend consume `email` de `public.users`? | **No** — 0 llamadas a la tabla desde el código |
| ¿Alguna funcionalidad legítima lo necesita? | **No** — la identidad canónica es `profiles.id = auth.users.id`; `public.users` no tiene FK a `auth.users` |
| ¿Cuántas filas hay hoy? | **0** — no hay ningún email expuesto ahora mismo |

Traducción: **hoy no se filtra ningún email porque la tabla está vacía**, pero la capacidad de exponerlos está abierta y se activaría automáticamente con la primera fila que alguien escriba. La contención no es opcional por «datos actuales», es necesaria porque la capacidad está viva.

## 2. Cómo se comprobó

1. **Catálogo**: `information_schema.role_table_grants` y `column_privileges` muestran `SELECT` para `anon` y `authenticated` en las 9 columnas, incluida `email`.
2. **Políticas**: `pg_policy` devuelve `Users can read all profiles`, `polcmd='r'`, `polpermissive`, `polroles={0}` (PUBLIC), `USING (true)`. No hay `WITH CHECK` ni predicado por fila.
3. **Privilegio efectivo**: `has_table_privilege('anon','public.users','SELECT')` → `true`.
4. **Prueba de comportamiento** (clúster local aislado con el modelo replicado, ver `PUBLIC_USERS_ISOLATED_QA_RESULTS.json`):
   - como `anon`: `select_all` → `ALLOWED:rows=2,email_nonnull=2`
   - como `authenticated` (sub = usuario A): `select_all_incl_other_email` → `ALLOWED:rows=4,email_nonnull=4`
   - tras el candidato: ambas → `DENIED:42501`

## 3. Dónde vive el email (duplicación)

| Almacén | Columna | Estado | Autoridad |
| --- | --- | --- | --- |
| `auth.users` | `email` | 4 filas | **canónica** (Supabase Auth) |
| `public.users` | `email` | **0 filas** | legacy, no canónica, sin FK a `auth.users` |
| `public.profiles` | — | no tiene columna email | superficie pública de V2 |
| Firestore `users` | `email` | colección legacy de la app Firebase | fuera de Postgres |

No hay una tercera copia en Postgres. `profiles` **no** duplica el email, lo cual es una buena noticia: la separación entre identidad pública y dato privado ya existe en el diseño canónico; el problema está solo en la tabla legacy paralela.

## 4. Estrategias comparadas

| Estrategia | Cierra la exposición | Cierra fabricación de identidad | Compatibilidad | Coste / reversibilidad |
| --- | --- | --- | --- | --- |
| **A. Restringir privilegios de columna** (`REVOKE SELECT (email)`) | Parcial | **No** | Depende del comportamiento de PostgREST con grants por columna; un `select=*` falla de forma confusa | Reversible, pero deja el P0 abierto |
| **B. Vista pública segura** | Sí, si se reescribe todo el acceso | **No** | Obliga a mantener un objeto nuevo y a redirigir consumidores que hoy no existen | Añade superficie; innecesario sin consumidores |
| **C. Mover el dato privado a una tabla privada** | Sí | No por sí sola | Migración con datos; hoy no hay datos que migrar | Sobredimensionado para 0 filas |
| **D. Split público/privado en `profiles`** | Sí | No | Afecta a la identidad canónica y a R2_5 | Fuera de alcance de este packet |
| **E. Revocar DML cliente + retirar las políticas permisivas** | **Sí** | **Sí** | Ninguna: 0 consumidores, 0 filas, 0 funciones | Una transacción, reversible con un archivo |

**Elegida: E.** Es la única que cierra *ambos* objetivos del P0 con el mínimo cambio, sin crear objetos nuevos, sin tocar estructura ni datos, y sin depender de consumidores que no existen. A y B se descartan por no cerrar la fabricación de identidad; C y D por ser migraciones que este packet prohíbe o difiere.

## 5. Por qué no basta con «ocultar la tabla»

Ocultar `public.users` (revocar `USAGE` sobre el esquema, o sacarla de PostgREST) no es neutro:

- `messages.user_id` y `notifications.user_id` siguen apuntando a ella; cualquier verificación de integridad o join futuro necesitaría el esquema.
- El problema no es solo de lectura: **la política de INSERT acepta cualquier fila** (`WITH CHECK (true)`), así que mientras exista la capacidad de escribir, la exposición de email se reactiva en cuanto alguien escriba.
- Revocar DML cliente y quitar las políticas deja la tabla íntegra, con sus FKs, para el propietario y `service_role`, que es exactamente lo que R2_3/R2_4 necesitarán el día que migren la identidad.

## 6. Riesgo residual tras la contención

1. `auth.users.email` sigue siendo legible para el propio usuario autenticado y para `service_role`; es el comportamiento correcto de Auth.
2. Los bundles legacy y el código Firebase siguen usando Firestore `users`, que mantiene sus propias reglas. **Este packet no toca Firestore**; si esa colección tiene reglas laxas, es un hallazgo independiente.
3. Cualquier futuro productor que necesite `public.users` deberá pasar por `service_role` o por una función `SECURITY DEFINER`; la contención no crea ni bloquea ese camino, solo impide que lo abra un cliente.
