# CHACTIVO V2 — Diseño de contención P0 de `public.users`

Lane `CHACTIVO_V2_R2_PUBLIC_USERS_LEGACY_CONTAINMENT_PREFLIGHT` · SECURITY_P0 · **2026-10-22**

Producción **no ha sido modificada**. Este documento describe un candidato; no autoriza su ejecución.

## 1. Objetivo y no-objetivos

**Objetivo (P0, dos daños concretos):**
1. impedir que un cliente (`anon` / `authenticated`) **fabrique identidades** en `public.users`;
2. impedir que un cliente **lea datos de identidad/email** de esa tabla.

**No-objetivos (explícitos):**
- No se migra la identidad legacy: `public.users` es una tabla paralela sin FK a `auth.users`; `profiles` es la identidad canónica y no se toca.
- No se resuelve R2_2, R2_3, R2_4, R2_5 ni R3.
- No se borra, renombra ni vacía ninguna tabla.
- No se toca ninguna otra tabla, política, función o trigger.
- No se toca Firestore.

## 2. Enfoque elegido

**Retirar la superficie de cliente en dos planos, dentro de una sola transacción:**

| Plano | Cambio | Cierra |
| --- | --- | --- |
| ACL | `REVOKE ALL ON public.users FROM anon, authenticated` | lectura de email, INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER |
| RLS | `DROP POLICY` de las 3 políticas permisivas | la autorización por filas que permitía `USING (true)` y `WITH CHECK (true)` |

Ambos planos son necesarios:
- Solo revocar ACL deja políticas que volverían a autorizar en cuanto alguien re-otorgue el grant (p. ej. el `GRANT ALL` por defecto de Supabase al crear objetos).
- Solo borrar políticas deja el ACL abierto y, con RLS activo y cero políticas, ya deniega — pero el estado queda a un `GRANT` de distancia, y además `TRUNCATE`/`REFERENCES` no pasan por RLS.

**Lo que queda intacto a propósito:** tabla, OIDs, 9 columnas, `users_pkey`, `users_email_key`, `idx_users_email`, las 2 FKs entrantes, RLS habilitado, y los privilegios de `service_role`, `postgres` y del propietario. Resultado: la tabla sigue existiendo para el camino confiable y la estructura no cambia.

## 3. Por qué no se eligió algo más amplio ni algo más estrecho

- **Más estrecho** (solo `REVOKE INSERT`): dejaría el SELECT masivo de email abierto. El packet exige cerrar ambos.
- **Más estrecho** (solo quitar la política de INSERT): RLS con la política SELECT restante sigue exponiendo email.
- **Más amplio** (borrar la tabla): rompe las 2 FKs y no aporta nada; además destruiría la estructura que R2_3/R2_4 podrían necesitar.
- **Más amplio** (restringir por columna): no detiene la fabricación de identidad y produce errores confusos en PostgREST ante `select=*`.
- **Más amplio** (vista pública / mover datos): crea objetos nuevos o migra datos para una tabla con 0 filas y 0 consumidores; sobredimensionado y menos reversible.

## 4. Prueba de que es seguro (resumen; detalle en los JSON)

| Afirmación | Evidencia |
| --- | --- |
| 0 consumidores de aplicación | `PUBLIC_USERS_APPLICATION_CALLERS.json`: 0 referencias Supabase; 39 referencias son Firestore |
| 0 datos | `public.users` = 0 filas; también 0 en `messages` y `notifications` |
| 0 dependencias estructurales externas más allá de 2 FKs | `PUBLIC_USERS_DEPENDENCY_GRAPH.json` y `39_dependency_completeness` |
| Los caminos confiables siguen funcionando | `SECURITY DEFINER` bootstrap/notify: `ALLOWED` después del cambio |
| Las FKs se conservan | `CASCADE` y `SET NULL` reproducidos; huérfano rechazado `23503` |
| El rollback restaura exactamente el prestate | matrices `rolled_back` idénticas al `before` |

## 5. Semántica de aplicación

`PUBLIC_USERS_P0_CONTAINMENT_PROPOSAL.sql` (SHA-256 `a8f215190e2a851bf97557e109b3c572ee75f7e70a49257bd59361482629fc83`):

1. `begin` + `set local lock_timeout='5s'` + `statement_timeout='30s'`.
2. **GUARD 1 — destino**: base `postgres`; `public.users` existe, es tabla ordinaria, propietario `postgres`; existen `profiles`, `notifications`, `messages`; existe la FK `profiles → auth.users`.
3. **GUARD 2 — prestate fresco**: `users`/`messages`/`notifications` en 0 filas; exactamente 3 políticas con nombres, `polcmd` (`a`/`r`/`w`) y predicados capturados; 2 FKs entrantes; RLS activo; `anon` y `authenticated` aún con `SELECT`+`INSERT`.
4. Operaciones: dos `REVOKE`, tres `DROP POLICY ... IF EXISTS`.
5. **POSTCONDICIONES**: ningún privilegio de tabla para `anon`/`authenticated` en los 7 verbos; 0 políticas; `service_role` y `postgres` conservan privilegios; 2 FKs; RLS activo; 0 filas; 9 columnas. Cualquier fallo lanza excepción y la transacción no se confirma.
6. `commit` solo al final, tras todas las postcondiciones.

Todo aborta antes de escribir si el estado no es exactamente el auditado — incluido el caso «ya está contenido» (`ABORT_PRESTATE`).

## 6. Semántica de rollback

`PUBLIC_USERS_P0_CONTAINMENT_ROLLBACK.sql` (SHA-256 `5cb83fea87d4744278e59ac3fa7b3a4fc2073160ff34eab318927b25b5c77450`):

- Se niega a ejecutar salvo que el estado sea el contenido **y** `public.users` esté vacía: no se restaura acceso permisivo sobre datos.
- Re-otorga `ALL` a `anon` y `authenticated` y recrea las tres políticas con sus definiciones exactas (INSERT `with check (true)`; SELECT `using (true)`; UPDATE `using ((auth.uid())::text = (id)::text)`).
- Verifica postcondiciones (3 políticas, privilegios restaurados) y solo entonces confirma.
- Probado semánticamente: tras el rollback, los ataques vuelven a funcionar (`ALLOWED`), es decir, el prestate es exactamente el auditado.

## 7. Lo que deliberadamente no se incluye

| Superficie | Por qué queda fuera |
| --- | --- |
| `notifications` | R2_1 cerrado (`R2_1_APPLIED`, `DO_NOT_REEXECUTE`, `DO_NOT_ROLLBACK`) |
| `messages` | R2_4, fuera de este packet; su `user_id` es nullable y no se escribe |
| `profiles` | identidad canónica; R2_5 |
| `auth.users` | pertenece a Supabase Auth |
| Funciones `SECURITY DEFINER` | no existe ninguna que escriba `public.users`; el bootstrap solo escribe `profiles` |
| Firestore `users` | otro motor, otro régimen de reglas |
| `service_role` | debe conservar acceso como camino servidor confiable |

## 8. Riesgos residuales

1. **Regresión silenciosa a futuro**: si un desarrollador vuelve a conceder `SELECT` a `anon`, RLS ya no tiene políticas y el acceso seguirá denegado — el fallo sería «denegado», no «expuesto». Es el modo seguro.
2. **Nadie puede escribir hoy `public.users` desde un cliente**: si apareciera un consumidor legítimo, fallará con `42501` de forma visible. No hay consumidor conocido.
3. **La política UPDATE se conserva en el rollback** pero no en el estado contenido; su pérdida no afecta a `profiles`, que tiene sus propias políticas.
4. **`users_email_key` se mantiene**: la restricción de unicidad no es una fuga de datos por sí misma, pero deja el oráculo de pertenencia activo *para quien tenga INSERT*. Con el INSERT revocado, el oráculo desaparece de facto.
5. **Firestore** sigue siendo una superficie de identidad paralela no cubierta por esta contención.

## 9. Secuencia propuesta (pendiente de autorización)

1. Autorización explícita y separada de Daniel para **este** archivo y **este** SHA-256.
2. Ejecución en una sola transacción con salida registrada.
3. Verificación posterior (ver `PUBLIC_USERS_P0_EXECUTION_PREFLIGHT_REPORT.md`).
4. Cierre del P0 y solo entonces evaluación de R2_2.
