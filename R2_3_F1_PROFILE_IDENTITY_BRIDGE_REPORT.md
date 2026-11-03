# R2_3 · F1 — Puente de identidad de `profiles` como destino referencial de `notifications`

**Owner:** Daniel · **Proyecto:** CHACTIVO_V2 · **Lane:** NOTIFICATION_IDENTITY
**Modo:** `STRICT_READ_ONLY` · **Producción:** `uvggszuvxdrdbaaedqyr` · **Fecha:** 2026-10-23
**Veredicto:** `R2_3_F1_PROFILE_IDENTITY_BRIDGE_PASS`
**Siguiente estado:** `R2_3_READY_FOR_EXECUTABLE_CONTAINMENT_DESIGN`

> Esta pasada no modificó ningún objeto. Ninguna sentencia fuera de `begin read only;`,
> `default_transaction_read_only=on`, `statement_timeout=120000`.
> Mutaciones de producción: **0**. Llamadas a RPC: **0**. Objetos creados/alterados/borrados: **0**.

---

## 1. Pregunta F1 y método

**Pregunta:** ¿es `public.profiles(id)` un destino referencial seguro para `notifications.user_id`
para **todos** los destinatarios alcanzables por los productores actuales de chat privado?

**Método:** cinco capturas read-only por el runner sancionado (`R2_EVIDENCE/run_readonly.sh`),
cada una con guarda de proyecto (`uvggszuvxdrdbaaedqyr`), guarda `transaction_read_only`,
y salida en `counts_only_no_rows: true` (nunca filas, UUID ni valores de perfil).

| Captura | Pregunta que resolvió |
|---|---|
| `30_f1_identity_graph` | FK exactas, unicidad de `profiles(id)`, columnas, trigger de `auth.users`, superficie de escritura de `profiles`, cuerpos de los 3 productores |
| `31_f1_recipient_paths` | Proveniencia de `request_row.from_user_id`, privilegios/políticas de `private_requests`, funciones que borran de `profiles`/`auth.users`, triggers de `profiles`, cobertura agregada |
| `32_f1_profile_guard_triggers` | Cuerpos de los triggers de `profiles`; privilegios efectivos de `profiles` y `private_requests`; roles que saltan RLS |
| `33_f1_profile_writer_authority` | Autoridad efectiva del trigger de creación (owner, BYPASSRLS, INSERT) y **todos** los escritores de `profiles` en el catálogo |
| `34_f1_recipient_nullability_and_insert_surface` | Nulabilidad de las columnas de destinatario; superficie de INSERT del cliente en `notifications` (R2_1 intacto) |

---

## 2. Hechos estructurales verificados

### 2.1 Las dos restricciones que deciden F1

| Constraint | Definición exacta | Validada |
|---|---|---|
| `conversation_members_user_id_fkey` | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | sí · no diferible |
| `profiles_id_fkey` | `FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE` | sí · no diferible |
| `notifications_user_id_fkey` (actual) | `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE` | sí · `public.users` = 0 filas |
| `private_requests_from_user_id_fkey` | `FOREIGN KEY (from_user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | sí |
| `private_requests_to_user_id_fkey` | `FOREIGN KEY (to_user_id) REFERENCES auth.users(id) ON DELETE CASCADE` | sí |
| *(contexto)* `messages_author_id_fkey` | `FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE` | sí |
| *(deuda declarada)* `messages_user_id_fkey` | `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL` | sí |

**`profiles(id)` es destino válido de FK:** existe `profiles_pkey` (`unique`, `primary`, columna `id`).
`profiles.id` es `uuid NOT NULL`; `conversation_members.user_id` es `uuid NOT NULL`;
`notifications.user_id` es `uuid NULL` (el FK admite NULL; los productores nunca lo emiten NULL — ver 2.4).

### 2.2 Creación de perfiles: garantía estructural, no costumbre de cliente

| Propiedad | Valor |
|---|---|
| Trigger | `on_auth_user_created_profile` sobre `auth.users` |
| Timing / evento / nivel | `AFTER` · `INSERT` · `FOR EACH ROW` |
| Estado | `tgenabled = 'O'` (activo para origin/local) |
| Función | `public.handle_new_user_profile()` · `SECURITY DEFINER` · `SET search_path = public` |
| Owner | `postgres`, con `rolbypassrls = true` y `INSERT/SELECT` sobre `public.profiles` |
| Bloque `EXCEPTION` | **no existe** (`swallows_errors: false`) |
| Cuerpo | `insert into public.profiles (id, …) values (new.id, …) on conflict (id) do nothing; return new;` |

**¿Puede fallar silenciosamente la creación del perfil? No.**
Al no haber bloque `EXCEPTION`, cualquier error del `INSERT` propaga y aborta el `INSERT` en
`auth.users` que lo disparó. El resultado es binario y en la misma transacción:

- el perfil se inserta, o
- la creación de la cuenta falla con error visible para el cliente de Auth.

No existe una tercera rama que deje una cuenta de `auth.users` sin fila en `profiles`.
`on conflict (id) do nothing` no es una omisión silenciosa: solo puede activarse cuando ya existe
la fila con **ese mismo id**, es decir, cuando la proyección ya está presente.

**Escritores de `profiles` en el catálogo:** además del trigger, la consulta sobre `pg_proc`
encuentra **0 funciones** que hagan `insert into profiles`, `update profiles set` o
`delete from profiles` en cualquier esquema no-sistema. El único escritor adicional conocido es
del lado cliente y solo **añade**: `ensureSupabaseProfile()` (`src/services/supabaseProfileService.js:146-173`)
inserta `id = auth.uid()` bajo la política `profiles_insert_own`.

### 2.3 ¿Puede desaparecer un perfil mientras la cuenta sobrevive?

| Superficie | Estado | Consecuencia |
|---|---|---|
| RLS en `profiles` | habilitada, **no** forzada | filtra a `anon`/`authenticated` |
| Políticas | `profiles_insert_own` (a), `profiles_public_read` (r), `profiles_update_own` (w) | **no hay política DELETE** (`polcmd in ('d','*')` = **0**) |
| Privilegio `DELETE` efectivo | `true` para `anon`, `authenticated`, `service_role` | privilegio heredado (no nominal); la RLS es la que decide |
| Rol que salta RLS | `postgres`, `service_role`, `supabase_admin`, `supabase_etl_admin`, `supabase_read_only_user` | |
| Funciones que borran de `profiles` | **0** | |
| Funciones que borran de `auth.users` | **0** | |
| Triggers de `profiles` | `profiles_protect_system_fields` (BEFORE INSERT/UPDATE), `profiles_set_updated_at` (BEFORE UPDATE) | ninguno intercepta DELETE |
| Código cliente | 0 llamadas `.from('profiles').delete()`; escrituras de perfil = `update` y `insert` | |
| Cliente `service_role` en la app | **0** referencias en `src/`, `functions/`, `plugins/`; la única aparición es una línea **comentada** en `.env` local | |

**Lectura correcta:** `anon`/`authenticated` tienen el privilegio de tabla `DELETE` efectivo (heredado,
`role_table_grants` lo marca `grantable = NO`), pero **RLS lo deniega sin política**, por lo que la API
(PostgREST) no puede borrar filas.
`service_role` y `postgres` sí pueden borrar fuera de la API, pero ningún camino soportado de la
aplicación lo hace: no hay función, no hay política, no hay código, no hay clave de servicio en uso.

**Residual honesto:** el esquema **no impide** un `DELETE FROM public.profiles` privilegiado y fuera
de banda (`service_role`/`postgres`/consola). Es la única forma conocida de romper la proyección, y
requiere una credencial que la aplicación no usa. Se documenta en §6, no se presenta como garantía
de base de datos.

### 2.4 Productores: de dónde sale exactamente `notifications.user_id`

Los tres existen, son `SECURITY DEFINER`, owner `postgres`, `search_path = public, auth, pg_temp`.
`producers_missing = []`.

| Productor | Destinatario insertado | Origen | ¿Puede ser una identidad sin perfil? |
|---|---|---|---|
| `send_private_request(target_user_id uuid, …)` | `target_user_id` | parámetro | **No**: el cuerpo exige `exists (select 1 from public.profiles where id = target_user_id)` y lanza `TARGET_USER_NOT_FOUND` antes de insertar |
| `respond_private_request(target_request_id uuid, accept_request boolean)` | `request_row.from_user_id` | `public.private_requests.from_user_id` | **No**: la columna es `uuid NOT NULL` con FK a `auth.users(id)`; la fila solo puede nacer por `send_private_request` (que valida `profiles`) o por INSERT directo bajo `private_requests_sender_insert` (`WITH CHECK from_user_id = auth.uid()`) |
| `send_private_message(…)` | `cm.user_id` de miembros activos ≠ actor | `public.conversation_members.user_id` | **No**: columna `uuid NOT NULL` con FK a `auth.users(id)` |

**Nota de amenaza (no altera el veredicto):** la política `private_requests_participant_update`
permite que el receptor de una solicitud reescriba `from_user_id` a cualquier UUID que exista en
`auth.users` (el `WITH CHECK` se satisface por `to_user_id = auth.uid()`). Es un problema de
**integridad del contenido de la notificación** —fuera del alcance de F1—, pero **no** rompe el
puente: el destino sigue estando, por FK, dentro de `auth.users`, y todo `auth.users` tiene perfil.

**R2_1 se conserva:** `notifications` tiene 7 políticas (3 SELECT, 3 UPDATE, 1 DELETE, **0 INSERT**);
`has_table_privilege` INSERT = `false` para `anon` y `authenticated`, `true` para `service_role`.
El cliente no puede fabricar una notificación con un `user_id` arbitrario.

---

## 3. Cobertura empírica (solo agregados)

| Métrica | Valor |
|---|---|
| `auth.users` | 4 |
| `public.profiles` | 4 |
| `public.users` (espejo legacy) | 0 |
| `public.notifications` | 0 |
| `public.conversations` | 0 |
| `public.conversation_members` | 0 (activos 0 · `left_at` 0) |
| `public.private_requests` | 0 |
| `auth.users` sin perfil | **0** |
| `profiles` sin usuario de auth | **0** |
| Miembros de conversación sin perfil | **0** |
| Miembros de conversación sin usuario de auth | **0** |
| `notifications.user_id` sin perfil / sin auth | **0** / **0** |
| `private_requests.from_user_id` sin perfil / sin auth | **0** / **0** |
| `private_requests.to_user_id` sin perfil | **0** |

**Honestidad sobre el vacío:** las métricas de `conversation_members`, `private_requests` y
`notifications` valen 0 **porque esas tablas están vacías**. Por sí solas no demuestran nada; la
garantía de F1 procede de §2 y las métricas de `auth.users ↔ profiles` (4/4, 0 faltantes en ambas
direcciones) son la parte empírica que sí tiene masa.

---

## 4. Cadena de garantía

1. **Creación:** toda cuenta de `auth.users` nace con perfil o no nace (§2.2, trigger `AFTER INSERT`
   sin captura de excepciones, owner `postgres` con BYPASSRLS e INSERT).
2. **Persistencia:** ningún camino soportado borra `profiles` (§2.3: sin política DELETE, sin función,
   sin código cliente, sin cliente `service_role` en la app).
3. **Proveniencia:** todo destino de notificación está anclado a `auth.users` por FK o por validación
   explícita contra `profiles` (§2.4).
4. **Borrado de cuenta:** `auth.users → profiles` es `ON DELETE CASCADE`, igual que
   `auth.users → private_requests` y `auth.users → conversation_members`; al borrar la cuenta
   desaparecen también los destinatarios y sus notificaciones. No se crean huérfanos.

Por (1)–(4), para todo destinatario alcanzable por los productores actuales existe una fila en
`public.profiles` en el instante del `INSERT` de la notificación. La FK propuesta no puede violarse
por un camino soportado.

---

## 5. Veredicto

```
R2_3_F1_PROFILE_IDENTITY_BRIDGE_PASS
R2_3_READY_FOR_EXECUTABLE_CONTAINMENT_DESIGN
```

Corresponde al primer resultado del mapeo: **pass estructural + empírico**. No es
`..._CURRENT_DATA_PASS_SCHEMA_GUARANTEE_MISSING` porque la garantía a futuro existe y es estructural
(trigger sin captura de errores + proyección no borrable por caminos soportados), y no es
`..._PROFILE_IDENTITY_BRIDGE_FAIL` porque ningún camino soportado produce un destinatario sin perfil.

---

## 6. Residuales que el diseño ejecutable debe declarar

| # | Residual | Efecto | Mitigación posible (no decidida aquí) |
|---|---|---|---|
| F1-R1 | `DELETE`/`TRUNCATE` privilegiado fuera de banda sobre `profiles` | Rompe la proyección y hace abortar a los productores (fallo ruidoso, no silencioso) | Guard procedural; o Opción B (FK directa a `auth.users`) |
| F1-R2 | El trigger de creación es el único garante de la proyección | Si se desactiva, se reemplaza por uno con `EXCEPTION`, o se borra, la garantía caduca | Re-ejecutar F1 ante cualquier cambio en `auth.users`/`profiles` (R3) |
| F1-R3 | La FK nueva hace que los productores dependan de `profiles` | Un borrado privilegiado concurrente aborta el RPC completo | Aceptado: la tabla está vacía y no hay productores de sistema todavía |
| F1-R4 | `messages.user_id → public.users(id) ON DELETE SET NULL` | Deuda ya declarada en R2_3; `public.users` sigue siendo load-bearing | Fuera del alcance de F1 |
| F1-R5 | `private_requests_participant_update` permite reescribir `from_user_id` | Contenido de notificación manipulable por el receptor | R2_4 (DML directo y consentimiento), no F1 |

**Condiciones de caducidad del veredicto:** cualquier cambio en (a) el trigger de creación o su
función, (b) las políticas de `profiles`, (c) las FK de `conversation_members` o `private_requests`,
(d) la aparición de un cliente `service_role` en la aplicación, o (e) el estado vacío de
`notifications`, obliga a repetir F1 antes de aplicar la contención.

---

## 7. Lo que esta pasada NO hizo

- No ejecutó `ALTER TABLE`, `DROP CONSTRAINT`, `ADD CONSTRAINT`, ni cambios de política o función.
- No tocó `public.users`, ni el helper de membresía, ni las políticas de R2_2, ni R2_1.
- No instaló la migración histórica ni creó `create_system_notification` / `admin_broadcast_system_notification`.
- No corrigió los `42702`, no abrió R2_4/R2_5/R3.
- No invocó ningún RPC ni productor.
- No hizo commit ni push.
- No emitió UUID, correo, contenido de mensaje ni valor de perfil: solo agregados, booleanos,
  definiciones de esquema y hashes.

---

## 8. Evidencia

| Archivo | SHA-256 | Bytes |
|---|---|---|
| `R2_3_F1_EVIDENCE/30_f1_identity_graph.sql` | `e4d10acf0fc386fea928826a1c775bc86405c306bed3c9d19e254a7dceb093ef` | 9 782 |
| `R2_3_F1_EVIDENCE/30_f1_identity_graph.out.json` | `177216d05d96bb05869b30e0952b7ff5c9563eadfe8671f809921405d25a7cd5` | 94 323 |
| `R2_3_F1_EVIDENCE/31_f1_recipient_paths.sql` | `e9bf7f5dbd87c42203891ec39fabb3e08f14add89522944722e328fc4c94acb4` | 7 419 |
| `R2_3_F1_EVIDENCE/31_f1_recipient_paths.out.json` | `237a5c6b28ccc708de6ac2cc0d492bc2ad2c69d5a78f9906c286d22e3c6090dd` | 5 723 |
| `R2_3_F1_EVIDENCE/32_f1_profile_guard_triggers.sql` | `f3e53d5dcf638eb0d870e6d96520951c72e3453e86e723366bfabab60eea398e` | 2 875 |
| `R2_3_F1_EVIDENCE/32_f1_profile_guard_triggers.out.json` | `52c5f7b3ab84d18a04446812bfdc3f0d0cdcaa413cddf29eaf54201e688a51fa` | 4 113 |
| `R2_3_F1_EVIDENCE/33_f1_profile_writer_authority.sql` | `c0474d858c9ff74419da8af4323a595590e5377f44eafda7a185489b4a512b25` | 2 700 |
| `R2_3_F1_EVIDENCE/33_f1_profile_writer_authority.out.json` | `ce07b0572375dc692c62001d6e5b8678c96a3b661475a535781858324466529d` | 978 |
| `R2_3_F1_EVIDENCE/34_f1_recipient_nullability_and_insert_surface.sql` | `1c890d2012ee03420cc46bf17e0a2963109d237265002ea5bb01da5de22aff7b` | 2 177 |
| `R2_3_F1_EVIDENCE/34_f1_recipient_nullability_and_insert_surface.out.json` | `1de8af102b28aac4ebff5c358c69cdff7a2e57957f0f9defe2992239d16e846d` | 2 353 |
| `R2_EVIDENCE/run_readonly.sh` (runner) | `75ba4660bde36e7e524997c14bffaae5502bf762bbfd5f01021af2a23f2e3bb6` | 920 |

Los cinco `.err.log` existen y están vacíos (0 bytes). Las cinco capturas declaran
`transaction_read_only: on`.
