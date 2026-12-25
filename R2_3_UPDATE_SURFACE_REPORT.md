# R2_3 — Superficie de actualización de `public.notifications`

**Owner:** Daniel · **Lane:** NOTIFICATION_IDENTITY · **Modo:** STRICT_READ_ONLY_PARALLEL_REVIEW
**Estado:** `R2_3_REVIEW_COMPLETE` · diseño: `R2_3_DESIGN_READY_FOR_POST_R2_2_REVIEW`
**Captura fresca:** `2026-10-22T23:45:36.410031Z` (`sql_sha256 569a4138…e2ed0b`).
**Ejecución:** 0 mutaciones. Las sentencias de este documento son **ilustrativas y NO EJECUTABLES**.

---

## 1. Superficie exacta hoy

### 1.1 Privilegios de tabla (efectivos, post-R2_1)

| Rol | SELECT | INSERT | UPDATE | DELETE | TRUNCATE | REFERENCES | TRIGGER | MAINTAIN |
|---|---|---|---|---|---|---|---|---|
| `anon` | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `authenticated` | ✅ | ❌ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `service_role` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| `postgres` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

ACL: `anon=rwdDxtm`, `authenticated=rwdDxtm`, `service_role=arwdDxtm`, `postgres=arwdDxtm`.
Evidencia: `R2_3_NOTIFICATION_FRESH_INVENTORY.json → notifications.effective_table_privileges`.

### 1.2 Privilegios de columna

`anon` y `authenticated` tienen `UPDATE` sobre **las 13 columnas** (`id`, `user_id`, `title`, `message`, `type`, `read`, `created_at`, `actor_id`, `notification_type`, `body`, `resource_type`, `resource_id`, `is_read`). `INSERT` es `false` en todas. No hay ningún privilegio de columna que limite la escritura a `is_read`.

### 1.3 Políticas RLS (7)

| OID | Nombre | Cmd | Rol | USING | WITH CHECK |
|---|---|---|---|---|---|
| 17556 | `Users can read own notifications` | SELECT | PUBLIC | `auth.uid() = user_id` | — |
| 17558 | `Users can update own notifications` | UPDATE | PUBLIC | `auth.uid() = user_id` | *(omitido)* |
| 18477 | `notifications_own_read` | SELECT | authenticated | `user_id = auth.uid()` | — |
| 18478 | `notifications_own_update` | UPDATE | authenticated | `user_id = auth.uid()` | `user_id = auth.uid()` |
| 18479 | `notifications_own_delete` | DELETE | authenticated | `user_id = auth.uid()` | — |
| 25812 | `notifications_owner_select` | SELECT | authenticated | `user_id = auth.uid()` | — |
| 25813 | `notifications_owner_update` | UPDATE | authenticated | `user_id = auth.uid()` | `user_id = auth.uid()` |

- `INSERT`: **0 políticas** y privilegio revocado a `anon`/`authenticated` ⇒ ningún cliente puede crear notificaciones directamente. Correcto y debe conservarse.
- `UPDATE`: 3 políticas permisivas (se combinan con OR). La más amplia (17558, rol PUBLIC) **omite `WITH CHECK`**.

---

## 2. Respuestas a las preguntas del packet

### 2.1 ¿Cuál es la superficie exacta de UPDATE autenticado?

`UPDATE public.notifications` sobre **filas propias** (`user_id = auth.uid()`), con capacidad de reescribir **cualquiera de las 13 columnas**. En la práctica el cliente sólo envía `{ is_read: true }` (`supabasePrivateChatService.js:529`, `systemNotificationsService.js:406,429`), pero la base no lo obliga.

### 2.2 ¿Puede el destinatario actualizar más allá del estado de lectura?

**Sí.** Puede modificar `title`, `message`, `type`, `actor_id`, `resource_type`, `resource_id`, `created_at`, `read`, `body`, `notification_type` y `id` de sus propias filas. No puede, en cambio, cambiar el destinatario a otra persona (§2.3).

Impacto: la notificación deja de ser un registro fiable. Un usuario puede reescribir el texto de "Invitación aceptada" que recibió, o vaciar `actor_id`, y la UI lo mostrará como si el sistema lo hubiera emitido así. No es escalada de privilegios, es **pérdida de integridad del registro**.

### 2.3 ¿Puede el UPDATE alterar remitente, tipo, cuerpo o destinatario?

| Campo | ¿Modificable por el destinatario? | Por qué |
|---|---|---|
| destinatario (`user_id`) | **No, a otro usuario** | Con `WITH CHECK` omitido, PostgreSQL usa la expresión `USING` también como `WITH CHECK`; la fila resultante debe cumplir `user_id = auth.uid()`. Tampoco puede pasar a `NULL` (`auth.uid() = NULL` no es verdadero) |
| remitente (`actor_id`) | **Sí** | No hay política ni constraint que lo proteja |
| tipo (`type`, `notification_type`) | **Sí** | Sin restricción de columna |
| cuerpo (`message`, `body`) | **Sí** | Sin restricción de columna |
| estado (`is_read`, `read`) | **Sí** | Es el uso previsto |
| `created_at`, `resource_type`, `resource_id` | **Sí** | Sin restricción de columna |

Matiz importante: el `WITH CHECK` implícito protege **la propiedad de la fila**, no **el contenido de la fila**. Es exactamente el hueco que hay que cerrar.

### 2.4 ¿Es alcanzable el UPDATE por `anon`?

Tiene privilegio de tabla y de columna, pero **ninguna política aplica a `anon`**: todas usan `auth.uid() = user_id` y para `anon` `auth.uid()` es `NULL`, de modo que ninguna fila es visible ni actualizable. El resultado efectivo es 0 filas, no un error. El privilegio es innecesario y debe retirarse por higiene, no porque hoy explote.

### 2.5 Otros privilegios peligrosos

| Privilegio | Concedido a | Problema |
|---|---|---|
| `TRUNCATE` | `anon`, `authenticated` | **TRUNCATE no pasa por RLS.** No es alcanzable vía PostgREST (no expone TRUNCATE), pero cualquier ruta SQL que ejecute con esos roles vaciaría la tabla entera |
| `TRIGGER` | `anon`, `authenticated` | Permitiría crear triggers si el rol pudiera además crear la función; es un privilegio que ningún cliente necesita |
| `REFERENCES` | `anon`, `authenticated` | Permitiría crear FKs hacia la tabla; no se usa |
| `MAINTAIN` (PG17) | `anon`, `authenticated` | Incluye `VACUUM`, `ANALYZE`, `REINDEX`, `CLUSTER`; operaciones de mantenimiento con bloqueo |

Ninguno de estos debe estar en roles de cliente. R2_1 sólo retiró `INSERT`; el resto sigue sobre-concedido.

### 2.6 Políticas redundantes

Tres políticas de SELECT, tres de UPDATE y una de DELETE cubren en realidad tres intenciones (leer propias, marcar propias, borrar propias). No hay conflicto funcional (son permisivas y se OR'd), pero:

- la política 17558 aplica a `PUBLIC`, lo que incluye `anon` y futuros roles;
- la duplicación impide razonar sobre "cuál es la política vigente";
- una auditoría futura no puede distinguir intención de residuo.

---

## 3. Modelo mínimo seguro (diseño, NO EJECUTABLE)

> `sql.executable_candidate_authorized: false`. Nada de esto se aplicó ni se aplicará en este lane.

### Opción A — privilegio de columna (mínimo cambio, prefiere lo declarativo)

```text
-- NO EJECUTABLE · propuesta
revoke update on public.notifications from anon, authenticated;
grant update (is_read) on public.notifications to authenticated;

revoke truncate, references, trigger, maintain on public.notifications from anon, authenticated;
```

- El cliente sigue haciendo `update({ is_read: true })` sin cambios.
- Cualquier intento de escribir `title`, `message`, `actor_id`, etc. falla con `permission denied for column`.
- `anon` pierde todo UPDATE.
- No requiere tocar políticas ni funciones.

**Riesgo residual:** `is_read` es todavía escribible sin restricción de valor (sólo `true`/`false` por tipo). Aceptable.

### Opción B — RPC dedicado (mínimo privilegio real)

```text
-- NO EJECUTABLE · propuesta
-- mark_notification_read(target_notification_id uuid) returns void
--   security definer, set search_path = public, auth, pg_temp
--   update public.notifications
--      set is_read = true
--    where id = target_notification_id and user_id = auth.uid();
--   si row_count = 0 → raise 'NOTIFICATION_NOT_FOUND'
-- grant execute ... to authenticated
```

Ventajas: una sola operación permitida, imposible reescribir contenido, imposible borrar por accidente. Coste: cambio de cliente en dos servicios (`supabasePrivateChatService`, `systemNotificationsService`) y en las llamadas de `ChatPage`.

**Recomendación:** aplicar **A primero** (cierra la integridad sin tocar frontend) y evaluar **B** cuando se reescriba el cliente canónico V2. A y B son compatibles: B puede convivir con `update (is_read)` durante la transición.

### Sobre DELETE

`notifications_own_delete` es una función de producto (el usuario borra sus avisos). Se mantiene, pero conviene decidir explícitamente si una notificación es evidencia auditable o contenido desechable. Si es evidencia: soft-delete (`deleted_at`) en lugar de `DELETE`. Esta decisión es del owner, no del agente.

### Sobre las políticas redundantes

Consolidar a tres políticas (SELECT/UPDATE/DELETE para `authenticated` con `USING` y `WITH CHECK` explícitos) y eliminar las de rol `PUBLIC`. No cambia el comportamiento efectivo; reduce la superficie de auditoría. Debe hacerse **después** del cambio de identidad, no en la misma transacción.

---

## 4. Matriz de verificación propuesta (post-autorización, no ejecutada)

| # | Rol | Sentencia | Resultado esperado |
|---|---|---|---|
| U1 | `authenticated` (dueño) | `update … set is_read = true where id = <propia>` | 1 fila |
| U2 | `authenticated` (dueño) | `update … set message = 'x' where id = <propia>` | `permission denied for column` (Opción A) |
| U3 | `authenticated` (dueño) | `update … set actor_id = null where id = <propia>` | denegado |
| U4 | `authenticated` (dueño) | `update … set user_id = <otro> where id = <propia>` | 0 filas (WITH CHECK) |
| U5 | `authenticated` (otro) | `update … set is_read = true where id = <ajena>` | 0 filas |
| U6 | `anon` | cualquier UPDATE | denegado por privilegio |
| U7 | `authenticated` | `truncate public.notifications` | denegado |
| U8 | `service_role` | insert/update/delete | permitido (productores) |
| U9 | `authenticated` | `insert` directo | denegado (R2_1 se conserva) |

---

## 5. Riesgos si no se cambia nada

1. La integridad del contenido de las notificaciones no está garantizada en cuanto exista el primer productor funcional.
2. `TRUNCATE`/`TRIGGER`/`REFERENCES`/`MAINTAIN` siguen concedidos a roles de cliente sin necesidad.
3. La política `PUBLIC` de UPDATE sin `WITH CHECK` explícito depende de una semántica implícita de PostgreSQL que es correcta hoy pero frágil ante una reescritura descuidada de la política (basta añadir un `WITH CHECK (true)` para abrir la reasignación de destinatario).

---

## 6. Limitaciones

- Semántica de `WITH CHECK` implícito verificada contra la documentación de PostgreSQL 17, no ejecutada contra producción (sin mutaciones permitidas).
- No se probó ninguna ruta PostgREST; "no alcanzable vía PostgREST" para TRUNCATE es una afirmación sobre el protocolo, no una medición.
- No se inspeccionaron políticas de membresía ni de chat privado (regla de colisión R2_2).
