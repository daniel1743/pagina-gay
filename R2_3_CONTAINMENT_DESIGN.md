# R2_3 — Diseño de contención de identidad e integridad de notificaciones

**Owner:** Daniel · **Proyecto:** CHACTIVO_V2 · **Fase:** R2 · **Lane:** NOTIFICATION_IDENTITY
**Modo:** `STRICT_READ_ONLY_PARALLEL_REVIEW` · **Producción:** `uvggszuvxdrdbaaedqyr`
**Estado de este documento:** `R2_3_REVIEW_COMPLETE` → `R2_3_DESIGN_READY_FOR_POST_R2_2_REVIEW`

> **Este documento no autoriza ninguna ejecución.**
> `production.mutation_authorized: false` · `sql.executable_candidate_authorized: false`.
> Todos los bloques SQL son **ilustrativos y NO EJECUTABLES**. No se aplicó DDL/DML.
> No se modificó ningún helper de membresía ni política de chat privado (alcance de Cleaner / R2_2).

---

## 1. Por qué R2_3 existe

`public.notifications.user_id` referencia `public.users(id)`, un espejo legacy con **0 filas** y **0 productores**. Los tres RPC de confianza que emiten notificaciones escriben UUID de cuentas reales (`auth.users`, proyectadas en `public.profiles`) e insertan la notificación **dentro de su propia transacción**. Resultado:

- toda inserción de notificación viola el FK;
- el RPC completo aborta (solicitud privada, aceptación, mensaje privado);
- no hay notificaciones, y no es un fallo observable en la UI hasta que alguien intenta usar el flujo.

Además, el destinatario puede reescribir **cualquier columna** de sus notificaciones, la tabla contiene tres pares de campos duplicados y cinco campos fantasma, y dos RPC que el cliente llama no existen.

**R2_3 define cómo cerrar eso sin tocar R2_1, sin tocar `public.users`, y sin pisar R2_2.**

---

## 2. Estado de partida verificado (instantánea 2026-10-22)

| Hecho | Valor | Fuente |
|---|---|---|
| `notifications` filas | **0** | `counts.notifications_total` |
| `public.users` filas | **0** | `counts.public_users_total` |
| `auth.users` / `public.profiles` | 4 / 4 | `counts` |
| Cuentas ausentes de `public.users` | **4** | `auth_users_missing_from_public_users` |
| Cuentas ausentes de `profiles` | **0** | `auth_users_missing_from_profiles` |
| FK actual | `notifications_user_id_fkey (user_id) → public.users(id) ON DELETE CASCADE` | captura |
| INSERT cliente | revocado a `anon`/`authenticated` (R2_1) | privilegios efectivos |
| UPDATE cliente | concedido en **13/13 columnas** | privilegios de columna |
| Políticas | 7 (3 SELECT, 3 UPDATE, 1 DELETE, 0 INSERT) | `notifications.policies` |
| `create_system_notification` | no existe | `function_existence` |
| `admin_broadcast_system_notification` | no existe | `function_existence` |
| `public.users` acceso cliente | ninguno (P0 contenido) | ACL sin `anon`/`authenticated` |

---

## 3. Decisiones de diseño

### D-1 · Identidad canónica del destinatario

**Decisión:** `auth.users.id` es la autoridad; `public.profiles.id` es la proyección de aplicación que se usa como destino del FK.

**Justificación:**

1. Todos los productores ya emiten identidades `auth.users`.
2. `profiles.id → auth.users(id) ON DELETE CASCADE` ya existe y está completo (4/4).
3. `handle_new_user_profile()` (trigger `AFTER INSERT` en `auth.users`) garantiza la proyección sin intervención del cliente.
4. Apuntar a `profiles` conserva integridad referencial a la autoridad sin que el esquema de aplicación dependa directamente de `auth`.

**Alternativa considerada:** FK directa a `auth.users(id)`. Es la más estricta, pero acopla `public.notifications` al esquema de auth y obliga a que cualquier lectura/escritura administrativa cruce esquemas. Se deja como **Opción B** si el owner prefiere la garantía máxima.

**Prohibido:** repoblar `public.users` para satisfacer el FK. Sería fabricar identidad para contentar una restricción, exactamente lo contrario de R2.

### D-2 · Campo canónico de estado de lectura

**Decisión:** `is_read`.

`read` no tiene escritor ni lector en el cliente Supabase; es un residuo del modelo Firestore. `is_read` lo escriben los tres productores y lo leen los cinco puntos de lectura. Ver `R2_3_DUPLICATE_FIELD_ANALYSIS.md`.

### D-3 · Campo canónico de contenido

**Decisión:** `message`.

`body` no tiene escritor ni lector; `content` sólo existe en una migración nunca aplicada. `message` es `NOT NULL` y es lo que leen ambos mappers.

### D-4 · Frontera segura de actualización del destinatario

**Decisión:** el destinatario sólo puede escribir `is_read`; ningún otro campo. Aplicado por privilegio de columna en la fase 1 y evaluado como RPC dedicado en fase 2.

**Motivo:** la política RLS protege la **propiedad** de la fila (`WITH CHECK` implícito exige `user_id = auth.uid()`), no su **contenido**. Un destinatario puede reescribir el texto de una notificación recibida conservando la propiedad. Eso destruye el valor probatorio del registro.

### D-5 · Compatibilidad de productores

**Decisión:** los tres productores **no se modifican**. Su `user_id` ya resuelve en `profiles`. No hay backfill. El único cambio es la restricción.

### D-6 · RPC ausentes

**Decisión:** no se crean en R2_3. `create_system_notification` y `admin_broadcast_system_notification` son una **fase separada** (R2_4/R2_5) que debe redactarse contra el esquema real (`message`, no `content`; `event_name`/`resource_type`, no `event_type`/`entity_type`; sin `is_admin_user`). Crear el RPC sin resolver la identidad sólo añadiría un segundo productor bloqueado por el mismo FK.

---

## 4. Secuencia propuesta (cada fase, una autorización)

```
F0  Revalidación read-only y gate de R2_2        (sin mutación)
F1  Re-apuntar notifications.user_id             (FK)
F2  Minimizar superficie de UPDATE               (privilegios de columna)
F3  Consolidar políticas y retirar duplicados    (RLS / columnas)
F4  Productores de sistema (RPC ausentes)        (FASE APARTE, no R2_3)
```

Ninguna fase se ejecuta en este lane.

---

### F0 — Revalidación previa (read-only, obligatoria)

Antes de cualquier autorización de F1, repetir la captura y **abortar** si algo cambió:

| Guarda | Condición de aborto |
|---|---|
| `notifications` filas | ≠ 0 → hay datos; el plan de backfill cambia |
| `public.users` filas | ≠ 0 → el espejo dejó de estar vacío; reauditar |
| FK actual | ya no es `→ public.users(id)` → otro agente actuó |
| Políticas de `notifications` | ≠ 7 o conjunto distinto → reauditar |
| `profiles` ⊇ `auth.users` | aparece cualquier faltante → bloquear F1 |
| Resultado R2_2 | `conversation_members.user_id` sin integridad hacia `profiles`/`auth.users` → bloquear F1 |

**Gate explícito:** F1 no se autoriza hasta que Cleaner entregue R2_2 y se confirme que toda membresía de conversación tiene perfil. `send_private_message` notifica a miembros; si una membresía puede existir sin perfil, el nuevo FK abortaría el envío.

### F1 — Re-apuntar la FK (ilustrativo, NO EJECUTABLE)

```text
-- NO EJECUTABLE · propuesta · requiere autorización explícita y ventana
begin;

-- guardas de destino y preestado
--   abortar si notifications tiene filas
--   abortar si la FK no es exactamente notifications_user_id_fkey -> public.users(id)
--   abortar si existe algún user_id que no resuelva en public.profiles

alter table public.notifications
  drop constraint notifications_user_id_fkey;

alter table public.notifications
  add constraint notifications_user_id_fkey
  foreign key (user_id) references public.profiles(id) on delete cascade;

commit;
```

**Notas de diseño:**

- `NOT VALID` no es necesario: la tabla está vacía y no hay filas que validar. Añadirla sólo retrasaría la garantía.
- `ON DELETE CASCADE` se conserva: al borrar una cuenta, sus notificaciones desaparecen. Es coherente con el comportamiento actual y con `profiles` (que también cascadea desde `auth.users`).
- El índice `notifications_user_unread_idx (user_id, is_read, created_at DESC)` sigue sirviendo; el FK nuevo usa el mismo `user_id`.
- **Segundo consumidor:** `messages.user_id → public.users(id) ON DELETE SET NULL` comparte el espejo. `messages` está vacío hoy, pero dejar esa FK viva mantiene `public.users` como pieza load-bearing. Debe tratarse en la misma ventana o registrarse como deuda explícita. **Fuera del alcance de R2_3**, se declara para que no se descubra después.

**Rollback:** volver a crear la FK hacia `public.users(id)`. Como ambas tablas están vacías, el rollback es exacto y no pierde datos. No se propone rollback que repueble `public.users`.

### F2 — Minimizar la superficie de UPDATE (ilustrativo, NO EJECUTABLE)

```text
-- NO EJECUTABLE · propuesta
revoke update on public.notifications from anon, authenticated;
grant  update (is_read) on public.notifications to authenticated;

revoke truncate, references, trigger, maintain
  on public.notifications from anon, authenticated;
```

- El cliente actual (`update({ is_read: true })`) sigue funcionando sin cambios.
- `anon` pierde UPDATE por completo.
- Escribir `message`, `title`, `actor_id`, `user_id`, `resource_type`, `resource_id`, `created_at` pasa a fallar con `permission denied for column`.
- No se toca ninguna política en esta fase: el privilegio es la primera barrera y la política sigue protegiendo la propiedad.

### F3 — Consolidación (ilustrativo, NO EJECUTABLE)

```text
-- NO EJECUTABLE · propuesta · sólo tras ventana de observación de F2
-- 1) tres políticas para authenticated con USING y WITH CHECK explícitos
-- 2) eliminar las políticas de rol PUBLIC (17556, 17558)
-- 3) retirar read / body / notification_type cuando ningún lector los use
--    (read arrastra idx_notifications_user_read; el índice canónico ya cubre el caso)
```

F3 no cambia comportamiento; reduce superficie de auditoría. Se separa de F1/F2 para que un fallo de identidad no arrastre DDL cosmético.

---

## 5. Relación con R3 (auth) y con R2_2 (Cleaner)

| Dependencia | Dirección | Regla |
|---|---|---|
| **R2_2** (membresía y privacidad de chat) | R2_2 → R2_3 | R2_3 **espera** el resultado. Si `conversation_members` puede contener identidades sin perfil, F1 se bloquea. R2_3 no inspecciona ni propone cambios sobre esos objetos |
| **R3** (auth/identidad) | R3 ↔ R2_3 | F1 no requiere R3: `auth.users` ya es la autoridad y `profiles` ya la proyecta. Pero si R3 cambia el aprovisionamiento de `profiles` (trigger, backfill o política de borrado), debe **preceder** a la activación de productores. La FK nunca debe apuntar a una proyección que R3 vaya a reescribir |
| **R2_1** | cerrado | No se toca. F2 **conserva** el `INSERT` revocado y añade restricciones, no las relaja |
| **`public.users` P0** | cerrado | No se toca. F1 retira la dependencia; no repuebla ni reabre accesos |
| **R2_4 / R2_5** | posterior | Los RPC de sistema se diseñan después, contra el esquema real |

**Principio de secuencia:** identidad primero → integridad de escritura después → cosmética al final → productores nuevos al final del todo. Nunca dos de estas en una misma transacción.

---

## 6. Verificación propuesta (post-autorización, no ejecutada)

| # | Comprobación | Esperado |
|---|---|---|
| V1 | `confdeltype` del FK | `c` (cascade) y `confrelid = public.profiles` |
| V2 | `notifications` insertado por `send_private_request` | 1 fila, `user_id` = destinatario |
| V3 | `notifications` insertado por `send_private_message` | 1 fila por miembro activo ≠ actor |
| V4 | `update … set is_read = true` dueño | 1 fila |
| V5 | `update … set message = 'x'` dueño | denegado por columna |
| V6 | `update … set user_id = <otro>` dueño | 0 filas |
| V7 | `insert` directo `authenticated` | denegado (R2_1 intacto) |
| V8 | `truncate` `authenticated` | denegado |
| V9 | `public.users` ACL | sin cambios respecto de la contención P0 |
| V10 | `diag` de políticas | 7 antes, 7 después de F1/F2 |

Las pruebas funcionales de V2/V3 dependen de resolver los `42702` conocidos; hasta entonces sólo se certifica el constraint, no el flujo completo.

---

## 7. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Aplicar F1 mientras otro agente escribe DDL | Gate F0 con hash de captura y aborto por desviación |
| `conversation_members` con identidades sin perfil | Bloqueo hasta R2_2 |
| `messages` sigue apuntando a `public.users` | Deuda declarada; no se declara `public.users` retirable |
| Cliente escribe columnas no canónicas | F2 lo convierte en error explícito en vez de divergencia silenciosa |
| Alguien "arregla" el FK repoblando `public.users` | Prohibición explícita en este diseño y en el P0 cerrado |
| Aplicar la migración `202608270011` como atajo | Declarada incompatible: falla en ejecución, no en creación |

---

## 8. Lo que este diseño NO hace

- No aplica DDL ni DML.
- No modifica políticas de notificaciones (sólo las describe).
- No toca R2_1, `public.users`, R2_2, R2_4, R2_5.
- No modifica frontend.
- No corrige `respond_private_request_42702_ambiguous_conversation_id` ni `send_private_message_42702_ambiguous_client_id`.
- No crea `create_system_notification` ni `admin_broadcast_system_notification`.
- No repuebla `public.users`.
- No hace commit ni push.

---

## 9. Decisiones que requieren al owner

1. **Destino del FK:** `public.profiles(id)` (recomendado) o `auth.users(id)` (más estricto).
2. **Semántica de borrado:** ¿la notificación es evidencia (soft-delete) o contenido desechable (`DELETE`)?
3. **Ventana de F1:** ¿se aborda junto con `messages.user_id` o se difiere con deuda registrada?
4. **Autorización de R2_4/R2_5** para los RPC de sistema, redactados contra el esquema real.

---

## 10. Limitaciones

- Instantánea de catálogo, no certificación de deriva continua.
- Sin ejecución de RPC: el aborto por FK se deriva del cuerpo y del catálogo.
- R2_2 no está disponible todavía; el gate de membresía queda abierto por diseño.
- No se evaluó el bundle desplegado; la alcanzabilidad de cada caller depende de `isSupabaseAuthEnabled()` en runtime.

---

**Resultado:** `R2_3_REVIEW_COMPLETE` · **listo para evaluación tras R2_2:** `R2_3_DESIGN_READY_FOR_POST_R2_2_REVIEW`
